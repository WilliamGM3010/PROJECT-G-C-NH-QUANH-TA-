import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Handshake,
  Mail,
  MapPinPlus,
  Phone,
  Store,
  X,
} from 'lucide-react';
import { PROJECT_CONTACT_EMAIL } from '../data/team';
import type { AdminAccount, PendingSuggestion } from '../types/artisan';
import { VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealUp } from './editorial/MotionPrimitives';
import { SuggestArtisanView } from './SuggestArtisanView';

interface CommunityViewProps {
  currentUser: AdminAccount | null;
  onRequestAuth: (prompt?: string) => void;
  onSubmitPendingSuggestion: (
    suggestion: PendingSuggestion
  ) =>
    | Promise<{ ok: boolean; error?: string }>
    | { ok: boolean; error?: string }
    | void;
  onBackToExplore: () => void;
}

const PL_NAME = 'Trần Diễm Quỳnh';
const PL_PHONE = '0934088328';
const PL_EMAIL = 'diemquynhtran2628@gmail.com';

const COMMUNITY_FAQS = [
  {
    q: 'Cô chú thợ đăng ký lên bản đồ có mất phí không?',
    a: 'Hoàn toàn miễn phí (0đ). Góc Thợ Quanh Ta là dự án cộng đồng phi lợi nhuận do sinh viên Team WHO (FTU HCMC) vận hành, không thu bất kỳ chi phí hay hoa hồng nào từ cô chú thợ và người dùng.',
  },
  {
    q: 'Nếu cô chú ngại chụp ảnh chân dung thì sao?',
    a: 'Chúng mình luôn tôn trọng tuyệt đối quyền riêng tư của cô chú. Khi có nguyện vọng ẩn chân dung, hệ thống sẽ chỉ hiển thị hình minh họa thủ công hoặc ảnh góc đồ nghề kèm chú thích rõ ràng.',
  },
  {
    q: 'Sau khi tôi đề xuất một góc thợ mới thì bao lâu mới hiện trên bản đồ?',
    a: 'Đề xuất của bạn sẽ vào danh sách Chờ duyệt trên hệ thống. Đội ngũ Cộng tác viên sẽ kiểm tra mốc địa chỉ, tọa độ thực tế và xin phép cô chú trước khi duyệt hiển thị công khai (thường trong 2 – 5 ngày).',
  },
  {
    q: 'Làm sao để cập nhật khi cô chú nghỉ hôm nay hoặc đổi vị trí ngồi?',
    a: 'Bạn chỉ cần mở hồ sơ của cô chú và nhấn nút "Báo cáo tình trạng". Thông tin sẽ gửi trực tiếp về Ban quản trị để cập nhật kịp thời, giúp các bạn khác không đi nhầm chuyến.',
  },
  {
    q: 'Sinh viên trường khác có thể tham gia làm Cộng tác viên không?',
    a: 'Rất hoan nghênh! Bất kỳ bạn trẻ nào yêu thích sống xanh, thích đi khảo sát thực địa hoặc viết chuyện nghề tại TP.HCM đều có thể liên hệ trực tiếp với Project Leader Trần Diễm Quỳnh để đồng hành.',
  },
] as const;

