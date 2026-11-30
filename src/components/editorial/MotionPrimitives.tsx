import { useEffect, useRef, useState, type ReactNode } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Hook quan sát phần tử đi vào viewport (1 lần) với tôn trọng prefers-reduced-motion.
 */
function useInViewOnce(rootMargin = '0px 0px -48px 0px') {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.08 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return { ref, visible };
}

/**
 * 1. Scroll-triggered Fade Up (18px -> 0, duration-700 ease-out)
 */
export function RevealUp({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const { ref, visible } = useInViewOnce();

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: visible ? `${delayMs}ms` : '0ms',
      }}
      className={`transition-[opacity,transform] duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-[18px]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * 2. Typography Reveal: từng dòng chữ Display trồi gọn mà KHÔNG cắt dấu tiếng Việt hay chân chữ
 */
export function RevealText({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const { ref, visible } = useInViewOnce('0px 0px -10px 0px');
  const [revealFinished, setRevealFinished] = useState<boolean>(() =>
    prefersReducedMotion()
  );

  useEffect(() => {
    if (!visible || revealFinished) return;
    const timer = window.setTimeout(() => {
      setRevealFinished(true);
    }, delayMs + 740);
    return () => window.clearTimeout(timer);
  }, [visible, revealFinished, delayMs]);

  return (
    <span
      ref={ref}
      className={`block ${
        revealFinished ? 'overflow-visible' : 'overflow-hidden'
      } py-[0.22em] -my-[0.22em] px-[0.06em] -mx-[0.06em] ${className}`}
    >
      <span
        style={{
          transitionDelay: visible ? `${delayMs}ms` : '0ms',
        }}
        className={`inline-block w-full transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-[105%] opacity-0'
        }`}
      >
        {children}
      </span>
    </span>
  );
}

/**
 * 3. Image Mask Reveal: mở màn ảnh documentary bằng clip-path + scale(1.06 -> 1)
 */
export function RevealImage({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const { ref, visible } = useInViewOnce('0px 0px -24px 0px');

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <div
        style={{
          clipPath: visible ? 'inset(0% 0% 0% 0%)' : 'inset(8% 0% 8% 0%)',
          transitionDelay: visible ? `${delayMs}ms` : '0ms',
        }}
        className={`w-full h-full transition-[clip-path,transform,opacity] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          visible ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-75'
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * 4. SVG Thread Drawing Animation: đường chỉ đỏ uốn lượn tự vẽ từ trái sang phải khi cuộn vào khung nhìn
 */
export function RedThreadDivider({
  className = '',
  color = '#AD2E24',
  label,
}: {
  className?: string;
  color?: string;
  label?: string;
}) {
  const { ref, visible } = useInViewOnce('0px 0px -20px 0px');

  return (
    <div
      ref={ref}
      className={`w-full flex items-center gap-4 select-none ${className}`}
      aria-hidden={!label}
    >
      <svg
        viewBox="0 0 1200 28"
        fill="none"
        preserveAspectRatio="none"
        className="w-full h-6 overflow-visible"
      >
        <path
          d="M 0 14 C 120 4, 210 24, 340 14 C 470 4, 590 25, 720 13 C 850 2, 980 24, 1200 13"
          stroke={color}
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeDasharray="1350"
          strokeDashoffset={visible ? 0 : 1350}
          style={{
            transition: 'stroke-dashoffset 1350ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        <circle
          cx="1196"
          cy="13"
          r="2.6"
          fill={color}
          style={{
            opacity: visible ? 1 : 0,
            transition: 'opacity 300ms ease 950ms',
          }}
        />
      </svg>
      {label && (
        <span className="shrink-0 font-sans text-[10.5px] uppercase tracking-[0.1em] text-[#AD2E24] font-semibold whitespace-nowrap">
          {label}
        </span>
      )}
    </div>
  );
}

/**
 * 5. Subtle Parallax (±14px theo scrollY qua requestAnimationFrame — chỉ chạy trên Desktop, tự tắt khi prefers-reduced-motion)
 */
export function ParallaxMedia({
  children,
  maxOffset = 14,
  className = '',
}: {
  children: ReactNode;
  maxOffset?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const isDesktop = () => window.innerWidth >= 1024;
    if (!isDesktop()) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = containerRef.current;
      if (!el || !isDesktop()) {
        setOffsetY(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const progress = (rect.top + rect.height / 2 - viewportH / 2) / viewportH;
      const clamped = Math.max(-1, Math.min(1, progress));
      setOffsetY(Number((clamped * maxOffset).toFixed(2)));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [maxOffset]);

  return (
    <div
      ref={containerRef}
      style={{
        transform: offsetY !== 0 ? `translate3d(0, ${offsetY}px, 0)` : undefined,
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * 6. Editorial Link kiểu tạp chí gạch chân mảnh kèm mũi tên ↳
 */
export function EditorialLink({
  children,
  onClick,
  href,
  tone = 'ink',
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: 'ink' | 'terracotta' | 'indigo' | 'orange' | 'cream';
  className?: string;
}) {
  const toneClass =
    tone === 'terracotta'
      ? 'text-[#AD2E24] hover:text-[#1E1C1A]'
      : tone === 'indigo'
        ? 'text-[#19338A] hover:text-[#AD2E24]'
        : tone === 'orange'
          ? 'text-[#EA652B] hover:text-[#F5EFE6]'
          : tone === 'cream'
            ? 'text-[#F5EFE6] hover:text-[#EA652B]'
            : 'text-[#1E1C1A] hover:text-[#AD2E24]';

  const baseClass = `editorial-underline font-sans text-[11px] sm:text-xs font-semibold uppercase tracking-[0.1em] py-1.5 transition-colors whitespace-nowrap ${toneClass} ${className}`;

  if (href) {
    return (
      <a href={href} className={baseClass}>
        <span>{children}</span>
        <span aria-hidden="true" className="text-sm leading-none">
          ↳
        </span>
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={baseClass}>
      <span>{children}</span>
      <span aria-hidden="true" className="text-sm leading-none">
        ↳
      </span>
    </button>
  );
}
