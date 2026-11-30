import type {
  Artisan,
  Coordinates,
  PendingSuggestion,
  TravelMode,
} from '../types/artisan';

/**
 * Chuẩn hóa chuỗi tiếng Việt không dấu để tìm kiếm tự nhiên.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tính khoảng cách thực tế (km) bằng công thức Haversine.
 */
export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const R = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceKm(km: number): string {
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 10) * 10);
    return `${meters}m`;
  }
  return `${km.toFixed(1)}km`;
}

export function formatCompactDistance(km: number): string {
  if (km < 1) {
    const meters = Math.max(20, Math.round((km * 1000) / 10) * 10);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatDistanceWithPrefix(km: number): string {
  return `Cách ${formatDistanceKm(km)}`;
}

export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) {
    return `${Math.max(10, Math.round(meters / 10) * 10)}m`;
  }
  return `${(meters / 1000).toFixed(1)}km`;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
}

export interface DuplicateMatch {
  artisan: Artisan;
  distanceMeters: number | null;
  reason: 'distance' | 'name' | 'both';
}

function getCoreNameTokens(name: string): string[] {
  const firstPart = name.split(/[–-]/)[0] ?? name;
  return normalizeVietnamese(firstPart)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !['chu', 'co', 'bac', 'anh', 'chi', 'ong', 'ba', 'sua'].includes(t));
}

/**
 * Phát hiện nghi ngờ trùng lặp khi Admin duyệt đề xuất mới:
 * - Cùng danh mục dịch vụ và nằm trong bán kính <= 200m (theo Haversine), HOẶC
 * - Trùng tên gọi tương tự cùng khu vực / danh mục.
 */
export function findPotentialDuplicates(
  pending: Pick<PendingSuggestion, 'name' | 'categories' | 'district' | 'coordinates'>,
  existingArtisans: Artisan[],
  radiusMeters = 200
): DuplicateMatch[] {
  const pendingTokens = getCoreNameTokens(pending.name);
  const pendingNameNorm = normalizeVietnamese(pending.name.split(/[–-]/)[0] ?? pending.name);
  const matches: DuplicateMatch[] = [];

  for (const artisan of existingArtisans) {
    const sharesCategory = pending.categories.some((cat) =>
      artisan.categories.includes(cat)
    );

    let distanceMeters: number | null = null;
    if (pending.coordinates) {
      distanceMeters = Math.round(
        calculateDistanceKm(pending.coordinates, artisan.coordinates) * 1000
      );
    }

    const isNearSameCategory =
      sharesCategory && distanceMeters !== null && distanceMeters <= radiusMeters;

    const artisanFirstNorm = normalizeVietnamese(
      artisan.name.split(/[–-]/)[0] ?? artisan.name
    );
    const artisanTokens = getCoreNameTokens(artisan.name);
    const hasCommonToken =
      pendingTokens.length > 0 &&
      pendingTokens.some((tok) => artisanTokens.includes(tok));

    const isSimilarName =
      (pendingNameNorm.length >= 4 &&
        (artisanFirstNorm.includes(pendingNameNorm) ||
          pendingNameNorm.includes(artisanFirstNorm))) ||
      (hasCommonToken && sharesCategory && pending.district === artisan.district);

    if (isNearSameCategory || isSimilarName) {
      matches.push({
        artisan,
        distanceMeters,
        reason:
          isNearSameCategory && isSimilarName
            ? 'both'
            : isNearSameCategory
              ? 'distance'
              : 'name',
      });
    }
  }

  return matches.sort((a, b) => {
    const da = a.distanceMeters ?? Number.POSITIVE_INFINITY;
    const db = b.distanceMeters ?? Number.POSITIVE_INFINITY;
    return da - db;
  });
}

interface OsrmStepRaw {
  distance?: number;
  name?: string;
  maneuver?: {
    type?: string;
    modifier?: string;
  };
}

function translateOsrmManeuver(step: OsrmStepRaw): string {
  const type = step.maneuver?.type ?? '';
  const modifier = step.maneuver?.modifier ?? '';
  const street = (step.name || '').trim();
  const dist = Math.round(step.distance ?? 0);
  const distText =
    dist >= 1000
      ? `${(dist / 1000).toFixed(1)} ki lô mét`
      : dist >= 20
        ? `${Math.round(dist / 10) * 10} mét`
        : '';

  const viaStreet = street ? ` vào đường ${street}` : '';
  const alongStreet = street ? ` theo đường ${street}` : '';

  if (type === 'arrive') {
    return 'Bạn đã đến gần vị trí góc thợ';
  }
  if (type === 'depart') {
    return `Xuất phát${alongStreet}${distText ? ` khoảng ${distText}` : ''}`;
  }
  if (type === 'roundabout' || type === 'rotary') {
    return `Đi qua vòng xoay${viaStreet}${distText ? `, tiếp tục ${distText}` : ''}`;
  }

  let action = 'Đi thẳng';
  if (modifier === 'left' || modifier === 'sharp left') {
    action = 'Rẽ trái';
  } else if (modifier === 'slight left') {
    action = 'Chếch sang trái';
  } else if (modifier === 'right' || modifier === 'sharp right') {
    action = 'Rẽ phải';
  } else if (modifier === 'slight right') {
    action = 'Chếch sang phải';
  } else if (modifier === 'uturn') {
    action = 'Quay đầu xe';
  }

  return `${action}${viaStreet}${distText ? `, đi thêm ${distText}` : ''}`;
}

