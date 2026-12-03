import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Building2,
  Bus,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  MapPin,
  Phone,
  PlusCircle,
  ShieldCheck,
  Sparkles,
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
import { formatVietnamTimestamp } from '../utils/storage';
import { LocationSelector } from './LocationSelector';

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
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuggestion, setSubmittedSuggestion] =
    useState<PendingSuggestion | null>(null);

  const toggleCategory = (cat: CraftCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    if (errorMsg) setErrorMsg('');
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!currentUser) {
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
    const defaultStory = isOwnerMode
      ? `[Đăng ký trực tiếp từ chính chủ/người thân] Góc nghề tại ${district}.`
      : `Địa điểm được cộng đồng Góc Thợ Quanh Ta giới thiệu tại ${district}.`;

    const newSuggestion: PendingSuggestion = {
      id: `pending-${Date.now()}`,
      name: formattedName,
      categories: selectedCategories,
      district,
      legacyDistrict: getLegacyDistrictForUnit(district),
      shopScale,
      busRoutes: busRoutes.trim() || undefined,
      coordinates: {
        lat: Number(
          (baseCoords.lat + (Math.random() - 0.5) * 0.002).toFixed(5)
        ),
        lng: Number(
          (baseCoords.lng + (Math.random() - 0.5) * 0.002).toFixed(5)
        ),
      },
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
      setProblemsText('');
      setBusRoutes('');
      setShopScale('via-he');
      setStory(
        isOwnerMode ? '[Đăng ký trực tiếp từ chính chủ/người thân] ' : ''
      );
      setPhotoPreview(undefined);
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
                      onChange={(val) => setDistrict(val)}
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

                <div className="space-y-2">
                  <span className="block text-sm font-bold text-[#1E1C1A]">
                    Ảnh góc đồ nghề (không bắt buộc)
                  </span>

                  {photoPreview ? (
                    <div className="relative overflow-hidden border border-[#1E1C1A]/18 aspect-[16/9] bg-[#F5EFE6]">
                      <img
                        src={photoPreview}
                        alt="Ảnh xem trước góc làm việc"
                        className="w-full h-full object-cover editorial-film-photo"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoPreview(undefined)}
                        aria-label="Xóa ảnh đã chọn"
                        className="absolute top-2.5 right-2.5 w-9 h-9 bg-[#1E1C1A]/85 hover:bg-[#1E1C1A] text-white flex items-center justify-center transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-[#1E1C1A]/30 bg-[#F5EFE6] hover:border-[#19338A] px-4 py-4 cursor-pointer transition-colors">
                      <span className="w-10 h-10 rounded-full bg-[#FAF6EF] border border-[#1E1C1A]/18 flex items-center justify-center text-[#EA652B]">
                        <Camera className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-semibold text-[#1E1C1A]">
                        Chọn ảnh từ thiết bị
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="sr-only"
                      />
                    </label>
                  )}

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
