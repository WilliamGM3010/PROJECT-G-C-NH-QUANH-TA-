import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Bus,
  Camera,
  CheckCircle2,
  CheckSquare,
  EyeOff,
  Images,
  Link2,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CRAFT_CATEGORIES } from '../data/artisans';
import { getLegacyDistrictForUnit } from '../data/hcmcDistrictMapping';
import {
  DEFAULT_HCMC_LOCATION,
  getLocationFallbackCoords,
} from '../data/hcmcLocations';
import type {
  Artisan,
  ArtisanStatus,
  CraftCategory,
  District,
  IllustrationVariant,
  ParkingInfo,
  PaymentMethod,
  PendingSuggestion,
  PriceItem,
  ShopScale,
} from '../types/artisan';
import { findPotentialDuplicates } from '../utils/geo';
import {
  geocodeAddressWithNominatim,
  resolveGoogleMapsLink,
} from '../utils/parseGoogleMapsUrl';
import { formatVietnamDate, toIsoDate } from '../utils/storage';
import {
  isValidArtisanImageUrl,
  uploadArtisanImage,
} from '../utils/uploadArtisanImage';
import { LocationSelector } from './LocationSelector';

interface AdminArtisanFormModalProps {
  mode: 'create' | 'edit' | 'approve';
  initialArtisan?: Artisan | null;
  pendingSuggestion?: PendingSuggestion | null;
  existingArtisans?: Artisan[];
  defaultPic?: string;
  onClose: () => void;
  onSave: (artisan: Artisan, approvedPendingId?: string) => void;
}

function mapCategoryToIllustration(
  category: CraftCategory
): IllustrationVariant {
  switch (category) {
    case 'Sửa giày dép':
      return 'cobbler';
    case 'May vá':
      return 'tailor';
    case 'Sửa khóa':
    case 'Sửa đồng hồ':
      return 'locksmith';
    case 'Sửa balo/túi':
      return 'bag_repair';
    case 'Sửa xe':
      return 'vehicle_repair';
  }
}

