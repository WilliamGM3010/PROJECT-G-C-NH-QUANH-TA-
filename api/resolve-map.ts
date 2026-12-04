import type { IncomingMessage, ServerResponse } from 'node:http';

interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

const ALLOWED_GOOGLE_MAP_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'google.com',
  'www.google.com',
  'maps.google.com',
  'google.com.vn',
  'www.google.com.vn',
]);

const ALLOWED_REDIRECT_HOSTS = new Set([
  ...ALLOWED_GOOGLE_MAP_HOSTS,
  'consent.google.com',
  'consent.google.com.vn',
]);

const MAX_REDIRECT_HOPS = 6;
const FETCH_TIMEOUT_MS = 8_000;

function isAllowedHost(hostname: string, allowSet: Set<string>): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return allowSet.has(normalized);
}

function validateMapUrl(
  rawUrl: string,
  allowSet: Set<string>
): { ok: true; parsed: URL } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'Đường dẫn Google Maps không hợp lệ.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Chỉ hỗ trợ liên kết http:// hoặc https://.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Liên kết không hợp lệ.' };
  }

  if (!isAllowedHost(parsed.hostname, allowSet)) {
    return {
      ok: false,
      error:
        'Chỉ chấp nhận liên kết từ Google Maps (maps.app.goo.gl, goo.gl, google.com, maps.google.com).',
    };
  }

  return { ok: true, parsed };
}

