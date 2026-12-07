import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  EyeOff,
  Heart,
  HelpCircle,
  Mail,
  PlusCircle,
  Scale,
} from 'lucide-react';
import {
  FTU_LOGO_SRC,
  GTQT_COVER_SRC,
  GTQT_LOGO_SRC,
  PROJECT_CONTACT_EMAIL,
  TEAM_DEPARTMENTS,
  TEAM_WHO_MEMBERS,
  TEAM_WHO_PHOTO_SRC,
  type TeamDepartment,
  type TeamMember,
} from '../data/team';
import type { AppTab } from '../types/artisan';
import { DynamicFaqList } from './DynamicFaqList';
import { VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealUp } from './editorial/MotionPrimitives';

interface AboutViewProps {
  totalArtisans: number;
  revivedCount: number;
  totalArticles: number;
  districtsCount: number;
  onNavigate: (tab: AppTab) => void;
}

type ChapterId = 've-du-an' | 'hanh-trinh' | 've-chung-minh' | 'dong-hanh';

const CORE_VALUES = [
  {
    key: 'connect',
    tag: 'KẾT NỐI',
    title: 'Kết nối thực tế',
    description:
      'Chiếc cầu nối giữa người làm nghề sửa chữa nhỏ lẻ với cộng đồng người dùng trẻ, giúp dễ dàng tìm đúng thợ gần nhà.',
  },
  {
    key: 'value',
    tag: 'CHIA SẺ',
    title: 'Trao nhau giá trị',
    description:
      'Mối quan hệ win-win bền vững — cô chú thợ và tiệm nhỏ có thêm khách hàng, còn sinh viên sửa được đồ tiện lợi với chi phí hợp lý.',
  },
  {
    key: 'green',
    tag: 'BỀN VỮNG',
    title: 'Sống xanh bền vững',
    description:
      'Kéo dài vòng đời của từng món đồ quen thuộc, hạn chế rác thải và chung tay bảo vệ môi trường.',
  },
] as const;

const TIMELINE_MILESTONES = [
  {
    date: '10/2026',
    title: 'Khởi sinh ý tưởng',
    description:
      'Nhận diện khoảng trống giữa nhu cầu sửa đồ giá mềm của sinh viên và sự "vô hình" của các góc thợ nhỏ trên bản đồ số.',
    status: 'done' as const,
  },
  {
    date: '11/2026',
    title: 'Khảo sát thực địa',
    description:
      'Đi từng con hẻm tại TP.HCM, trò chuyện, xin phép và ghi nhận mốc địa chỉ, bảng giá thật từ cô chú thợ.',
    status: 'done' as const,
  },
  {
    date: '11/2026',
    title: 'Ra mắt nền tảng web',
    description:
      'Hoàn thiện Góc Thợ Quanh Ta với tìm kiếm theo lỗi, định vị GPS, bản đồ tương tác và chuyên trang Bản tin.',
    status: 'current' as const,
  },
  {
    date: 'Sắp tới',
    title: 'Mở rộng cộng đồng',
    description:
      'Phủ dày thêm nhiều khu vực quanh các cụm trường đại học và kết nối mạng lưới cộng tác viên góp điểm.',
    status: 'upcoming' as const,
  },
] as const;

const ETHICS_COMMITMENTS = [
  {
    title: 'Hoàn toàn phi lợi nhuận',
    description:
      'Cam kết không thu bất kỳ chi phí nào từ cô chú thợ cũng như người dùng web.',
    Icon: Heart,
  },
  {
    title: 'Tôn trọng quyền riêng tư',
    description:
      'Luôn xin phép rõ ràng trước khi đăng tải, sẵn sàng ẩn hình ảnh chân dung và thông tin cá nhân khi cô chú yêu cầu.',
    Icon: EyeOff,
  },
  {
    title: 'Trung thực & Minh bạch',
    description:
      'Mọi thông tin địa chỉ, bảng giá và trạng thái đều được kiểm chứng khách quan, cập nhật thường xuyên.',
    Icon: Scale,
  },
] as const;

function getDepartmentBadgeClasses(dept: TeamDepartment): {
  pill: string;
  activePill: string;
  dot: string;
} {
  switch (dept) {
    case 'Nội dung - Phát triển':
      return {
        pill: 'border-[#19338A]/35 text-[#19338A] bg-[#19338A]/5',
        activePill: 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]',
        dot: 'bg-[#19338A]',
      };
    case 'Truyền thông Chiến lược':
      return {
        pill: 'border-[#AD2E24]/35 text-[#AD2E24] bg-[#AD2E24]/5',
        activePill: 'bg-[#AD2E24] text-[#F5EFE6] border-[#AD2E24]',
        dot: 'bg-[#AD2E24]',
      };
    case 'Nhân sự - Vận hành':
      return {
        pill: 'border-[#4F6B54]/40 text-[#3C5641] bg-[#4F6B54]/8',
        activePill: 'bg-[#3C5641] text-[#F5EFE6] border-[#3C5641]',
        dot: 'bg-[#4F6B54]',
      };
  }
}