export async function fetchStreetRoute(
  origin: Coordinates,
  destination: Coordinates,
  travelMode: TravelMode,
  signal?: AbortSignal
): Promise<{
  coordinates: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  isFallback: boolean;
  steps: { instruction: string; distanceMeters: number; streetName?: string }[];
  alternatives: {
    label: string;
    coordinates: [number, number][];
    distanceMeters: number;
    durationSeconds: number;
    steps: { instruction: string; distanceMeters: number; streetName?: string }[];
  }[];
  selectedAlternativeIndex: number;
}> {
  const profile = travelMode === 'walking' ? 'foot' : 'driving';
  const url = `https://router.project-osrm.org/route/v1/${profile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&alternatives=true&steps=true`;

  const timeoutController = new AbortController();
  const timer = window.setTimeout(() => timeoutController.abort(), 7500);

  const combinedAbort = () => timeoutController.abort();
  if (signal) {
    signal.addEventListener('abort', combinedAbort, { once: true });
  }

  try {
    const response = await fetch(url, { signal: timeoutController.signal });
    if (!response.ok) {
      throw new Error(`OSRM HTTP ${response.status}`);
    }
    const data = await response.json();
    const rawRoutes: Array<{
      distance: number;
      duration: number;
      geometry?: { coordinates?: [number, number][] };
      legs?: Array<{ steps?: OsrmStepRaw[] }>;
    }> = Array.isArray(data?.routes) ? data.routes : [];

    const parsedRoutes = rawRoutes
      .map((route) => {
        const coords: [number, number][] = (route.geometry?.coordinates ?? []).map(
          ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
        );
        if (coords.length < 2) return null;

        const distanceMeters = route.distance;
        const rawDuration = route.duration;
        const urbanDuration =
          travelMode === 'walking'
            ? Math.max(60, Math.round(distanceMeters / 1.25))
            : Math.max(60, Math.round(Math.max(rawDuration, distanceMeters / 6.2)));

        const rawSteps: OsrmStepRaw[] = route.legs?.[0]?.steps ?? [];
        const steps = rawSteps
          .filter((s) => (s.distance ?? 0) >= 15 || s.maneuver?.type === 'arrive' || s.maneuver?.type === 'depart')
          .map((s) => ({
            instruction: translateOsrmManeuver(s),
            distanceMeters: Math.round(s.distance ?? 0),
            streetName: s.name || undefined,
          }));

        return {
          coordinates: coords,
          distanceMeters,
          durationSeconds: urbanDuration,
          steps,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      // Luôn ưu tiên tuyến có quãng đường ngắn nhất lên đầu
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    if (parsedRoutes.length === 0) {
      throw new Error('Không tìm thấy tuyến đường');
    }

    const alternatives = parsedRoutes.slice(0, 3).map((r, idx) => ({
      label: idx === 0 ? 'Tuyến ngắn nhất' : `Tuyến thay thế ${idx + 1}`,
      ...r,
    }));

    const shortest = alternatives[0];
    return {
      coordinates: shortest.coordinates,
      distanceMeters: shortest.distanceMeters,
      durationSeconds: shortest.durationSeconds,
      isFallback: false,
      steps: shortest.steps,
      alternatives,
      selectedAlternativeIndex: 0,
    };
  } catch {
    const straightKm = calculateDistanceKm(origin, destination);
    const estRoadMeters = Math.round(straightKm * 1280);
    const speedMps = travelMode === 'walking' ? 1.25 : 6.0;
    const midLat = (origin.lat + destination.lat) / 2 + 0.0006;
    const midLng = (origin.lng + destination.lng) / 2 - 0.0005;
    const fallbackCoords: [number, number][] = [
      [origin.lat, origin.lng],
      [midLat, midLng],
      [destination.lat, destination.lng],
    ];
    const fallbackDuration = Math.max(60, Math.round(estRoadMeters / speedMps));

    return {
      coordinates: fallbackCoords,
      distanceMeters: estRoadMeters,
      durationSeconds: fallbackDuration,
      isFallback: true,
      steps: [],
      alternatives: [
        {
          label: 'Tuyến ước tính',
          coordinates: fallbackCoords,
          distanceMeters: estRoadMeters,
          durationSeconds: fallbackDuration,
          steps: [],
        },
      ],
      selectedAlternativeIndex: 0,
    };
  } finally {
    window.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', combinedAbort);
    }
  }
}

export function buildGoogleMapsDirectionsUrl(
  destination: Coordinates,
  origin?: Coordinates | null,
  travelMode: TravelMode = 'driving'
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode: travelMode === 'walking' ? 'walking' : 'driving',
  });
  if (origin) {
    params.set('origin', `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildGoogleMapsTransitUrl(
  destination: Coordinates,
  origin?: Coordinates | null
): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lng}`,
    travelmode: 'transit',
  });
  if (origin) {
    params.set('origin', `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildArtisanDeepLink(artisanId: string): string {
  const path = `/tho/${encodeURIComponent(artisanId)}`;
  if (typeof window === 'undefined') {
    return path;
  }
  return new URL(path, window.location.origin).toString();
}

export function buildQrCodeUrl(targetUrl: string, size = 200): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(targetUrl)}`;
}
