import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronDown,
  Compass,
  Filter,
  Heart,
  HelpCircle,
  Lock,
  MapPin,
  Music,
  Navigation,
  Newspaper,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import type { AppTab } from '../types/artisan';
import { VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealUp } from './editorial/MotionPrimitives';

interface GuideViewProps {
  isAvatarEnabled: boolean;
  onNavigate: (tab: AppTab) => void;
  onReplayIntro?: () => void;
}

const TOC_ITEMS = [
  { id: 'guide-map-steps', label: 'Cách tìm thợ' },
  { id: 'guide-site-tabs', label: 'Các tab chức năng' },
  { id: 'guide-special-features', label: 'Tính năng đặc biệt' },
  { id: 'guide-quick-faq', label: 'Hỏi đáp nhanh' },
] as const;

const MAP_GUIDE_STEPS = [
  {
    number: '01',
    title: 'Tìm kiếm & Chọn nhóm nghề',
    description:
      'Nhập lỗi cần sửa hoặc tên đường vào thanh tìm kiếm, hoặc chọn nhanh 6 danh mục: Sửa giày dép, May vá, Sửa khóa, Sửa đồng hồ, Sửa balo/túi, Sửa xe.',
    Icon: Search,
    accentClass: 'text-[#AD2E24]',
    borderTone: 'border-[#AD2E24]/30',
  },
  {
    number: '02',
    title: 'Lọc thông minh & Định vị GPS',
    description:
      'Kết hợp bộ lọc quy mô (Mọi quy mô, Vỉa hè, Tiệm lớn), chọn Phường / Xã, bật trạng thái Đang làm việc và nhấn Gần nhất để sắp xếp thợ theo khoảng cách thực tế quanh bạn.',
    Icon: Filter,
    accentClass: 'text-[#19338A]',
    borderTone: 'border-[#19338A]/30',
  },
  {
    number: '03',
    title: 'Xem chi tiết & Mở chỉ đường',
    description:
      'Nhấn vào thẻ tiệm hoặc ghim trên bản đồ để xem khung giá tham khảo, giờ làm việc, ghi chú mốc vị trí và mở chỉ đường tới tận nơi.',
    Icon: Navigation,
    accentClass: 'text-[#EA652B]',
    borderTone: 'border-[#EA652B]/35',
  },
  {
    number: '04',
    title: 'Lưu góc quen & Gửi lời khen',
    description:
      'Nhấn biểu tượng trái tim để lưu vào Góc thợ đã lưu dùng cho lần sau, hoặc gửi lời cảm ơn trực tiếp tiếp thêm động lực cho cô chú thợ.',
    Icon: Heart,
    accentClass: 'text-[#3C5641]',
    borderTone: 'border-[#3C5641]/35',
  },
] as const;

const QUICK_FAQS = [
  {
    question: 'Không bật định vị GPS thì có tìm được thợ không?',
    answer:
      'Có. Bạn vẫn tìm kiếm tự do theo lỗi cần sửa, tên đường, nhóm nghề và bộ lọc Phường / Xã trên toàn TP.HCM bình thường mà không cần bật GPS.',
    actionLabel: null as string | null,
    actionTab: null as AppTab | null,
  },
  {
    question: 'Làm sao để giới thiệu cô chú thợ gần nhà tôi lên bản đồ?',
    answer:
      'Bấm mục "Đề xuất góc thợ mới" trong menu tài khoản ở góc trên phải hoặc ở cuối trang, điền thông tin cơ bản cùng mốc địa chỉ / link Google Maps rồi gửi duyệt.',
    actionLabel: 'Đi tới biểu mẫu Đề xuất góc thợ mới',
    actionTab: 'suggest' as AppTab,
  },
  {
    question: 'Tôi có thể tắt nhạc nền nếu đang ở nơi cần yên tĩnh không?',
    answer:
      'Có. Bạn chỉ cần bấm trực tiếp vào biểu tượng hình nốt nhạc ở góc dưới bên phải màn hình để tạm dừng hoặc bật lại bất kỳ lúc nào.',
    actionLabel: null as string | null,
    actionTab: null as AppTab | null,
  },
] as const;

