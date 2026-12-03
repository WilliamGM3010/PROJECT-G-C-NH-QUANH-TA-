import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Bus,
  Camera,
  CheckSquare,
  EyeOff,
  Phone,
  Plus,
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
import { formatVietnamDate, toIsoDate } from '../utils/storage';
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
  const [latStr, setLatStr] = useState(String(defaultCoords.lat));
  const [lngStr, setLngStr] = useState(String(defaultCoords.lng));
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

  // Cảnh báo trùng lặp thời gian thực theo tọa độ / tên khi duyệt đề xuất hoặc tạo mới
  const liveDuplicates = useMemo(() => {
    if (mode === 'edit' || existingArtisans.length === 0) return [];
    const lat = Number.parseFloat(latStr);
    const lng = Number.parseFloat(lngStr);
    return findPotentialDuplicates(
      {
        name,
        categories,
        district,
        coordinates:
          Number.isFinite(lat) && Number.isFinite(lng)
            ? { lat, lng }
            : undefined,
      },
      existingArtisans
    );
  }, [mode, existingArtisans, name, categories, district, latStr, lngStr]);

  const toggleCategory = (cat: CraftCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleDistrictChange = (nextDistrict: District) => {
    setDistrict(nextDistrict);
    if (mode === 'create') {
      const preset = getLocationFallbackCoords(nextDistrict);
      setLatStr(String(preset.lat));
      setLngStr(String(preset.lng));
    }
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
        // Tự động hiển thị ảnh thật vừa tải làm ảnh bìa (Admin vẫn có thể tích Ẩn chân dung nếu cần)
        setHidePortrait(false);
      }
    };
    reader.readAsDataURL(file);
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
    const lat = Number.parseFloat(latStr);
    const lng = Number.parseFloat(lngStr);

    if (name.trim().length < 2) {
      setErrorMsg('Vui lòng nhập tên hoặc cách gọi cô chú.');
      return;
    }
    if (categories.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 dịch vụ.');
      return;
    }
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      setErrorMsg('Tọa độ Lat / Lng chưa hợp lệ (VD: 10.7852 và 106.7012).');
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

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Vĩ độ (Lat) <span className="text-[#AD2E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-[#19338A]"
                />
                <p className="text-[11px] text-[#5A544C] mt-1">
                  Mẹo: Click chuột phải lên điểm trên Google Maps để sao chép cặp số Lat, Lng.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1C1A] mb-1">
                  Kinh độ (Lng) <span className="text-[#AD2E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#1E1C1A]/18 bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-[#19338A]"
                />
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

            {/* Ảnh thật cô chú / góc nghề */}
            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#1E1C1A]">
                Ảnh thật góc làm việc / cô chú thợ
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {customImageUrl && (
                  <div className="relative w-32 h-22 rounded-xl overflow-hidden border border-[#1E1C1A]/20">
                    <img
                      src={customImageUrl}
                      alt="Xem trước ảnh góc nghề"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCustomImageUrl(undefined)}
                      aria-label="Xóa ảnh"
                      className="absolute top-1 right-1 w-6 h-6 rounded-lg bg-[#1E1C1A]/85 text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-dashed border-[#1E1C1A]/30 bg-white hover:border-[#EA652B] text-xs font-semibold text-[#1E1C1A] inline-flex items-center gap-2 cursor-pointer">
                  <Camera className="w-4 h-4 text-[#EA652B]" />
                  <span>{customImageUrl ? 'Đổi ảnh khác' : 'Tải ảnh thật lên'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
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
