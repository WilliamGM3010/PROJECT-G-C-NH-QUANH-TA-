import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  EyeOff,
  Heart,
  Mail,
  PlusCircle,
  Scale,
} from 'lucide-react';
import {
  FTU_LOGO_SRC,
  GTQT_COVER_SRC,
  PROJECT_CONTACT_EMAIL,
  TEAM_DEPARTMENTS,
  TEAM_WHO_MEMBERS,
  TEAM_WHO_PHOTO_SRC,
  type TeamDepartment,
  type TeamMember,
} from '../data/team';
import type { AppTab } from '../types/artisan';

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
    number: '01',
    title: 'Kết nối thực tế',
    description:
      'Chiếc cầu nối giữa người làm nghề sửa chữa nhỏ lẻ với cộng đồng người dùng trẻ, giúp dễ dàng tìm đúng thợ gần nhà.',
  },
  {
    number: '02',
    title: 'Trao nhau giá trị',
    description:
      'Mối quan hệ win-win bền vững — cô chú thợ và tiệm nhỏ có thêm khách hàng, còn sinh viên sửa được đồ tiện lợi với chi phí hợp lý.',
  },
  {
    number: '03',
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

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M13.5 21v-7.6h2.55l.38-2.96H13.5V8.55c0-.86.24-1.44 1.47-1.44h1.57V4.46c-.27-.04-1.2-.12-2.28-.12-2.26 0-3.81 1.38-3.81 3.91v2.19H7.88v2.96h2.57V21h3.05Z" />
    </svg>
  );
}

function getPortraitFallbackClasses(tone: TeamMember['accentTone']): string {
  switch (tone) {
    case 'terracotta':
      return 'bg-gradient-to-br from-[#FDF0E9] via-[#F9DFD1] to-[#F2CBB7] text-[#B93818]';
    case 'forest':
      return 'bg-gradient-to-br from-[#EEF2FA] via-[#DFE8F7] to-[#CEDBF2] text-[#1B3B82]';
    default:
      return 'bg-gradient-to-br from-[#F7F2E8] via-[#EFE7D8] to-[#E5D8C3] text-[#615D57]';
  }
}

