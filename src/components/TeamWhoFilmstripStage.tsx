import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  LayoutGrid,
  Pause,
  Play,
} from 'lucide-react';
import type { TeamDepartment, TeamMember } from '../data/team';

interface TeamWhoFilmstripStageProps {
  members: TeamMember[];
  selectedDepartment: TeamDepartment | 'Tất cả';
  allMembersCount: number;
}

const COVER_DURATION_MS = 6500;
const MEMBER_DURATION_MS = 10000;
const SPROCKET_COUNT = 20;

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

export function getDepartmentBadgeClasses(dept: TeamDepartment): {
  activePill: string;
  chip: string;
  dot: string;
} {
  switch (dept) {
    case 'Nội dung - Phát triển':
      return {
        activePill: 'bg-[#1B3B82] text-[#F7F2E8] border-[#1B3B82]',
        chip: 'bg-[#E8EEF9] text-[#1B3B82] border-[#1B3B82]/25',
        dot: 'bg-[#1B3B82]',
      };
    case 'Truyền thông Chiến lược':
      return {
        activePill: 'bg-[#D46534] text-[#F7F2E8] border-[#D46534]',
        chip: 'bg-[#FCECE4] text-[#B9461B] border-[#D46534]/30',
        dot: 'bg-[#D46534]',
      };
    case 'Nhân sự - Vận hành':
      return {
        activePill: 'bg-[#4F6B54] text-[#F7F2E8] border-[#4F6B54]',
        chip: 'bg-[#E7EFE8] text-[#35503A] border-[#4F6B54]/30',
        dot: 'bg-[#4F6B54]',
      };
  }
}

function getShortMemberName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return parts.slice(-2).join(' ');
}

function getRoleBadgeMeta(member: TeamMember): {
  label: string;
  className: string;
  isPl: boolean;
} {
  if (member.tier === 'pl') {
    return {
      label: 'PROJECT LEADER',
      className:
        'bg-[#162442] text-[#F7D7C4] border border-[#D46534]/55 shadow-xs',
      isPl: true,
    };
  }
  if (member.tier === 'leader') {
    return {
      label: 'TRƯỞNG BAN',
      className: 'bg-[#FCECE4] text-[#9E3E20] border border-[#D46534]/35',
      isPl: false,
    };
  }
  return {
    label: 'THÀNH VIÊN',
    className: 'bg-[#EFE7D8] text-[#5C564E] border border-[#DFD3C2]',
    isPl: false,
  };
}

