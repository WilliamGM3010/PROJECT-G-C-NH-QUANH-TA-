import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  Info,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  PlusCircle,
  RefreshCw,
  Search,
  Store,
  Tag,
  WifiOff,
  X,
} from 'lucide-react';
import {
  artisanMatchesLegacyDistrict,
  getUnitsForLegacyDistrict,
} from '../data/hcmcDistrictMapping';
import { GTQT_COVER_SRC } from '../data/team';
import type {
  AppTab,
  Article,
  Artisan,
  District,
  GpsPermissionStatus,
  UserLocation,
} from '../types/artisan';
import { formatCompactDistance } from '../utils/geo';
import { sanitizeImageSrc } from '../utils/richText';
import {
  artisanMatchesCraftGroup,
  searchArtisansWithFallback,
  type CraftGroupId,
} from '../utils/searchArtisans';
import { ArtisanIllustration } from './ArtisanIllustration';
import {
  CraftToolLineIcon,
  EditorialEmptyState,
  EditorialSkeletonGrid,
  HandDrawnUnderline,
} from './editorial/CraftDecor';
import {
  EditorialLink,
  RedThreadDivider,
  RevealText,
  RevealUp,
} from './editorial/MotionPrimitives';
import { HomeMiniMap } from './HomeMiniMap';
import {
  LegacyDistrictSelector,
  LocationSelector,
} from './LocationSelector';
import { PriceComparisonModal } from './PriceComparisonModal';

interface ServiceCategoryItem {
  id: string;
  groupId: CraftGroupId;
  label: string;
  description: string;
  accentHex?: string;
}

const SERVICE_CATEGORY_ITEMS: ServiceCategoryItem[] = [
  {
    id: 'shoes',
    groupId: 'shoes',
    label: 'Sửa giày dép',
    description: 'Dán đế, khâu viền sneaker, đánh xi & dưỡng da',
  },
  {
    id: 'tailor',
    groupId: 'tailor',
    label: 'May vá quần áo',
    description: 'Lên lai jeans, bóp eo, thay dây kéo, mạng đồ len',
  },
  {
    id: 'lock',
    groupId: 'lock',
    label: 'Sửa khóa',
    description: 'Đánh chìa phòng trọ, cắt chìa xe máy, mở khóa kẹt',
  },
  {
    id: 'watch',
    groupId: 'watch',
    label: 'Sửa đồng hồ',
    description: 'Thay pin Nhật, cắt mắt dây, lau dầu & chống ẩm',
  },
  {
    id: 'bag',
    groupId: 'bag',
    label: 'Sửa balo & túi',
    description: 'Thay đầu kéo, may gia cố quai đeo, thay bánh vali',
  },
  {
    id: 'vehicle',
    groupId: 'vehicle',
    label: 'Sửa xe máy & Xe đạp',
    description: 'Vá vỏ, thay nhớt, sửa phanh, cứu hộ xe gần nhà',
    accentHex: '#C2410C',
  },
  {
    id: 'other',
    groupId: 'other',
    label: 'Đồ điện & Khác',
    description: 'Sửa quạt, nồi cơm, mài dao kéo & đồ gia dụng',
  },
];

interface HomeDiscoveryViewProps {
  artisans: Artisan[];
  articles: Article[];
  revivedCount: number;
  isLoading: boolean;
  dbError: string | null;
  gpsStatus: GpsPermissionStatus;
  userLocation: UserLocation | null;
  selectedDistrict: District | 'Tất cả khu vực';
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSelectedDistrictChange: (district: District | 'Tất cả khu vực') => void;
  onRequestGps: () => void;
  onRetryLoad: () => void;
  onOpenArtisanProfile: (artisan: Artisan) => void;
  onSelectArtisanOnMap: (artisan: Artisan) => void;
  onOpenFullMap: () => void;
  onOpenArticle: (articleId: string) => void;
  onNavigateTab: (tab: AppTab) => void;
}