function MemberPortrait({
  member,
  large = false,
}: {
  member: TeamMember;
  large?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  if (member.avatarUrl && !hasError) {
    return (
      <img
        src={member.avatarUrl}
        alt={member.name}
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${member.avatarPosition ?? 'object-top'} transition-transform duration-500 ease-out group-hover:scale-105`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`w-full h-full flex items-center justify-center relative overflow-hidden transition-transform duration-500 ease-out group-hover:scale-105 ${getPortraitFallbackClasses(
        member.accentTone
      )}`}
    >
      <span className="absolute inset-4 rounded-full border border-dashed border-current opacity-[0.14]" />
      <span
        className={`font-display font-bold tracking-wider opacity-45 select-none ${
          large ? 'text-5xl md:text-6xl' : 'text-4xl'
        }`}
      >
        {member.initials}
      </span>
    </div>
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

  const heroReveal = useRevealOnScroll(0.05);
  const valuesReveal = useRevealOnScroll(0.14);
  const statsReveal = useRevealOnScroll(0.2);
  const timelineReveal = useRevealOnScroll(0.15);
  const ethicsReveal = useRevealOnScroll(0.15);
  const teamHeaderReveal = useRevealOnScroll(0.12);
  const teamGridReveal = useRevealOnScroll(0.08);
  const ctaReveal = useRevealOnScroll(0.15);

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

  const projectLeader = useMemo(
    () => TEAM_WHO_MEMBERS.find((m) => m.tier === 'pl') ?? null,
    []
  );
  const departmentLeaders = useMemo(
    () => TEAM_WHO_MEMBERS.filter((m) => m.tier === 'leader'),
    []
  );
  const regularMembers = useMemo(
    () => TEAM_WHO_MEMBERS.filter((m) => m.tier === 'member'),
    []
  );

  const filteredDepartmentMembers = useMemo(() => {
    if (selectedDepartment === 'Tất cả') return [];
    const tierRank: Record<TeamMember['tier'], number> = {
      pl: 0,
      leader: 1,
      member: 2,
    };
    return TEAM_WHO_MEMBERS.filter((m) =>
      m.departments.includes(selectedDepartment)
    ).sort((a, b) => tierRank[a.tier] - tierRank[b.tier]);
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

  const renderPortraitMemberCard = (
    member: TeamMember,
    idx: number,
    extraClassName = ''
  ) => {
    const isPl = member.tier === 'pl';
    const isLeader = member.tier === 'leader';

    return (
      <article
        key={member.id}
        style={{
          transitionDelay: teamGridReveal.visible
            ? `${Math.min(idx, 8) * 65}ms`
            : '0ms',
        }}
        className={`group rounded-3xl bg-[#FAF6EE] overflow-hidden flex flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(37,41,46,0.09)] ${
          isPl
            ? 'border border-[#1B3B82]/35 hover:border-[#1B3B82]'
            : 'border border-[#DFD3C2] hover:border-[#1B3B82]/50'
        } ${
          teamGridReveal.visible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-5'
        } ${extraClassName}`}
      >
        <div className="p-2.5 pb-0">
          <div className="aspect-square w-full rounded-2xl overflow-hidden bg-[#EFE7D8] relative">
            <MemberPortrait member={member} />
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <span
            className={`inline-block font-mono text-[10.5px] font-bold uppercase tracking-wider ${
              isPl
                ? 'text-[#1B3B82]'
                : isLeader
                  ? 'text-[#D46534]'
                  : 'text-[#615D57]'
            }`}
          >
            {member.role}
          </span>

          <div className="flex items-center justify-between gap-2 mt-1">
            <h3 className="font-display text-lg font-bold text-[#25292E] leading-snug">
              {member.name}
            </h3>

            <a
              href={member.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Facebook của ${member.name}`}
              title={`Facebook của ${member.name}`}
              className="w-8 h-8 rounded-full text-[#8A847C] hover:bg-[#1B3B82] hover:text-[#F7F2E8] flex items-center justify-center shrink-0 transition-colors"
            >
              <FacebookIcon className="w-4 h-4" />
            </a>
          </div>

          {isPl || isLeader ? (
            <p className="mt-1 text-xs font-semibold text-[#1B3B82]/90 leading-snug">
              {member.departmentDisplayLabel || member.departments.join(' · ')}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {member.departments.map((dept) => (
                <span
                  key={dept}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F7F2E8] border border-[#E8DFD1] text-[#615D57] text-[11px] font-medium"
                >
                  {dept}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto pt-3.5">
            <p className="font-serif-editorial text-[13px] leading-relaxed text-[#615D57] italic pt-3 border-t border-dashed border-[#DFD3C2]">
              &ldquo;{member.quote}&rdquo;
            </p>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="bg-[#F7F2E8] text-[#25292E] overflow-x-clip">
      {/* 1. THANH ĐIỀU HƯỚNG NHANH 4 CHƯƠNG */}
      <div className="sticky top-[68px] lg:top-[76px] z-30 flex justify-center px-4 pt-4 pointer-events-none">
        <nav
          aria-label="Điều hướng chương trang Về dự án"
          className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-white/92 backdrop-blur-md border border-[#E8DFD1] shadow-[0_6px_20px_rgba(37,41,46,0.08)] overflow-x-auto no-scrollbar max-w-full"
        >
          {navChapters.map(({ id, label }) => {
            const isActive = activeChapter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollToChapter(id)}
                className={`min-h-[34px] px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 shrink-0 ${
                  isActive
                    ? 'bg-[#1B3B82] text-[#F7F2E8]'
                    : 'text-[#615D57] hover:text-[#25292E] hover:bg-[#F7F2E8]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16 sm:pb-24 space-y-20 sm:space-y-24">
        {/* =======================================================
            CHƯƠNG 1 — VỀ DỰ ÁN
           ======================================================= */}
        <section
          ref={chapterProjectRef}
          id="chuong-ve-du-an"
          data-chapter="ve-du-an"
          className="scroll-mt-20 space-y-16 sm:space-y-24"
        >
          {/* Hero 2 cột biên tập với Ảnh bìa chính thức Góc Thợ Quanh Ta */}
          <div
            ref={heroReveal.ref}
            className={`space-y-12 transition-all duration-700 ease-out ${
              heroReveal.visible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-5'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <header className="lg:col-span-6 space-y-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#D46534]">
                  VỀ DỰ ÁN · GÓC THỢ QUANH TA
                </p>
                <h1
                  className="font-display text-3xl sm:text-5xl font-extrabold text-[#25292E] tracking-tight leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  Hỏng đâu sửa liền — Thợ giỏi gần bên.
                </h1>
                <p className="font-serif-editorial italic text-base sm:text-lg text-[#615D57] leading-relaxed">
                  Góc đồ nghề bình dị nhưng bền bỉ — nơi những món đồ quen được
                  hồi sinh mỗi ngày giữa lòng TP.HCM.
                </p>
              </header>

              <figure className="lg:col-span-6">
                <div className="rounded-3xl border border-[#E8DFD1] p-1.5 bg-white shadow-sm overflow-hidden">
                  <img
                    src={aboutGifSrc}
                    alt="Câu chuyện Góc Thợ Quanh Ta"
                    decoding="async"
                    onError={handleAboutGifError}
                    className="w-full h-auto object-cover rounded-[20px] block bg-[#F7F2E8]"
                  />
                </div>
              </figure>
            </div>

            {/* Vấn đề & Giải pháp — 2 thẻ song song thoáng sạch */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-3xl bg-white border border-[#E8DFD1] p-6 sm:p-8 space-y-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#B93818]">
                  Bối cảnh &amp; Vấn đề
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#25292E]">
                  Khoảng trống quanh những món đồ hỏng
                </h2>
                <p className="text-sm sm:text-[15px] text-[#615D57] leading-[1.82]">
                  Nhiều bạn trẻ, đặc biệt là sinh viên, khi giày dép bung keo,
                  quần áo sứt chỉ hay balo gãy dây kéo thường phải vứt bỏ hoặc
                  tốn chi phí lớn chỉ vì không biết địa chỉ sửa chữa uy tín, giá
                  mềm quanh nơi mình sống.
                </p>
              </div>

              <div className="rounded-3xl bg-white border border-[#E8DFD1] p-6 sm:p-8 space-y-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#4F6B54]">
                  Giải pháp cộng đồng
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#25292E]">
                  Bản đồ số cho những đôi tay lành nghề
                </h2>
                <p className="text-sm sm:text-[15px] text-[#615D57] leading-[1.82]">
                  Ngay ở những góc phố quen có rất nhiều cô chú thợ lành nghề
                  vẫn chưa hiện diện trên Google Maps.{' '}
                  <strong className="font-bold text-[#1B3B82]">
                    Góc Thợ Quanh Ta
                  </strong>{' '}
                  ra đời giúp bạn tìm đúng thợ gần nhà với giá bình dân, đồng
                  thời tăng độ nhận diện và khách hàng cho người làm nghề.
                </p>
              </div>
            </div>

            {/* Khối Sứ mệnh / Manifesto Quote — Đất nung trầm & đường chỉ may thủ công */}
            <figure className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#9E3E20] via-[#B84C28] to-[#8C3419] text-[#F7F2E8] p-3 sm:p-4 shadow-[0_16px_38px_rgba(158,62,32,0.22)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#F7D7C4]/12 blur-3xl"
              />
              <div className="relative z-10 rounded-2xl border border-dashed border-[#F7F2E8]/30 px-6 sm:px-10 py-8 sm:py-11 space-y-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#F7D7C4]">
                  Sứ mệnh &amp; Câu chuyện dự án
                </p>
                <blockquote
                  className="font-serif-editorial italic text-xl sm:text-2xl md:text-[26px] leading-[1.52] text-[#F7F2E8] max-w-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  &ldquo;Mỗi chiếc khóa được tra dầu, mỗi đôi giày được khâu lại
                  không chỉ giúp một món đồ sống thêm nhiều năm nữa — mà còn giữ
                  ấm sinh kế cho những người thợ lặng lẽ ở từng góc phố Sài
                  Gòn.&rdquo;
                </blockquote>
                <figcaption className="pt-2 border-t border-dashed border-[#F7F2E8]/22 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F7D7C4]/90">
                  <span className="font-mono font-semibold tracking-wide">
                    Góc Thợ Quanh Ta · Team WHO (FTU HCMC)
                  </span>
                  <span className="font-serif-editorial italic">
                    Nhẹ ví tiền · Ấm tình người · Xanh thành phố
                  </span>
                </figcaption>
              </div>
            </figure>
          </div>

          {/* 3 Giá trị cốt lõi */}
          <div ref={valuesReveal.ref} className="space-y-6">
            <div className="flex items-end justify-between gap-4 border-b border-dashed border-[#DFD3C2] pb-4">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#25292E] tracking-tight">
                Ba giá trị cốt lõi
              </h2>
              <span className="font-serif-editorial italic text-xs sm:text-sm text-[#615D57] hidden sm:inline">
                Nhẹ ví tiền · Ấm tình người · Xanh thành phố
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CORE_VALUES.map((item, idx) => (
                <article
                  key={item.number}
                  style={{
                    transitionDelay: valuesReveal.visible
                      ? `${idx * 100}ms`
                      : '0ms',
                  }}
                  className={`rounded-2xl bg-white border border-[#E8DFD1] p-6 sm:p-7 space-y-3.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#D46534]/50 hover:shadow-sm ${
                    valuesReveal.visible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-6'
                  }`}
                >
                  <p className="font-mono text-xs font-bold tracking-[0.14em] text-[#D46534] uppercase tabular-nums">
                    {item.number} · {item.title}
                  </p>
                  <p className="text-sm text-[#615D57] leading-[1.75]">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          {/* Dải số liệu ấn tượng (LIVE Supabase + Count-Up Monospace) */}
          <div
            ref={statsReveal.ref}
            className={`rounded-3xl bg-white border border-[#E8DFD1] px-6 sm:px-8 py-8 sm:py-10 shadow-[0_8px_24px_rgba(37,41,46,0.04)] transition-all duration-700 ease-out ${
              statsReveal.visible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-5'
            }`}
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 divide-y-0 lg:divide-x lg:divide-dashed divide-[#DFD3C2]">
              <div className="space-y-1">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#1B3B82] tabular-nums tracking-tight">
                  {animatedArtisans}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#25292E]">
                  Cô chú thợ đã xác minh
                </p>
                <p className="text-[11px] text-[#615D57]">
                  Đồng bộ trực tiếp trên bản đồ
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#D46534] tabular-nums tracking-tight">
                  {animatedRevived}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#25292E]">
                  Món đồ đã được hồi sinh
                </p>
                <p className="text-[11px] text-[#615D57]">
                  Sửa bền thay vì vứt bỏ
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#B93818] tabular-nums tracking-tight">
                  {animatedArticles}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#25292E]">
                  Bài viết trên Bản tin
                </p>
                <p className="text-[11px] text-[#615D57]">
                  Chuyện nghề &amp; mẹo sống xanh
                </p>
              </div>

              <div className="space-y-1 lg:pl-7">
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#4F6B54] tabular-nums tracking-tight">
                  {animatedTeam}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#25292E]">
                  Thành viên &amp; CTV thực địa
                </p>
                <p className="text-[11px] text-[#615D57]">
                  Phủ{' '}
                  <span className="font-mono font-semibold text-[#25292E]">
                    {Math.max(1, districtsCount)}
                  </span>{' '}
                  khu vực tại TP.HCM
                </p>
              </div>
            </div>
          </div>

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
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#B93818]">
                Hành trình dự án
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#25292E] tracking-tight">
                Từng bước đi từ ý tưởng đến góc phố
              </h2>
            </div>

            <div className="relative pl-7 sm:pl-9 space-y-8">
              <div
                aria-hidden="true"
                className="absolute left-[11px] sm:left-[13px] top-2 bottom-2 border-l-2 border-dashed border-[#DFD3C2]"
              />
              <div
                aria-hidden="true"
                className={`absolute left-[11px] sm:left-[13px] top-2 border-l-2 border-dashed border-[#B93818] transition-all duration-1000 ease-out ${
                  timelineReveal.visible ? 'h-[72%]' : 'h-0'
                }`}
              />

              {TIMELINE_MILESTONES.map((milestone, idx) => (
                <div
                  key={milestone.title}
                  style={{
                    transitionDelay: timelineReveal.visible
                      ? `${idx * 130}ms`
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
                    className={`absolute -left-[22px] sm:-left-[28px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[#F7F2E8] transition-colors ${
                      milestone.status === 'current'
                        ? 'bg-[#D46534]'
                        : milestone.status === 'done'
                          ? 'bg-[#1B3B82]'
                          : 'bg-[#D9CBB8]'
                    }`}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums uppercase tracking-wider shrink-0 sm:w-20 ${
                        milestone.status === 'current'
                          ? 'text-[#D46534]'
                          : milestone.status === 'done'
                            ? 'text-[#1B3B82]'
                            : 'text-[#8A847C]'
                      }`}
                    >
                      {milestone.date}
                    </span>

                    <div className="space-y-1">
                      <h3 className="font-display text-base font-bold text-[#25292E]">
                        {milestone.title}
                      </h3>
                      <p className="text-sm text-[#615D57] leading-relaxed max-w-2xl">
                        {milestone.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Cam kết đạo đức cộng đồng */}
          <div ref={ethicsReveal.ref} className="space-y-5">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#4F6B54]">
                Nguyên tắc hoạt động
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#25292E] tracking-tight">
                Ba cam kết đạo đức cộng đồng
              </h2>
            </div>

            <div className="divide-y divide-dashed divide-[#DFD3C2] rounded-3xl bg-white border border-[#E8DFD1] overflow-hidden">
              {ETHICS_COMMITMENTS.map(({ title, description, Icon }, idx) => (
                <div
                  key={title}
                  style={{
                    transitionDelay: ethicsReveal.visible
                      ? `${idx * 90}ms`
                      : '0ms',
                  }}
                  className={`p-5 sm:px-7 sm:py-6 flex items-start gap-4 transition-all duration-700 ease-out hover:bg-[#F7F2E8]/70 ${
                    ethicsReveal.visible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-4'
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-[#EDF3EE] border border-[#4F6B54]/15 text-[#4F6B54] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" strokeWidth={2} />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#25292E]">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#615D57] leading-relaxed">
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
          CHƯƠNG 2 — VỀ CHÚNG MÌNH (TEAM WHO 3 TẦNG & LOGO FTU TRÊN DẢI GIẤY KRAFT ẤM)
         ======================================================= */}
      <section
        ref={chapterTeamRef}
        id="chuong-ve-chung-minh"
        data-chapter="ve-chung-minh"
        className="scroll-mt-20 bg-[#EFE7D8]/70 border-y border-dashed border-[#D8CBB8] py-16 sm:py-24"
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12 sm:space-y-14">
          <div
            ref={teamHeaderReveal.ref}
            className={`transition-all duration-700 ease-out ${
              teamHeaderReveal.visible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-5'
            }`}
          >
            <header className="flex flex-col items-center text-center mb-8 md:mb-10">
              <div className="inline-flex items-center justify-center gap-4 md:gap-5">
                <span className="w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden bg-white ring-2 ring-[#E8DFD1] shadow-md shrink-0 transition-transform duration-300 hover:scale-105">
                  <img
                    src={FTU_LOGO_SRC}
                    alt="Logo Trường Đại học Ngoại thương (FTU)"
                    className="w-full h-full object-cover scale-[1.03]"
                  />
                </span>

                <span
                  aria-hidden="true"
                  className="h-9 md:h-11 w-px bg-[#DFD3C2] shrink-0"
                />

                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#25292E] leading-none">
                  TEAM <span className="text-[#D46534]">WHO</span>
                </h2>
              </div>

              <p className="mt-3.5 md:mt-4 text-sm md:text-base text-[#615D57] font-medium leading-relaxed max-w-2xl">
                <span className="font-bold text-[#1B3B82]">
                  Lớp Học phần KDO441
                </span>
                <span className="mx-1.5 text-[#DFD3C2]" aria-hidden="true">
                  ·
                </span>
                Phân hiệu Trường Đại học Ngoại thương tại TP. Hồ Chí Minh
              </p>

              <p
                className="font-serif-editorial mt-5 md:mt-6 text-xl sm:text-2xl md:text-[26px] font-semibold text-[#25292E] tracking-tight leading-snug"
                style={{ textWrap: 'balance' }}
              >
                &ldquo;Who are we? We are WHO -{' '}
                <span className="text-[#B93818] italic">We Help Others!</span>
                &rdquo;
              </p>
            </header>

            <figure className="space-y-3">
              <div className="group aspect-[16/9] w-full rounded-3xl overflow-hidden bg-[#EFE7D8] border border-[#E8DFD1] shadow-[0_12px_32px_rgba(37,41,46,0.06)]">
                <img
                  src={TEAM_WHO_PHOTO_SRC}
                  alt="Ảnh tập thể 9 thành viên Team WHO — Lớp Học phần KDO441 FTU HCMC"
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <figcaption className="text-center font-mono text-xs text-[#615D57] font-medium">
                9 mảnh ghép của Team WHO — LỚP HỌC PHẦN KDO441 FTU HCMC
              </figcaption>
            </figure>
          </div>

          {/* 4 Nút lọc phân ban căn giữa */}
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
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap border ${
                  selectedDepartment === 'Tất cả'
                    ? 'bg-[#1B3B82] text-[#F7F2E8] border-[#1B3B82]'
                    : 'bg-[#FAF6EE] border-[#DFD3C2] text-[#615D57] hover:border-[#1B3B82]/50 hover:text-[#25292E]'
                }`}
              >
                Tất cả ({TEAM_WHO_MEMBERS.length})
              </button>

              {TEAM_DEPARTMENTS.map((dept) => {
                const isActive = selectedDepartment === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedDepartment(dept)}
                    className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap border ${
                      isActive
                        ? 'bg-[#1B3B82] text-[#F7F2E8] border-[#1B3B82]'
                        : 'bg-[#FAF6EE] border-[#DFD3C2] text-[#615D57] hover:border-[#1B3B82]/50 hover:text-[#25292E]'
                    }`}
                  >
                    {dept} ({departmentCounts[dept]})
                  </button>
                );
              })}
            </div>

            <div ref={teamGridReveal.ref}>
              {selectedDepartment === 'Tất cả' ? (
                <div className="space-y-8 md:space-y-10">
                  {/* Tầng 1: Project Leader Spotlight */}
                  {projectLeader && (
                    <article
                      className={`group max-w-3xl mx-auto rounded-3xl bg-[#FAF6EE] border border-[#1B3B82]/30 hover:border-[#1B3B82] overflow-hidden hover:shadow-[0_14px_34px_rgba(37,41,46,0.09)] hover:-translate-y-1 transition-all duration-300 ease-out grid grid-cols-1 md:grid-cols-12 ${
                        teamGridReveal.visible
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-5'
                      }`}
                    >
                      <div className="md:col-span-5 p-3 pb-0 md:p-3 md:pr-0">
                        <div className="aspect-square md:aspect-auto md:h-full min-h-[260px] w-full rounded-2xl overflow-hidden bg-[#EFE7D8] relative">
                          <MemberPortrait member={projectLeader} large />
                        </div>
                      </div>

                      <div className="md:col-span-7 flex flex-col justify-center p-6 md:p-8">
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FA] border border-[#1B3B82]/20 text-[#1B3B82] font-mono text-[10.5px] font-bold tracking-wider uppercase">
                            {projectLeader.role}
                          </span>

                          <a
                            href={projectLeader.facebookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Facebook của ${projectLeader.name}`}
                            title={`Facebook của ${projectLeader.name}`}
                            className="w-8 h-8 rounded-full text-[#8A847C] hover:bg-[#1B3B82] hover:text-[#F7F2E8] flex items-center justify-center shrink-0 transition-colors"
                          >
                            <FacebookIcon className="w-4 h-4" />
                          </a>
                        </div>

                        <h3 className="font-display mt-4 text-2xl font-extrabold text-[#25292E] tracking-tight leading-snug">
                          {projectLeader.name}
                        </h3>

                        <p className="mt-1 text-sm font-semibold text-[#1B3B82]">
                          {projectLeader.departmentDisplayLabel}
                        </p>

                        <div
                          aria-hidden="true"
                          className="w-12 border-t border-dashed border-[#B93818]/40 my-4"
                        />

                        <p className="font-serif-editorial text-sm text-[#615D57] italic leading-relaxed">
                          &ldquo;{projectLeader.quote}&rdquo;
                        </p>
                      </div>
                    </article>
                  )}

                  {/* Tầng 2: 3 Trưởng ban */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                    {departmentLeaders.map((leader, idx) =>
                      renderPortraitMemberCard(leader, idx + 1, 'h-full')
                    )}
                  </div>

                  {/* Tầng 3: 5 Thành viên */}
                  <div className="flex flex-wrap justify-center gap-6">
                    {regularMembers.map((member, idx) =>
                      renderPortraitMemberCard(
                        member,
                        idx + 4,
                        'w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]'
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
                  {filteredDepartmentMembers.map((member, idx) =>
                    renderPortraitMemberCard(member, idx, 'h-full')
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =======================================================
          CHƯƠNG 3 — KÊU GỌI ĐỒNG HÀNH
         ======================================================= */}
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <section
          ref={chapterJoinRef}
          id="chuong-dong-hanh"
          data-chapter="dong-hanh"
          className="scroll-mt-20"
        >
          <div
            ref={ctaReveal.ref}
            className={`rounded-3xl bg-gradient-to-br from-[#23382B] to-[#2F4A38] text-[#F7F2E8] p-3 sm:p-4 shadow-[0_16px_40px_rgba(35,56,43,0.18)] transition-all duration-700 ease-out ${
              ctaReveal.visible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-5'
            }`}
          >
            <div className="rounded-2xl border border-dashed border-[#F7F2E8]/26 px-5 sm:px-9 lg:px-11 py-8 sm:py-10">
              <div className="max-w-2xl space-y-6">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#E9C496]">
                  ĐỒNG HÀNH CÙNG CHÚNG MÌNH
                </p>

                <h2
                  className="font-display text-2xl sm:text-3xl font-extrabold leading-snug tracking-tight text-[#F7F2E8]"
                  style={{ textWrap: 'balance' }}
                >
                  Biết một cô chú thợ lành nghề gần nhà? Cùng chúng mình nối dài
                  bản đồ nhé.
                </h2>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('community')}
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#D46534] hover:bg-[#BC5326] text-[#F7F2E8] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Tham gia Cộng đồng</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <a
                    href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/18 border border-[#F7F2E8]/30 text-[#F7F2E8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Liên hệ hợp tác / CTV</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