/**
 * Trang Hướng dẫn sử dụng (/huong-dan) — Saigon Editorial – Contemporary Vintage:
 * - Đặt 100% React Hooks ở đầu thân component trước mọi câu lệnh điều kiện.
 * - Đồng bộ bảng màu giấy kem (#F5EFE6), mực đậm (#1E1C1A), Navy (#132257/#19338A) & Cam gạch (#EA652B/#AD2E24).
 */
export function GuideView({
  isAvatarEnabled,
  onNavigate,
  onReplayIntro,
}: GuideViewProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleJumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const siteTabs: Array<{
    tab: AppTab;
    name: string;
    path: string;
    description: string;
    cta: string;
    Icon: typeof Compass;
    badge?: string;
    locked?: boolean;
  }> = [
    {
      tab: 'home',
      name: 'Trang chủ',
      path: '/',
      description:
        'Cửa ngõ mở màn kể câu chuyện nghề Sài Gòn kèm thanh tìm kiếm nhanh theo nhu cầu sửa đồ và khu vực.',
      cta: 'Về Trang chủ',
      Icon: Compass,
    },
    {
      tab: 'explore',
      name: 'Bản đồ thợ',
      path: '/ban-do',
      description:
        'Danh bạ kết hợp bản đồ tương tác giúp định vị GPS, xem giá tham khảo và lọc các góc thợ quanh khu vực bạn sinh sống.',
      cta: 'Mở Bản đồ thợ',
      Icon: MapPin,
    },
    {
      tab: 'avatar',
      name: 'Góc Avatar',
      path: '/avatar',
      description:
        'Không gian trải nghiệm sáng tạo hình ảnh và nhân vật mang dấu ấn góc nghề thủ công Sài Gòn.',
      cta: isAvatarEnabled ? 'Khám phá Góc Avatar' : 'Xem thông tin tính năng',
      Icon: isAvatarEnabled ? Sparkles : Lock,
      badge: isAvatarEnabled ? 'Đang mở' : 'Sắp ra mắt',
      locked: !isAvatarEnabled,
    },
    {
      tab: 'news',
      name: 'Bản tin',
      path: '/ban-tin',
      description:
        'Nơi lưu giữ những câu chuyện đời thường, bài viết thực địa và góc nhìn gần gũi về các cô chú thợ lành nghề.',
      cta: 'Đọc Bản tin',
      Icon: Newspaper,
    },
    {
      tab: 'community',
      name: 'Cộng đồng',
      path: '/cong-dong',
      description:
        'Bức tường lời cảm ơn, nơi mọi người chia sẻ trải nghiệm và cùng nhau Đề xuất góc thợ mới hoặc Đăng ký góc nghề.',
      cta: 'Ghé Cộng đồng',
      Icon: Users,
    },
    {
      tab: 'about',
      name: 'Về dự án',
      path: '/ve-du-an',
      description:
        'Thông điệp "Hỏng đâu sửa liền – Thợ giỏi gần bên", mục tiêu bảo tồn giá trị đồ cũ và câu chuyện nhóm thực hiện.',
      cta: 'Tìm hiểu dự án',
      Icon: BookOpen,
    },
  ];

  return (
    <div className="bg-[#F5EFE6] text-[#1E1C1A] overflow-x-hidden">
      {/* =========================================================
          MỤC 1: HEADER GIỚI THIỆU NGẮN GỌN (MASTHEAD NAVY EDITORIAL)
         ========================================================= */}
      <header className="relative bg-[#132257] text-[#F5EFE6] border-b border-[#1E1C1A]/20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#EA652B]">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">CẨM NANG SỬ DỤNG</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">GÓC THỢ QUANH TA</span>
                </p>
                <VintageStamp label="GUIDE · 1 PHÚT" tone="cream" />
              </div>

              <h1
                className="font-editorial-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.2] text-[#F5EFE6] text-balance"
                style={{ textWrap: 'balance' }}
              >
                Làm quen với{' '}
                <span className="text-[#EA652B]">Góc Thợ Quanh Ta</span> trong 1
                phút
              </h1>

              <p className="text-sm sm:text-base text-[#F5EFE6]/84 leading-relaxed max-w-2xl">
                Hướng dẫn nhanh cách dùng bản đồ tìm cô chú thợ lành nghề gần
                nhà, lưu lại góc quen, gửi lời khen ấm áp và cùng cộng đồng giữ
                gìn những góc nghề thủ công giữa lòng{' '}
                <span className="whitespace-nowrap">Sài Gòn</span>.
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Mở Bản đồ thợ ngay</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Mục lục nhảy nhanh (Quick-Jump TOC) */}
        <nav
          aria-label="Mục lục trang Hướng dẫn sử dụng"
          className="bg-[#FAF6EF] text-[#1E1C1A] border-t border-[#1E1C1A]/16"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-[13px]">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] mr-1">
              Mục lục:
            </span>
            {TOC_ITEMS.map((item, idx) => (
              <span key={item.id} className="inline-flex items-center gap-3">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[#1E1C1A]/25">
                    ·
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleJumpToSection(item.id)}
                  className="font-semibold text-[#19338A] hover:text-[#EA652B] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                >
                  {item.label}
                </button>
              </span>
            ))}
          </div>
        </nav>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-14 space-y-16 md:space-y-20 pb-24 lg:pb-20">
        {/* =========================================================
            MỤC 2: CÁCH TÌM THỢ & CÁC TÍNH NĂNG TRÊN BẢN ĐỒ (/ban-do)
           ========================================================= */}
        <RevealUp>
          <section
            id="guide-map-steps"
            aria-labelledby="guide-map-steps-heading"
            className="scroll-mt-24 space-y-7"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24]">
                  PHẦN 01 · BẢN ĐỒ THỢ (/ban-do)
                </p>
                <h2
                  id="guide-map-steps-heading"
                  className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
                >
                  4 bước tìm cô chú thợ gần bạn trên Bản đồ
                </h2>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Từ lúc món đồ gặp sự cố đến khi có chỉ đường tận nơi chỉ mất
                  vài thao tác chạm.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#19338A] whitespace-nowrap">
                01 → 04 · THAO TÁC NHANH
              </span>
            </div>

            {/* Lưới 2x2 viền hairline 1px đậm chất tạp chí */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#1E1C1A]/18">
              {MAP_GUIDE_STEPS.map(
                ({ number, title, description, Icon, accentClass, borderTone }) => (
                  <article
                    key={number}
                    className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`font-editorial-display text-3xl font-bold leading-none ${accentClass}`}
                        >
                          {number}
                        </span>
                        <span
                          className={`w-10 h-10 rounded-full border ${borderTone} bg-[#F5EFE6] flex items-center justify-center ${accentClass} shrink-0`}
                        >
                          <Icon className="w-4.5 h-4.5" />
                        </span>
                      </div>

                      <h3 className="font-editorial-display text-xl font-bold text-[#1E1C1A] leading-snug">
                        {number}. {title}
                      </h3>

                      <p className="text-sm text-[#5A544C] leading-relaxed">
                        {description}
                      </p>
                    </div>
                  </article>
                )
              )}
            </div>

            <div className="flex justify-start sm:justify-end pt-1">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Mở Bản đồ thợ ngay</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </section>
        </RevealUp>

        <RedThreadDivider />

        {/* =========================================================
            MỤC 3: GIỚI THIỆU SƠ LƯỢC CÁC TAB CHỨC NĂNG TRÊN WEBSITE
           ========================================================= */}
        <RevealUp>
          <section
            id="guide-site-tabs"
            aria-labelledby="guide-site-tabs-heading"
            className="scroll-mt-24 space-y-7"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24]">
                PHẦN 02 · SƠ ĐỒ WEBSITE
              </p>
              <h2
                id="guide-site-tabs-heading"
                className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
              >
                6 khu vực chính trên Góc Thợ Quanh Ta
              </h2>
              <p className="text-sm text-[#5A544C] leading-relaxed">
                Chọn nhanh bất kỳ chuyên mục nào bên dưới để khám phá trọn vẹn
                hệ sinh thái bản đồ và câu chuyện nghề Sài Gòn.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#1E1C1A]/18">
              {siteTabs.map(
                ({ tab, name, path, description, cta, Icon, badge, locked }) => (
                  <article
                    key={tab}
                    className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                            locked
                              ? 'border-[#1E1C1A]/20 bg-[#EAE1D3]/60 text-[#7A736A]'
                              : 'border-[#19338A]/25 bg-[#F5EFE6] text-[#19338A]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>

                        <div className="flex items-center gap-2">
                          {badge && (
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase border whitespace-nowrap ${
                                locked
                                  ? 'border-[#1E1C1A]/20 bg-[#EAE1D3]/70 text-[#5A544C]'
                                  : 'border-[#3C5641]/35 bg-[#3C5641]/10 text-[#3C5641]'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                          <span className="font-mono text-[11px] font-semibold text-[#5A544C]">
                            {path}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug">
                        {name}
                      </h3>

                      <p className="text-sm text-[#5A544C] leading-relaxed">
                        {description}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-dashed border-[#1E1C1A]/16">
                      <button
                        type="button"
                        onClick={() => onNavigate(tab)}
                        className="text-xs font-bold text-[#19338A] hover:text-[#EA652B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span>{cta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                )
              )}
            </div>
          </section>
        </RevealUp>

        <RedThreadDivider />

        {/* =========================================================
            MỤC 4: CÁC TÍNH NĂNG ĐẶC BIỆT CỦA GÓC THỢ QUANH TA
           ========================================================= */}
        <RevealUp>
          <section
            id="guide-special-features"
            aria-labelledby="guide-special-features-heading"
            className="scroll-mt-24 space-y-7"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24]">
                PHẦN 03 · ĐIỂM CHẠM TRẢI NGHIỆM
              </p>
              <h2
                id="guide-special-features-heading"
                className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
              >
                Các tính năng đặc biệt của Góc Thợ Quanh Ta
              </h2>
              <p className="text-sm text-[#5A544C] leading-relaxed">
                Những chi tiết nhỏ được chăm chút để việc tìm thợ và đồng hành
                cùng cộng đồng trở nên gần gũi, tin cậy và giàu cảm xúc hơn.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Thẻ 1: Nhạc nền xuyên suốt */}
              <article className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-7 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#19338A] text-[#F5EFE6] flex items-center justify-center shrink-0">
                    <Music className="w-4.5 h-4.5" />
                  </span>
                  <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug">
                    Nhạc nền xuyên suốt khi lướt web
                  </h3>
                </div>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Biểu tượng nốt nhạc nổi ở góc dưới bên phải giúp bạn bật/tắt
                  playlist nhạc nền êm dịu, phát liên tục không bị gián đoạn
                  ngay cả khi bạn chuyển giữa các trang.
                </p>
              </article>

              {/* Thẻ 2: Hồ sơ cá nhân & Huy hiệu đóng góp */}
              <article className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-7 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#EA652B] text-[#F5EFE6] flex items-center justify-center shrink-0">
                    <Award className="w-4.5 h-4.5" />
                  </span>
                  <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug">
                    Hồ sơ cá nhân &amp; Huy hiệu đóng góp
                  </h3>
                </div>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Đăng nhập để lưu danh sách{' '}
                  <strong className="text-[#1E1C1A]">Góc thợ đã lưu</strong>,
                  theo dõi{' '}
                  <strong className="text-[#1E1C1A]">Lịch sử đóng góp</strong>{' '}
                  và nhận các{' '}
                  <strong className="text-[#1E1C1A]">Huy hiệu ghi nhận</strong>{' '}
                  mỗi khi bạn giới thiệu góc thợ mới hoặc lan tỏa lời khen.
                </p>
              </article>

              {/* Thẻ 3: Đóng góp cộng đồng minh bạch */}
              <article className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#3C5641] text-[#F5EFE6] flex items-center justify-center shrink-0">
                      <PlusCircle className="w-4.5 h-4.5" />
                    </span>
                    <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug">
                      Đóng góp cộng đồng minh bạch
                    </h3>
                  </div>
                  <p className="text-sm text-[#5A544C] leading-relaxed">
                    Mọi đề xuất góc thợ mới từ người dùng đều được đội ngũ kiểm
                    duyệt mốc địa chỉ, tọa độ và sự đồng thuận trước khi hiển
                    thị công khai trên bản đồ nhằm giữ dữ liệu chính xác.
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate('suggest')}
                    className="text-xs font-bold text-[#3C5641] hover:text-[#EA652B] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Gửi đề xuất góc thợ mới</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>

              {/* Thẻ 4: Xem lại màn mở đầu (Intro) */}
              <article className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#AD2E24] text-[#F5EFE6] flex items-center justify-center shrink-0">
                      <RotateCcw className="w-4.5 h-4.5" />
                    </span>
                    <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug">
                      Xem lại màn mở đầu (Intro)
                    </h3>
                  </div>
                  <p className="text-sm text-[#5A544C] leading-relaxed">
                    Bất cứ lúc nào muốn thưởng thức lại phần mở màn kể chuyện
                    tranh vẽ tay của dự án trên máy tính, bạn có thể nhấn nút{' '}
                    <strong className="text-[#1E1C1A]">Xem lại mở màn</strong> ở
                    cuối trang hoặc thử ngay bên dưới.
                  </p>
                </div>

                {onReplayIntro && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onReplayIntro}
                      className="hidden md:inline-flex min-h-[38px] px-4 py-1.5 rounded-full border border-[#AD2E24]/35 bg-[#F5EFE6] hover:bg-[#AD2E24] text-[#AD2E24] hover:text-[#F5EFE6] text-xs font-bold items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Xem lại mở màn ngay</span>
                    </button>
                    <span className="md:hidden font-serif-editorial italic text-xs text-[#7A736A]">
                      Hiệu ứng mở màn tranh vẽ tay hiển thị tối ưu trên màn hình
                      máy tính / máy tính bảng.
                    </span>
                  </div>
                )}
              </article>
            </div>
          </section>
        </RevealUp>

        <RedThreadDivider />

        {/* =========================================================
            MỤC 5: GIẢI ĐÁP NHANH (ACCORDION 3 CÂU HỎI NGẮN)
           ========================================================= */}
        <RevealUp>
          <section
            id="guide-quick-faq"
            aria-labelledby="guide-quick-faq-heading"
            className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-4 space-y-2.5">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>PHẦN 04 · HỎI ĐÁP NHANH</span>
              </p>
              <h2
                id="guide-quick-faq-heading"
                className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
              >
                Giải đáp nhanh
              </h2>
              <p className="text-sm text-[#5A544C] leading-relaxed">
                3 câu hỏi phổ biến nhất khi bắt đầu trải nghiệm{' '}
                <span className="whitespace-nowrap">Góc Thợ Quanh Ta</span>.
              </p>
            </div>

            <div className="lg:col-span-8 border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-dashed divide-[#1E1C1A]/18 overflow-hidden">
              {QUICK_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full text-left px-5 sm:px-6 py-5 flex items-center justify-between gap-4 hover:bg-[#EAE1D3]/45 transition-colors"
                    >
                      <span className="font-editorial-display text-base sm:text-lg font-bold text-[#1E1C1A] leading-snug">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4.5 h-4.5 text-[#AD2E24] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-5 space-y-3 text-sm text-[#5A544C] leading-relaxed">
                        <p>{item.answer}</p>
                        {item.actionLabel && item.actionTab && (
                          <button
                            type="button"
                            onClick={() => onNavigate(item.actionTab!)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#19338A] hover:text-[#EA652B] transition-colors"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </RevealUp>
      </div>
    </div>
  );
}
