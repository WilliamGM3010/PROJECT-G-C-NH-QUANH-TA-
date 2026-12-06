import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import L from 'leaflet';
import {
  Building2,
  Bus,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Images,
  Link2,
  Loader2,
  MapPin,
  Phone,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { CRAFT_CATEGORIES } from '../data/artisans';
import { getLegacyDistrictForUnit } from '../data/hcmcDistrictMapping';
import {
  DEFAULT_HCMC_LOCATION,
  getLocationFallbackCoords,
} from '../data/hcmcLocations';
import type {
  AdminAccount,
  CraftCategory,
  District,
  ParkingInfo,
  PaymentMethod,
  PendingSuggestion,
  ShopScale,
} from '../types/artisan';
import {
  geocodeAddressWithNominatim,
  resolveGoogleMapsLink,
} from '../utils/parseGoogleMapsUrl';
import { formatVietnamTimestamp } from '../utils/storage';
import {
  isValidArtisanImageUrl,
  uploadArtisanImage,
} from '../utils/uploadArtisanImage';
import { isDemoSandboxActive } from '../utils/demoSandbox';
import { LocationSelector } from './LocationSelector';

const COMMUNITY_PREVIEW_TILES: Array<{
  url: string;
  options: L.TileLayerOptions;
}> = [
  {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    options: { subdomains: 'abcd', maxZoom: 19 },
  },
  {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    options: { maxZoom: 19 },
  },
  {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: { maxZoom: 19 },
  },
];

function createCommunityPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'artisan-div-icon',
    html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
      <div style="width:28px;height:28px;border-radius:9999px;background:#EA652B;border:2.5px solid #F5EFE6;box-shadow:0 4px 12px rgba(30,28,26,0.35);display:flex;align-items:center;justify-content:center;color:#F5EFE6;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
      </div>
      <div style="width:7px;height:7px;background:#EA652B;border-right:1.5px solid #F5EFE6;border-bottom:1.5px solid #F5EFE6;transform:rotate(45deg);margin-top:-4px;"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function CommunityLocationPreviewMap({
  lat,
  lng,
  onMovePin,
}: {
  lat: number;
  lng: number;
  onMovePin: (nextLat: number, nextLng: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onMoveRef = useRef(onMovePin);

  useEffect(() => {
    onMoveRef.current = onMovePin;
  }, [onMovePin]);

  useEffect(() => {
    if (!boxRef.current || mapRef.current) return;

    const map = L.map(boxRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
      attributionControl: false,
    });

    let currentLayer: L.TileLayer | null = null;
    const mountTiles = (idx: number) => {
      if (currentLayer) map.removeLayer(currentLayer);
      const cfg = COMMUNITY_PREVIEW_TILES[idx];
      if (!cfg) return;
      const layer = L.tileLayer(cfg.url, cfg.options);
      let consecutiveErrors = 0;
      let switched = false;
      layer.on('tileload', () => {
        consecutiveErrors = 0;
      });
      layer.on('tileerror', () => {
        if (switched) return;
        consecutiveErrors += 1;
        if (consecutiveErrors > 3 && idx + 1 < COMMUNITY_PREVIEW_TILES.length) {
          switched = true;
          mountTiles(idx + 1);
        }
      });
      layer.addTo(map);
      currentLayer = layer;
    };
    mountTiles(0);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createCommunityPinIcon(),
      title: 'Kéo ghim để chỉnh vị trí chính xác tới đầu hẻm',
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onMoveRef.current(
        Number(pos.lat.toFixed(6)),
        Number(pos.lng.toFixed(6))
      );
    });

    map.on('click', (evt: L.LeafletMouseEvent) => {
      const nextLat = Number(evt.latlng.lat.toFixed(6));
      const nextLng = Number(evt.latlng.lng.toFixed(6));
      marker.setLatLng([nextLat, nextLng]);
      onMoveRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(boxRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    const prev = marker.getLatLng();
    if (Math.abs(prev.lat - lat) > 0.000005 || Math.abs(prev.lng - lng) > 0.000005) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], Math.max(map.getZoom(), 16), { animate: true });
    }
  }, [lat, lng]);

  return (
    <div className="space-y-1.5">
      <div
        ref={boxRef}
        className="w-full h-[180px] overflow-hidden border border-[#1E1C1A]/20 bg-[#EAE1D3]"
        aria-label="Bản đồ xem trước vị trí góc thợ (kéo ghim để tinh chỉnh)"
      />
      <p className="text-[11px] text-[#5A544C]">
        Chạm lên bản đồ hoặc kéo ghim cam nếu bạn muốn chỉnh chính xác tới đầu hẻm.
      </p>
    </div>
  );
}

