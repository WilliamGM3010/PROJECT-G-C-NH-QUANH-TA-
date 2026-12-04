export interface ExtractedCoords {
  lat: number;
  lng: number;
}

export type ResolveGoogleMapsResult =
  | {
      ok: true;
      lat: number;
      lng: number;
      source: 'direct' | 'api';
      resolvedUrl?: string;
    }
  | {
      ok: false;
      error: string;
      isShortLink?: boolean;
    };

/**
 * Kiểm tra tọa độ hợp lệ thuộc phạm vi lãnh thổ Việt Nam:
 * lat: 8..24, lng: 102..110
 */
export function isValidVietnamCoords(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 8 &&
    lat <= 24 &&
    lng >= 102 &&
    lng <= 110
  );
}

function parseValidatedVietnamPair(
  latRaw: string | undefined,
  lngRaw: string | undefined
): ExtractedCoords | null {
  if (!latRaw || !lngRaw) return null;
  const lat = Number.parseFloat(latRaw);
  const lng = Number.parseFloat(lngRaw);
  if (!isValidVietnamCoords(lat, lng)) return null;
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

/**
 * Nhận diện các link rút gọn của Google Maps cần giải mã qua API server
 */
export function isShortGoogleMapsUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  return /(?:https?:\/\/)?(?:maps\.app\.goo\.gl\/|goo\.gl\/maps\/)/i.test(
    trimmed
  );
}

/**
 * Trích xuất URL đầu tiên nằm trong chuỗi văn bản người dùng dán vào
 * (hỗ trợ cả trường hợp Google Maps copy kèm tên quán + đường link).
 */
function extractFirstHttpUrl(input: string): string | null {
  const match = input.match(/https?:\/\/[^\s"'<>]+/i);
  if (match) return match[0];

  const bareGoogleMatch = input.match(
    /(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com|www\.google\.com\/maps)[^\s"'<>]*/i
  );
  if (bareGoogleMatch) {
    return `https://${bareGoogleMatch[0]}`;
  }
  return null;
}

/**
 * Tách tọa độ trực tiếp trên trình duyệt (tức thì, không cần gọi mạng):
 * 1. Cặp !3d<lat>!4d<lng> (ghim địa điểm chính xác trên Google Maps)
 * 2. Cặp @<lat>,<lng> (tọa độ tâm bản đồ)
 * 3. Tham số ?q=lat,lng, &query=lat,lng, ll=lat,lng, /search/lat,lng
 * 4. Cặp số thuần túy kiểu "10.8012, 106.7123"
 */
export function extractCoordsFromText(input: string): ExtractedCoords | null {
  const raw = input.trim();
  if (!raw) return null;

  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }

  // 1. Ưu tiên cao nhất: !3d...!4d... (lấy cặp cuối cùng vì thường là ghim đích chính xác nhất)
  const bangMatches = Array.from(
    decoded.matchAll(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/g)
  );
  if (bangMatches.length > 0) {
    for (let i = bangMatches.length - 1; i >= 0; i -= 1) {
      const parsed = parseValidatedVietnamPair(
        bangMatches[i][1],
        bangMatches[i][2]
      );
      if (parsed) return parsed;
    }
  }

  // 2. Cặp @lat,lng
  const atMatch = decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const parsed = parseValidatedVietnamPair(atMatch[1], atMatch[2]);
    if (parsed) return parsed;
  }

  // 3. Tham số q=, query=, ll=, center= hoặc /search/lat,lng
  const extractedUrl = extractFirstHttpUrl(raw);
  if (extractedUrl) {
    try {
      const urlObj = new URL(extractedUrl);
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
          const parsed = parseValidatedVietnamPair(m[1], m[2]);
          if (parsed) return parsed;
        }
      }
    } catch {
      // Thử regex fallback bên dưới
    }
  }

  const queryRegexMatch = decoded.match(
    /[?&](?:q|query|ll|center)=(?:loc:)?(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/i
  );
  if (queryRegexMatch) {
    const parsed = parseValidatedVietnamPair(
      queryRegexMatch[1],
      queryRegexMatch[2]
    );
    if (parsed) return parsed;
  }

  const pathMatch = decoded.match(
    /\/(?:search|place)\/(-?\d+\.\d+)[,\s+]+(-?\d+\.\d+)/i
  );
  if (pathMatch) {
    const parsed = parseValidatedVietnamPair(pathMatch[1], pathMatch[2]);
    if (parsed) return parsed;
  }

  // 4. Dán trực tiếp cặp số "10.8012, 106.7123"
  const directPairMatch = raw.match(
    /^\(?\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{2,3}\.\d+)\s*\)?$/
  );
  if (directPairMatch) {
    const parsed = parseValidatedVietnamPair(
      directPairMatch[1],
      directPairMatch[2]
    );
    if (parsed) return parsed;
  }

  return null;
}

