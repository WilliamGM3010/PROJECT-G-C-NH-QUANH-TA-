import { memo, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Bike,
  Bus,
  Check,
  Crosshair,
  ExternalLink,
  Footprints,
  Layers,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Route,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HCMC_DEFAULT_CENTER } from '../data/artisans';
import { getBusSuggestionForArtisan } from '../data/hcmcDistrictMapping';
import type {
  Artisan,
  CraftCategory,
  RouteInfo,
  TravelMode,
  UserLocation,
} from '../types/artisan';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsTransitUrl,
  formatDistanceMeters,
  formatDuration,
} from '../utils/geo';
import {
  buildVoiceGuidanceScript,
  isVoiceGuidanceSupported,
  speakVietnamese,
  stopVietnameseSpeech,
} from '../utils/voiceGuidance';

interface ArtisanMapProps {
  artisans: Artisan[];
  selectedArtisan: Artisan | null;
  hoveredArtisanId: string | null;
  userLocation: UserLocation | null;
  isLocating: boolean;
  gpsError: string | null;
  routeInfo: RouteInfo | null;
  isRouting: boolean;
  travelMode: TravelMode;
  mobileMapVisible?: boolean;
  onSelectArtisan: (artisan: Artisan) => void;
  onLocateUser: () => void;
  onUseDemoLocation: () => void;
  onChangeTravelMode: (mode: TravelMode) => void;
  onSelectRouteAlternative?: (index: number) => void;
  onClearRoute: () => void;
}

type BasemapId = 'voyager' | 'esri' | 'osm';

interface BasemapConfig {
  id: BasemapId;
  label: string;
  subtitle: string;
  url: string;
  options: L.TileLayerOptions;
  nextFallback?: BasemapId;
}

const BASEMAP_PROVIDERS: Record<BasemapId, BasemapConfig> = {
  voyager: {
    id: 'voyager',
    label: 'Sáng tạp chí',
    subtitle: 'CartoDB Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    options: {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
    nextFallback: 'esri',
  },
  esri: {
    id: 'esri',
    label: 'Chi tiết đường phố',
    subtitle: 'Esri Street Map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin',
    },
    nextFallback: 'osm',
  },
  osm: {
    id: 'osm',
    label: 'Tiêu chuẩn',
    subtitle: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
};

const BASEMAP_ORDER: BasemapId[] = ['voyager', 'esri', 'osm'];

function getCategoryPinColor(category: CraftCategory): string {
  switch (category) {
    case 'Sửa xe':
      return '#C2410C';
    case 'May vá':
      return '#AD2E24';
    case 'Sửa giày dép':
      return '#19338A';
    case 'Sửa khóa':
      return '#1E3A5F';
    case 'Sửa đồng hồ':
      return '#23382B';
    case 'Sửa balo/túi':
      return '#9A4B22';
  }
}