interface SuggestArtisanViewProps {
  currentUser: AdminAccount | null;
  onRequestAuth: (prompt?: string) => void;
  onSubmitPendingSuggestion: (
    suggestion: PendingSuggestion
  ) =>
    | Promise<{ ok: boolean; error?: string }>
    | { ok: boolean; error?: string }
    | void;
  onBackToExplore: () => void;
  mode?: 'community' | 'owner';
  embedded?: boolean;
}

export function SuggestArtisanView({
  currentUser,
  onRequestAuth,
  onSubmitPendingSuggestion,
  onBackToExplore,
  mode = 'community',
  embedded = false,
}: SuggestArtisanViewProps) {
  const isOwnerMode = mode === 'owner';
  const [name, setName] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<CraftCategory[]>(
    ['Sửa giày dép']
  );
  const [shopScale, setShopScale] = useState<ShopScale>('via-he');
  const [district, setDistrict] = useState<District>(DEFAULT_HCMC_LOCATION);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>(() =>
    getLocationFallbackCoords(DEFAULT_HCMC_LOCATION)
  );
  const [hasCustomCoords, setHasCustomCoords] = useState(false);
  const [mapsLinkInput, setMapsLinkInput] = useState('');
  const [mapsResolveState, setMapsResolveState] = useState<
    'idle' | 'resolving' | 'success' | 'error'
  >('idle');
  const [mapsResolveNote, setMapsResolveNote] = useState('');
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false);

  const [landmark, setLandmark] = useState('');
  const [hours, setHours] = useState('08:00 – 17:30 (T2–T7)');
  const [phone, setPhone] = useState('');
  const [problemsText, setProblemsText] = useState('');
  const [minPrice, setMinPrice] = useState('Từ 15k');
  const [busRoutes, setBusRoutes] = useState('');
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Chỉ tiền mặt');
  const [parkingInfo, setParkingInfo] = useState<ParkingInfo>('Dễ đậu xe');
  const [story, setStory] = useState(
    isOwnerMode
      ? '[Đăng ký trực tiếp từ chính chủ/người thân] '
      : ''
  );
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(
    undefined
  );
  const [mainPhotoLinkInput, setMainPhotoLinkInput] = useState('');
  const [isUploadingMainPhoto, setIsUploadingMainPhoto] = useState(false);

  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryLinkInput, setGalleryLinkInput] = useState('');
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuggestion, setSubmittedSuggestion] =
    useState<PendingSuggestion | null>(null);

  // Tự động bóc tách vị trí khi người dùng dán link Google Maps (debounce 400ms)
  useEffect(() => {
    const trimmed = mapsLinkInput.trim();
    if (!trimmed) {
      setMapsResolveState('idle');
      setMapsResolveNote('');
      return;
    }

    const controller = new AbortController();
    setMapsResolveState('resolving');
    setMapsResolveNote('Đang lấy vị trí từ Google Maps...');

    const timer = window.setTimeout(async () => {
      try {
        const result = await resolveGoogleMapsLink(trimmed, controller.signal);
        if (controller.signal.aborted) return;

        if (result.ok) {
          setCoords({ lat: result.lat, lng: result.lng });
          setHasCustomCoords(true);
          setMapsResolveState('success');
          setMapsResolveNote('Đã tự định vị thành công');
        } else {
          setMapsResolveState('error');
          setMapsResolveNote(result.error);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setMapsResolveState('error');
        setMapsResolveNote(
          'Chưa tách được tọa độ từ link này. Bạn bấm "Tìm theo địa chỉ đã nhập" bên dưới nhé.'
        );
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mapsLinkInput]);

  const handleDistrictChange = (nextDistrict: District) => {
    setDistrict(nextDistrict);
    if (!hasCustomCoords) {
      setCoords(getLocationFallbackCoords(nextDistrict));
    }
  };

  const handleFindByAddress = async () => {
    if (isGeocodingAddress) return;
    setIsGeocodingAddress(true);
    setMapsResolveNote('Đang tìm vị trí theo địa chỉ đã nhập...');
    try {
      const legacy = getLegacyDistrictForUnit(district);
      const found = await geocodeAddressWithNominatim(
        landmark,
        district,
        legacy
      );
      if (found) {
        setCoords(found);
        setHasCustomCoords(true);
        setMapsResolveState('success');
        setMapsResolveNote(
          'Đã đặt ghim theo địa chỉ — bạn có thể kéo ghim trên bản đồ nhỏ để chỉnh lại cho sát đầu hẻm.'
        );
      } else {
        setMapsResolveState('error');
        setMapsResolveNote(
          'Chưa tìm thấy địa chỉ này. Bạn hãy chạm trực tiếp lên bản đồ nhỏ để đặt ghim nhé.'
        );
      }
    } finally {
      setIsGeocodingAddress(false);
    }
  };

  const toggleCategory = (cat: CraftCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    if (errorMsg) setErrorMsg('');
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingMainPhoto(true);
    setPhotoFeedback('');
    try {
      const uploaded = await uploadArtisanImage(file);
      setPhotoPreview(uploaded.url);
    } catch (err) {
      setPhotoFeedback(
        err instanceof Error
          ? err.message
          : 'Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP).'
      );
    } finally {
      setIsUploadingMainPhoto(false);
    }
  };

  const handleApplyMainPhotoLink = () => {
    const trimmed = mainPhotoLinkInput.trim();
    if (!trimmed) return;
    if (!isValidArtisanImageUrl(trimmed)) {
      setPhotoFeedback('Link ảnh không hợp lệ (cần bắt đầu bằng https:// hoặc http://).');
      return;
    }
    setPhotoPreview(trimmed);
    setMainPhotoLinkInput('');
    setPhotoFeedback('');
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = Math.max(0, 5 - galleryImages.length);
    if (remaining === 0) {
      setPhotoFeedback('Đã đủ tối đa 5 ảnh góc tiệm / khoảnh khắc.');
      return;
    }

    setIsUploadingGallery(true);
    setPhotoFeedback('');
    try {
      const selectedFiles = files.slice(0, remaining);
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const res = await uploadArtisanImage(file);
        uploadedUrls.push(res.url);
      }
      setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 5));
      if (files.length > remaining) {
        setPhotoFeedback(
          `Đã thêm ${remaining} ảnh đầu tiên (tối đa 5 ảnh góc tiệm).`
        );
      }
    } catch (err) {
      setPhotoFeedback(
        err instanceof Error ? err.message : 'Không thể xử lý một số ảnh vừa chọn.'
      );
    } finally {
      setIsUploadingGallery(false);
    }
  };

  const handleAddGalleryLink = () => {
    const trimmed = galleryLinkInput.trim();
    if (!trimmed) return;
    if (galleryImages.length >= 5) {
      setPhotoFeedback('Đã đủ tối đa 5 ảnh góc tiệm / khoảnh khắc.');
      return;
    }
    if (!isValidArtisanImageUrl(trimmed)) {
      setPhotoFeedback('Link ảnh phụ không hợp lệ (cần bắt đầu bằng https:// hoặc http://).');
      return;
    }
    setGalleryImages((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed].slice(0, 5)
    );
    setGalleryLinkInput('');
    setPhotoFeedback('');
  };

  const handlePromoteGalleryToMain = (idx: number) => {
    const chosen = galleryImages[idx];
    if (!chosen) return;
    const prevMain = photoPreview;
    setPhotoPreview(chosen);
    setGalleryImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (prevMain && !next.includes(prevMain)) {
        next.splice(idx, 0, prevMain);
      }
      return next.slice(0, 5);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const sandboxMode = isDemoSandboxActive();

    if (!currentUser && !sandboxMode) {
      onRequestAuth(
        'Đăng nhập nhanh trong 5 giây để gửi gợi ý cô chú thợ mới và theo dõi quá trình xác minh nhé.'
      );
      return;
    }

    if (name.trim().length < 2) {
      setErrorMsg('Bạn vui lòng nhập tên hoặc cách gọi thân mật của cô chú nhé.');
      return;
    }
    if (selectedCategories.length === 0) {
      setErrorMsg('Hãy chọn ít nhất 1 dịch vụ sửa chữa mà cô chú nhận làm.');
      return;
    }
    if (landmark.trim().length < 6) {
      setErrorMsg('Hãy mô tả rõ mốc nhận diện góc đường để mọi người dễ tìm.');
      return;
    }

    const parsedProblems = problemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanName = name.trim();
    const formattedName = cleanName.includes('–')
      ? cleanName
      : `${cleanName} – ${selectedCategories.join(' & ')}`;

    const baseCoords = getLocationFallbackCoords(district);
    const finalCoordinates = hasCustomCoords
      ? { lat: coords.lat, lng: coords.lng }
      : {
          lat: Number(
            (baseCoords.lat + (Math.random() - 0.5) * 0.002).toFixed(5)
          ),
          lng: Number(
            (baseCoords.lng + (Math.random() - 0.5) * 0.002).toFixed(5)
          ),
        };

    const defaultStory = isOwnerMode
      ? `[Đăng ký trực tiếp từ chính chủ/người thân] Góc nghề tại ${district}.`
      : `Địa điểm được cộng đồng Góc Thợ Quanh Ta giới thiệu tại ${district}.`;

    const newSuggestion: PendingSuggestion = {
      id: sandboxMode ? 'demo-pending-chu-bay' : `pending-${Date.now()}`,
      name: formattedName,
      categories: selectedCategories,
      district,
      legacyDistrict: getLegacyDistrictForUnit(district),
      shopScale,
      busRoutes: busRoutes.trim() || undefined,
      coordinates: finalCoordinates,
      addressLandmark: landmark.trim(),
      hours: hours.trim() || 'Linh hoạt trong ngày',
      problems:
        parsedProblems.length > 0
          ? parsedProblems
          : selectedCategories.map((c) => c.toLowerCase()),
      minPriceLabel: minPrice.trim() || 'Từ 15k',
      story: story.trim() || defaultStory,
      paymentMethod,
      parkingInfo,
      phone: phone.trim() || undefined,
      customImageUrl: photoPreview,
      galleryImages:
        galleryImages.length > 0 ? galleryImages.slice(0, 5) : undefined,
      submittedBy: currentUser?.username || currentUser?.id || 'community',
      submittedAt: formatVietnamTimestamp(),
    };

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const result = await onSubmitPendingSuggestion(newSuggestion);
      if (result && result.ok === false) {
        setErrorMsg(
          result.error ??
            'Không thể gửi đề xuất lên máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.'
        );
        return;
      }

      setSubmittedSuggestion(newSuggestion);
      setName('');
      setLandmark('');
      setPhone('');
      setMapsLinkInput('');
      setHasCustomCoords(false);
      setMapsResolveState('idle');
      setMapsResolveNote('');
      setProblemsText('');
      setBusRoutes('');
      setShopScale('via-he');
      setStory(
        isOwnerMode ? '[Đăng ký trực tiếp từ chính chủ/người thân] ' : ''
      );
      setPhotoPreview(undefined);
      setMainPhotoLinkInput('');
      setGalleryImages([]);
      setGalleryLinkInput('');
      setPhotoFeedback('');
      setErrorMsg('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'bg-[#F5EFE6] p-4 sm:p-6 overflow-x-hidden'
          : 'min-h-full bg-[#F5EFE6] py-8 px-4 sm:px-6 lg:py-12 pb-24 lg:pb-14 overflow-x-hidden'
      }
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="space-y-2 pb-5 border-b border-dashed border-[#1E1C1A]/20">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#AD2E24]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isOwnerMode
                ? 'Đăng ký hoàn toàn miễn phí (0đ) · Tôn trọng quyền riêng tư'
                : 'Đóng góp từ cộng đồng TP.HCM'}
            </span>
          </div>
          <h1
            className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {isOwnerMode
              ? 'Đăng ký góc nghề lên bản đồ'
              : 'Gợi ý một góc thợ quen gần bạn'}
          </h1>
          <p className="text-sm sm:text-base text-[#5A544C] max-w-2xl leading-relaxed">
            {isOwnerMode
              ? 'Dành cho cô chú thợ hoặc người thân muốn đưa góc sửa chữa lên bản đồ Góc Thợ Quanh Ta. Cam kết 0đ chi phí và luôn tôn trọng nguyện vọng ẩn chân dung.'
              : 'Biết một cô chú sửa giày, may vá, đánh khóa hay sửa xe khéo tay trên đường đi học, đi làm? Gửi thông tin để đội ngũ xác minh, xin phép cô chú và đưa lên bản đồ nhé.'}
          </p>
        </header>

        {!currentUser && (
          <div className="border border-[#EA652B]/40 bg-[#EA652B]/8 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#1E1C1A]">
            <p className="font-medium leading-relaxed">
              Đăng nhập nhanh trong 5 giây để gửi thông tin góc thợ mới và theo
              dõi trạng thái duyệt cộng đồng.
            </p>
            <button
              type="button"
              onClick={() =>
                onRequestAuth(
                  'Đăng nhập nhanh trong 5 giây để gửi gợi ý cô chú thợ mới và theo dõi trạng thái duyệt nhé.'
                )
              }
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              Đăng nhập / Đăng ký
            </button>
          </div>
        )}

        {submittedSuggestion ? (
          <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#4F6B54]/12 text-[#3C5641] border border-[#4F6B54]/30 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-editorial-display text-xl font-bold text-[#1E1C1A]">
                Đã gửi đề xuất thành công!
              </h2>
              <p className="text-sm text-[#5A544C] leading-relaxed">
                Thông tin về{' '}
                <strong className="text-[#1E1C1A]">
                  {submittedSuggestion.name}
                </strong>{' '}
                đã được đưa vào danh sách{' '}
                <span className="font-bold text-[#EA652B]">Chờ duyệt</span>. Đội
                ngũ cộng tác viên sẽ kiểm tra tọa độ, xin phép cô chú và sớm đưa
                lên bản đồ!
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onBackToExplore}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>Quay lại bản đồ</span>
              </button>
              <button
                type="button"
                onClick={() => setSubmittedSuggestion(null)}
                className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#1E1C1A]/24 bg-transparent hover:border-[#1E1C1A] text-sm font-semibold text-[#1E1C1A] transition-colors"
              >
                Gửi thêm góc thợ khác
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-5 sm:p-7 space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Cột trái */}
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="artisan-name"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Tên hoặc cách gọi cô chú{' '}
                    <span className="text-[#AD2E24]">*</span>
                  </label>
                  <input
                    id="artisan-name"
                    data-demo-target="suggest-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="VD: Chú Tám – Sửa Giày Dép, Chú Hùng Sửa Xe..."
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                  />
                </div>

                <div>
                  <span className="block text-sm font-bold text-[#1E1C1A] mb-2">
                    Dịch vụ cô chú nhận sửa{' '}
                    <span className="text-[#AD2E24]">*</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CRAFT_CATEGORIES.map((category) => {
                      const active = selectedCategories.includes(category);
                      const isVehicle = category === 'Sửa xe';
                      return (
                        <button
                          key={category}
                          type="button"
                          data-demo-target={`suggest-category-${category}`}
                          onClick={() => toggleCategory(category)}
                          aria-pressed={active}
                          className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap border ${
                            active
                              ? isVehicle
                                ? 'bg-[#C2410C] text-[#F5EFE6] border-[#C2410C]'
                                : 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                              : 'bg-[#F5EFE6] text-[#5A544C] border-[#1E1C1A]/20 hover:border-[#19338A] hover:text-[#1E1C1A]'
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quy mô góc thợ */}
                <div>
                  <span className="block text-sm font-bold text-[#1E1C1A] mb-2">
                    Quy mô chỗ làm
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShopScale('via-he')}
                      aria-pressed={shopScale === 'via-he'}
                      className={`min-h-[42px] px-3 py-2 border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        shopScale === 'via-he'
                          ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                          : 'bg-[#F5EFE6] text-[#5A544C] border-[#1E1C1A]/20 hover:border-[#19338A]'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Góc thợ vỉa hè</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShopScale('tiem-lon')}
                      aria-pressed={shopScale === 'tiem-lon'}
                      className={`min-h-[42px] px-3 py-2 border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        shopScale === 'tiem-lon'
                          ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                          : 'bg-[#F5EFE6] text-[#5A544C] border-[#1E1C1A]/20 hover:border-[#19338A]'
                      }`}
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Tiệm quy mô lớn</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="artisan-district"
                      className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                    >
                      Phường / Xã / Đặc khu
                    </label>
                    <LocationSelector
                      id="artisan-district"
                      mode="input"
                      onlyActive={false}
                      variant="form"
                      value={district}
                      onChange={(val) => handleDistrictChange(val)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="artisan-price"
                      className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                    >
                      Mức giá tham khảo
                    </label>
                    <input
                      id="artisan-price"
                      type="text"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder="VD: Từ 15k"
                      className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] font-mono text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="artisan-payment"
                      className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                    >
                      Hình thức thanh toán
                    </label>
                    <select
                      id="artisan-payment"
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as PaymentMethod)
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    >
                      <option value="Chỉ tiền mặt">Chỉ tiền mặt</option>
                      <option value="Có chuyển khoản">Có chuyển khoản</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="artisan-parking"
                      className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                    >
                      Chỗ đậu xe
                    </label>
                    <select
                      id="artisan-parking"
                      value={parkingInfo}
                      onChange={(e) =>
                        setParkingInfo(e.target.value as ParkingInfo)
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    >
                      <option value="Dễ đậu xe">Dễ đậu xe</option>
                      <option value="Gửi xe gần đó">Gửi xe gần đó</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="artisan-landmark"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Mô tả góc đường &amp; mốc dễ nhận diện{' '}
                    <span className="text-[#AD2E24]">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#AD2E24] absolute left-3.5 top-3.5" />
                    <textarea
                      id="artisan-landmark"
                      data-demo-target="suggest-landmark-input"
                      rows={3}
                      required
                      value={landmark}
                      onChange={(e) => {
                        setLandmark(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="VD: Vỉa hè trước số 56 Phan Xích Long, ngồi dưới tán cây bàng cạnh tiệm trà sữa..."
                      className="w-full pl-10 pr-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] placeholder:text-[#7A736A] resize-none focus:bg-white focus:outline-none focus:border-[#19338A]"
                    />
                  </div>
                </div>

                {/* Ô dán Link Google Maps tự định vị + Bản đồ xem trước 180px */}
                <div className="border border-[#1E1C1A]/18 bg-[#F5EFE6] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="community-gmaps-link"
                      className="text-sm font-bold text-[#1E1C1A] inline-flex items-center gap-1.5"
                    >
                      <MapPin className="w-4 h-4 text-[#EA652B]" />
                      <span>Link Google Maps của tiệm</span>
                    </label>
                    {mapsResolveState === 'resolving' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#19338A]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Đang lấy vị trí từ Google Maps...</span>
                      </span>
                    )}
                    {mapsResolveState === 'success' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3C5641] bg-[#4F6B54]/14 border border-[#4F6B54]/30 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>✓ Đã tự định vị thành công</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-[#5A544C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="community-gmaps-link"
                        data-demo-target="suggest-gmaps-input"
                        type="text"
                        value={mapsLinkInput}
                        onChange={(e) => setMapsLinkInput(e.target.value)}
                        placeholder="Dán link Google Maps (link dài hoặc link chia sẻ maps.app.goo.gl)..."
                        className="w-full min-h-[42px] pl-9 pr-8 py-2 border border-[#1E1C1A]/20 bg-white text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:outline-none focus:border-[#19338A]"
                      />
                      {mapsLinkInput && (
                        <button
                          type="button"
                          onClick={() => setMapsLinkInput('')}
                          aria-label="Xóa liên kết vừa dán"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A544C] hover:text-[#1E1C1A]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isGeocodingAddress}
                      onClick={() => void handleFindByAddress()}
                      className="min-h-[38px] px-3 py-1.5 border border-[#19338A]/35 bg-white hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      {isGeocodingAddress ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Tìm theo địa chỉ đã nhập</span>
                    </button>
                  </div>

                  {mapsResolveState === 'error' && mapsResolveNote && (
                    <p className="text-[11px] text-[#8F3710] bg-[#EA652B]/10 border border-[#EA652B]/35 px-3 py-2 leading-relaxed">
                      {mapsResolveNote}
                    </p>
                  )}

                  {mapsResolveState === 'success' && mapsResolveNote && (
                    <p className="text-[11px] text-[#3C5641] font-medium">
                      {mapsResolveNote}
                    </p>
                  )}

                  <CommunityLocationPreviewMap
                    lat={coords.lat}
                    lng={coords.lng}
                    onMovePin={(nextLat, nextLng) => {
                      setCoords({ lat: nextLat, lng: nextLng });
                      setHasCustomCoords(true);
                      setMapsResolveState('success');
                      setMapsResolveNote('Đã cập nhật vị trí ghim trên bản đồ.');
                    }}
                  />
                </div>
              </div>

              {/* Cột phải */}
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="artisan-hours"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Khung giờ hay gặp cô chú
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-[#19338A] absolute left-3.5 top-3.5" />
                    <input
                      id="artisan-hours"
                      type="text"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      placeholder="VD: 08:00 – 17:30 (T2–T7)"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] font-mono text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="artisan-phone"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Số điện thoại liên hệ (không bắt buộc)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#AD2E24] absolute left-3.5 top-3.5" />
                    <input
                      id="artisan-phone"
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="VD: 0909 123 456 (nếu cô chú có dùng)"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] font-sans text-sm tabular-nums text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="artisan-bus"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Tuyến xe buýt đi qua gần đó (không bắt buộc)
                  </label>
                  <div className="relative">
                    <Bus className="w-4 h-4 text-[#19338A] absolute left-3.5 top-3.5" />
                    <input
                      id="artisan-bus"
                      type="text"
                      value={busRoutes}
                      onChange={(e) => setBusRoutes(e.target.value)}
                      placeholder="VD: Tuyến 08, 14, 19 (dừng trạm Hàng Xanh)"
                      className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="artisan-problems"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Các lỗi thường sửa (cách nhau bằng dấu phẩy)
                  </label>
                  <input
                    id="artisan-problems"
                    type="text"
                    value={problemsText}
                    onChange={(e) => setProblemsText(e.target.value)}
                    placeholder="VD: vá vỏ xe, bung đế giày, thay dây kéo, lên lai quần"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] placeholder:text-[#7A736A] focus:bg-white focus:outline-none focus:border-[#19338A]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="artisan-story"
                    className="block text-sm font-bold text-[#1E1C1A] mb-1.5"
                  >
                    Đôi nét về tay nghề cô chú (không bắt buộc)
                  </label>
                  <textarea
                    id="artisan-story"
                    data-demo-target="suggest-story-input"
                    rows={2}
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                    placeholder="VD: Chú làm rất kỹ, đường chỉ chắc chắn và luôn báo giá trước..."
                    className="w-full px-3.5 py-2.5 border border-[#1E1C1A]/20 bg-[#F5EFE6] text-sm text-[#1E1C1A] placeholder:text-[#7A736A] resize-none focus:bg-white focus:outline-none focus:border-[#19338A]"
                  />
                </div>

                <div className="border border-[#1E1C1A]/16 bg-[#F5EFE6] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#5A544C]">
                    Người đóng góp (lưu lịch sử):
                  </span>
                  <span className="font-semibold text-[#19338A] truncate">
                    {currentUser
                      ? `${currentUser.displayName} (@${currentUser.username})`
                      : 'Cần đăng nhập trước khi gửi'}
                  </span>
                </div>

                {/* 2 KHU VỰC HÌNH ẢNH: 1 ẢNH CHÂN DUNG CHÍNH + TỐI ĐA 5 ẢNH GÓC TIỆM */}
                <div className="space-y-4">
                  {/* 1. Ảnh chân dung cô chú (Ảnh đại diện chính — 1 ảnh) */}
                  <div className="border border-[#1E1C1A]/18 bg-[#F5EFE6] p-3.5 space-y-2.5">
                    <span className="block text-sm font-bold text-[#1E1C1A]">
                      1. Ảnh chân dung cô chú (Ảnh đại diện chính — 1 ảnh)
                    </span>

                    {photoPreview ? (
                      <div className="relative overflow-hidden border border-[#1E1C1A]/18 aspect-[16/9] bg-[#EAE1D3]">
                        <img
                          src={photoPreview}
                          alt="Ảnh xem trước chân dung cô chú"
                          className="w-full h-full object-cover editorial-film-photo"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoPreview(undefined)}
                          aria-label="Xóa ảnh đại diện chính"
                          className="absolute top-2.5 right-2.5 w-8 h-8 bg-[#1E1C1A]/85 hover:bg-[#AD2E24] text-white flex items-center justify-center transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-1.5 border border-dashed border-[#1E1C1A]/30 bg-[#FAF6EF] hover:border-[#19338A] px-4 py-3.5 cursor-pointer transition-colors">
                        <span className="w-9 h-9 rounded-full bg-[#F5EFE6] border border-[#1E1C1A]/18 flex items-center justify-center text-[#EA652B]">
                          {isUploadingMainPhoto ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )}
                        </span>
                        <span className="text-xs font-semibold text-[#1E1C1A]">
                          {isUploadingMainPhoto
                            ? 'Đang nén & tải ảnh...'
                            : 'Chọn ảnh từ thiết bị (tự nén nhẹ)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingMainPhoto}
                          onChange={(e) => void handlePhotoChange(e)}
                          className="sr-only"
                        />
                      </label>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={mainPhotoLinkInput}
                        onChange={(e) => setMainPhotoLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyMainPhotoLink();
                          }
                        }}
                        placeholder="Hoặc dán link ảnh chân dung (https://...)"
                        className="flex-1 min-h-[36px] px-3 py-1.5 border border-[#1E1C1A]/20 bg-white text-xs text-[#1E1C1A] focus:outline-none focus:border-[#19338A]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyMainPhotoLink}
                        className="min-h-[36px] px-3 py-1.5 bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Dùng link
                      </button>
                    </div>
                  </div>

                  {/* 2. Ảnh góc tiệm & khoảnh khắc dễ thương (Tối đa 5 ảnh — Không bắt buộc) */}
                  <div className="border border-[#1E1C1A]/18 bg-[#F5EFE6] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1E1C1A]">
                        2. Ảnh góc tiệm &amp; khoảnh khắc (Tối đa 5 ảnh)
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#19338A] tabular-nums shrink-0">
                        {galleryImages.length} / 5
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <label
                        className={`min-h-[38px] px-3 py-1.5 border border-dashed text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                          galleryImages.length >= 5 || isUploadingGallery
                            ? 'border-[#1E1C1A]/18 bg-[#EAE1D3]/60 text-[#5A544C] cursor-not-allowed'
                            : 'border-[#19338A]/40 bg-white hover:border-[#EA652B] text-[#19338A] cursor-pointer'
                        }`}
                      >
                        {isUploadingGallery ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA652B]" />
                        ) : (
                          <Images className="w-3.5 h-3.5 text-[#EA652B]" />
                        )}
                        <span>
                          {isUploadingGallery ? 'Đang tải...' : 'Chọn nhiều ảnh'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={galleryImages.length >= 5 || isUploadingGallery}
                          onChange={(e) => void handleGalleryUpload(e)}
                          className="sr-only"
                        />
                      </label>

                      <div className="flex-1 flex items-center gap-1.5">
                        <input
                          type="url"
                          value={galleryLinkInput}
                          disabled={galleryImages.length >= 5}
                          onChange={(e) => setGalleryLinkInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddGalleryLink();
                            }
                          }}
                          placeholder="Hoặc dán link ảnh phụ..."
                          className="flex-1 min-h-[38px] px-2.5 py-1.5 border border-[#1E1C1A]/20 bg-white disabled:bg-[#EAE1D3]/50 text-xs focus:outline-none focus:border-[#19338A]"
                        />
                        <button
                          type="button"
                          disabled={galleryImages.length >= 5}
                          onClick={handleAddGalleryLink}
                          className="min-h-[38px] px-2.5 py-1.5 border border-[#19338A]/35 bg-white hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] disabled:opacity-50 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                        >
                          Thêm
                        </button>
                      </div>
                    </div>

                    {galleryImages.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                        {galleryImages.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl.slice(0, 48)}-${idx}`}
                            className="border border-[#1E1C1A]/18 bg-white p-1 flex flex-col gap-1"
                          >
                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE1D3]">
                              <img
                                src={imgUrl}
                                alt={`Ảnh góc tiệm ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setGalleryImages((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                aria-label={`Xóa ảnh phụ ${idx + 1}`}
                                className="absolute top-1 right-1 w-5 h-5 bg-[#1E1C1A]/85 hover:bg-[#AD2E24] text-white flex items-center justify-center"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handlePromoteGalleryToMain(idx)}
                              className="w-full py-1 px-1 bg-[#F5EFE6] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-[10px] font-semibold inline-flex items-center justify-center gap-0.5 transition-colors whitespace-nowrap"
                              title="Đặt làm ảnh đại diện chính"
                            >
                              <Star className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">Ảnh chính</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {photoFeedback && (
                      <p className="text-[11px] font-medium text-[#AD2E24]">
                        {photoFeedback}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-[#3C5641] flex items-start gap-1.5 leading-relaxed">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Hãy xin phép cô chú trước khi chụp, hoặc chỉ chụp góc đồ
                      nghề nhé!
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="border border-[#AD2E24]/35 bg-[#AD2E24]/8 px-4 py-3 text-xs font-semibold text-[#AD2E24]"
              >
                {errorMsg}
              </div>
            )}

            <div className="pt-4 border-t border-dashed border-[#1E1C1A]/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <p className="text-xs text-[#5A544C]">
                Đề xuất sẽ được chuyển về mục{' '}
                <strong className="text-[#19338A]">Chờ duyệt</strong> để xác
                minh tọa độ &amp; sự đồng thuận của cô chú trước khi hiển thị
                công khai.
              </p>

              <button
                type="submit"
                data-demo-target="suggest-submit-btn"
                disabled={isSubmitting}
                className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] disabled:opacity-60 text-[#F5EFE6] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi đề xuất...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>
                      {isOwnerMode
                        ? 'Gửi đăng ký góc nghề'
                        : 'Gửi đề xuất chờ duyệt'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