function vnDateToIso(vnDate: string, fallbackIso: string): string {
  const parts = vnDate.trim().split('/').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    const [dd, mo, yyyy] = parts;
    if (yyyy >= 2000 && mo >= 1 && mo <= 12 && dd >= 1 && dd <= 31) {
      return `${yyyy}-${String(mo).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
  }
  return fallbackIso;
}

const PREVIEW_TILE_SOURCES: Array<{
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

function createDraggablePinIcon(): L.DivIcon {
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

function AdminLocationPreviewMap({
  lat,
  lng,
  onMovePin,
}: {
  lat: number;
  lng: number;
  onMovePin: (nextLat: number, nextLng: number) => void;
}) {
  const mapBoxRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onMoveRef = useRef(onMovePin);

  useEffect(() => {
    onMoveRef.current = onMovePin;
  }, [onMovePin]);

  useEffect(() => {
    if (!mapBoxRef.current || mapInstanceRef.current) return;

    const map = L.map(mapBoxRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
      attributionControl: false,
    });

    let sourceIndex = 0;
    let currentLayer: L.TileLayer | null = null;

    const mountTileSource = (idx: number) => {
      if (currentLayer) {
        map.removeLayer(currentLayer);
      }
      const cfg = PREVIEW_TILE_SOURCES[idx];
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
        if (consecutiveErrors > 3 && idx + 1 < PREVIEW_TILE_SOURCES.length) {
          switched = true;
          sourceIndex = idx + 1;
          mountTileSource(sourceIndex);
        }
      });
      layer.addTo(map);
      currentLayer = layer;
    };

    mountTileSource(0);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createDraggablePinIcon(),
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

    mapInstanceRef.current = map;
    markerRef.current = marker;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(mapBoxRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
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
        ref={mapBoxRef}
        className="w-full h-[180px] rounded-xl overflow-hidden border border-[#1E1C1A]/20 bg-[#EAE1D3]"
        aria-label="Bản đồ xem trước vị trí góc thợ (kéo ghim để tinh chỉnh)"
      />
      <p className="text-[11px] text-[#5A544C] flex items-center justify-between gap-2">
        <span>
          Chạm lên bản đồ hoặc kéo ghim cam nếu muốn chỉnh chính xác tới đầu hẻm.
        </span>
      </p>
    </div>
  );
}

export function AdminArtisanFormModal({
  mode,
  initialArtisan,
  pendingSuggestion,
  existingArtisans = [],
  defaultPic = '',
  onClose,
  onSave,
}: AdminArtisanFormModalProps) {
  const defaultDistrict: District =
    initialArtisan?.district ??
    pendingSuggestion?.district ??
    DEFAULT_HCMC_LOCATION;
  const defaultCoords =
    initialArtisan?.coordinates ??
    pendingSuggestion?.coordinates ??
    getLocationFallbackCoords(defaultDistrict);

  const [name, setName] = useState(
    initialArtisan?.name ?? pendingSuggestion?.name ?? ''
  );
  const [categories, setCategories] = useState<CraftCategory[]>(
    initialArtisan?.categories ?? pendingSuggestion?.categories ?? ['Sửa giày dép']
  );
  const [shopScale, setShopScale] = useState<ShopScale>(
    initialArtisan?.shopScale ?? pendingSuggestion?.shopScale ?? 'via-he'
  );
  const [district, setDistrict] = useState<District>(defaultDistrict);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: defaultCoords.lat,
    lng: defaultCoords.lng,
  });
  const [hasCustomCoords, setHasCustomCoords] = useState<boolean>(
    Boolean(initialArtisan?.coordinates || pendingSuggestion?.coordinates)
  );
  const [mapsLinkInput, setMapsLinkInput] = useState('');
  const [mapsResolveState, setMapsResolveState] = useState<
    'idle' | 'resolving' | 'success' | 'error'
  >('idle');
  const [mapsResolveNote, setMapsResolveNote] = useState('');
  const [isGeocodingAddress, setIsGeocodingAddress] = useState(false);

  const [addressLandmark, setAddressLandmark] = useState(
    initialArtisan?.addressLandmark ?? pendingSuggestion?.addressLandmark ?? ''
  );
  const [busRoutes, setBusRoutes] = useState(
    initialArtisan?.busRoutes ?? pendingSuggestion?.busRoutes ?? ''
  );
  const [hours, setHours] = useState(
    initialArtisan?.hours ?? pendingSuggestion?.hours ?? '08:00 – 17:30 (T2–T7)'
  );
  const [phone, setPhone] = useState(
    initialArtisan?.phone ?? pendingSuggestion?.phone ?? ''
  );
  const [minPriceLabel, setMinPriceLabel] = useState(
    initialArtisan?.minPriceLabel ?? pendingSuggestion?.minPriceLabel ?? 'Từ 15k'
  );
  const [status, setStatus] = useState<ArtisanStatus>(
    initialArtisan?.status ?? 'working'
  );
  const [isVerified, setIsVerified] = useState<boolean>(
    initialArtisan?.isVerified ?? true
  );
  const [verifiedDate, setVerifiedDate] = useState(
    initialArtisan?.verifiedAt ??
      initialArtisan?.verifiedDate ??
      formatVietnamDate()
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialArtisan?.paymentMethod ??
      pendingSuggestion?.paymentMethod ??
      'Chỉ tiền mặt'
  );
  const [parkingInfo, setParkingInfo] = useState<ParkingInfo>(
    initialArtisan?.parkingInfo ?? pendingSuggestion?.parkingInfo ?? 'Dễ đậu xe'
  );
  const [problemsText, setProblemsText] = useState(
    (initialArtisan?.problems ?? pendingSuggestion?.problems ?? []).join(', ')
  );
  const [story, setStory] = useState(
    initialArtisan?.story ?? pendingSuggestion?.story ?? ''
  );
  const [prices, setPrices] = useState<PriceItem[]>(
    initialArtisan?.prices ?? [
      {
        service:
          pendingSuggestion?.problems[0] ||
          `Sửa ${pendingSuggestion?.categories[0]?.toLowerCase() || 'đồ cơ bản'}`,
        priceRange: pendingSuggestion?.minPriceLabel || '15.000đ – 30.000đ',
      },
      { service: 'Các dịch vụ khác', priceRange: '20.000đ – 50.000đ' },
    ]
  );
  const [customImageUrl, setCustomImageUrl] = useState<string | undefined>(
    initialArtisan?.customImageUrl ?? pendingSuggestion?.customImageUrl
  );
  const [mainPhotoLinkInput, setMainPhotoLinkInput] = useState('');
  const [isUploadingMainPhoto, setIsUploadingMainPhoto] = useState(false);

  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialArtisan?.galleryImages ?? pendingSuggestion?.galleryImages ?? []
  );
  const [galleryLinkInput, setGalleryLinkInput] = useState('');
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState('');

  const [hasConsent, setHasConsent] = useState<boolean>(
    initialArtisan?.hasConsent ?? true
  );
  const [hidePortrait, setHidePortrait] = useState<boolean>(
    initialArtisan?.hidePortrait ?? !pendingSuggestion?.customImageUrl
  );
  // Thông tin nội bộ (chỉ hiện trong Khu Quản Trị)
  const [pic, setPic] = useState(
    initialArtisan?.pic ?? (mode !== 'edit' ? defaultPic : '')
  );
  const [internalNotes, setInternalNotes] = useState(
    initialArtisan?.internalNotes ?? ''
  );
  const [errorMsg, setErrorMsg] = useState('');

  // Tự động định vị khi Admin dán link Google Maps (debounce 400ms)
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
          'Chưa tách được tọa độ từ liên kết này. Bạn có thể bấm "Tìm theo địa chỉ đã nhập" bên dưới.'
        );
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mapsLinkInput]);

  // Cảnh báo trùng lặp thời gian thực theo tọa độ / tên khi duyệt đề xuất hoặc tạo mới
  const liveDuplicates = useMemo(() => {
    if (mode === 'edit' || existingArtisans.length === 0) return [];
    return findPotentialDuplicates(
      {
        name,
        categories,
        district,
        coordinates:
          Number.isFinite(coords.lat) && Number.isFinite(coords.lng)
            ? coords
            : undefined,
      },
      existingArtisans
    );
  }, [mode, existingArtisans, name, categories, district, coords]);

  const toggleCategory = (cat: CraftCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleDistrictChange = (nextDistrict: District) => {
    setDistrict(nextDistrict);
    if (mode === 'create' && !hasCustomCoords) {
      const preset = getLocationFallbackCoords(nextDistrict);
      setCoords({ lat: preset.lat, lng: preset.lng });
    }
  };

  const handleFindByAddress = async () => {
    if (isGeocodingAddress) return;
    setIsGeocodingAddress(true);
    setMapsResolveNote('Đang tìm vị trí theo địa chỉ đã nhập...');
    try {
      const legacy = getLegacyDistrictForUnit(district);
      const found = await geocodeAddressWithNominatim(
        addressLandmark,
        district,
        legacy
      );
      if (found) {
        setCoords(found);
        setHasCustomCoords(true);
        setMapsResolveState('success');
        setMapsResolveNote(
          'Đã đặt ghim theo địa chỉ — bạn có thể kéo ghim trên bản đồ nhỏ để tinh chỉnh.'
        );
      } else {
        setMapsResolveState('error');
        setMapsResolveNote(
          'Chưa tìm thấy địa chỉ này trên OpenStreetMap. Bạn hãy kéo ghim trực tiếp trên bản đồ nhỏ bên dưới.'
        );
      }
    } finally {
      setIsGeocodingAddress(false);
    }
  };

  const handleMainPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingMainPhoto(true);
    setPhotoFeedback('');
    try {
      const uploaded = await uploadArtisanImage(file);
      setCustomImageUrl(uploaded.url);
      setHidePortrait(false);
    } catch (err) {
      setPhotoFeedback(
        err instanceof Error ? err.message : 'Không thể xử lý ảnh vừa chọn.'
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
    setCustomImageUrl(trimmed);
    setHidePortrait(false);
    setMainPhotoLinkInput('');
    setPhotoFeedback('');
  };

  const handleGalleryFilesUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
          `Chỉ thêm ${remaining} ảnh đầu tiên (tối đa 5 ảnh phụ cho mỗi góc thợ).`
        );
      }
    } catch (err) {
      setPhotoFeedback(
        err instanceof Error ? err.message : 'Không thể tải một số ảnh phụ.'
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
    const prevMain = customImageUrl;
    setCustomImageUrl(chosen);
    setHidePortrait(false);
    setGalleryImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (prevMain && !next.includes(prevMain)) {
        next.splice(idx, 0, prevMain);
      }
      return next.slice(0, 5);
    });
  };

  const handlePriceChange = (
    idx: number,
    field: 'service' | 'priceRange',
    val: string
  ) => {
    setPrices((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { lat, lng } = coords;

    if (name.trim().length < 2) {
      setErrorMsg('Vui lòng nhập tên hoặc cách gọi cô chú.');
      return;
    }
    if (categories.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 dịch vụ.');
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setErrorMsg('Vui lòng dán link Google Maps hoặc đặt ghim vị trí trên bản đồ.');
      return;
    }
    if (addressLandmark.trim().length < 4) {
      setErrorMsg('Vui lòng nhập mốc nhận diện góc phố.');
      return;
    }

    const cleanName = name.trim();
    const firstPart = cleanName.split(/[–-]/)[0]?.trim() || cleanName;
    const primaryCat = categories[0];
    const cleanPrices = prices
      .map((p) => ({
        service: p.service.trim(),
        priceRange: p.priceRange.trim(),
      }))
      .filter((p) => p.service.length > 0 && p.priceRange.length > 0);

    const parsedProblems = problemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const finalVerifiedVn = verifiedDate.trim() || formatVietnamDate();
    const finalVerifiedIso = vnDateToIso(
      finalVerifiedVn,
      initialArtisan?.lastVerifiedDate ?? toIsoDate()
    );
    const legacyDistrict = getLegacyDistrictForUnit(district);

    const savedArtisan: Artisan = {
      id: initialArtisan?.id ?? `tho-${Date.now()}`,
      name: cleanName,
      shortTitle: `${firstPart} · ${primaryCat}`,
      categories,
      district,
      legacyDistrict,
      shopScale,
      isVerified,
      verifiedAt: isVerified ? finalVerifiedVn : undefined,
      busRoutes: busRoutes.trim() || undefined,
      communityConfirmCount: initialArtisan?.communityConfirmCount ?? 0,
      coordinates: { lat, lng },
      addressLandmark: addressLandmark.trim(),
      problems:
        parsedProblems.length > 0
          ? parsedProblems
          : categories.map((c) => c.toLowerCase()),
      hours: hours.trim() || '08:00 – 17:30',
      minPriceLabel: minPriceLabel.trim() || 'Từ 15k',
      prices:
        cleanPrices.length > 0
          ? cleanPrices
          : [
              {
                service: primaryCat,
                priceRange: minPriceLabel.trim() || '20.000đ',
              },
            ],
      story:
        story.trim() ||
        `Góc sửa chữa quen thuộc tại ${district}, làm việc tỉ mỉ và báo giá rõ ràng.`,
      status,
      verifiedDate: finalVerifiedVn,
      lastVerifiedDate: finalVerifiedIso,
      paymentMethod,
      parkingInfo,
      hasConsent,
      hidePortrait,
      isHidden: initialArtisan?.isHidden ?? false,
      isCommunitySuggested: false,
      illustrationVariant:
        initialArtisan?.illustrationVariant ??
        mapCategoryToIllustration(primaryCat),
      customImageUrl,
      galleryImages:
        galleryImages.length > 0 ? galleryImages.slice(0, 5) : undefined,
      phone: phone.trim() || undefined,
      kudos: initialArtisan?.kudos ?? {
        sturdy: 2,
        studentPrice: 1,
        fast: 1,
        friendly: 2,
      },
      praises: initialArtisan?.praises ?? [],
      revivedCount: initialArtisan?.revivedCount ?? 0,
      submittedBy: initialArtisan?.submittedBy ?? pendingSuggestion?.submittedBy,
      submittedAt: initialArtisan?.submittedAt ?? pendingSuggestion?.submittedAt,
      pic: pic.trim() || undefined,
      internalNotes: internalNotes.trim() || undefined,
    };

    onSave(savedArtisan, pendingSuggestion?.id);
  };

  const titleMap = {
    create: 'Thêm cô chú thợ mới',
    edit: 'Chỉnh sửa thông tin cô chú thợ',
    approve: 'Chỉnh sửa & Duyệt đề xuất lên bản đồ',
  };

  const legacyDistrictHint = getLegacyDistrictForUnit(district);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="artisan-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#132257]/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-white border border-[#1E1C1A]/18 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E1C1A]/14 bg-[#F5EFE6] shrink-0">
          <div>
            <h2
              id="artisan-form-title"
              className="font-editorial-display text-lg font-bold text-[#1E1C1A]"
            >
              {titleMap[mode]}
            </h2>
            <p className="text-xs text-[#5A544C]">
              {pendingSuggestion
                ? `Đề xuất bởi ${pendingSuggestion.submittedBy} lúc ${pendingSuggestion.submittedAt}`
                : 'Điền gọn theo 3 bước đánh số bên dưới để đảm bảo hồ sơ đầy đủ và chính xác.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 rounded-xl text-[#5A544C] hover:bg-white hover:text-[#1E1C1A] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body — 3 Bước trực quan trong 1 form duy nhất */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-6"
        >
          {/* Khung cảnh báo trùng lặp thời gian thực */}
          {liveDuplicates.length > 0 && (
            <div className="rounded-xl bg-[#E9A825]/15 border border-[#E9A825]/60 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8A5A00]">
                <AlertTriangle className="w-4 h-4 shrink-0 text-[#C48200]" />
                <span>
                  Nghi ngờ trùng lặp: Gần {liveDuplicates[0].artisan.name}
                  {typeof liveDuplicates[0].distanceMeters === 'number'
                    ? ` (cách ${liveDuplicates[0].distanceMeters}m)`
                    : ' (trùng tên tương tự)'}
                </span>
              </div>
              <p className="text-[11px] text-[#7A5208] leading-relaxed">
                Hồ sơ hiện có tại: {liveDuplicates[0].artisan.addressLandmark}.
                Vui lòng đối chiếu kỹ tọa độ để tránh tạo điểm trùng trên bản đồ.
              </p>
            </div>
          )}

          {/* ==========================================================
              BƯỚC 1: THÔNG TIN CƠ BẢN, DANH MỤC & QUY MÔ TIỆM
             ========================================================== */}
          <section className="rounded-2xl border border-[#1E1C1A]/14 bg-[#FAF6EF] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-dashed border-[#1E1C1A]/15">
              <span className="w-6 h-6 rounded-full bg-[#19338A] text-[#F5EFE6] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#1E1C1A]">
                  Bước 1: Thông tin cơ bản, Danh mục &amp; Quy mô tiệm
                </h3>
                <p className="text-[11px] text-[#5A544C]">
                  Nhập tên dễ gọi, chọn đúng nhóm nghề (có cả Sửa xe) và phân loại vỉa hè hay tiệm lớn.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Tên &amp; Nghề hiển thị <span className="text-[#AD2E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Chú Ba – Sửa Giày Dép & Balo hoặc Chú Hùng – Sửa Xe Máy"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                />
              </div>

              <div className="md:col-span-2">
                <span className="block text-xs font-semibold text-[#1E1C1A] mb-1.5">
                  Danh mục dịch vụ <span className="text-[#AD2E24]">*</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {CRAFT_CATEGORIES.map((cat) => {
                    const active = categories.includes(cat);
                    const isVehicle = cat === 'Sửa xe';
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                          active
                            ? isVehicle
                              ? 'bg-[#C2410C] border-[#C2410C] text-white'
                              : 'bg-[#19338A] border-[#19338A] text-white'
                            : 'bg-white border-[#1E1C1A]/18 text-[#5A544C] hover:border-[#19338A]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#1E1C1A] mb-1.5">
                  Quy mô góc thợ
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShopScale('via-he')}
                    aria-pressed={shopScale === 'via-he'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      shopScale === 'via-he'
                        ? 'bg-[#19338A] text-white border-[#19338A]'
                        : 'bg-white text-[#5A544C] border-[#1E1C1A]/18'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Góc vỉa hè</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopScale('tiem-lon')}
                    aria-pressed={shopScale === 'tiem-lon'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      shopScale === 'tiem-lon'
                        ? 'bg-[#19338A] text-white border-[#19338A]'
                        : 'bg-white text-[#5A544C] border-[#1E1C1A]/18'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Tiệm lớn / Xưởng</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#5A544C] mt-1">
                  Giúp sinh viên lọc nhanh giữa góc sửa nhỏ ven đường và tiệm có mặt bằng.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Trạng thái hoạt động
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ArtisanStatus)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                >
                  <option value="working">Đang làm việc</option>
                  <option value="off_today">Hôm nay nghỉ</option>
                  <option value="relocated">Đã chuyển chỗ / Sai thông tin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Khung giờ hoạt động
                </label>
                <input
                  type="text"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Nhãn giá từ
                </label>
                <input
                  type="text"
                  value={minPriceLabel}
                  onChange={(e) => setMinPriceLabel(e.target.value)}
                  placeholder="Từ 15k"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Số điện thoại liên hệ (không bắt buộc)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#AD2E24] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="VD: 0909 123 456 (để trống nếu cô chú không dùng điện thoại)"
                    className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm tabular-nums focus:outline-none focus:border-[#19338A]"
                  />
                </div>
                <p className="text-[11px] text-[#5A544C] mt-1">
                  Sẽ hiển thị nút Gọi ngay 1 chạm trên hồ sơ tiệm (/tho/:id) và thẻ bản đồ.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Hình thức thanh toán
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                >
                  <option value="Chỉ tiền mặt">Chỉ tiền mặt</option>
                  <option value="Có chuyển khoản">Có chuyển khoản</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Chỗ đậu xe
                </label>
                <select
                  value={parkingInfo}
                  onChange={(e) => setParkingInfo(e.target.value as ParkingInfo)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                >
                  <option value="Dễ đậu xe">Dễ đậu xe</option>
                  <option value="Gửi xe gần đó">Gửi xe gần đó</option>
                </select>
              </div>
            </div>
          </section>

          {/* ==========================================================
              BƯỚC 2: VỊ TRÍ, TỌA ĐỘ, XE BUÝT & XÁC THỰC THỰC ĐỊA
             ========================================================== */}
          <section className="rounded-2xl border border-[#1E1C1A]/14 bg-[#FAF6EF] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-dashed border-[#1E1C1A]/15">
              <span className="w-6 h-6 rounded-full bg-[#EA652B] text-[#F5EFE6] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#1E1C1A]">
                  Bước 2: Vị trí Phường/Xã, Tọa độ, Xe buýt &amp; Xác thực thực địa
                </h3>
                <p className="text-[11px] text-[#5A544C]">
                  Hệ thống tự ánh xạ Quận cũ từ Phường/Xã mới; dán tọa độ Google Maps để ghim đứng chính xác.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Phường / Xã / Đặc khu
                </label>
                <LocationSelector
                  mode="input"
                  onlyActive={false}
                  variant="form"
                  value={district}
                  onChange={(val) => handleDistrictChange(val)}
                />
                {legacyDistrictHint && (
                  <p className="text-[11px] text-[#19338A] font-medium mt-1">
                    Tự động gắn khu vực Quận cũ: {legacyDistrictHint}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Tuyến xe buýt gần nhất (gợi ý cho sinh viên)
                </label>
                <div className="relative">
                  <Bus className="w-4 h-4 text-[#19338A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={busRoutes}
                    onChange={(e) => setBusRoutes(e.target.value)}
                    placeholder="VD: Tuyến 08, 14, 19 (trạm Hàng Xanh)"
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                  />
                </div>
                <p className="text-[11px] text-[#5A544C] mt-1">
                  Để trống hệ thống sẽ tự gợi ý các tuyến buýt phổ biến theo Quận.
                </p>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Mốc nhận diện góc phố <span className="text-[#AD2E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressLandmark}
                  onChange={(e) => setAddressLandmark(e.target.value)}
                  placeholder="VD: Vỉa hè trước số 124 Nguyễn Gia Trí, cạnh tiệm tạp hóa"
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
                />
              </div>

              {/* Ô dán Link Google Maps tự định vị + Bản đồ xem trước kéo ghim */}
              <div className="md:col-span-2 rounded-xl border border-[#1E1C1A]/16 bg-[#F5EFE6]/80 p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="admin-gmaps-link"
                    className="text-xs font-bold text-[#1E1C1A] inline-flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#EA652B]" />
                    <span>Link Google Maps của tiệm</span>
                  </label>

                  {mapsResolveState === 'resolving' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#19338A]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lấy vị trí từ Google Maps...</span>
                    </span>
                  )}
                  {mapsResolveState === 'success' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3C5641] bg-[#4F6B54]/14 border border-[#4F6B54]/30 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>✓ Đã tự định vị thành công</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-[#5A544C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-gmaps-link"
                      type="text"
                      value={mapsLinkInput}
                      onChange={(e) => setMapsLinkInput(e.target.value)}
                      placeholder="Dán link Google Maps (link dài hoặc link chia sẻ maps.app.goo.gl)..."
                      className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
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
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#19338A]/35 bg-white hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] disabled:opacity-60 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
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
                  <div className="rounded-lg bg-[#EA652B]/10 border border-[#EA652B]/35 px-3 py-2 text-[11px] text-[#8F3710] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="leading-relaxed">{mapsResolveNote}</span>
                    <button
                      type="button"
                      disabled={isGeocodingAddress}
                      onClick={() => void handleFindByAddress()}
                      className="text-[#19338A] font-bold underline underline-offset-2 whitespace-nowrap self-start sm:self-center"
                    >
                      Tìm theo địa chỉ đã nhập
                    </button>
                  </div>
                )}

                {mapsResolveState === 'success' && mapsResolveNote && (
                  <p className="text-[11px] text-[#3C5641] font-medium">
                    {mapsResolveNote}
                  </p>
                )}

                {mode === 'edit' && !mapsLinkInput && (
                  <p className="text-[11px] text-[#5A544C]">
                    Đang hiển thị vị trí hiện tại của tiệm. Nếu không dán link mới hoặc kéo ghim, tọa độ cũ sẽ được giữ nguyên.
                  </p>
                )}

                <AdminLocationPreviewMap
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

              {/* Công tắc Đã xác thực thực địa */}
              <div className="md:col-span-2 rounded-xl bg-[#4F6B54]/10 border border-[#4F6B54]/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="flex items-start gap-2.5 text-xs text-[#1E1C1A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#3C5641]"
                  />
                  <span>
                    <span className="font-bold text-[#3C5641] inline-flex items-center gap-1">
                      <BadgeCheck className="w-4 h-4" />
                      Đã xác thực thực địa (hiện dấu tích xanh trên thẻ &amp; ghim bản đồ)
                    </span>
                    <span className="block text-[11px] text-[#5A544C] mt-0.5">
                      Bật khi Team WHO hoặc CTV đã trực tiếp đến kiểm tra vị trí và xin phép cô chú.
                    </span>
                  </span>
                </label>

                <div className="w-full sm:w-40 shrink-0">
                  <label className="block text-[10.5px] font-semibold text-[#3C5641] mb-1">
                    Ngày xác thực
                  </label>
                  <input
                    type="text"
                    value={verifiedDate}
                    onChange={(e) => setVerifiedDate(e.target.value)}
                    placeholder="25/11/2026"
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-[#4F6B54]/30 bg-white font-mono text-xs tabular-nums focus:outline-none focus:border-[#3C5641]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ==========================================================
              BƯỚC 3: ẢNH THẬT CÔ CHÚ, BẢNG GIÁ & CÂU CHUYỆN NGHỀ
             ========================================================== */}
          <section className="rounded-2xl border border-[#1E1C1A]/14 bg-[#FAF6EF] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-dashed border-[#1E1C1A]/15">
              <span className="w-6 h-6 rounded-full bg-[#3C5641] text-[#F5EFE6] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#1E1C1A]">
                  Bước 3: Ảnh thật góc nghề, Bảng giá &amp; Câu chuyện
                </h3>
                <p className="text-[11px] text-[#5A544C]">
                  Ảnh thật vừa tải lên sẽ hiển thị tràn khung trên thẻ thợ và trang chi tiết (trừ khi bật Ẩn chân dung).
                </p>
              </div>
            </div>

            {/* 2 KHU VỰC HÌNH ẢNH: 1 ẢNH CHÂN DUNG CHÍNH + TỐI ĐA 5 ẢNH GÓC TIỆM / KHOẢNH KHẮC */}
            <div className="space-y-4">
              {/* Khu vực 1: Ảnh chân dung cô chú (Ảnh đại diện chính — 1 ảnh) */}
              <div className="rounded-xl border border-[#1E1C1A]/16 bg-[#F5EFE6]/75 p-3.5 space-y-3">
                <div>
                  <span className="block text-xs font-bold text-[#1E1C1A]">
                    1. Ảnh chân dung cô chú (Ảnh đại diện chính — 1 ảnh)
                  </span>
                  <p className="text-[11px] text-[#5A544C] mt-0.5">
                    Hiển thị trên thẻ Trang chủ, Bản đồ và đầu trang Hồ sơ. Ảnh tải từ máy sẽ tự động nén nhẹ.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {customImageUrl && (
                    <div className="relative w-32 h-24 rounded-xl overflow-hidden border border-[#1E1C1A]/20 bg-[#EAE1D3] shrink-0">
                      <img
                        src={customImageUrl}
                        alt="Xem trước ảnh chân dung cô chú"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setCustomImageUrl(undefined)}
                        aria-label="Xóa ảnh đại diện chính"
                        className="absolute top-1 right-1 w-6 h-6 rounded-lg bg-[#1E1C1A]/85 hover:bg-[#AD2E24] text-white flex items-center justify-center transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-dashed border-[#1E1C1A]/30 bg-white hover:border-[#EA652B] text-xs font-semibold text-[#1E1C1A] inline-flex items-center gap-2 cursor-pointer">
                        {isUploadingMainPhoto ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#EA652B]" />
                        ) : (
                          <Camera className="w-4 h-4 text-[#EA652B]" />
                        )}
                        <span>
                          {isUploadingMainPhoto
                            ? 'Đang nén & tải ảnh...'
                            : customImageUrl
                              ? 'Đổi ảnh từ máy'
                              : 'Chọn ảnh từ máy'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingMainPhoto}
                          onChange={(e) => void handleMainPhotoUpload(e)}
                          className="sr-only"
                        />
                      </label>
                    </div>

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
                        className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-white text-xs focus:outline-none focus:border-[#19338A]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyMainPhotoLink}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        Dùng link
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Khu vực 2: Ảnh góc tiệm & khoảnh khắc dễ thương (Tối đa 5 ảnh — Không bắt buộc) */}
              <div className="rounded-xl border border-[#1E1C1A]/16 bg-[#F5EFE6]/75 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-bold text-[#1E1C1A]">
                      2. Ảnh góc tiệm &amp; khoảnh khắc dễ thương (Tối đa 5 ảnh — Không bắt buộc)
                    </span>
                    <p className="text-[11px] text-[#5A544C] mt-0.5">
                      Chọn nhiều ảnh cùng lúc hoặc dán link từng tấm để tạo album phóng sự trên trang hồ sơ.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#19338A] tabular-nums shrink-0">
                    {galleryImages.length} / 5
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <label
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border border-dashed text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      galleryImages.length >= 5 || isUploadingGallery
                        ? 'border-[#1E1C1A]/18 bg-[#EAE1D3]/60 text-[#5A544C] cursor-not-allowed'
                        : 'border-[#19338A]/40 bg-white hover:border-[#EA652B] text-[#19338A] cursor-pointer'
                    }`}
                  >
                    {isUploadingGallery ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA652B]" />
                    ) : (
                      <Images className="w-4 h-4 text-[#EA652B]" />
                    )}
                    <span>
                      {isUploadingGallery
                        ? 'Đang nén & tải...'
                        : 'Chọn nhiều ảnh'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={galleryImages.length >= 5 || isUploadingGallery}
                      onChange={(e) => void handleGalleryFilesUpload(e)}
                      className="sr-only"
                    />
                  </label>

                  <div className="flex-1 flex items-center gap-2">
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
                      placeholder="Hoặc dán link ảnh góc tiệm (https://...)"
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-white disabled:bg-[#EAE1D3]/50 text-xs focus:outline-none focus:border-[#19338A]"
                    />
                    <button
                      type="button"
                      disabled={galleryImages.length >= 5}
                      onClick={handleAddGalleryLink}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#19338A]/35 bg-white hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] disabled:opacity-50 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      Thêm ảnh
                    </button>
                  </div>
                </div>

                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                    {galleryImages.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl.slice(0, 48)}-${idx}`}
                        className="group relative border border-[#1E1C1A]/18 bg-white p-1 rounded-lg flex flex-col gap-1"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded bg-[#EAE1D3]">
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
                            className="absolute top-1 right-1 w-5 h-5 rounded bg-[#1E1C1A]/85 hover:bg-[#AD2E24] text-white flex items-center justify-center transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePromoteGalleryToMain(idx)}
                          className="w-full py-1 px-1 rounded bg-[#F5EFE6] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-[10px] font-semibold inline-flex items-center justify-center gap-0.5 transition-colors whitespace-nowrap"
                          title="Đổi ảnh này làm ảnh chân dung chính"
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                Danh sách vấn đề nhận sửa (cách nhau bằng dấu phẩy)
              </label>
              <input
                type="text"
                value={problemsText}
                onChange={(e) => setProblemsText(e.target.value)}
                placeholder="bung đế giày, vá vỏ xe, thay dây kéo balo"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm focus:outline-none focus:border-[#19338A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                Câu chuyện góc nghề &amp; tay nghề
              </label>
              <textarea
                rows={3}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Ghi vài dòng ấm áp về cô chú để hiển thị trong bài phóng sự /tho/:id..."
                className="w-full px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm resize-none focus:outline-none focus:border-[#19338A]"
              />
            </div>

            {/* Bảng giá tham khảo */}
            <div className="space-y-2 pt-2 border-t border-dashed border-[#1E1C1A]/15">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E1C1A]">
                  Bảng giá tham khảo
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPrices((prev) => [...prev, { service: '', priceRange: '' }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#19338A] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm dòng giá</span>
                </button>
              </div>
              <div className="space-y-2">
                {prices.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.service}
                      onChange={(e) =>
                        handlePriceChange(idx, 'service', e.target.value)
                      }
                      placeholder="Tên dịch vụ (VD: Vá vỏ xe máy / Dán keo đế giày)"
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-white text-xs focus:outline-none focus:border-[#19338A]"
                    />
                    <input
                      type="text"
                      value={row.priceRange}
                      onChange={(e) =>
                        handlePriceChange(idx, 'priceRange', e.target.value)
                      }
                      placeholder="20.000đ"
                      className="w-36 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-white font-mono text-xs tabular-nums focus:outline-none focus:border-[#19338A]"
                    />
                    {prices.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPrices((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Xóa dòng giá"
                        className="w-9 h-9 rounded-xl text-[#AD2E24] hover:bg-[#AD2E24]/10 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 2 Checkbox cam kết đồng thuận & ẩn chân dung */}
            <div className="rounded-xl bg-[#19338A]/8 border border-[#19338A]/20 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#19338A]">
                <CheckSquare className="w-4 h-4" />
                <span>Cam kết tôn trọng quyền riêng tư của cô chú</span>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#1E1C1A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasConsent}
                  onChange={(e) => setHasConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#19338A]"
                />
                <span className="font-medium">
                  Đã xin phép &amp; có sự đồng thuận của cô chú trước khi đưa lên bản đồ
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#1E1C1A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hidePortrait}
                  onChange={(e) => setHidePortrait(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#19338A]"
                />
                <span className="font-medium">
                  Ẩn chân dung (nếu tích ô này, web sẽ chỉ hiện hình minh họa thay cho ảnh thật)
                </span>
              </label>
            </div>

            {/* Ghi chú nội bộ & PIC */}
            <div className="rounded-xl bg-white border border-[#1E1C1A]/14 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1E1C1A] inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#EA652B]" />
                  <span>Thông tin nội bộ vận hành (PIC &amp; Ghi chú)</span>
                </span>
                <span className="text-[10.5px] font-semibold text-[#5A544C] inline-flex items-center gap-1 bg-[#F5EFE6] border border-[#1E1C1A]/14 px-2 py-0.5 rounded-full">
                  <EyeOff className="w-3 h-3" />
                  Chỉ hiện trong Admin
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#5A544C] mb-1">
                    Người phụ trách thực địa (PIC)
                  </label>
                  <input
                    type="text"
                    value={pic}
                    onChange={(e) => setPic(e.target.value)}
                    placeholder="VD: Gia Minh, Diễm Quỳnh..."
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-[#FAF6EF] text-xs focus:bg-white focus:outline-none focus:border-[#19338A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#5A544C] mb-1">
                    Ghi chú nội bộ
                  </label>
                  <input
                    type="text"
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="VD: Đã tặng bảng QR ép nhựa..."
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E1C1A]/18 bg-[#FAF6EF] text-xs focus:bg-white focus:outline-none focus:border-[#19338A]"
                  />
                </div>
              </div>
            </div>
          </section>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#AD2E24]/10 border border-[#AD2E24]/30 px-3.5 py-2.5 text-xs font-semibold text-[#AD2E24]"
            >
              {errorMsg}
            </div>
          )}

          {/* Footer actions */}
          <div className="pt-2 border-t border-[#1E1C1A]/14 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-full border border-[#1E1C1A]/20 bg-white text-sm font-semibold text-[#5A544C] hover:bg-[#F5EFE6]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-sm font-bold shadow-xs"
            >
              {mode === 'approve'
                ? 'Duyệt & đưa lên bản đồ'
                : mode === 'edit'
                  ? 'Lưu thay đổi'
                  : 'Thêm lên bản đồ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