function PortraitImage({
  member,
  className,
}: {
  member: TeamMember;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (member.avatarUrl && !hasError) {
    return (
      <img
        src={member.avatarUrl}
        alt={member.name}
        decoding="async"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${member.avatarPosition ?? 'object-top'} ${className ?? ''}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EFE7D8] to-[#DFD3C2] text-[#1B3B82] font-display font-extrabold text-2xl select-none"
    >
      {member.initials}
    </div>
  );
}

function FilmSprocketStrip() {
  return (
    <div
      aria-hidden="true"
      className="h-2.5 flex items-center justify-between gap-2 px-3 sm:px-4 opacity-25 select-none pointer-events-none"
    >
      {Array.from({ length: SPROCKET_COUNT }).map((_, index) => (
        <span
          key={index}
          className={`w-3 sm:w-3.5 h-1.5 rounded-[2px] bg-[#F7F2E8] shrink-0 ${
            index >= 10 ? 'hidden sm:inline-block' : ''
          } ${index >= 16 ? 'sm:hidden md:inline-block' : ''}`}
        />
      ))}
    </div>
  );
}

export function TeamWhoFilmstripStage({
  members,
  selectedDepartment,
  allMembersCount,
}: TeamWhoFilmstripStageProps) {
  const totalSlides = 1 + members.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isManualPaused, setIsManualPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const thumbStripRef = useRef<HTMLDivElement | null>(null);
  const elapsedMsRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const currentDurationMs =
    activeIndex === 0 ? COVER_DURATION_MS : MEMBER_DURATION_MS;

  // Khi đổi bộ lọc ban -> đưa sân khấu êm mượt về Slide 0 (Trang bìa) và reset tiến trình
  useEffect(() => {
    setActiveIndex(0);
    elapsedMsRef.current = 0;
    lastFrameTimeRef.current = null;
    setProgressPercent(0);
  }, [selectedDepartment, members.length]);

  // Chỉ kích hoạt Auto-Play khi khu vực sân khấu thực sự nằm trong viewport
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const safeIndex =
        ((nextIndex % totalSlides) + totalSlides) % totalSlides;
      setActiveIndex(safeIndex);
      elapsedMsRef.current = 0;
      lastFrameTimeRef.current = null;
      setProgressPercent(0);
    },
    [totalSlides]
  );

  const handleNext = useCallback(() => {
    goToSlide(activeIndex + 1);
  }, [activeIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    goToSlide(activeIndex - 1);
  }, [activeIndex, goToSlide]);

  // Cuộn ngang riêng thanh thumbnail (tuyệt đối không kéo cuộn dọc trang khi auto-play)
  useEffect(() => {
    const strip = thumbStripRef.current;
    const thumb = activeThumbRef.current;
    if (!strip || !thumb) return;

    const targetLeft =
      thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
    strip.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [activeIndex]);

  // Auto-play 60fps chính xác tuyệt đối với thanh tiến trình (6.5s bìa / 10s thành viên)
  const isAutoPlayingNow =
    isInView && !isHovered && !isManualPaused && totalSlides > 1;

  useEffect(() => {
    if (!isAutoPlayingNow) {
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const delta = Math.min(120, Math.max(0, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;
      elapsedMsRef.current += delta;

      if (elapsedMsRef.current >= currentDurationMs) {
        elapsedMsRef.current = 0;
        lastFrameTimeRef.current = null;
        setProgressPercent(0);
        setActiveIndex((prev) => (prev + 1) % totalSlides);
        return;
      }

      setProgressPercent((elapsedMsRef.current / currentDurationMs) * 100);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isAutoPlayingNow, currentDurationMs, totalSlides, activeIndex]);

  // Hỗ trợ vuốt ngang trên điện thoại (không cản trở cuộn dọc)
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = e.changedTouches[0];
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    // Chỉ chuyển slide khi cử chỉ vuốt ngang rõ rệt
    if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const formattedMemberTotal = useMemo(
    () => String(members.length).padStart(2, '0'),
    [members.length]
  );

  const counterLabel =
    activeIndex === 0
      ? 'BÌA'
      : `${String(activeIndex).padStart(2, '0')} / ${formattedMemberTotal}`;

  return (
    <div ref={stageContainerRef} className="space-y-4">
      {/* KHUNG SÂN KHẤU DẢI PHIM 35MM */}
      <div
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            handleNext();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            handlePrev();
          }
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="max-w-5xl mx-auto rounded-3xl bg-[#162442] p-2 sm:p-3 shadow-2xl border border-[#2A3B63] relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D46534]"
      >
        {/* Hàng lỗ đục phim 35mm phía trên */}
        <FilmSprocketStrip />

        {/* Cửa sổ khung hình & Đường ray kéo ngang */}
        <div className="relative overflow-hidden rounded-2xl my-1.5 sm:my-2">
          <div
            className="flex items-stretch transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {/* SLIDE 0: TRANG BÌA TỔNG QUAN (TITLE + 9 ẢNH BẤM ĐƯỢC) */}
            <div className="w-full shrink-0 flex">
              <div className="w-full bg-gradient-to-br from-[#162442] via-[#1B3B82] to-[#13203B] text-[#F7F2E8] rounded-2xl p-5 sm:p-8 md:p-10 xl:px-14 min-h-[440px] grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
                {/* Cột trái: Cụm Title Editorial */}
                <div className="lg:col-span-5 flex flex-col justify-center text-left">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4A27E]">
                    FRAME 00 · CUỘN PHIM ĐỘI NGŨ
                  </span>

                  <h3 className="mt-3 leading-[1.12]">
                    <span className="block font-display font-extrabold text-3xl sm:text-4xl text-[#FAF6EE] tracking-tight">
                      {selectedDepartment === 'Tất cả'
                        ? `${allMembersCount} mảnh ghép`
                        : `${members.length} mảnh ghép`}
                    </span>
                    <span className="block font-serif-editorial italic text-2xl sm:text-[32px] text-[#F7D7C4] mt-1">
                      {selectedDepartment === 'Tất cả'
                        ? 'của Team WHO'
                        : `Ban ${selectedDepartment}`}
                    </span>
                  </h3>

                  <p className="text-sm text-[#E6DFD3]/80 mt-3.5 leading-relaxed">
                    Chạm vào bất kỳ gương mặt nào bên cạnh để kéo dải phim đến
                    câu chuyện của thành viên đó, hoặc để cuộn phim tự chuyển
                    chậm rãi.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => goToSlide(1)}
                      disabled={members.length === 0}
                      className="rounded-full bg-[#D46534] hover:bg-[#BC5326] disabled:opacity-50 text-[#FAF6EE] px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-[0_8px_20px_rgba(212,101,52,0.32)] hover:-translate-y-0.5"
                    >
                      <span>Bắt đầu xem lần lượt</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Cột phải: Lưới 9 ảnh chân dung tương tác (3x3) */}
                <div className="lg:col-span-7">
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                    {members.map((member, memberIdx) => {
                      const frameCode = String(memberIdx + 1).padStart(2, '0');
                      const shortName = getShortMemberName(member.name);
                      const isLeaderOrPl =
                        member.tier === 'pl' || member.tier === 'leader';

                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => goToSlide(memberIdx + 1)}
                          aria-label={`Xem tiêu điểm ${member.name}`}
                          className="aspect-square sm:aspect-[4/3] rounded-xl overflow-hidden relative group cursor-pointer border border-white/15 hover:border-[#F4A27E] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl bg-[#0F1B33] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4A27E]"
                        >
                          <PortraitImage
                            member={member}
                            className="transition-transform duration-500 ease-out group-hover:scale-110"
                          />

                          {/* Tem số thứ tự 01 -> 09 */}
                          <span className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 px-1.5 py-0.5 rounded-md bg-[#162442]/75 backdrop-blur-xs text-[#FAF6EE] font-mono text-[10px] font-bold tracking-wider">
                            {frameCode}
                          </span>

                          {/* Nhãn tên ngắn + vai trò dưới đáy ảnh */}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1426]/92 via-[#0B1426]/55 to-transparent pt-6 pb-2 px-2 sm:px-2.5">
                            <p className="font-display text-[11px] sm:text-xs font-bold text-[#FAF6EE] leading-tight truncate">
                              {shortName}
                            </p>
                            {isLeaderOrPl && (
                              <p className="font-mono text-[9px] sm:text-[9.5px] uppercase tracking-wider text-[#F4A27E] truncate mt-0.5">
                                {member.tier === 'pl'
                                  ? 'Project Leader'
                                  : 'Trưởng ban'}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* SLIDE 1 .. N: TRANG TIÊU ĐIỂM TỪNG THÀNH VIÊN */}
            {members.map((member, memberIdx) => {
              const roleMeta = getRoleBadgeMeta(member);
              const frameLabel = `FRAME ${String(memberIdx + 1).padStart(2, '0')} / ${formattedMemberTotal}`;

              return (
                <div key={member.id} className="w-full shrink-0 flex">
                  <div className="w-full bg-[#FAF6EE] text-[#25292E] rounded-2xl p-5 sm:p-8 md:p-10 xl:px-14 min-h-[440px] grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
                    {/* Cột trái: Khung ảnh chân dung lớn sắc nét */}
                    <div className="md:col-span-5">
                      <div className="aspect-square sm:aspect-[4/5] max-h-[380px] w-full rounded-2xl overflow-hidden shadow-lg border border-[#E2D6C5] bg-[#EFE7D8] relative">
                        <PortraitImage member={member} />
                        <span className="absolute top-3 left-3 bg-[#162442]/82 backdrop-blur-xs text-[#FAF6EE] font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full tracking-wider">
                          {frameLabel}
                        </span>
                      </div>
                    </div>

                    {/* Cột phải: Vai trò, Ban chuyên môn, Tên & Câu Quote tâm điểm */}
                    <div className="md:col-span-7 flex flex-col justify-center">
                      {/* Hàng huy hiệu vai trò + chip Ban phân màu */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] ${roleMeta.className}`}
                        >
                          {roleMeta.isPl && (
                            <Crown className="w-3.5 h-3.5 text-[#F4A27E] shrink-0" />
                          )}
                          <span>{roleMeta.label}</span>
                        </span>

                        {member.departments.map((dept) => {
                          const deptClasses = getDepartmentBadgeClasses(dept);
                          return (
                            <span
                              key={dept}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${deptClasses.chip}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${deptClasses.dot}`}
                              />
                              <span>{dept}</span>
                            </span>
                          );
                        })}
                      </div>

                      {/* Tên đầy đủ + nút Facebook giữ nguyên dữ liệu thật */}
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#162442] tracking-tight leading-snug">
                          {member.name}
                        </h3>

                        {member.facebookUrl && (
                          <a
                            href={member.facebookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Facebook của ${member.name}`}
                            title={`Facebook của ${member.name}`}
                            className="w-9 h-9 rounded-full bg-[#EFE7D8] hover:bg-[#1B3B82] text-[#615D57] hover:text-[#FAF6EE] border border-[#E2D6C5] hover:border-[#1B3B82] flex items-center justify-center shrink-0 transition-colors"
                          >
                            <FacebookIcon className="w-4 h-4" />
                          </a>
                        )}
                      </div>

                      {member.departmentDisplayLabel && (
                        <p className="mt-1 text-xs sm:text-sm font-medium text-[#615D57]">
                          {member.departmentDisplayLabel}
                        </p>
                      )}

                      {/* Khối Câu Quote Tâm Điểm */}
                      <div className="mt-5 p-5 sm:p-6 rounded-2xl bg-[#EFE7D8]/85 border-l-4 border-[#D46534] relative overflow-hidden">
                        <span
                          aria-hidden="true"
                          className="font-serif-editorial text-7xl sm:text-8xl leading-none text-[#D46534]/15 absolute -top-2 right-4 select-none pointer-events-none"
                        >
                          &ldquo;
                        </span>
                        <p className="font-serif-editorial italic text-base sm:text-lg leading-relaxed text-[#25292E] relative z-10">
                          &ldquo;{member.quote}&rdquo;
                        </p>
                      </div>

                      {/* Chân cột phải */}
                      <div className="mt-6 pt-4 border-t border-dashed border-[#DFD3C2] flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#615D57]">
                          TEAM WHO · KDO441 FTU2
                        </span>

                        <button
                          type="button"
                          onClick={() => goToSlide(0)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3B82] hover:text-[#D46534] transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>
                            Về bìa {members.length} thành viên
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mũi tên mép hai bên trên màn hình rộng (không che chữ) */}
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Khung hình trước"
                className="hidden xl:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#162442]/75 hover:bg-[#D46534] text-[#FAF6EE] border border-white/20 items-center justify-center backdrop-blur-xs transition-all opacity-75 hover:opacity-100 shadow-md"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Khung hình kế tiếp"
                className="hidden xl:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#162442]/75 hover:bg-[#D46534] text-[#FAF6EE] border border-white/20 items-center justify-center backdrop-blur-xs transition-all opacity-75 hover:opacity-100 shadow-md"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Hàng lỗ đục phim 35mm phía dưới */}
        <FilmSprocketStrip />

        {/* Thanh tiến trình mảnh ngay đáy khung sân khấu */}
        <div
          aria-hidden="true"
          className="mt-1.5 h-1 w-full rounded-full bg-white/15 overflow-hidden"
        >
          <div
            className="h-full bg-[#D46534] rounded-full transition-[width] duration-75 ease-linear"
            style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
          />
        </div>
      </div>

      {/* THANH NÚT ĐIỀU KHIỂN & DẢI PHIM CHỌN NHANH (BOTTOM FILMSTRIP BAR) */}
      <div className="max-w-5xl mx-auto space-y-3">
        {/* Hàng điều khiển */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold tracking-wider px-3 py-1.5 rounded-full bg-[#162442] text-[#FAF6EE] tabular-nums">
              {counterLabel}
            </span>

            <button
              type="button"
              onClick={() => setIsManualPaused((prev) => !prev)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isManualPaused
                  ? 'bg-[#FCECE4] border-[#D46534]/40 text-[#9E3E20]'
                  : 'bg-[#FAF6EE] border-[#DFD3C2] text-[#25292E] hover:border-[#1B3B82]/50'
              }`}
            >
              {isManualPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Đang dừng</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Tự chuyển</span>
                </>
              )}
            </button>

            <span className="hidden sm:inline font-mono text-[11px] text-[#615D57]">
              {isManualPaused
                ? 'Đã khóa tự chuyển'
                : isHovered
                  ? 'Tạm dừng khi rê chuột'
                  : activeIndex === 0
                    ? '6.5s / khung bìa'
                    : '10s / thành viên'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#FAF6EE] hover:bg-[#162442] text-[#25292E] hover:text-[#FAF6EE] border border-[#DFD3C2] hover:border-[#162442] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#1B3B82] hover:bg-[#142D66] text-[#FAF6EE] border border-[#1B3B82] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>Sau</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dải cuộn phim chọn nhanh (Clickable Thumbnail Filmstrip) */}
        <div
          ref={thumbStripRef}
          role="tablist"
          aria-label="Chọn nhanh khung hình thành viên Team WHO"
          className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto no-scrollbar py-2 px-1"
        >
          {/* Ô Bìa (9) */}
          <button
            ref={activeIndex === 0 ? activeThumbRef : null}
            type="button"
            role="tab"
            aria-selected={activeIndex === 0}
            onClick={() => goToSlide(0)}
            title={`Trang bìa (${members.length} thành viên)`}
            className={`shrink-0 w-[68px] rounded-xl p-1.5 border transition-all duration-200 flex flex-col items-center gap-1 ${
              activeIndex === 0
                ? 'bg-[#162442] text-[#FAF6EE] border-[#D46534] ring-2 ring-[#D46534] scale-105 opacity-100 shadow-md'
                : 'bg-[#FAF6EE] text-[#5C564E] border-[#DFD3C2] opacity-65 hover:opacity-100 hover:border-[#1B3B82]/40'
            }`}
          >
            <span
              className={`w-11 h-11 rounded-lg flex items-center justify-center ${
                activeIndex === 0
                  ? 'bg-[#1B3B82] text-[#F4A27E]'
                  : 'bg-[#EFE7D8] text-[#1B3B82]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </span>
            <span className="font-mono text-[10px] font-bold leading-none whitespace-nowrap">
              Bìa ({members.length})
            </span>
          </button>

          {/* 9 ô ảnh thumbnail từng thành viên */}
          {members.map((member, memberIdx) => {
            const slideIdx = memberIdx + 1;
            const isActive = activeIndex === slideIdx;
            const shortName = getShortMemberName(member.name);

            return (
              <button
                key={member.id}
                ref={isActive ? activeThumbRef : null}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => goToSlide(slideIdx)}
                title={`${member.name} — ${member.role}`}
                className={`shrink-0 w-[68px] rounded-xl p-1.5 border transition-all duration-200 flex flex-col items-center gap-1 ${
                  isActive
                    ? 'bg-[#FAF6EE] text-[#162442] border-[#D46534] ring-2 ring-[#D46534] scale-105 opacity-100 shadow-md'
                    : 'bg-[#FAF6EE] text-[#5C564E] border-[#DFD3C2] opacity-65 hover:opacity-100 hover:border-[#1B3B82]/40'
                }`}
              >
                <span className="w-11 h-11 rounded-lg overflow-hidden bg-[#EFE7D8] block relative">
                  <PortraitImage member={member} />
                </span>
                <span className="font-display text-[10px] font-semibold leading-none truncate w-full text-center">
                  {shortName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