function parseCoordsPair(
  latRaw: string | undefined,
  lngRaw: string | undefined
): { lat: number; lng: number } | null {
  if (!latRaw || !lngRaw) return null;
  const lat = Number.parseFloat(latRaw);
  const lng = Number.parseFloat(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

function extractCoordsFromGoogleUrl(
  rawUrl: string
): { lat: number; lng: number } | null {
  if (!rawUrl) return null;

  let decoded = rawUrl;
  try {
    decoded = decodeURIComponent(rawUrl);
  } catch {
    decoded = rawUrl;
  }

  // 1. Ưu tiên cao nhất: !3d<lat>!4d<lng> (tọa độ ghim địa điểm chính xác)
  const bangMatches = Array.from(
    decoded.matchAll(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/g)
  );
  if (bangMatches.length > 0) {
    const last = bangMatches[bangMatches.length - 1];
    const parsed = parseCoordsPair(last[1], last[2]);
    if (parsed) return parsed;
  }

  // 2. Cặp @<lat>,<lng> (tọa độ tâm bản đồ)
  const atMatch = decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const parsed = parseCoordsPair(atMatch[1], atMatch[2]);
    if (parsed) return parsed;
  }

  // 3. Tham số query ?q=lat,lng, &query=lat,lng, ll=lat,lng hoặc /search/lat,lng
  try {
    const urlObj = new URL(rawUrl);
    const paramCandidates = [
      urlObj.searchParams.get('q'),
      urlObj.searchParams.get('query'),
      urlObj.searchParams.get('ll'),
      urlObj.searchParams.get('center'),
      urlObj.searchParams.get('destination'),
    ];
    for (const candidate of paramCandidates) {
      if (!candidate) continue;
      const m = candidate.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      if (m) {
        const parsed = parseCoordsPair(m[1], m[2]);
        if (parsed) return parsed;
      }
    }
  } catch {
    // Fallback regex bên dưới
  }

  const queryMatch = decoded.match(
    /[?&](?:q|query|ll|center)=(?:loc:)?(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/i
  );
  if (queryMatch) {
    const parsed = parseCoordsPair(queryMatch[1], queryMatch[2]);
    if (parsed) return parsed;
  }

  const searchPathMatch = decoded.match(
    /\/(?:search|place)\/(-?\d+\.\d+)[,\s+]+(-?\d+\.\d+)/i
  );
  if (searchPathMatch) {
    const parsed = parseCoordsPair(searchPathMatch[1], searchPathMatch[2]);
    if (parsed) return parsed;
  }

  return null;
}

async function resolveRedirectsSafely(
  initialUrl: string
): Promise<
  | { ok: true; resolvedUrl: string; coords: { lat: number; lng: number } | null }
  | { ok: false; status: number; error: string }
> {
  const initialCheck = validateMapUrl(initialUrl, ALLOWED_GOOGLE_MAP_HOSTS);
  if (!initialCheck.ok) {
    return { ok: false, status: 400, error: initialCheck.error };
  }

  // Nếu URL đầu vào đã có sẵn tọa độ thì trả luôn không cần gọi mạng
  const immediateCoords = extractCoordsFromGoogleUrl(
    initialCheck.parsed.toString()
  );
  if (immediateCoords) {
    return {
      ok: true,
      resolvedUrl: initialCheck.parsed.toString(),
      coords: immediateCoords,
    };
  }

  let currentUrl = initialCheck.parsed.toString();
  const deadline = Date.now() + FETCH_TIMEOUT_MS;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    const hopCheck = validateMapUrl(currentUrl, ALLOWED_REDIRECT_HOSTS);
    if (!hopCheck.ok) {
      return { ok: false, status: 400, error: hopCheck.error };
    }

    const remaining = deadline - Date.now();
    if (remaining <= 250) {
      return {
        ok: false,
        status: 504,
        error: 'Quá thời gian giải mã liên kết Google Maps.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);

    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
        },
      });
      clearTimeout(timer);

      const locationHeader = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && locationHeader) {
        let nextUrl: string;
        try {
          nextUrl = new URL(locationHeader, currentUrl).toString();
        } catch {
          return {
            ok: false,
            status: 400,
            error: 'Liên kết chuyển hướng từ Google Maps không hợp lệ.',
          };
        }

        const nextCoords = extractCoordsFromGoogleUrl(nextUrl);
        if (nextCoords) {
          return { ok: true, resolvedUrl: nextUrl, coords: nextCoords };
        }

        // Trường hợp consent.google.com chứa tham số continue=<maps_url>
        try {
          const nextObj = new URL(nextUrl);
          const continueParam = nextObj.searchParams.get('continue');
          if (continueParam) {
            const continueCoords = extractCoordsFromGoogleUrl(continueParam);
            if (continueCoords) {
              return {
                ok: true,
                resolvedUrl: continueParam,
                coords: continueCoords,
              };
            }
          }
        } catch {
          // Tiếp tục bước redirect tiếp theo
        }

        currentUrl = nextUrl;
        continue;
      }

      const finalUrl = response.url || currentUrl;
      const finalCoords = extractCoordsFromGoogleUrl(finalUrl);
      if (finalCoords) {
        return { ok: true, resolvedUrl: finalUrl, coords: finalCoords };
      }

      // Dự phòng: đọc tối đa 200KB HTML từ trang Google Maps để tìm mẫu !3d...!4d... hoặc @lat,lng
      const rawText = (await response.text()).slice(0, 200_000);
      const htmlCoords = extractCoordsFromGoogleUrl(rawText);
      return { ok: true, resolvedUrl: finalUrl, coords: htmlCoords };
    } catch {
      clearTimeout(timer);
      return {
        ok: false,
        status: 502,
        error: 'Không thể kết nối tới Google Maps để giải mã liên kết rút gọn.',
      };
    }
  }

  return {
    ok: false,
    status: 400,
    error: 'Liên kết Google Maps chuyển hướng quá nhiều lần.',
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const rawParam = Array.isArray(req.query?.url)
    ? req.query?.url[0]
    : req.query?.url;
  const inputUrl = typeof rawParam === 'string' ? rawParam.trim() : '';

  if (!inputUrl) {
    return res
      .status(400)
      .json({ error: 'Thiếu tham số ?url= chứa liên kết Google Maps.' });
  }

  const resolved = await resolveRedirectsSafely(inputUrl);
  if (!resolved.ok) {
    return res.status(resolved.status).json({ error: resolved.error });
  }

  if (!resolved.coords) {
    return res.status(400).json({
      error: 'Không tìm thấy tọa độ trong liên kết Google Maps này.',
      resolvedUrl: resolved.resolvedUrl,
    });
  }

  return res.status(200).json({
    lat: resolved.coords.lat,
    lng: resolved.coords.lng,
    resolvedUrl: resolved.resolvedUrl,
  });
}