function useRevealOnScroll(threshold = 0.14) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function useCountUp(target: number, active: boolean, duration = 1050): number {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    const safeTarget = Math.max(0, Math.round(target));
    if (safeTarget === 0) {
      setDisplayValue(0);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * safeTarget));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(safeTarget);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, active, duration]);

  return displayValue;
}

function getTeamTierGridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1 max-w-sm mx-auto';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto';
  if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
  if (count === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5';
}

function TeamMemberDirectoryCard({
  member,
  compact = false,
  horizontalOnTablet = false,
}: {
  member: TeamMember;
  compact?: boolean;
  horizontalOnTablet?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const tierLabel =
    member.tier === 'pl'
      ? 'PROJECT LEADER'
      : member.tier === 'leader'
        ? 'TRƯỞNG BAN'
        : 'THÀNH VIÊN';

  return (
    <article
      className={`group h-full flex flex-col justify-between border-r border-b border-[#1E1C1A]/16 bg-[#F5EFE6] hover:bg-[#FAF6EF] transition-colors ${
        horizontalOnTablet ? 'sm:col-span-2 lg:col-span-1' : ''
      }`}
    >
      <div
        className={
          horizontalOnTablet
            ? 'flex-1 flex flex-col sm:grid sm:grid-cols-12 lg:flex lg:flex-col'
            : 'flex-1 flex flex-col'
        }
      >
        {/* Header + Portrait column */}
        <div className={horizontalOnTablet ? 'sm:col-span-5 lg:col-span-12 flex flex-col' : ''}>
          {/* Header tier */}
          <div
            className={`${
              compact ? 'px-3.5 pt-3.5 pb-2.5' : 'px-5 pt-4 pb-3'
            } flex items-center justify-between gap-2 text-[10px] font-sans`}
          >
            <span className="font-semibold text-[#5A544C] uppercase tracking-[0.09em] whitespace-nowrap">
              TEAM WHO
            </span>
            <span
              className={`px-2 py-0.5 rounded-full border font-bold tracking-[0.08em] whitespace-nowrap ${
                member.tier === 'pl'
                  ? 'bg-[#AD2E24] text-[#F5EFE6] border-[#AD2E24]'
                  : member.tier === 'leader'
                    ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                    : 'border-[#1E1C1A]/20 text-[#5A544C]'
              }`}
            >
              {tierLabel}
            </span>
          </div>

          {/* Portrait frame */}
          <div
            className={`${
              compact ? 'px-3.5' : 'px-5'
            } ${horizontalOnTablet ? 'sm:pb-3.5 lg:pb-0' : ''}`}
          >
            <div
              className={`${
                compact ? 'aspect-square' : 'aspect-[4/5]'
              } w-full overflow-hidden border border-[#1E1C1A]/16 bg-[#EAE1D3]`}
            >
              {member.avatarUrl && !imgFailed ? (
                <img
                  src={member.avatarUrl}
                  alt={`${member.name} — ${member.role} Team WHO`}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className={`w-full h-full object-cover editorial-film-photo transition-transform duration-500 group-hover:scale-[1.03] ${
                    member.avatarPosition ?? 'object-top'
                  }`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-editorial-display text-4xl font-bold text-[#19338A]/70">
                  {member.initials}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Identity, Departments & Visible Quote */}
        <div
          className={`${
            compact ? 'p-3.5 space-y-2.5' : 'p-5 space-y-3'
          } ${
            horizontalOnTablet
              ? 'sm:col-span-7 sm:flex sm:flex-col sm:justify-center lg:block lg:col-span-12'
              : ''
          }`}
        >
          <div>
            <h3
              className={`font-editorial-display font-bold text-[#1E1C1A] ${
                compact
                  ? 'text-[15px] leading-[1.28]'
                  : 'text-xl leading-[1.26]'
              }`}
            >
              {member.name}
            </h3>
            <p className="font-sans text-[11px] font-semibold text-[#5A544C] mt-0.5 leading-snug">
              {member.role}
              {member.departmentDisplayLabel
                ? ` · ${member.departmentDisplayLabel}`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {member.departments.map((dept) => {
              const style = getDepartmentBadgeClasses(dept);
              return (
                <span
                  key={dept}
                  className={`rounded-full border font-semibold ${
                    compact
                      ? 'px-2 py-0.5 text-[10.5px]'
                      : 'px-2.5 py-0.5 text-[10.5px]'
                  } ${style.pill}`}
                >
                  {dept}
                </span>
              );
            })}
          </div>

          <blockquote className="pt-2 border-t border-dashed border-[#1E1C1A]/16">
            <p
              className={`font-serif-editorial italic text-[#1E1C1A]/85 ${
                compact
                  ? 'text-[12.5px] leading-relaxed'
                  : 'text-[13.5px] leading-[1.68]'
              }`}
            >
              &ldquo;{member.quote}&rdquo;
            </p>
          </blockquote>
        </div>
      </div>

      {/* Footer link */}
      <div
        className={`${
          compact ? 'px-3.5 py-2.5' : 'px-5 py-3'
        } border-t border-[#1E1C1A]/14 flex items-center justify-between gap-2 text-xs`}
      >
        <span className="font-sans font-semibold text-[10px] uppercase tracking-[0.08em] text-[#5A544C] whitespace-nowrap">
          TEAM WHO · FTU2
        </span>
        {member.facebookUrl && (
          <a
            href={member.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-underline inline-flex items-center gap-1 font-sans text-[11px] font-bold text-[#19338A] hover:text-[#AD2E24] transition-colors whitespace-nowrap"
          >
            <span>↳ Facebook</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </article>
  );
}

export function AboutView({
  totalArtisans,
  revivedCount,
  totalArticles,
  districtsCount,
  onNavigate,
}: AboutViewProps) {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('ve-du-an');
  const [selectedDepartment, setSelectedDepartment] = useState<
    TeamDepartment | 'Tất cả'
  >('Tất cả');
  const [aboutGifSrc, setAboutGifSrc] = useState<string>('/about-gtqt.gif');

  const handleAboutGifError = () => {
    setAboutGifSrc((prev) => {
      if (prev === '/about-gtqt.gif') return '/cover-gtqt.jpg';
      if (prev === '/cover-gtqt.jpg') return GTQT_COVER_SRC;
      return prev;
    });
  };

  const chapterProjectRef = useRef<HTMLElement | null>(null);
  const chapterJourneyRef = useRef<HTMLDivElement | null>(null);
  const chapterTeamRef = useRef<HTMLElement | null>(null);
  const chapterJoinRef = useRef<HTMLElement | null>(null);

  const statsReveal = useRevealOnScroll(0.2);
  const timelineReveal = useRevealOnScroll(0.15);

  useEffect(() => {
    const sections: { id: ChapterId; el: HTMLElement | null }[] = [
      { id: 've-du-an', el: chapterProjectRef.current },
      { id: 'hanh-trinh', el: chapterJourneyRef.current },
      { id: 've-chung-minh', el: chapterTeamRef.current },
      { id: 'dong-hanh', el: chapterJoinRef.current },
    ];

    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visibleEntries.length > 0) {
          const matchedId = visibleEntries[0].target.getAttribute(
            'data-chapter'
          ) as ChapterId | null;
          if (matchedId) {
            setActiveChapter(matchedId);
          }
        }
      },
      {
        threshold: [0.15, 0.35, 0.6],
        rootMargin: '-18% 0px -55% 0px',
      }
    );

    for (const s of sections) {
      if (s.el) observer.observe(s.el);
    }
    return () => observer.disconnect();
  }, []);

  const scrollToChapter = (id: ChapterId) => {
    setActiveChapter(id);
    const target =
      id === 've-du-an'
        ? chapterProjectRef.current
        : id === 'hanh-trinh'
          ? chapterJourneyRef.current
          : id === 've-chung-minh'
            ? chapterTeamRef.current
            : chapterJoinRef.current;

    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const animatedArtisans = useCountUp(totalArtisans, statsReveal.visible, 1000);
  const animatedRevived = useCountUp(revivedCount, statsReveal.visible, 1200);
  const animatedArticles = useCountUp(totalArticles, statsReveal.visible, 900);
  const animatedTeam = useCountUp(
    TEAM_WHO_MEMBERS.length,
    statsReveal.visible,
    800
  );

  // Giữ nguyên phân tầng 3 cấp: Project Leader -> Trưởng ban -> Thành viên
  const groupedMembers = useMemo(() => {
    const filtered =
      selectedDepartment === 'Tất cả'
        ? TEAM_WHO_MEMBERS
        : TEAM_WHO_MEMBERS.filter((m) =>
            m.departments.includes(selectedDepartment)
          );

    return {
      pl: filtered.filter((m) => m.tier === 'pl'),
      leaders: filtered.filter((m) => m.tier === 'leader'),
      members: filtered.filter((m) => m.tier === 'member'),
      total: filtered.length,
    };
  }, [selectedDepartment]);

  const departmentCounts = useMemo(() => {
    const counts: Record<TeamDepartment, number> = {
      'Nội dung - Phát triển': 0,
      'Truyền thông Chiến lược': 0,
      'Nhân sự - Vận hành': 0,
    };
    for (const member of TEAM_WHO_MEMBERS) {
      for (const dept of member.departments) {
        counts[dept] += 1;
      }
    }
    return counts;
  }, []);

  const navChapters: { id: ChapterId; label: string }[] = [
    { id: 've-du-an', label: 'Về dự án' },
    { id: 'hanh-trinh', label: 'Hành trình' },
    { id: 've-chung-minh', label: 'Team WHO' },
    { id: 'dong-hanh', label: 'Đồng hành' },
  ];

  return (
    <div className="bg-[#F5EFE6] text-[#1E1C1A] overflow-x-clip">
      {/* 1. BANNER GIF RIÊNG CỦA TRANG VỀ DỰ ÁN — TRÀN NGANG NGUYÊN TỶ LỆ + BLUR SƯƠNG 3 LỚP */}
      <section
        aria-label="Ảnh động giới thiệu Góc Thợ Quanh Ta"
        className="relative w-full overflow-hidden bg-[#F5EFE6]"
      >
        <img
          src={aboutGifSrc}
          alt="Câu chuyện Góc Thợ Quanh Ta"
          decoding="async"
          onError={handleAboutGifError}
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

        {/* Lớp 3: Gradient khóa màu nền #F5EFE6 */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[30%] min-h-[84px] pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(245,239,230,0) 0%, rgba(245,239,230,0.35) 45%, rgba(245,239,230,0.82) 78%, #F5EFE6 100%)',
          }}
        />
      </section>

      {/* 2. THANH ĐIỀU HƯỚNG NHANH 4 CHƯƠNG */}
      <div className="sticky top-[68px] lg:top-[76px] z-30 flex justify-center px-4 -mt-4 sm:-mt-6 pointer-events-none">
        <nav
          aria-label="Điều hướng chương trang Về dự án"
          className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-[#FAF6EF] border border-[#1E1C1A]/20 shadow-[0_6px_18px_rgba(30,28,26,0.08)] overflow-x-auto no-scrollbar max-w-full"
        >
          {navChapters.map(({ id, label }) => {
            const isActive = activeChapter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollToChapter(id)}
                className={`min-h-[34px] px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
                  isActive
                    ? 'bg-[#19338A] text-[#F5EFE6]'
                    : 'text-[#5A544C] hover:text-[#1E1C1A] hover:bg-[#EAE1D3]/60'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 sm:pb-24 space-y-20 sm:space-y-24">
        {/* =======================================================
            CHƯƠNG 1 — VỀ DỰ ÁN (EDITORIAL)
           ======================================================= */}
        <section
          ref={chapterProjectRef}
          id="chuong-ve-du-an"
          data-chapter="ve-du-an"
          className="scroll-mt-24 space-y-16 sm:space-y-20"
        >
          <RevealUp className="space-y-12">
            <header className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                  <span className="whitespace-nowrap">VỀ DỰ ÁN</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">GÓC THỢ QUANH TA</span>
                </p>
                <VintageStamp label="EST. 2026 · FTU2" tone="indigo" />
              </div>

              <h1
                className="font-editorial-display text-3xl sm:text-5xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24] text-balance"
                style={{ textWrap: 'balance' }}
              >
                Hỏng đâu sửa liền —{' '}
                <span className="italic text-[#AD2E24]">
                  Thợ giỏi gần bên.
                </span>
              </h1>

              <p className="font-serif-editorial italic text-base sm:text-lg text-[#5A544C] leading-relaxed">
                Góc đồ nghề bình dị nhưng bền bỉ — nơi những món đồ quen được
                hồi sinh mỗi ngày giữa lòng{' '}
                <span className="whitespace-nowrap">TP.HCM</span>.
              </p>
            </header>

            {/* Vấn đề & Giải pháp — Lưới 2 cột kẻ đường mảnh */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#1E1C1A]/18">
              <div className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 space-y-3">
                <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                  Bối cảnh &amp; Vấn đề
                </p>
                <h2 className="font-editorial-display text-xl sm:text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Khoảng trống quanh những món đồ hỏng
                </h2>
                <p className="text-sm sm:text-[15px] text-[#5A544C] leading-[1.82]">
                  Nhiều bạn trẻ, đặc biệt là sinh viên, khi giày dép bung keo,
                  quần áo sứt chỉ, xe hư hay balo gãy dây kéo thường phải vứt bỏ
                  hoặc tốn chi phí lớn chỉ vì không biết địa chỉ sửa chữa uy
                  tín, giá mềm quanh nơi mình sống.
                </p>
              </div>

              <div className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 space-y-3">
                <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#3C5641]">
                  Giải pháp cộng đồng
                </p>
                <h2 className="font-editorial-display text-xl sm:text-2xl font-bold text-[#1E1C1A] leading-[1.26]">
                  Bản đồ số cho những đôi tay lành nghề
                </h2>
                <p className="text-sm sm:text-[15px] text-[#5A544C] leading-[1.82]">
                  Ngay ở những góc phố quen có rất nhiều cô chú thợ lành nghề
                  vẫn chưa hiện diện trên Google Maps.{' '}
                  <strong className="font-bold text-[#19338A] whitespace-nowrap">
                    Góc Thợ Quanh Ta
                  </strong>{' '}
                  ra đời giúp bạn tìm đúng thợ gần nhà với giá bình dân, đồng
                  thời tăng độ nhận diện và khách hàng cho người làm nghề.
                </p>
              </div>
            </div>

            {/* Khối Sứ mệnh / Manifesto — Indigo Blue × Workshop Orange Print Spread */}
            <figure className="relative overflow-hidden bg-[#19338A] text-[#F5EFE6] p-3 sm:p-4 border border-[#1E1C1A]/20">
              <div className="border border-dashed border-[#F5EFE6]/30 px-6 sm:px-10 py-8 sm:py-11 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#EA652B]">
                    <span className="whitespace-nowrap">SMALL CORNERS,</span>
                    <span className="whitespace-nowrap">TIMELESS STORIES</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">SỨ MỆNH DỰ ÁN</span>
                  </p>
                  <VintageStamp label="WE HELP OTHERS" tone="cream" />
                </div>
                <blockquote
                  className="font-editorial-display italic text-xl sm:text-2xl md:text-[30px] leading-[1.42] text-[#F5EFE6] max-w-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  &ldquo;Mỗi chiếc khóa được tra dầu, mỗi đôi giày được khâu lại
                  không chỉ giúp một món đồ sống thêm nhiều năm nữa — mà còn giữ
                  ấm sinh kế cho những người thợ lặng lẽ ở từng góc phố{' '}
                  <span className="whitespace-nowrap">Sài Gòn</span>.&rdquo;
                </blockquote>
                <figcaption className="pt-3 border-t border-dashed border-[#F5EFE6]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5EFE6]/80">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans font-semibold tracking-wide">
                    <span className="whitespace-nowrap">Góc Thợ Quanh Ta</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">Team WHO</span>
                    <span className="whitespace-nowrap">(FTU2)</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-serif-editorial italic text-[#EA652B]">
                    <span className="whitespace-nowrap">Nhẹ ví tiền</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">Ấm tình người</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">Xanh thành phố</span>
                  </span>
                </figcaption>
              </div>
            </figure>
          </RevealUp>

          {/* 3 Giá trị cốt lõi — Hairline 3 cột */}
          <div className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                  CORE VALUES
                </p>
                <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24]">
                  Ba giá trị cốt lõi
                </h2>
              </div>
              <span className="font-serif-editorial italic text-xs sm:text-sm text-[#5A544C] hidden sm:inline">
                Nhẹ ví tiền · Ấm tình người · Xanh thành phố
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#1E1C1A]/18">
              {CORE_VALUES.map((item) => (
                <article
                  key={item.key}
                  className="border-r border-b border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-7 space-y-3"
                >
                  <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                    {item.tag}
                  </p>
                  <h3 className="font-editorial-display text-xl font-bold text-[#1E1C1A] leading-[1.26]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5A544C] leading-[1.75]">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Dải số liệu ấn tượng (LIVE Supabase + Count-Up Monospace) */}
          <div
            ref={statsReveal.ref}
            className="border border-[#1E1C1A]/18 bg-[#FAF6EF] px-6 sm:px-8 py-8 sm:py-10"
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 lg:divide-x lg:divide-dashed divide-[#1E1C1A]/18">
              <div className="space-y-1">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#19338A] tabular-nums tracking-tight">
                  {animatedArtisans}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#1E1C1A]">
                  Cô chú thợ đã xác minh
                </p>
                <p className="text-[11px] text-[#5A544C]">
                  Đồng bộ trực tiếp trên bản đồ
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#EA652B] tabular-nums tracking-tight">
                  {animatedRevived}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#1E1C1A]">
                  Món đồ đã được hồi sinh
                </p>
                <p className="text-[11px] text-[#5A544C]">
                  Sửa bền thay vì vứt bỏ
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#AD2E24] tabular-nums tracking-tight">
                  {animatedArticles}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#1E1C1A]">
                  Bài viết trên Bản tin
                </p>
                <p className="text-[11px] text-[#5A544C]">
                  Chuyện nghề &amp; mẹo sống xanh
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#3C5641] tabular-nums tracking-tight">
                  {animatedTeam}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#1E1C1A]">
                  Thành viên &amp; CTV thực địa
                </p>
                <p className="text-[11px] text-[#5A544C]">
                  Phủ{' '}
                  <span className="font-sans font-semibold tabular-nums text-[#1E1C1A]">
                    {Math.max(1, districtsCount)}
                  </span>{' '}
                  khu vực tại{' '}
                  <span className="whitespace-nowrap">TP.HCM</span>
                </p>
              </div>
            </div>
          </div>

          <RedThreadDivider />

          {/* Hành trình dự án — Sợi chỉ đỏ đứt nét */}
          <div
            ref={(el) => {
              chapterJourneyRef.current = el;
              timelineReveal.ref.current = el;
            }}
            id="chuong-hanh-trinh"
            data-chapter="hanh-trinh"
            className="scroll-mt-24 space-y-8"
          >
            <div className="space-y-1.5">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                Hành trình dự án
              </p>
              <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24]">
                Từng bước đi từ ý tưởng đến góc phố
              </h2>
            </div>

            <div className="relative pl-7 sm:pl-9 space-y-8">
              <div
                aria-hidden="true"
                className="absolute left-[11px] sm:left-[13px] top-2 bottom-2 border-l-2 border-dashed border-[#1E1C1A]/20"
              />
              <div
                aria-hidden="true"
                className={`absolute left-[11px] sm:left-[13px] top-2 border-l-2 border-dashed border-[#AD2E24] transition-all duration-1000 ease-out ${
                  timelineReveal.visible ? 'h-[72%]' : 'h-0'
                }`}
              />

              {TIMELINE_MILESTONES.map((milestone, idx) => (
                <div
                  key={milestone.title}
                  style={{
                    transitionDelay: timelineReveal.visible
                      ? `${idx * 110}ms`
                      : '0ms',
                  }}
                  className={`relative transition-all duration-700 ease-out ${
                    timelineReveal.visible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[22px] sm:-left-[28px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[#F5EFE6] ${
                      milestone.status === 'current'
                        ? 'bg-[#EA652B]'
                        : milestone.status === 'done'
                          ? 'bg-[#19338A]'
                          : 'bg-[#C4B9AA]'
                    }`}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums uppercase tracking-wider shrink-0 sm:w-20 ${
                        milestone.status === 'current'
                          ? 'text-[#EA652B]'
                          : milestone.status === 'done'
                            ? 'text-[#19338A]'
                            : 'text-[#7A736A]'
                      }`}
                    >
                      {milestone.date}
                    </span>

                    <div className="space-y-1">
                      <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A]">
                        {milestone.title}
                      </h3>
                      <p className="text-sm text-[#5A544C] leading-relaxed max-w-2xl">
                        {milestone.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Cam kết đạo đức cộng đồng */}
          <div className="space-y-5">
            <div className="space-y-1.5">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#3C5641]">
                Nguyên tắc hoạt động
              </p>
              <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24]">
                Ba cam kết đạo đức cộng đồng
              </h2>
            </div>

            <div className="divide-y divide-dashed divide-[#1E1C1A]/18 border border-[#1E1C1A]/18 bg-[#FAF6EF] overflow-hidden">
              {ETHICS_COMMITMENTS.map(({ title, description, Icon }) => (
                <div
                  key={title}
                  className="p-5 sm:px-7 sm:py-6 flex items-start gap-4 hover:bg-[#F5EFE6]/70 transition-colors"
                >
                  <span className="w-9 h-9 rounded-full bg-[#4F6B54]/12 border border-[#4F6B54]/25 text-[#3C5641] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" strokeWidth={2} />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-editorial-display text-base sm:text-lg font-bold text-[#1E1C1A]">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5A544C] leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* =======================================================
          CHƯƠNG 2 — TEAM WHO (HAIRLINE DIRECTORY GRID 3 TẦNG + BỘ LỌC 3 BAN)
         ======================================================= */}
      <section
        ref={chapterTeamRef}
        id="chuong-ve-chung-minh"
        data-chapter="ve-chung-minh"
        className="scroll-mt-20 bg-[#EAE1D3]/65 border-y border-[#1E1C1A]/18 py-16 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-14">
          <RevealUp>
            <header className="flex flex-col items-center text-center mb-8 md:mb-10">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <div className="inline-flex items-center gap-2.5 sm:gap-3">
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-white border border-[#1E1C1A]/18 shrink-0">
                    <img
                      src={FTU_LOGO_SRC}
                      alt="Logo Trường Đại học Ngoại thương (FTU)"
                      className="w-full h-full object-cover scale-[1.03]"
                    />
                  </span>
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-white border border-[#1E1C1A]/18 shrink-0">
                    <img
                      src={GTQT_LOGO_SRC}
                      alt="Logo Dự án Góc Thợ Quanh Ta"
                      className="w-full h-full object-cover"
                    />
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className="h-10 sm:h-12 w-px bg-[#1E1C1A]/25 shrink-0"
                />

                <h2 className="font-editorial-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#1E1C1A] leading-[1.22] whitespace-nowrap">
                  TEAM <span className="text-[#EA652B]">WHO</span>
                </h2>
              </div>

              <p className="mt-3.5 md:mt-4 text-sm md:text-base text-[#5A544C] font-medium leading-relaxed max-w-2xl text-balance">
                <span className="font-bold text-[#19338A] whitespace-nowrap">
                  Lớp Học phần KDO441
                </span>
                <span className="mx-1.5 text-[#1E1C1A]/25" aria-hidden="true">
                  ·
                </span>
                Phân hiệu Trường Đại học Ngoại thương tại{' '}
                <span className="whitespace-nowrap">TP. Hồ Chí Minh</span>
              </p>

              <p
                className="font-editorial-display italic mt-5 md:mt-6 text-xl sm:text-2xl md:text-[28px] text-[#1E1C1A] tracking-tight leading-[1.28]"
                style={{ textWrap: 'balance' }}
              >
                &ldquo;Who are we? We are WHO —{' '}
                <span className="text-[#AD2E24] whitespace-nowrap">
                  We Help Others!
                </span>
                &rdquo;
              </p>
            </header>

            <figure className="space-y-3 max-w-6xl mx-auto">
              <div className="border border-[#1E1C1A]/20 bg-[#FAF6EF] p-2">
                <div className="group aspect-[16/9] w-full overflow-hidden bg-[#EAE1D3] relative">
                  <img
                    src={TEAM_WHO_PHOTO_SRC}
                    alt="Ảnh tập thể 9 thành viên Team WHO — Lớp Học phần KDO441 FTU HCMC"
                    className="w-full h-full object-cover object-center editorial-film-photo transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                  <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5 px-3.5 py-1.5 rounded-full bg-[#132257]/90 border border-[#F5EFE6]/25 text-[#F5EFE6] font-sans text-[10.5px] sm:text-[11px] font-semibold tracking-[0.09em] uppercase tabular-nums">
                    9 THÀNH VIÊN · 3 BAN CHUYÊN MÔN
                  </div>
                </div>
              </div>
              <figcaption className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center font-sans text-xs text-[#5A544C] font-medium">
                <span>
                  9 mảnh ghép của{' '}
                  <span className="whitespace-nowrap font-semibold text-[#1E1C1A]">
                    Team WHO
                  </span>
                </span>
                <span aria-hidden="true">—</span>
                <span className="whitespace-nowrap">LỚP HỌC PHẦN KDO441</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">FTU2</span>
              </figcaption>
            </figure>
          </RevealUp>

          {/* Bộ lọc 3 Ban chuyên môn */}
          <div className="space-y-10">
            <div
              role="tablist"
              aria-label="Lọc thành viên theo phân ban"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedDepartment === 'Tất cả'}
                onClick={() => setSelectedDepartment('Tất cả')}
                className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap border ${
                  selectedDepartment === 'Tất cả'
                    ? 'bg-[#132257] text-[#F5EFE6] border-[#132257]'
                    : 'bg-[#FAF6EF] border-[#1E1C1A]/20 text-[#5A544C] hover:border-[#132257] hover:text-[#1E1C1A]'
                }`}
              >
                Tất cả ({TEAM_WHO_MEMBERS.length})
              </button>

              {TEAM_DEPARTMENTS.map((dept) => {
                const isActive = selectedDepartment === dept;
                const deptStyle = getDepartmentBadgeClasses(dept);
                return (
                  <button
                    key={dept}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedDepartment(dept)}
                    className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap border inline-flex items-center gap-1.5 ${
                      isActive
                        ? deptStyle.activePill
                        : 'bg-[#FAF6EF] border-[#1E1C1A]/20 text-[#5A544C] hover:border-[#19338A] hover:text-[#1E1C1A]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full ${
                        isActive ? 'bg-[#F5EFE6]' : deptStyle.dot
                      }`}
                    />
                    <span>
                      {dept} ({departmentCounts[dept]})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tầng 1 — Project Leader (Card ngang nổi bật khi có) */}
            {groupedMembers.pl.length > 0 && (
              <div className="space-y-3 max-w-6xl mx-auto">
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                  PROJECT LEADER
                </p>
                {groupedMembers.pl.map((pl) => (
                  <article
                    key={pl.id}
                    className="grid grid-cols-1 md:grid-cols-12 border border-[#1E1C1A]/18 bg-[#FAF6EF]"
                  >
                    <div className="md:col-span-4 aspect-[4/4] md:aspect-auto md:min-h-[300px] overflow-hidden border-b md:border-b-0 md:border-r border-[#1E1C1A]/16 bg-[#EAE1D3]">
                      {pl.avatarUrl ? (
                        <img
                          src={pl.avatarUrl}
                          alt={`${pl.name} — Project Leader`}
                          className={`w-full h-full object-cover editorial-film-photo ${
                            pl.avatarPosition ?? 'object-top'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-editorial-display text-5xl font-bold text-[#19338A]">
                          {pl.initials}
                        </div>
                      )}
                    </div>
                    <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-0.5 rounded-full bg-[#AD2E24] text-[#F5EFE6] font-sans text-[10.5px] font-bold uppercase tracking-[0.09em]">
                            Project Leader
                          </span>
                          {pl.departments.map((dept) => (
                            <span
                              key={dept}
                              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getDepartmentBadgeClasses(dept).pill}`}
                            >
                              {pl.departmentDisplayLabel || dept}
                            </span>
                          ))}
                        </div>
                        <h3 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24]">
                          {pl.name}
                        </h3>
                        <blockquote className="pt-3 border-t border-dashed border-[#1E1C1A]/18">
                          <p className="font-serif-editorial italic text-base sm:text-lg leading-[1.75] text-[#1E1C1A]/90">
                            &ldquo;{pl.quote}&rdquo;
                          </p>
                        </blockquote>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1E1C1A]/14 text-xs">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-sans font-semibold text-[11px] uppercase tracking-[0.08em] text-[#5A544C]">
                          <span className="whitespace-nowrap">TRƯỞNG DỰ ÁN</span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">GÓC THỢ QUANH TA</span>
                        </span>
                        {pl.facebookUrl && (
                          <a
                            href={pl.facebookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="editorial-underline inline-flex items-center gap-1 font-sans text-xs font-bold text-[#19338A] hover:text-[#AD2E24] whitespace-nowrap"
                          >
                            <span>↳ Kết nối Facebook</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Tầng 2 — Trưởng ban (Lưới tự thích ứng cân đối theo số lượng) */}
            {groupedMembers.leaders.length > 0 && (
              <div className="space-y-3 max-w-6xl mx-auto">
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#19338A]">
                  TRƯỞNG CÁC BAN CHUYÊN MÔN
                </p>
                <div
                  className={`grid ${getTeamTierGridClass(
                    groupedMembers.leaders.length
                  )} border-t border-l border-[#1E1C1A]/16`}
                >
                  {groupedMembers.leaders.map((leader) => (
                    <TeamMemberDirectoryCard key={leader.id} member={leader} />
                  ))}
                </div>
              </div>
            )}

            {/* Tầng 3 — Thành viên (Tháp cân đối 1 – 3 – 5 trên Desktop, không khuyết ô trên Tablet & khi lọc ban) */}
            {groupedMembers.members.length > 0 && (
              <div className="space-y-3">
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#3C5641]">
                  THÀNH VIÊN THỰC ĐỊA &amp; SÁNG TẠO
                </p>
                <div
                  className={`grid ${getTeamTierGridClass(
                    groupedMembers.members.length
                  )} border-t border-l border-[#1E1C1A]/16`}
                >
                  {groupedMembers.members.map((member, idx) => (
                    <TeamMemberDirectoryCard
                      key={member.id}
                      member={member}
                      compact={groupedMembers.members.length >= 4}
                      horizontalOnTablet={
                        selectedDepartment === 'Tất cả' &&
                        groupedMembers.members.length === 5 &&
                        idx === 4
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =======================================================
          CHƯƠNG 3 — KÊU GỌI ĐỒNG HÀNH & CÂU HỎI THƯỜNG GẶP
         ======================================================= */}
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-16 sm:space-y-20">
        <section
          ref={chapterJoinRef}
          id="chuong-dong-hanh"
          data-chapter="dong-hanh"
          className="scroll-mt-20"
        >
          <RevealUp>
            <div className="bg-[#132257] text-[#F5EFE6] p-3 sm:p-4 border border-[#1E1C1A]/20">
              <div className="border border-dashed border-[#F5EFE6]/25 px-6 sm:px-10 lg:px-12 py-9 sm:py-11">
                <div className="max-w-2xl space-y-6">
                  <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#EA652B]">
                    ĐỒNG HÀNH CÙNG CHÚNG MÌNH
                  </p>

                  <h2
                    className="font-editorial-display text-2xl sm:text-4xl font-bold leading-[1.26] tracking-tight text-[#F5EFE6] text-balance"
                    style={{ textWrap: 'balance' }}
                  >
                    Biết một cô chú thợ lành nghề gần nhà? Cùng chúng mình nối
                    dài bản đồ nhé.
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('community')}
                      className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Tham gia Cộng đồng</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <a
                      href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                      className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#F5EFE6]/35 hover:bg-[#F5EFE6]/10 text-[#F5EFE6] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Liên hệ hợp tác / CTV</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </RevealUp>
        </section>

        <RedThreadDivider />

        {/* Khối Câu hỏi thường gặp chung tự đồng bộ từ Supabase */}
        <RevealUp>
          <section
            aria-labelledby="about-faq-heading"
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-4 space-y-3">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>CÂU HỎI THƯỜNG GẶP</span>
              </p>
              <h2
                id="about-faq-heading"
                className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
              >
                Thắc mắc thường gặp về dự án
              </h2>
              <p className="text-sm text-[#5A544C] leading-relaxed">
                Giải đáp ngắn gọn về tính phi lợi nhuận, cách kiểm chứng thông
                tin cô chú thợ và cách bạn có thể đồng hành cùng dự án.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="min-h-[40px] px-4 py-2 rounded-full border border-[#19338A]/30 bg-[#FAF6EF] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Xem toàn bộ FAQ &amp; Đặt câu hỏi</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-8">
              <DynamicFaqList placement="general" onNavigate={onNavigate} />
            </div>
          </section>
        </RevealUp>
      </div>
    </div>
  );
}