export function CommunityView({
  currentUser,
  onRequestAuth,
  onSubmitPendingSuggestion,
  onBackToExplore,
}: CommunityViewProps) {
  const [activeFormModal, setActiveFormModal] = useState<
    null | 'community' | 'owner'
  >(null);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const handleDemoAction = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: string }>).detail;
      if (detail?.type === 'close-modals') {
        setActiveFormModal(null);
        setStoryModalOpen(false);
      }
    };
    window.addEventListener('gtqt:demo-action', handleDemoAction);
    return () => window.removeEventListener('gtqt:demo-action', handleDemoAction);
  }, []);

  const handleCopy = (value: string, key: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Bỏ qua nếu trình duyệt hạn chế clipboard
    }
  };

  return (
    <div className="bg-[#F5EFE6] text-[#1E1C1A] overflow-x-hidden">
      {/* 1. MASTHEAD INDIGO BLUE × WORKSHOP ORANGE */}
      <header className="relative bg-[#19338A] text-[#F5EFE6] border-b border-[#1E1C1A]/20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F5EFE6]/78">
                <span className="whitespace-nowrap">CỘNG ĐỒNG</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">GÓC THỢ QUANH TA</span>
              </p>
              <VintageStamp label="OPEN COMMUNITY" tone="cream" />
            </div>
            <h1
              className="font-editorial-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.22] text-balance"
              style={{ textWrap: 'balance' }}
            >
              <span className="block text-[#EA652B]">
                Mỗi chấm nhỏ bạn góp thêm
              </span>
              <span className="block italic font-normal text-[#F5EFE6] mt-1">
                là một góc nghề được giữ lại.
              </span>
            </h1>
            <p className="text-sm sm:text-[15px] text-[#F5EFE6]/82 leading-relaxed max-w-2xl">
              Bản đồ chỉ thật sự sống khi có sự chung tay của những người đi qua
              từng con hẻm <span className="whitespace-nowrap">Sài Gòn</span>{' '}
              mỗi ngày.
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-14 space-y-16 md:space-y-20 pb-24 lg:pb-20">
        {/* 2. HAIRLINE DIRECTORY 2×2 — 4 HÌNH THỨC THAM GIA */}
        <RevealUp>
          <section
            aria-label="Các cách tham gia cùng cộng đồng"
            className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#1E1C1A]/18"
          >
            {/* Card 01 */}
            <article className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-editorial-display text-3xl font-bold text-[#AD2E24] leading-[1.2]">
                    01
                  </span>
                  <span className="px-3 py-1 rounded-full border border-[#AD2E24]/30 font-sans text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#AD2E24] inline-flex items-center gap-1.5 whitespace-nowrap">
                    <MapPinPlus className="w-3.5 h-3.5" />
                    <span>Đề xuất góc thợ</span>
                  </span>
                </div>
                <h2 className="font-editorial-display text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Đề xuất một góc thợ mới
                </h2>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Gặp một cô chú sửa giày, may vá, đánh khóa, sửa xe hay sửa
                  đồng hồ khéo tay trên đường đi học? Chỉ mất 1 phút điền mốc
                  địa chỉ để gửi về hàng chờ xác minh của đội ngũ.
                </p>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/16">
                <button
                  type="button"
                  data-demo-target="community-open-suggest-btn"
                  onClick={() => setActiveFormModal('community')}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Gửi thông tin góc thợ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            {/* Card 02 */}
            <article className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-editorial-display text-3xl font-bold text-[#19338A] leading-[1.2]">
                    02
                  </span>
                  <span className="px-3 py-1 rounded-full border border-[#19338A]/30 font-sans text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#19338A] inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Store className="w-3.5 h-3.5" />
                    <span>Chính chủ &amp; người thân</span>
                  </span>
                </div>
                <h2 className="font-editorial-display text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Đăng ký góc nghề lên bản đồ
                </h2>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Cô chú thợ hoặc con cháu muốn đưa góc làm việc lên bản đồ để
                  sinh viên quanh khu vực dễ tìm đến hơn.{' '}
                  <strong className="text-[#3C5641] font-semibold">
                    Miễn phí 0đ trọn đời
                  </strong>{' '}
                  và luôn tôn trọng quyền ẩn chân dung.
                </p>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/16">
                <button
                  type="button"
                  onClick={() => setActiveFormModal('owner')}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Đăng ký góc nghề (0đ)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            {/* Card 03 */}
            <article className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-editorial-display text-3xl font-bold text-[#AD2E24] leading-[1.2]">
                    03
                  </span>
                  <span className="px-3 py-1 rounded-full border border-[#AD2E24]/30 font-sans text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#AD2E24] inline-flex items-center gap-1.5 whitespace-nowrap">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Chuyện nghề vỉa hè</span>
                  </span>
                </div>
                <h2 className="font-editorial-display text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Gửi câu chuyện về người thợ
                </h2>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Bạn có một kỷ niệm đẹp khi đi sửa đôi giày cũ, chiếc áo thân
                  quen hay muốn giới thiệu một nhân vật giàu cảm hứng lên chuyên
                  trang Bản tin? Hãy kể cho Ban biên tập nghe nhé.
                </p>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/16 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(true)}
                  className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#1E1C1A]/26 bg-transparent hover:bg-[#AD2E24] hover:border-[#AD2E24] text-[#1E1C1A] hover:text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <span>Gửi bài / đề xuất nhân vật</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            {/* Card 04 */}
            <article className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-editorial-display text-3xl font-bold text-[#3C5641] leading-[1.2]">
                    04
                  </span>
                  <span className="px-3 py-1 rounded-full border border-[#4F6B54]/35 font-sans text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#3C5641] inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Handshake className="w-3.5 h-3.5" />
                    <span>Hợp tác &amp; CTV</span>
                  </span>
                </div>
                <h2 className="font-editorial-display text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Đồng hành cùng dự án / CTV
                </h2>
                <p className="text-sm text-[#5A544C] leading-relaxed">
                  Muốn cùng <span className="whitespace-nowrap">Team WHO</span>{' '}
                  đi thực địa mở rộng bản đồ, truyền thông sống xanh hoặc kết
                  nối CLB/doanh nghiệp xã hội? Liên hệ trực tiếp Trưởng dự án
                  (Project Leader):
                </p>

                <div className="border border-[#1E1C1A]/16 bg-[#F5EFE6] p-4 space-y-2 text-xs">
                  <p className="font-editorial-display font-bold text-base text-[#1E1C1A]">
                    {PL_NAME}{' '}
                    <span className="font-mono text-[11px] font-semibold text-[#19338A]">
                      · Project Leader
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <a
                      href={`tel:${PL_PHONE}`}
                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#1E1C1A] hover:text-[#EA652B] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#EA652B]" />
                      <span>{PL_PHONE}</span>
                    </a>
                    <a
                      href={`mailto:${PL_EMAIL}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[#19338A] hover:text-[#AD2E24] transition-colors break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#19338A]" />
                      <span>{PL_EMAIL}</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/16 flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${PL_EMAIL}?subject=${encodeURIComponent('[Góc Thợ Quanh Ta] Liên hệ đồng hành / Cộng tác viên')}`}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#3C5641] hover:bg-[#2F4634] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Gửi email kết nối</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleCopy(PL_EMAIL, 'pl-email')}
                  className="min-h-[42px] px-3.5 py-2 rounded-full bg-transparent hover:bg-[#F5EFE6] border border-[#1E1C1A]/22 text-xs font-semibold text-[#5A544C] inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedKey === 'pl-email' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#3C5641]" />
                      <span className="text-[#3C5641]">Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép email</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          </section>
        </RevealUp>

        <RedThreadDivider />

        {/* 3. CÂU HỎI THƯỜNG GẶP (FAQ ACCORDION) */}
        <section
          aria-label="Câu hỏi thường gặp"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-4 space-y-2.5">
            <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
              Giải đáp nhanh
            </p>
            <h2 className="font-editorial-display text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]">
              Câu hỏi thường gặp
            </h2>
            <p className="text-sm text-[#5A544C] leading-relaxed">
              Những điều cộng đồng và cô chú thợ thường quan tâm khi tham gia
              cùng <span className="whitespace-nowrap">Góc Thợ Quanh Ta</span>.
            </p>
          </div>

          <div className="lg:col-span-8 border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-dashed divide-[#1E1C1A]/18 overflow-hidden">
            {COMMUNITY_FAQS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-[#EAE1D3]/45 transition-colors"
                  >
                    <span className="font-editorial-display text-base sm:text-lg font-bold text-[#1E1C1A] leading-snug">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4.5 h-4.5 text-[#AD2E24] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#5A544C] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. KÊNH LIÊN HỆ CHÍNH THỨC (DEEP INDIGO PRINT SPREAD) */}
        <section
          aria-label="Kênh liên hệ chính thức"
          className="bg-[#132257] text-[#F5EFE6] p-3 sm:p-4 border border-[#1E1C1A]/20"
        >
          <div className="border border-dashed border-[#F5EFE6]/25 px-6 sm:px-10 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-2.5 max-w-xl">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#EA652B]">
                Kênh liên hệ chính thức
              </p>
              <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#F5EFE6] leading-[1.26] text-balance">
                Kết nối cùng{' '}
                <span className="whitespace-nowrap">Team WHO</span> ·{' '}
                <span className="whitespace-nowrap">Góc Thợ Quanh Ta</span>
              </h2>
              <p className="text-sm text-[#F5EFE6]/80 leading-relaxed">
                Mọi góp ý, câu chuyện hay đề nghị hợp tác xin gửi về hòm thư
                chính thức của dự án tại Phân hiệu Trường ĐH Ngoại thương{' '}
                <span className="whitespace-nowrap">TP.HCM</span>.
              </p>
            </div>

            <div className="space-y-4 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-[#F5EFE6] text-[#19338A] hover:bg-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#EA652B]" />
                  <span>{PROJECT_CONTACT_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(PROJECT_CONTACT_EMAIL, 'official')}
                  className="min-h-[42px] px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-[#F5EFE6]/28 text-xs font-semibold text-[#F5EFE6] inline-flex items-center gap-1.5 transition-colors"
                >
                  {copiedKey === 'official' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-full border border-[#F5EFE6]/25 hover:bg-[#F5EFE6]/12 text-[#F5EFE6] font-semibold transition-colors"
                >
                  Facebook Fanpage
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-full border border-[#F5EFE6]/25 hover:bg-[#F5EFE6]/12 text-[#F5EFE6] font-semibold transition-colors"
                >
                  Instagram
                </a>
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-full border border-[#F5EFE6]/25 hover:bg-[#F5EFE6]/12 text-[#F5EFE6] font-semibold transition-colors"
                >
                  TikTok
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Modal Form Đề xuất / Đăng ký góc thợ */}
      {activeFormModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-[#1E1C1A]/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveFormModal(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[90dvh] bg-[#F5EFE6] border border-[#1E1C1A]/24 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#FAF6EF] border-b border-dashed border-[#1E1C1A]/20 flex items-center justify-between gap-3 shrink-0">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#19338A]">
                {activeFormModal === 'owner'
                  ? 'Đăng ký góc nghề trực tiếp (0đ)'
                  : 'Đề xuất góc thợ mới'}
              </span>
              <button
                type="button"
                onClick={() => setActiveFormModal(null)}
                aria-label="Đóng biểu mẫu"
                className="w-9 h-9 text-[#5A544C] hover:bg-[#EAE1D3] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto thin-scrollbar flex-1">
              <SuggestArtisanView
                embedded
                mode={activeFormModal}
                currentUser={currentUser}
                onRequestAuth={onRequestAuth}
                onSubmitPendingSuggestion={onSubmitPendingSuggestion}
                onBackToExplore={() => {
                  setActiveFormModal(null);
                  onBackToExplore();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Gửi câu chuyện về người thợ */}
      {storyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-[#1E1C1A]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStoryModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg bg-[#FAF6EF] border border-[#1E1C1A]/24 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#F5EFE6] border-b border-dashed border-[#1E1C1A]/20 flex items-center justify-between gap-3">
              <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A]">
                Gửi câu chuyện về người thợ
              </h3>
              <button
                type="button"
                onClick={() => setStoryModalOpen(false)}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 text-[#5A544C] hover:bg-[#EAE1D3] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#5A544C] leading-relaxed">
                Hãy gửi cho Ban biên tập vài dòng về cô chú thợ bạn ấn tượng
                (tên gọi, góc đường, kỷ niệm sửa đồ và ảnh góc đồ nghề nếu có).
                Chúng mình sẽ liên hệ để biên tập lên chuyên trang Bản tin!
              </p>

              <div className="border border-[#1E1C1A]/18 bg-[#F5EFE6] p-4 space-y-1.5 text-xs">
                <p className="font-mono font-bold uppercase tracking-wider text-[#5A544C]">
                  Hòm thư tiếp nhận câu chuyện
                </p>
                <p className="font-mono text-sm font-bold text-[#19338A] break-all">
                  {PROJECT_CONTACT_EMAIL}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={`mailto:${PROJECT_CONTACT_EMAIL}?subject=${encodeURIComponent('[Góc Thợ Quanh Ta] Gửi câu chuyện về người thợ')}&body=${encodeURIComponent('Xin chào Team WHO,\n\nMình muốn chia sẻ câu chuyện về cô/chú thợ:\n- Tên / Góc đường:\n- Kỷ niệm / Điều ấn tượng:\n\nCảm ơn dự án!')}`}
                  className="flex-1 min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" />
                  <span>Mở ứng dụng Email</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(PROJECT_CONTACT_EMAIL, 'story')}
                  className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#1E1C1A]/24 bg-transparent hover:border-[#1E1C1A] text-xs sm:text-sm font-semibold text-[#1E1C1A] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copiedKey === 'story' ? (
                    <>
                      <Check className="w-4 h-4 text-[#3C5641]" />
                      <span className="text-[#3C5641]">Đã chép email</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Sao chép email</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