function getCategorySvg(category: CraftCategory): string {
  switch (category) {
    case 'Sửa giày dép':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/><path d="M4 16c0-4 2-7 5-8l2 2c2 1.5 5 2 9 2.5V16H4z"/></svg>`;
    case 'May vá':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;
    case 'Sửa khóa':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`;
    case 'Sửa đồng hồ':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><polyline points="12 9 12 12 13.5 13.5"/><path d="M9.5 2h5"/><path d="M9.5 22h5"/></svg>`;
    case 'Sửa balo/túi':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 14h8"/></svg>`;
    case 'Sửa xe':
      return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Ghim huy hiệu thủ công (Craft Shield Badge) viền kem #F5EFE6 + đường khâu mảnh,
 * màu theo nhóm nghề (Sửa xe nổi bật #C2410C) + tick xanh Sage nếu đã xác thực vị trí.
 */
function createArtisanDivIcon(
  artisan: Artisan,
  isSelected: boolean,
  isHovered: boolean
): L.DivIcon {
  const isHighlighted = isSelected || isHovered;
  const primaryCategory = artisan.categories[0] ?? 'Sửa giày dép';
  const iconSvg = getCategorySvg(primaryCategory);

  let bg = getCategoryPinColor(primaryCategory);
  if (isHighlighted) {
    bg = '#EA652B';
  }

  let statusDotColor = '';
  if (artisan.status === 'off_today') {
    statusDotColor = '#C47A24';
  } else if (artisan.status === 'relocated') {
    statusDotColor = '#AD2E24';
  }

  const scale = isSelected ? 1.12 : isHovered ? 1.07 : 1;
  const shadow = isHighlighted
    ? '0 0 0 5px rgba(234,101,43,0.22), 0 8px 18px rgba(30,28,26,0.28)'
    : '0 4px 10px rgba(30,28,26,0.22)';

  const firstName = artisan.name.split(/[–-]/)[0]?.trim() || artisan.shortTitle;
  const isVerified = artisan.isVerified !== false && !artisan.isCommunitySuggested;

  const verifiedTickHtml = isVerified
    ? `<span title="Đã xác thực vị trí" style="
        position:absolute;
        top:-5px;
        right:-5px;
        width:15px;
        height:15px;
        border-radius:9999px;
        background:#4F6B54;
        border:1.8px solid #F5EFE6;
        color:#FFFFFF;
        display:flex;
        align-items:center;
        justify-content:center;
        box-shadow:0 1px 3px rgba(0,0,0,0.2);
      "><svg width="8.5" height="8.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>`
    : '';

  const html = `
    <div style="
      position: relative;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      transform: translate(-50%, -100%) scale(${scale});
      transform-origin: bottom center;
      transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: auto;
    ">
      <div style="
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px 4px 5px;
        border-radius: 10px;
        background: ${bg};
        color: #F5EFE6;
        border: 2px solid #F5EFE6;
        outline: 1px solid rgba(30,28,26,0.18);
        box-shadow: ${shadow};
        white-space: nowrap;
        font-family: 'Be Vietnam Pro', sans-serif;
      ">
        ${verifiedTickHtml}
        <span style="
          width: 23px;
          height: 23px;
          border-radius: 7px;
          background: ${statusDotColor || 'rgba(245,239,230,0.18)'};
          border: 1px dashed rgba(245,239,230,0.45);
          color: #FFFFFF;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        ">${iconSvg}</span>
        <span style="display:flex; flex-direction:column; line-height:1.15;">
          <span style="font-size:11px; font-weight:700; letter-spacing:-0.01em;">${escapeHtml(firstName)}</span>
          <span style="font-family:'JetBrains Mono', monospace; font-size:9.5px; font-weight:600; opacity:0.92; font-variant-numeric: tabular-nums;">${escapeHtml(artisan.minPriceLabel)}</span>
        </span>
      </div>
      <div style="
        width: 8px;
        height: 8px;
        background: ${bg};
        border-right: 1.5px solid #F5EFE6;
        border-bottom: 1.5px solid #F5EFE6;
        transform: rotate(45deg);
        margin-top: -5px;
      "></div>
    </div>
  `;

  return L.divIcon({
    className: 'artisan-div-icon',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

/**
 * Chấm GPS người dùng màu Đỏ tươi #DC2626 viền trắng 2.5px + vòng radar đỏ dịu
 */
function createUserLocationIcon(): L.DivIcon {
  const html = `
    <div style="position:relative; width:30px; height:30px; transform:translate(-50%,-50%); display:flex; align-items:center; justify-content:center;">
      <span class="gps-pulse-ring" style="position:absolute; width:28px; height:28px; border-radius:9999px; background:rgba(220,38,38,0.28);"></span>
      <span style="position:relative; width:15px; height:15px; border-radius:9999px; background:#DC2626; border:2.5px solid #FFFFFF; box-shadow:0 2px 8px rgba(220,38,38,0.45);"></span>
    </div>
  `;
  return L.divIcon({
    className: 'user-gps-icon',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export const ArtisanMap = memo(function ArtisanMap({
  artisans,
  selectedArtisan,
  hoveredArtisanId,
  userLocation,
  isLocating,
  gpsError,
  routeInfo,
  isRouting,
  travelMode,
  mobileMapVisible = true,
  onSelectArtisan,
  onLocateUser,
  onUseDemoLocation,
  onChangeTravelMode,
  onSelectRouteAlternative,
  onClearRoute,
}: ArtisanMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const autoFailedBasemapsRef = useRef<Set<BasemapId>>(new Set());
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectArtisan);

  const [activeBasemap, setActiveBasemap] = useState<BasemapId>('voyager');
  const [basemapMenuOpen, setBasemapMenuOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectArtisan;
  }, [onSelectArtisan]);

  // Dừng giọng đọc khi unmount hoặc đóng lộ trình
  useEffect(() => {
    if (!routeInfo) {
      stopVietnameseSpeech();
      setIsSpeaking(false);
    }
    return () => {
      stopVietnameseSpeech();
    };
  }, [routeInfo]);

  // Khởi tạo bản đồ Leaflet (tầng tile được gắn & tự động fallback ở effect bên dưới)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [HCMC_DEFAULT_CENTER.lat, HCMC_DEFAULT_CENTER.lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      userLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Quản lý nguồn nền bản đồ + Auto Fallback khi lỗi > 3 tile liên tiếp
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    const provider = BASEMAP_PROVIDERS[activeBasemap];
    const layer = L.tileLayer(provider.url, provider.options);

    let consecutiveErrors = 0;
    let switched = false;

    layer.on('tileload', () => {
      consecutiveErrors = 0;
    });

    layer.on('tileerror', () => {
      if (switched) return;
      consecutiveErrors += 1;
      if (consecutiveErrors > 3) {
        switched = true;
        autoFailedBasemapsRef.current.add(activeBasemap);
        const nextCandidate = provider.nextFallback;
        if (
          nextCandidate &&
          !autoFailedBasemapsRef.current.has(nextCandidate)
        ) {
          setActiveBasemap(nextCandidate);
        }
      }
    });

    layer.addTo(map);
    layer.bringToBack();
    tileLayerRef.current = layer;

    return () => {
      layer.off('tileload');
      layer.off('tileerror');
      if (mapRef.current && mapRef.current.hasLayer(layer)) {
        mapRef.current.removeLayer(layer);
      }
      if (tileLayerRef.current === layer) {
        tileLayerRef.current = null;
      }
    };
  }, [activeBasemap]);

  // Làm mới kích thước bản đồ khi chuyển chế độ trên Mobile
  useEffect(() => {
    if (mobileMapVisible && mapRef.current) {
      const id = window.setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 120);
      return () => window.clearTimeout(id);
    }
  }, [mobileMapVisible]);

  // Cập nhật các ghim người thợ (custom HTML L.divIcon)
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.clearLayers();

    artisans.forEach((artisan) => {
      const isSelected = selectedArtisan?.id === artisan.id;
      const isHovered = hoveredArtisanId === artisan.id;

      const marker = L.marker(
        [artisan.coordinates.lat, artisan.coordinates.lng],
        {
          icon: createArtisanDivIcon(artisan, isSelected, isHovered),
          zIndexOffset: isSelected ? 1000 : isHovered ? 800 : 100,
          keyboard: true,
          title: artisan.name,
        }
      );

      marker.on('click', () => {
        onSelectRef.current(artisan);
      });

      marker.addTo(layer);
    });
  }, [artisans, selectedArtisan, hoveredArtisanId]);

  // Căn tâm mượt (zoom ~16) khi chọn một người thợ hoặc mở từ /ban-do?artisanId=...
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedArtisan || routeInfo) return;

    map.flyTo(
      [selectedArtisan.coordinates.lat, selectedArtisan.coordinates.lng],
      Math.max(map.getZoom(), 16),
      { duration: 0.65 }
    );
  }, [selectedArtisan, routeInfo]);

  // Hiển thị vị trí GPS người dùng (Chấm đỏ #DC2626)
  useEffect(() => {
    const layer = userLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (!userLocation) return;

    const marker = L.marker(
      [userLocation.coords.lat, userLocation.coords.lng],
      {
        icon: createUserLocationIcon(),
        zIndexOffset: 900,
        title: userLocation.label,
      }
    );
    marker.bindTooltip(userLocation.label, {
      direction: 'top',
      offset: [0, -14],
    });
    marker.addTo(layer);

    if (!routeInfo && !selectedArtisan) {
      map.flyTo([userLocation.coords.lat, userLocation.coords.lng], 15, {
        duration: 0.55,
      });
    }
  }, [userLocation, routeInfo, selectedArtisan]);

  // Vẽ đường đi thực tế (Polyline) + tuyến phụ mờ nếu có nhiều phương án
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    if (!routeInfo || routeInfo.coordinates.length < 2) return;

    // Vẽ các tuyến thay thế nhạt hơn ở lớp dưới
    const activeIdx = routeInfo.selectedAlternativeIndex ?? 0;
    if (routeInfo.alternatives && routeInfo.alternatives.length > 1) {
      routeInfo.alternatives.forEach((alt, idx) => {
        if (idx === activeIdx || alt.coordinates.length < 2) return;
        L.polyline(alt.coordinates, {
          color: '#19338A',
          weight: 4,
          opacity: 0.28,
          dashArray: '6 6',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(layer);
      });
    }

    L.polyline(routeInfo.coordinates, {
      color: '#FFFFFF',
      weight: 9,
      opacity: 0.94,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    const routeLine = L.polyline(routeInfo.coordinates, {
      color: '#EA652B',
      weight: 5,
      opacity: 0.96,
      dashArray:
        routeInfo.isFallback || routeInfo.travelMode === 'walking'
          ? '8 8'
          : undefined,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layer);

    const bounds = routeLine.getBounds();
    if (bounds.isValid()) {
      const isDesktop = window.innerWidth >= 768;
      map.fitBounds(bounds, {
        paddingTopLeft: isDesktop ? [396, 110] : [36, 168],
        paddingBottomRight: [56, 136],
        maxZoom: 16,
      });
    }
  }, [routeInfo]);

  const handleToggleVoice = () => {
    if (!selectedArtisan) return;
    if (isSpeaking) {
      stopVietnameseSpeech();
      setIsSpeaking(false);
      return;
    }
    setVoiceError(null);
    const bus = getBusSuggestionForArtisan(selectedArtisan);
    const script = buildVoiceGuidanceScript({
      artisan: selectedArtisan,
      routeInfo,
      busRoutesText: bus.routes,
    });
    const ok = speakVietnamese(script, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (msg) => {
        setIsSpeaking(false);
        setVoiceError(msg);
      },
    });
    if (!ok && !isVoiceGuidanceSupported()) {
      setVoiceError('Trình duyệt chưa hỗ trợ giọng đọc tiếng Việt.');
    }
  };

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="Bản đồ tương tác các cô chú thợ tại TP.HCM"
      />

      {/* Thanh thông tin lộ trình GPS — nền kem phẳng tối ưu GPU không lag khi kéo map */}
      {(routeInfo || isRouting) && selectedArtisan && (
        <div className="absolute top-[132px] left-3 right-3 md:top-[76px] md:left-[372px] lg:left-[392px] md:right-auto md:max-w-[500px] z-[450] pointer-events-auto">
          <div className="bg-[#F5EFE6]/97 border border-[#1E1C1A]/18 rounded-xl shadow-[0_8px_22px_rgba(30,28,26,0.14)] px-3.5 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-[#EA652B]/14 text-[#AD2E24] border border-[#AD2E24]/20 flex items-center justify-center shrink-0">
                  {isRouting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Route className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold text-[#1E1C1A] truncate">
                    {isRouting
                      ? 'Đang tìm tuyến đường ngắn nhất...'
                      : `Đến ${selectedArtisan.shortTitle}`}
                  </p>
                  {routeInfo && !isRouting && (
                    <p className="font-mono text-[11px] text-[#5E5A54] tabular-nums">
                      <span className="font-bold text-[#AD2E24]">
                        {formatDistanceMeters(routeInfo.distanceMeters)}
                      </span>
                      {' · '}
                      <span>khoảng {formatDuration(routeInfo.durationSeconds)}</span>
                      {routeInfo.isFallback && ' (ước lượng)'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex p-0.5 rounded-lg bg-[#EAE1D3] border border-[#1E1C1A]/14">
                  <button
                    type="button"
                    onClick={() => onChangeTravelMode('driving')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      travelMode === 'driving'
                        ? 'bg-[#19338A] text-[#F5EFE6]'
                        : 'text-[#5E5A54] hover:text-[#1E1C1A]'
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" />
                    <span>Xe máy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTravelMode('walking')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      travelMode === 'walking'
                        ? 'bg-[#19338A] text-[#F5EFE6]'
                        : 'text-[#5E5A54] hover:text-[#1E1C1A]'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    <span>Đi bộ</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClearRoute}
                  aria-label="Đóng lộ trình"
                  className="w-8 h-8 rounded-lg text-[#5E5A54] hover:text-[#1E1C1A] hover:bg-[#EAE1D3] flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chọn tuyến ngắn nhất / tuyến thay thế + Đọc chỉ đường + Mở Google Maps */}
            {routeInfo && !isRouting && (
              <div className="pt-2 border-t border-[#1E1C1A]/12 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {routeInfo.alternatives &&
                    routeInfo.alternatives.length > 1 &&
                    onSelectRouteAlternative &&
                    routeInfo.alternatives.map((alt, idx) => {
                      const active = (routeInfo.selectedAlternativeIndex ?? 0) === idx;
                      return (
                        <button
                          key={alt.label}
                          type="button"
                          onClick={() => onSelectRouteAlternative(idx)}
                          className={`px-2 py-1 rounded-md text-[10.5px] font-semibold border transition-colors ${
                            active
                              ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                              : 'bg-white text-[#1E1C1A] border-[#1E1C1A]/20 hover:border-[#19338A]'
                          }`}
                        >
                          {idx === 0 ? 'Ngắn nhất' : `Tuyến ${idx + 1}`} (
                          {formatDistanceMeters(alt.distanceMeters)})
                        </button>
                      );
                    })}

                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                      isSpeaking
                        ? 'bg-[#AD2E24] text-white border-[#AD2E24]'
                        : 'bg-white text-[#19338A] border-[#19338A]/30 hover:bg-[#19338A] hover:text-white'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Dừng đọc</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Đọc chỉ đường</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      selectedArtisan.coordinates,
                      userLocation?.coords,
                      travelMode
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-md bg-[#EA652B] hover:bg-[#C8501D] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={buildGoogleMapsTransitUrl(
                      selectedArtisan.coordinates,
                      userLocation?.coords
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded-md bg-white hover:bg-[#19338A] text-[#19338A] hover:text-white border border-[#19338A]/25 text-[10.5px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                    title="Xem lộ trình xe buýt trên Google Maps"
                  >
                    <Bus className="w-3 h-3" />
                    <span>Xe buýt</span>
                  </a>
                </div>
              </div>
            )}

            {voiceError && (
              <p className="text-[11px] text-[#AD2E24] font-medium">{voiceError}</p>
            )}
          </div>
        </div>
      )}

      {/* Cụm nút Zoom (+/-) & Định vị GPS tối giản ở góc dưới bên phải */}
      <div className="absolute right-3.5 md:right-4 bottom-36 md:bottom-20 lg:bottom-6 z-[450] flex flex-col items-end gap-2.5 pointer-events-none">
        {gpsError && !userLocation && (
          <div className="pointer-events-auto max-w-[235px] bg-[#F5EFE6] border border-[#1E1C1A]/18 rounded-xl shadow-md p-2.5 text-[11px] text-[#5E5A54] space-y-1.5">
            <p className="leading-snug">{gpsError}</p>
            <button
              type="button"
              onClick={onUseDemoLocation}
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Dùng mốc trung tâm TP.HCM</span>
            </button>
          </div>
        )}

        {/* Nút nhỏ đổi nền bản đồ (Sáng tạp chí / Chi tiết đường phố / Tiêu chuẩn) */}
        <div className="pointer-events-auto relative flex items-center justify-end">
          {basemapMenuOpen && (
            <div
              role="menu"
              aria-label="Chọn kiểu nền bản đồ"
              className="absolute right-12 bottom-0 w-48 bg-[#F5EFE6] border border-[#1E1C1A]/22 rounded-xl shadow-[0_10px_28px_rgba(30,28,26,0.18)] p-1.5 space-y-0.5"
            >
              <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#5E5A54] border-b border-[#1E1C1A]/12">
                Nền bản đồ
              </p>
              {BASEMAP_ORDER.map((id) => {
                const item = BASEMAP_PROVIDERS[id];
                const isSelected = activeBasemap === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      autoFailedBasemapsRef.current.clear();
                      setActiveBasemap(id);
                      setBasemapMenuOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#19338A] text-[#F5EFE6]'
                        : 'text-[#1E1C1A] hover:bg-[#EAE1D3]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold leading-tight">
                        {item.label}
                      </span>
                      <span
                        className={`block text-[10px] mt-0.5 leading-tight ${
                          isSelected ? 'text-[#F5EFE6]/78' : 'text-[#5E5A54]'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setBasemapMenuOpen((prev) => !prev)}
            aria-label="Đổi nền bản đồ"
            aria-expanded={basemapMenuOpen}
            title={`Nền bản đồ: ${BASEMAP_PROVIDERS[activeBasemap].label}`}
            className={`w-10 h-10 rounded-full border inline-flex items-center justify-center transition-colors duration-150 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] ${
              basemapMenuOpen
                ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/20 hover:border-[#19338A] hover:text-[#19338A]'
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
        </div>

        {/* Nút định vị GPS tròn tối giản */}
        <button
          type="button"
          onClick={onLocateUser}
          disabled={isLocating}
          aria-label="Định vị GPS của tôi"
          title={
            isLocating
              ? 'Đang dò vị trí GPS...'
              : userLocation
                ? userLocation.source === 'gps'
                  ? 'Đã định vị GPS — bấm để cập nhật lại'
                  : 'Đang dùng mốc trung tâm — bấm để dò GPS'
                : 'Định vị GPS của tôi'
          }
          className={`pointer-events-auto w-10 h-10 rounded-full border inline-flex items-center justify-center transition-colors duration-150 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] ${
            userLocation?.source === 'gps'
              ? 'bg-[#DC2626] text-white border-[#DC2626]'
              : userLocation
                ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/20 hover:border-[#DC2626] hover:text-[#DC2626]'
          }`}
        >
          {isLocating ? (
            <Loader2 className="w-4.5 h-4.5 animate-spin" />
          ) : (
            <Crosshair className="w-4.5 h-4.5" />
          )}
        </button>

        {/* Cụm nút Zoom + / - tối giản */}
        <div
          role="group"
          aria-label="Thu phóng bản đồ"
          className="pointer-events-auto flex flex-col bg-[#F5EFE6] border border-[#1E1C1A]/20 rounded-xl shadow-md overflow-hidden"
        >
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Phóng to bản đồ"
            title="Phóng to"
            className="w-10 h-10 flex items-center justify-center text-[#1E1C1A] hover:bg-[#EAE1D3] hover:text-[#EA652B] border-b border-[#1E1C1A]/15 transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Thu nhỏ bản đồ"
            title="Thu nhỏ"
            className="w-10 h-10 flex items-center justify-center text-[#1E1C1A] hover:bg-[#EAE1D3] hover:text-[#EA652B] transition-colors"
          >
            <Minus className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </div>
  );
});