/**
 * Tự động giải mã link Google Maps:
 * - Bước 1: Thử tách tức thì phía client.
 * - Bước 2: Nếu là link rút gọn (maps.app.goo.gl / goo.gl/maps), gọi GET /api/resolve-map?url=...
 * - Xác thực tọa độ nằm trong khu vực Việt Nam (lat 8..24, lng 102..110).
 */
export async function resolveGoogleMapsLink(
  input: string,
  signal?: AbortSignal
): Promise<ResolveGoogleMapsResult> {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Chưa có liên kết Google Maps.' };
  }

  // Bước 1: Bóc tách ngay trên trình duyệt (link dài hoặc cặp số lat, lng)
  const direct = extractCoordsFromText(trimmed);
  if (direct) {
    return {
      ok: true,
      lat: direct.lat,
      lng: direct.lng,
      source: 'direct',
    };
  }

  // Bước 2: Nếu là link rút gọn thì gọi Vercel API /api/resolve-map
  const shortLink = isShortGoogleMapsUrl(trimmed);
  const candidateUrl = extractFirstHttpUrl(trimmed);

  if (shortLink && candidateUrl) {
    try {
      const response = await fetch(
        `/api/resolve-map?url=${encodeURIComponent(candidateUrl)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal,
        }
      );

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          ok: false,
          isShortLink: true,
          error:
            'Môi trường xem trước hiện chưa bật máy chủ giải mã link rút gọn. Hãy bấm "Tìm theo địa chỉ đã nhập" hoặc dán link Google Maps đầy đủ.',
        };
      }

      const payload = (await response.json()) as {
        lat?: number;
        lng?: number;
        resolvedUrl?: string;
        error?: string;
      };

      if (
        response.ok &&
        typeof payload.lat === 'number' &&
        typeof payload.lng === 'number'
      ) {
        if (!isValidVietnamCoords(payload.lat, payload.lng)) {
          return {
            ok: false,
            isShortLink: true,
            error:
              'Tọa độ trong liên kết nằm ngoài khu vực Việt Nam. Vui lòng kiểm tra lại link Google Maps.',
          };
        }
        return {
          ok: true,
          lat: Number(payload.lat.toFixed(6)),
          lng: Number(payload.lng.toFixed(6)),
          source: 'api',
          resolvedUrl: payload.resolvedUrl,
        };
      }

      return {
        ok: false,
        isShortLink: true,
        error:
          payload.error ||
          'Chưa tách được tọa độ từ liên kết rút gọn này. Bạn có thể bấm "Tìm theo địa chỉ đã nhập" bên dưới.',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      return {
        ok: false,
        isShortLink: true,
        error:
          'Không thể gọi API giải mã link rút gọn lúc này. Bạn hãy dùng nút "Tìm theo địa chỉ đã nhập" hoặc dán link Google Maps đầy đủ nhé.',
      };
    }
  }

  return {
    ok: false,
    isShortLink: false,
    error:
      'Chưa nhận diện được tọa độ từ nội dung vừa dán. Hãy dán link chia sẻ Google Maps hoặc bấm "Tìm theo địa chỉ đã nhập".',
  };
}

/**
 * Dự phòng miễn phí qua Nominatim OpenStreetMap theo địa chỉ + phường/xã đang chọn
 */
export async function geocodeAddressWithNominatim(
  addressLandmark: string,
  wardName: string,
  legacyDistrict?: string
): Promise<ExtractedCoords | null> {
  const parts = [
    addressLandmark.trim(),
    wardName.trim(),
    legacyDistrict?.trim(),
    'TP. Hồ Chí Minh, Việt Nam',
  ].filter(Boolean);

  const queries = [
    parts.join(', '),
    [wardName.trim(), legacyDistrict?.trim(), 'TP. Hồ Chí Minh, Việt Nam']
      .filter(Boolean)
      .join(', '),
  ];

  for (const q of queries) {
    if (!q) continue;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'Accept-Language': 'vi',
        },
      });
      if (!res.ok) continue;
      const items = (await res.json()) as Array<{ lat?: string; lon?: string }>;
      const first = items[0];
      if (!first) continue;
      const parsed = parseValidatedVietnamPair(first.lat, first.lon);
      if (parsed) return parsed;
    } catch {
      // Thử truy vấn ngắn gọn hơn
    }
  }

  return null;
}