export function HomeDiscoveryView({
  artisans,
  articles,
  revivedCount,
  isLoading,
  dbError,
  gpsStatus,
  userLocation,
  selectedDistrict,
  searchQuery,
  onSearchQueryChange,
  onSelectedDistrictChange,
  onRequestGps,
  onRetryLoad,
  onOpenArtisanProfile,
  onSelectArtisanOnMap,
  onOpenFullMap,
  onOpenArticle,
  onNavigateTab,
}: HomeDiscoveryViewProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedLegacyDistrict, setSelectedLegacyDistrict] = useState<string>('Tất cả');
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [showAllDirectory, setShowAllDirectory] = useState(false);
  const [priceCompareOpen, setPriceCompareOpen] = useState(false);

  const directorySectionRef = useRef<HTMLElement | null>(null);
  const categorySectionRef = useRef<HTMLElement | null>(null);
  const searchSectionRef = useRef<HTMLDivElement | null>(null);

  // Debounce 200ms cho tìm kiếm mượt mà
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Lắng nghe sự kiện từ Chế độ Thuyết trình Demo (tự điền từ khóa mẫu & cuộn tới thanh tìm kiếm)
  useEffect(() => {
    const handleDemoAction = (event: Event) => {
      const customEvent = event as CustomEvent<{
        type?: string;
        query?: string;
        scrollToSearch?: boolean;
      }>;
      const detail = customEvent.detail;
      if (detail?.type === 'fill-search' && typeof detail.query === 'string') {
        onSearchQueryChange(detail.query);
        setDebouncedQuery(detail.query);
        if (detail.scrollToSearch !== false) {
          window.requestAnimationFrame(() => {
            searchSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          });
        }
      } else if (detail?.type === 'clear-search') {
        onSearchQueryChange('');
        setDebouncedQuery('');
      }
    };

    window.addEventListener('gtqt:demo-action', handleDemoAction);
    return () => {
      window.removeEventListener('gtqt:demo-action', handleDemoAction);
    };
  }, [onSearchQueryChange]);

  const allowedUnitsForSelector = useMemo(
    () =>
      selectedLegacyDistrict === 'Tất cả'
        ? undefined
        : getUnitsForLegacyDistrict(selectedLegacyDistrict),
    [selectedLegacyDistrict]
  );

  // Lọc cơ sở theo Quận/Huyện + Phường/Xã + Nhóm ngành nghề
  const preFilteredArtisans = useMemo(() => {
    return artisans.filter((artisan) => {
      if (
        selectedLegacyDistrict !== 'Tất cả' &&
        !artisanMatchesLegacyDistrict(artisan, selectedLegacyDistrict)
      ) {
        return false;
      }
      if (
        selectedDistrict !== 'Tất cả khu vực' &&
        artisan.district !== selectedDistrict
      ) {
        return false;
      }
      if (selectedServiceId) {
        const meta = SERVICE_CATEGORY_ITEMS.find((i) => i.id === selectedServiceId);
        if (meta && !artisanMatchesCraftGroup(artisan, meta.groupId)) {
          return false;
        }
      }
      return true;
    });
  }, [artisans, selectedLegacyDistrict, selectedDistrict, selectedServiceId]);

  // Tìm kiếm song ngữ thông minh có fallback (tránh 0 kết quả vì thừa từ khóa)
  const searchResponse = useMemo(() => {
    return searchArtisansWithFallback(preFilteredArtisans, debouncedQuery, {
      userCoords: userLocation?.coords ?? null,
      sortByNearest: true,
      preferWorkingWhenNoQuery: true,
    });
  }, [preFilteredArtisans, debouncedQuery, userLocation]);

  const rankedResults = searchResponse.results;
  const fallbackNotice = searchResponse.fallbackNotice;

  const displayedResults = showAllDirectory
    ? rankedResults
    : rankedResults.slice(0, 6);

  const coveredAreasCount = useMemo(() => {
    const set = new Set<string>();
    for (const a of artisans) {
      if (a.district) set.add(a.district);
    }
    return set.size;
  }, [artisans]);

  const publishedArticles = useMemo(
    () => articles.filter((a) => a.status === 'published').slice(0, 3),
    [articles]
  );

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    selectedServiceId !== null ||
    selectedLegacyDistrict !== 'Tất cả' ||
    selectedDistrict !== 'Tất cả khu vực';

  const handleResetFilters = () => {
    onSearchQueryChange('');
    setSelectedServiceId(null);
    setSelectedLegacyDistrict('Tất cả');
    onSelectedDistrictChange('Tất cả khu vực');
  };

  const handleLegacyDistrictChange = (nextLegacy: string) => {
    setSelectedLegacyDistrict(nextLegacy);
    if (selectedDistrict !== 'Tất cả khu vực' && nextLegacy !== 'Tất cả') {
      const units = getUnitsForLegacyDistrict(nextLegacy);
      if (!units.includes(selectedDistrict)) {
        onSelectedDistrictChange('Tất cả khu vực');
      }
    }
  };

  const scrollToDirectory = () => {
    directorySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedQuery(searchQuery);
    scrollToDirectory();
  };

  return (
    <div className="w-full bg-[#F5EFE6] text-[#1E1C1A] pb-16">
      {/* =====================================================================
          1. BANNER GIF TRÀN NGANG NGUYÊN BẢN + HIỆU ỨNG BLUR SƯƠNG 3 LỚP HÒA NỀN
      ===================================================================== */}
      <section
        aria-label="Banner minh họa Góc Thợ Quanh Ta"
        className="relative w-full overflow-hidden bg-[#F5EFE6]"
      >
        <img
          src={GTQT_COVER_SRC}
          alt="Góc Thợ Quanh Ta — Tranh minh họa những góc nghề thủ công Sài Gòn"
          className="w-full h-auto block select-none"
          style={{
            maskImage:
              'linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.65) 86%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 0%, black 76%, rgba(0,0,0,0.65) 86%, transparent 100%)',
          }}
        />

        {/* Lớp 2: Blur sương nhẹ vuốt dần từ đáy lên */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[26%] min-h-[72px] backdrop-blur-[5px] pointer-events-none"
          style={{
            maskImage:
              'linear-gradient(to top, black 0%, black 35%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to top, black 0%, black 35%, transparent 100%)',
          }}
        />

        {/* Lớp 3: Gradient nhiều điểm dừng khóa màu tuyệt đối vào nền giấy kem #F5EFE6 */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[30%] min-h-[84px] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(245,239,230,0) 0%, rgba(245,239,230,0.35) 45%, rgba(245,239,230,0.82) 78%, #F5EFE6 100%)',
          }}
        />
      </section>

      {/* =====================================================================
          1B. TIÊU ĐỀ EDITORIAL & THANH TÌM KIẾM NHANH (2 CỘT THOÁNG MẮT)
      ===================================================================== */}
      <section className="relative z-10 -mt-4 sm:-mt-6 max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          {/* Cột trái (6/12): Nhãn editorial + Tiêu đề lớn Playfair Display Terracotta Red + Mô tả */}
          <div className="lg:col-span-6 space-y-4">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans font-semibold text-[10.5px] sm:text-[11px] uppercase tracking-[0.1em] text-[#5E5A54] leading-relaxed">
              <span className="whitespace-nowrap">SAIGON EDITORIAL</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#AD2E24] font-bold whitespace-nowrap">
                SMALL CORNERS,
              </span>
              <span className="text-[#AD2E24] font-bold whitespace-nowrap">
                TIMELESS STORIES
              </span>
            </p>

            <h1 className="font-editorial-display text-[2.35rem] sm:text-[3.1rem] lg:text-[3.45rem] font-normal text-[#AD2E24] leading-[1.24] tracking-[-0.02em] text-balance">
              <RevealText delayMs={40}>
                Góc Nhỏ <span className="whitespace-nowrap">Sài Gòn</span>,
              </RevealText>
              <RevealText delayMs={130} className="italic">
                Chuyện Nghề Bền Lâu.
              </RevealText>
            </h1>

            <p className="font-serif-editorial text-sm sm:text-[15.5px] text-[#5E5A54] leading-relaxed max-w-lg">
              Bản đồ số &amp; lưu trữ cộng đồng đưa bạn tìm lại những đôi bàn tay
              sửa giày, may vá, cắt khóa, sửa đồng hồ, balo và sửa xe tận tâm ở
              từng góc phố quen thuộc.
            </p>
          </div>

          {/* Cột phải (6/12): Cụm tìm kiếm song ngữ + Lọc Quận/168 Phường/Xã + Links + GPS */}
          <div ref={searchSectionRef} className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSearchSubmit}
              className="border border-[#1E1C1A]/24 bg-white/95 p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2 border-b border-[#1E1C1A]/14 pb-2">
                <Search className="w-4 h-4 text-[#AD2E24] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="VD: sửa xe Bình Thạnh, bung đế giày, lên lai quần..."
                  aria-label="Tìm dịch vụ sửa chữa hoặc tên đường, khu vực"
                  className="w-full bg-transparent text-sm text-[#1E1C1A] placeholder:text-[#5E5A54]/70 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="p-1 text-[#5E5A54] hover:text-[#1E1C1A]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Bộ lọc Quận/Huyện quen thuộc (chỉ hiển thị quận đang có góc thợ) */}
                <LegacyDistrictSelector
                  onlyActive={true}
                  variant="inline"
                  value={selectedLegacyDistrict}
                  onChange={handleLegacyDistrictChange}
                  artisans={artisans}
                  placeholder="Tất cả khu vực"
                />

                {/* Bộ lọc Phường / Xã đang có góc thợ (tự thu hẹp theo Quận đã chọn) */}
                <LocationSelector
                  mode="filter"
                  onlyActive={true}
                  variant="inline"
                  value={selectedDistrict}
                  onChange={onSelectedDistrictChange}
                  artisans={artisans}
                  allowedUnits={allowedUnitsForSelector}
                  onSuggestArtisan={() => onNavigateTab('suggest')}
                  placeholder={
                    selectedLegacyDistrict !== 'Tất cả'
                      ? `Phường thuộc ${selectedLegacyDistrict}`
                      : 'Phường / Xã'
                  }
                />

                <button
                  type="submit"
                  className="ml-auto h-9 px-4 bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>TÌM THỢ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            {/* Các đường dẫn hành động kiểu tạp chí gạch chân mảnh kèm mũi tên ↳ & GPS */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-0.5">
              <EditorialLink onClick={onOpenFullMap} tone="terracotta">
                KHÁM PHÁ BẢN ĐỒ THỢ
              </EditorialLink>
              <EditorialLink onClick={scrollToDirectory} tone="ink">
                XEM TẤT CẢ GÓC NGHỀ
              </EditorialLink>
              <button
                type="button"
                onClick={onRequestGps}
                className="font-sans font-semibold text-[11px] uppercase tracking-[0.09em] text-[#19338A] hover:text-[#EA652B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {gpsStatus === 'locating' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="w-3.5 h-3.5" />
                )}
                <span>
                  {userLocation?.source === 'gps' ? 'Đã bật GPS' : 'Tìm quanh tôi'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Đường chỉ đỏ SVG tự vẽ khi cuộn */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-2">
        <RedThreadDivider label="DANH MỤC NGHỀ THỦ CÔNG" />
      </div>

      {/* =====================================================================
          2. DẢI NGÀNH NGHỀ THỦ CÔNG (HAIRLINE ARCHITECTURAL GRID 01–07 + SỬA XE)
      ===================================================================== */}
      <section
        ref={categorySectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
      >
        <RevealUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-sans font-semibold text-[10.5px] uppercase tracking-[0.1em] text-[#5E5A54]">
              DANH MỤC SỬA CHỮA QUANH NHÀ
            </p>
            <h2 className="mt-1 font-editorial-display text-2xl sm:text-3xl font-semibold text-[#1E1C1A] leading-[1.24] text-balance">
              Món đồ hỏng hôm nay cần{' '}
              <span className="relative inline-block text-[#AD2E24] italic">
                đôi tay nào?
                <HandDrawnUnderline color="#EA652B" className="mt-0.5" />
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPriceCompareOpen(true)}
              className="font-sans font-semibold text-[11px] uppercase tracking-[0.09em] text-[#19338A] hover:text-[#EA652B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>So sánh giá sửa vs mua mới</span>
            </button>
            {selectedServiceId && (
              <button
                type="button"
                onClick={() => setSelectedServiceId(null)}
                className="font-sans font-semibold text-[11px] uppercase tracking-[0.09em] text-[#AD2E24] hover:underline whitespace-nowrap"
              >
                Bỏ chọn nghề ✕
              </button>
            )}
          </div>
        </RevealUp>

        {/* Lưới Hairline 1px chia cột cân đối trên mọi màn hình (7 nghề bao gồm Sửa xe) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 border-t border-l border-[#1E1C1A]/16">
          {SERVICE_CATEGORY_ITEMS.map((item) => {
            const active = selectedServiceId === item.id;
            const count = artisans.filter((a) =>
              artisanMatchesCraftGroup(a, item.groupId)
            ).length;
            const isVehicle = item.groupId === 'vehicle';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedServiceId((prev) =>
                    prev === item.id ? null : item.id
                  );
                  scrollToDirectory();
                }}
                className={`group relative text-left p-4 sm:p-5 border-r border-b border-[#1E1C1A]/16 transition-colors duration-200 flex flex-col justify-between min-h-[172px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#19338A] ${
                  active
                    ? 'bg-[#19338A] text-[#F5EFE6]'
                    : 'bg-[#F5EFE6] hover:bg-[#EAE1D3] text-[#1E1C1A]'
                }`}
              >
                <div className="flex items-center justify-start">
                  <span
                    className={`transition-transform duration-200 group-hover:scale-110 ${
                      active
                        ? 'text-[#F5EFE6]'
                        : isVehicle
                          ? 'text-[#C2410C]'
                          : 'text-[#1E1C1A]'
                    }`}
                  >
                    <CraftToolLineIcon
                      groupId={item.groupId}
                      className="w-7 h-7"
                    />
                  </span>
                </div>

                <div className="mt-5">
                  <h3 className="font-editorial-display text-base font-semibold leading-snug">
                    {item.label}
                  </h3>
                  <p
                    className={`mt-1.5 text-[11.5px] leading-relaxed line-clamp-2 ${
                      active ? 'text-[#F5EFE6]/80' : 'text-[#5E5A54]'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-current/12 flex items-center justify-between text-[10.5px] font-mono tabular-nums">
                  <span className={active ? 'text-[#F5EFE6]/85' : 'text-[#5E5A54]'}>
                    {count} góc thợ
                  </span>
                  <span
                    className={`transition-transform duration-200 group-hover:translate-x-0.5 ${
                      active ? 'text-[#EA652B]' : 'text-[#AD2E24]'
                    }`}
                  >
                    ↳
                  </span>
                </div>

                {/* Đường gạch tay màu #EA652B xuất hiện nhẹ khi hover */}
                <span
                  aria-hidden="true"
                  className={`absolute left-4 right-4 bottom-0 h-[2px] bg-[#EA652B] transition-transform duration-200 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          3. DẢI ẤN PHẨM TƯƠNG PHẢN INDIGO × WORKSHOP ORANGE (Cảm hứng Ảnh 3)
      ===================================================================== */}
      <section className="w-full bg-[#19338A] text-[#F5EFE6] border-y border-[#132257] my-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <RevealUp className="lg:col-span-7 space-y-4">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans font-semibold text-[11px] uppercase tracking-[0.1em] text-[#F5EFE6]/75">
                <span className="whitespace-nowrap">PRINT EDITION</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">SAIGON REPAIR ARCHIVE</span>
              </p>
              <h2 className="font-editorial-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.22] text-[#EA652B] text-balance">
                <span className="whitespace-nowrap">SMALL CORNERS,</span>
                <span className="block italic font-normal text-[#F5EFE6] mt-1 whitespace-nowrap">
                  Timeless Stories.
                </span>
              </h2>
              <p className="font-serif-editorial text-sm sm:text-base text-[#F5EFE6]/82 max-w-xl leading-relaxed pt-1">
                Mỗi đôi giày được khâu lại đế, mỗi chiếc áo được lên lai hay bánh
                xe được vá kịp giờ học là thêm một nhịp cầu giữ gìn sinh kế bền
                lâu cho những người thợ góc phố{' '}
                <span className="whitespace-nowrap">Sài Gòn</span>.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenFullMap}
                  className="min-h-[44px] px-6 py-2.5 bg-[#EA652B] hover:bg-[#C8501D] text-white text-xs font-sans font-bold uppercase tracking-[0.09em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  <span>
                    Mở Bản Đồ Toàn{' '}
                    <span className="whitespace-nowrap">TP.HCM</span>
                  </span>
                </button>
                <EditorialLink
                  onClick={() => onNavigateTab('suggest')}
                  tone="cream"
                >
                  ĐÓNG GÓP GÓC THỢ MỚI
                </EditorialLink>
              </div>
            </RevealUp>

            {/* Cột số liệu thực tế từ Supabase */}
            <RevealUp
              delayMs={120}
              className="lg:col-span-5 grid grid-cols-3 border-t border-l border-[#F5EFE6]/22"
            >
              <div className="p-4 sm:p-5 border-r border-b border-[#F5EFE6]/22">
                <p className="font-editorial-display text-3xl sm:text-4xl font-bold text-[#EA652B] tabular-nums leading-[1.2]">
                  {artisans.length}
                </p>
                <p className="mt-2 font-sans font-semibold text-[10.5px] uppercase tracking-[0.09em] text-[#F5EFE6]/78 leading-snug">
                  Góc thợ đã ghi nhận
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#F5EFE6]/22">
                <p className="font-editorial-display text-3xl sm:text-4xl font-bold text-[#F5EFE6] tabular-nums leading-[1.2]">
                  {coveredAreasCount}
                </p>
                <p className="mt-2 font-sans font-semibold text-[10.5px] uppercase tracking-[0.09em] text-[#F5EFE6]/78 leading-snug">
                  Phường / Xã phủ sóng
                </p>
              </div>
              <div className="p-4 sm:p-5 border-r border-b border-[#F5EFE6]/22">
                <p className="font-editorial-display text-3xl sm:text-4xl font-bold text-[#EA652B] tabular-nums leading-[1.2]">
                  {revivedCount}
                </p>
                <p className="mt-2 font-sans font-semibold text-[10.5px] uppercase tracking-[0.09em] text-[#F5EFE6]/78 leading-snug">
                  Món đồ được hồi sinh
                </p>
              </div>
            </RevealUp>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. DANH BẠ CÔ CHÚ THỢ NỔI BẬT (HAIRLINE DIRECTORY GRID — Cảm hứng Ảnh 2)
      ===================================================================== */}
      <section
        ref={directorySectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[10.5px] uppercase tracking-[0.1em] text-[#AD2E24] font-semibold">
              <span className="whitespace-nowrap">DIRECTORY</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">DANH BẠ THỢ GÓC PHỐ</span>
            </p>
            <h2 className="mt-1 font-editorial-display text-3xl sm:text-4xl font-semibold text-[#1E1C1A] leading-[1.24] text-balance">
              Cô chú thợ nổi bật quanh bạn
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5E5A54]">
            <span className="font-sans font-medium tabular-nums">
              Hiển thị <strong className="text-[#1E1C1A]">{rankedResults.length}</strong> góc thợ
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1.5 border border-[#AD2E24]/40 text-[#AD2E24] hover:bg-[#AD2E24] hover:text-white font-sans font-semibold text-[11px] uppercase tracking-[0.09em] transition-colors"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Thông báo nới lỏng thông minh (khi tìm kết hợp VD: "sửa xe quận 7" chưa có) */}
        {fallbackNotice && (
          <div className="mb-5 px-4 py-3 border border-[#19338A]/30 bg-[#EEF2FA]/85 text-[#132257] text-xs sm:text-sm flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#19338A] shrink-0 mt-0.5" />
            <span>{fallbackNotice}</span>
          </div>
        )}

        {/* Trạng thái lỗi kết nối DB */}
        {dbError && (
          <div className="mb-6 p-5 border border-[#AD2E24]/30 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-[#AD2E24] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-[#1E1C1A]">
                  Chưa thể tải dữ liệu trực tuyến
                </p>
                <p className="text-xs text-[#5E5A54] mt-0.5">{dbError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetryLoad}
              className="px-4 py-2 bg-[#19338A] text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {/* Skeleton Loading / Empty State / Lưới Hairline Directory 1px */}
        {isLoading ? (
          <EditorialSkeletonGrid count={6} />
        ) : displayedResults.length === 0 ? (
          <EditorialEmptyState
            onReset={handleResetFilters}
            secondaryAction={
              <button
                type="button"
                onClick={() => onNavigateTab('suggest')}
                className="min-h-[42px] px-5 py-2 rounded-full border border-[#1E1C1A]/30 hover:border-[#EA652B] text-[#1E1C1A] hover:text-[#EA652B] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Gợi ý góc thợ mới</span>
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#1E1C1A]/16">
              {displayedResults.map(({ artisan, distanceKm }) => {
                const isVerified =
                  artisan.isVerified !== false && !artisan.isCommunitySuggested;
                const scaleLabel =
                  artisan.shopScale === 'tiem-lon' ? 'Tiệm lớn' : 'Góc vỉa hè';
                const hasRealPhoto = Boolean(
                  artisan.customImageUrl && !artisan.hidePortrait
                );

                return (
                  <article
                    key={artisan.id}
                    className="group border-r border-b border-[#1E1C1A]/16 bg-[#F5EFE6] hover:bg-white transition-colors duration-200 flex flex-col justify-between"
                  >
                    <div className="p-5 flex-1 flex flex-col">
                      {/* Header khu vực, mức giá & khoảng cách */}
                      <div className="flex items-center justify-between gap-2 mb-3 text-[11px] font-mono text-[#5E5A54]">
                        <span className="text-[#AD2E24] font-semibold truncate">
                          {artisan.legacyDistrict || artisan.district}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold text-[#1E1C1A] tabular-nums">
                            {artisan.minPriceLabel}
                          </span>
                          {typeof distanceKm === 'number' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#EA652B] font-semibold tabular-nums inline-flex items-center gap-0.5">
                                <Navigation className="w-3 h-3" />
                                {formatCompactDistance(distanceKm)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Ảnh documentary 4:3 nổi bật (ảnh thật cô chú làm cover nếu có) */}
                      <button
                        type="button"
                        onClick={() => onOpenArtisanProfile(artisan)}
                        className="block w-full aspect-[4/3] overflow-hidden bg-[#EAE1D3] border border-[#1E1C1A]/12 mb-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A]"
                      >
                        <ArtisanIllustration
                          variant={artisan.illustrationVariant}
                          customImageUrl={
                            hasRealPhoto ? artisan.customImageUrl : undefined
                          }
                          alt={artisan.name}
                          className="editorial-film-photo group-hover:scale-[1.04]"
                        />
                      </button>

                      {/* Dãy tag viên thuốc viền mảnh đúng tinh thần Ảnh 2 */}
                      <div className="flex flex-wrap items-center gap-1.5 mb-3">
                        {artisan.categories.slice(0, 2).map((cat) => (
                          <span
                            key={cat}
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                              cat === 'Sửa xe'
                                ? 'border-[#C2410C]/55 text-[#C2410C]'
                                : 'border-[#1E1C1A]/30 text-[#1E1C1A]'
                            }`}
                          >
                            {cat}
                          </span>
                        ))}
                        <span className="px-2.5 py-0.5 rounded-full border border-[#1E1C1A]/24 text-[11px] text-[#5E5A54] inline-flex items-center gap-1">
                          <Store className="w-2.5 h-2.5" />
                          {scaleLabel}
                        </span>
                        {isVerified && (
                          <span className="px-2.5 py-0.5 rounded-full border border-[#4F6B54]/45 text-[11px] font-medium text-[#4F6B54] inline-flex items-center gap-1">
                            <BadgeCheck className="w-3 h-3" />
                            Đã xác thực
                          </span>
                        )}
                      </div>

                      {/* Tên cô chú & khu vực */}
                      <button
                        type="button"
                        onClick={() => onOpenArtisanProfile(artisan)}
                        className="text-left group/title focus-visible:outline-none"
                      >
                        <h3 className="font-editorial-display text-xl font-semibold text-[#1E1C1A] leading-snug group-hover/title:text-[#AD2E24] transition-colors">
                          {artisan.name}
                        </h3>
                      </button>

                      <p className="mt-1.5 text-xs text-[#5E5A54] flex items-start gap-1.5 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-[#AD2E24] shrink-0 mt-0.5" />
                        <span>
                          {artisan.addressLandmark} ·{' '}
                          <strong className="font-medium text-[#1E1C1A]">
                            {artisan.legacyDistrict
                              ? `${artisan.district}, ${artisan.legacyDistrict}`
                              : artisan.district}
                          </strong>
                        </span>
                      </p>

                      {artisan.story && (
                        <p className="mt-2.5 font-serif-editorial text-[13px] text-[#5E5A54] line-clamp-2 leading-relaxed">
                          {artisan.story}
                        </p>
                      )}
                    </div>

                    {/* Thanh thao tác chân ô tách vạch 1px chia đôi gọn gàng: xem câu chuyện | chỉ đường */}
                    <div className="grid grid-cols-2 border-t border-[#1E1C1A]/16 font-mono text-[11px] uppercase tracking-[0.1em]">
                      <button
                        type="button"
                        onClick={() => onOpenArtisanProfile(artisan)}
                        className="py-3 px-3 text-center font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3] hover:text-[#AD2E24] border-r border-[#1E1C1A]/16 transition-colors whitespace-nowrap"
                      >
                        xem câu chuyện
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectArtisanOnMap(artisan)}
                        className="py-3 px-3 text-center font-semibold text-[#19338A] hover:bg-[#19338A] hover:text-[#F5EFE6] transition-colors whitespace-nowrap"
                      >
                        chỉ đường ↳
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {rankedResults.length > 6 && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllDirectory((prev) => !prev)}
                  className="min-h-[44px] px-6 py-2.5 border border-[#1E1C1A]/30 hover:border-[#19338A] hover:bg-[#19338A] hover:text-[#F5EFE6] text-xs font-sans font-semibold uppercase tracking-[0.09em] transition-colors"
                >
                  {showAllDirectory
                    ? 'Thu gọn danh sách'
                    : `Xem thêm ${rankedResults.length - 6} góc thợ khác`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* =====================================================================
          5. BẢN ĐỒ THU GỌN QUANH KHU VỰC CỦA BẠN + BẢN TIN NỔI BẬT
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-12">
        <div className="border-t border-[#1E1C1A]/16 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[10.5px] uppercase tracking-[0.1em] text-[#AD2E24] font-semibold">
              <span className="whitespace-nowrap">FIELD MAP</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">BẢN ĐỒ THỰC ĐỊA</span>
            </p>
            <h2 className="font-editorial-display text-2xl sm:text-3xl font-semibold text-[#1E1C1A] leading-[1.24] text-balance">
              Định vị nhanh các góc thợ quanh khu vực của bạn
            </h2>
            <p className="font-serif-editorial text-sm text-[#5E5A54] leading-relaxed">
              Chấm đỏ định vị vị trí của bạn, ghim huy hiệu phân màu theo từng
              nghề — hỗ trợ vẽ lộ trình ngắn nhất, đọc chỉ đường tiếng Việt và
              gợi ý tuyến xe buýt sinh viên.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-5">
              <EditorialLink onClick={onOpenFullMap} tone="indigo">
                MỞ BẢN ĐỒ TƯƠNG TÁC
              </EditorialLink>
              <EditorialLink onClick={onRequestGps} tone="terracotta">
                BẬT ĐỊNH VỊ GPS
              </EditorialLink>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="border border-[#1E1C1A]/18 p-2 bg-[#EAE1D3]/45">
              <HomeMiniMap
                artisans={rankedResults.map((r) => r.artisan)}
                userLocation={userLocation}
                onSelectArtisan={onSelectArtisanOnMap}
              />
            </div>
          </div>
        </div>

        {/* Chuyện Nghề / Bản tin mới nhất (nếu có bài viết) */}
        {publishedArticles.length > 0 && (
          <div className="border-t border-[#1E1C1A]/16 pt-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans font-semibold text-[10.5px] uppercase tracking-[0.1em] text-[#5E5A54]">
                  <span className="whitespace-nowrap">JOURNAL</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">BẢN TIN &amp; PHÓNG SỰ</span>
                </p>
                <h2 className="mt-1 font-editorial-display text-2xl sm:text-3xl font-semibold text-[#1E1C1A] leading-[1.24] text-balance">
                  Chuyện nghề trên từng góc phố
                </h2>
              </div>
              <EditorialLink
                onClick={() => onNavigateTab('news')}
                tone="terracotta"
              >
                XEM TẤT CẢ BÀI VIẾT
              </EditorialLink>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#1E1C1A]/16">
              {publishedArticles.map((article) => {
                const safeImg = sanitizeImageSrc(article.imageUrl);
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="group text-left p-5 border-r border-b border-[#1E1C1A]/16 bg-[#F5EFE6] hover:bg-white transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10.5px] font-mono text-[#5E5A54] mb-3">
                        <span className="text-[#AD2E24] font-semibold">
                          {article.category}
                        </span>
                        <time className="tabular-nums">{article.publishedAt}</time>
                      </div>
                      {safeImg && (
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE1D3] border border-[#1E1C1A]/12 mb-3.5">
                          <img
                            src={safeImg}
                            alt={article.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover editorial-film-photo group-hover:scale-105"
                          />
                        </div>
                      )}
                      <h3 className="font-editorial-display text-lg font-semibold text-[#1E1C1A] leading-snug group-hover:text-[#19338A] transition-colors line-clamp-2">
                        {article.title}
                      </h3>
                      {article.subtitle && (
                        <p className="mt-1.5 font-serif-editorial text-xs text-[#5E5A54] line-clamp-2 leading-relaxed">
                          {article.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#AD2E24] font-semibold">
                      Đọc bài viết ↳
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <PriceComparisonModal
        isOpen={priceCompareOpen}
        onClose={() => setPriceCompareOpen(false)}
      />
    </div>
  );
}
