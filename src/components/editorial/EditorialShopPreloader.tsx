import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';

export const INTRO_SEEN_STORAGE_KEY = 'gtqt_intro_seen';

type PreloaderStage = 1 | 2 | 3 | 4 | 5 | 6;

interface EditorialShopPreloaderProps {
  /** Gọi khi hoạt cảnh hoàn tất (5000ms) hoặc khi người dùng bấm Bỏ qua */
  onComplete: () => void;
}

export const MOBILE_PRELOADER_MEDIA_QUERY = '(max-width: 767px)';

const PRIMARY_COLOR_IMAGE = '/assets/aistudio/intro_color.jpg';
const FALLBACK_COLOR_IMAGE = '/intro-color.jpg';
const PRIMARY_SKETCH_IMAGE = '/assets/aistudio/intro_sketch.jpg';
const FALLBACK_SKETCH_IMAGE = '/intro-sketch.jpg';

const NEWSPRINT_GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='gtqtPaperGrain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23gtqtPaperGrain)' opacity='0.55'/%3E%3C/svg%3E\")";

export function isMobilePreloaderViewport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia(MOBILE_PRELOADER_MEDIA_QUERY).matches;
  } catch {
    return window.innerWidth < 768;
  }
}

/**
 * Kiểm tra điều kiện tự động phát màn mở màn khi người dùng lần đầu vào web:
 * - Tắt hoàn toàn trên điện thoại (< 768px) để không nháy hình, không khóa cuộn
 * - Chỉ chạy 1 lần / phiên (sessionStorage 'gtqt_intro_seen')
 * - Tự động bỏ qua nếu truy cập trực tiếp /thuyet-trinh hoặc /quan-tri
 * - Tôn trọng prefers-reduced-motion: reduce
 */
export function shouldAutoPlayEditorialIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (isMobilePreloaderViewport()) return false;

  try {
    const pathname = (window.location.pathname || '/').toLowerCase();
    if (
      pathname === '/thuyet-trinh' ||
      pathname.startsWith('/thuyet-trinh/') ||
      pathname === '/quan-tri' ||
      pathname.startsWith('/quan-tri/')
    ) {
      return false;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }

    if (window.sessionStorage.getItem(INTRO_SEEN_STORAGE_KEY) === 'true') {
      return false;
    }
  } catch {
    return false;
  }

  return true;
}

export function markEditorialIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_STORAGE_KEY, 'true');
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
}

/**
 * Con dấu mộc tròn đỏ Terracotta (#AD2E24) xoay -14deg cho Chặng 5
 */
function PublishedVintageStamp() {
  return (
    <svg
      viewBox="0 0 220 220"
      className="w-full h-full drop-shadow-[0_3px_8px_rgba(173,46,36,0.24)] select-none"
      aria-label="Con dấu Đã Xuất Bản 2026 - Góc Thợ Quanh Ta Sài Gòn"
    >
      <defs>
        <filter
          id="gtqt-photo-stamp-distress"
          x="-8%"
          y="-8%"
          width="116%"
          height="116%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.11"
            numOctaves="2"
            seed="7"
            result="stampNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="stampNoise"
            scale="1.5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <path
          id="gtqtPhotoStampOuterArc"
          d="M 28,128 A 84,84 0 1,1 192,128"
          fill="none"
        />
        <path
          id="gtqtPhotoStampBottomArc"
          d="M 186,128 A 78,78 0 0,1 34,128"
          fill="none"
        />
      </defs>

      <g filter="url(#gtqt-photo-stamp-distress)" fill="#AD2E24" stroke="#AD2E24">
        {/* Nền giấy kem mờ nhẹ giúp mộc nổi sắc nét khi đè góc khung ảnh */}
        <circle
          cx="110"
          cy="110"
          r="102"
          fill="#F5EFE6"
          fillOpacity="0.86"
          stroke="none"
        />

        {/* Viền đôi cổ điển của con dấu báo giấy */}
        <circle cx="110" cy="110" r="100" fill="none" strokeWidth="4" />
        <circle
          cx="110"
          cy="110"
          r="92"
          fill="none"
          strokeWidth="1.3"
          strokeDasharray="5 2.5"
        />
        <circle cx="110" cy="110" r="64" fill="none" strokeWidth="2.1" />

        {/* Chữ uốn vòng ngoài */}
        <text
          stroke="none"
          fontSize="10.4"
          fontWeight="800"
          letterSpacing="1.1"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          <textPath
            href="#gtqtPhotoStampOuterArc"
            startOffset="50%"
            textAnchor="middle"
          >
            ★ GÓC THỢ QUANH TA · SÀI GÒN ★
          </textPath>
        </text>

        {/* Điểm nhấn cân đối phần đáy vòng mộc */}
        <text
          stroke="none"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="2.4"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          <textPath
            href="#gtqtPhotoStampBottomArc"
            startOffset="50%"
            textAnchor="middle"
          >
            SỐ ĐẶC BIỆT
          </textPath>
        </text>

        {/* Hai đường kẻ ngang kẹp chữ trung tâm */}
        <line x1="54" y1="87" x2="166" y2="87" strokeWidth="1.5" />
        <line x1="54" y1="133" x2="166" y2="133" strokeWidth="1.5" />

        {/* Nội dung trung tâm in đậm */}
        <text
          x="110"
          y="108"
          textAnchor="middle"
          stroke="none"
          fontSize="15.5"
          fontWeight="800"
          letterSpacing="0.7"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          ĐÃ XUẤT BẢN
        </text>
        <text
          x="110"
          y="126"
          textAnchor="middle"
          stroke="none"
          fontSize="13.5"
          fontWeight="800"
          letterSpacing="2.6"
          fontFamily="'Playfair Display', Georgia, serif"
        >
          · 2026 ·
        </text>
      </g>
    </svg>
  );
}

/**
 * Màn hình mở màn EditorialShopPreloader (6 chặng · 5000ms) dựa trên 2 bức tranh vẽ tay thật:
 * - Chặng 1 (0–1100ms): Cửa cuốn sắt nan ngang vintage xanh lam kéo mở từ dưới lên trên.
 * - Chặng 2 (1100–1900ms): Máy quay lùi nhẹ scale(1.05 -> 1) + quầng đèn trần ấm, dừng hình & chớp sáng ở 1850ms.
 * - Chặng 3 (1900–2800ms): Quét chéo clip-path từ bản màu sang bản nét vẽ mực in trên nền giấy cổ.
 * - Chặng 4 (2800–3600ms): Khung tranh thu gọn mượt vào ô ảnh 16:9 giữa trang nhất báo 3 cột Saigon Editorial.
 * - Chặng 5 (3600–4300ms): Con dấu mộc đỏ Terracotta (-14deg) dập xuống kèm nhịp rung giấy 1.5px.
 * - Chặng 6 (4300–5000ms): Giữ nhịp nhìn trọn trang báo rồi kéo trượt lên trên để lộ Trang chủ.
 */
export function EditorialShopPreloader({
  onComplete,
}: EditorialShopPreloaderProps) {
  // Kiểm tra đồng bộ ngay lần render đầu tiên: nếu là điện thoại (< 768px) thì trả về null ngay lập tức
  const [isDone, setIsDone] = useState<boolean>(() =>
    isMobilePreloaderViewport()
  );
  const [stage, setStage] = useState<PreloaderStage>(1);
  const [isFrozen, setIsFrozen] = useState(false);
  const [showFreezeFlash, setShowFreezeFlash] = useState(false);
  const [isExitingNow, setIsExitingNow] = useState(false);
  const [colorSrc, setColorSrc] = useState(PRIMARY_COLOR_IMAGE);
  const [sketchSrc, setSketchSrc] = useState(PRIMARY_SKETCH_IMAGE);

  const slotRef = useRef<HTMLDivElement | null>(null);
  const [fullScreenTransform, setFullScreenTransform] = useState<string>(
    'translate3d(0px, 0px, 0) scale(1.8)'
  );
  const [isMeasured, setIsMeasured] = useState(false);
  const completedRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsDone(true);
    markEditorialIntroSeen();
    onComplete();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    if (completedRef.current) return;
    setIsExitingNow(true);
    window.setTimeout(() => {
      finishIntro();
    }, 260);
  }, [finishIntro]);

  // Nếu khởi tạo trên điện thoại (< 768px), báo hoàn tất để component cha gỡ sạch sẽ
  useEffect(() => {
    if (isDone && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [isDone, onComplete]);

  // Khóa cuộn body & theo dõi co trình duyệt xuống < 768px giữa chừng
  useEffect(() => {
    if (isDone) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const mediaQuery = window.matchMedia?.(MOBILE_PRELOADER_MEDIA_QUERY);
    const handleViewportChange = (event?: MediaQueryListEvent) => {
      const isNowMobile = event ? event.matches : isMobilePreloaderViewport();
      if (isNowMobile) {
        finishIntro();
      }
    };

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleViewportChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleViewportChange);
      }
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', handleViewportChange);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(handleViewportChange);
        }
      }
    };
  }, [isDone, handleSkip, finishIntro]);

  // Tính toán chính xác transform từ vị trí ô ảnh 16:9 giữa tờ báo -> phủ trọn màn hình (Chặng 1 -> 3)
  const measureSlotToViewport = useCallback(() => {
    const slotEl = slotRef.current;
    if (!slotEl) return;

    const rect = slotEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dx = vw / 2 - (rect.left + rect.width / 2);
    const dy = vh / 2 - (rect.top + rect.height / 2);
    const scale = Math.max(vw / rect.width, vh / rect.height) * 1.015;

    setFullScreenTransform(
      `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
    );
    setIsMeasured(true);
  }, []);

  useLayoutEffect(() => {
    if (isDone) return;
    measureSlotToViewport();
    window.addEventListener('resize', measureSlotToViewport);
    return () => {
      window.removeEventListener('resize', measureSlotToViewport);
    };
  }, [isDone, measureSlotToViewport]);

  // Lịch trình 6 chặng chuẩn xác tổng 5000ms
  useEffect(() => {
    if (isDone || isExitingNow) return;

    const timers: number[] = [
      // Chặng 2 (1100ms): Không gian sáng ấm & máy quay lùi chậm
      window.setTimeout(() => setStage(2), 1100),
      // Mốc 1850ms: Ngưng đọng (freeze) + chớp sáng phim siêu dịu 180ms
      window.setTimeout(() => {
        setIsFrozen(true);
        setShowFreezeFlash(true);
      }, 1850),
      // Chặng 3 (1900ms): Quét biến hóa từ bản màu sang bản nét vẽ
      window.setTimeout(() => setStage(3), 1900),
      // Tắt lớp chớp sáng sau 180ms
      window.setTimeout(() => setShowFreezeFlash(false), 2050),
      // Chặng 4 (2800ms): Thu gọn lồng vào trang nhất tờ báo
      window.setTimeout(() => setStage(4), 2800),
      // Chặng 5 (3600ms): Đóng mộc đỏ Vintage + rung giấy 1.5px
      window.setTimeout(() => setStage(5), 3600),
      // Chặng 6 (4350ms): Sau khi giữ mắt nhìn trọn trang báo đã đóng mộc, kéo trượt lên trên (650ms)
      window.setTimeout(() => setStage(6), 4350),
      // Mốc 5000ms: Unmount sạch sẽ, mở khóa cuộn và lưu sessionStorage
      window.setTimeout(() => finishIntro(), 5000),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isDone, finishIntro, isExitingNow]);

  if (isDone) {
    return null;
  }

  const isLampWarm = stage === 2;
  const isSketching = stage >= 3;
  const isFramed = stage >= 4;
  const isStamped = stage >= 5;
  const isSlidingOut = stage === 6 || isExitingNow;

  const frameTransformStyle: CSSProperties = {
    transform: isFramed
      ? 'translate3d(0px, 0px, 0) scale(1)'
      : fullScreenTransform,
    transition: isMeasured
      ? 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'none',
    transformOrigin: 'center center',
    willChange: 'transform',
  };

  // Máy quay lùi chậm mượt mà ở Chặng 2 (1.05 -> 1) và dừng cứng ở 1850ms
  const cameraScaleStyle: CSSProperties = {
    transform: stage === 1 ? 'scale(1.05)' : 'scale(1)',
    transition:
      stage === 2 && !isFrozen
        ? 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'none',
    willChange: 'transform',
  };

  const paperBarsLeft = [
    'w-full',
    'w-[92%]',
    'w-[86%]',
    'w-full',
    'w-[78%]',
    'w-[95%]',
    'w-[88%]',
    'w-[82%]',
    'w-full',
    'w-[66%]',
  ];

  const paperBarsRight = [
    'w-[94%]',
    'w-full',
    'w-[84%]',
    'w-[90%]',
    'w-[76%]',
    'w-full',
    'w-[86%]',
    'w-[93%]',
    'w-[72%]',
    'w-[80%]',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Màn hình mở màn Góc Thợ Quanh Ta"
      className="fixed inset-0 z-[2000] overflow-hidden select-none"
      style={{
        transform: isSlidingOut
          ? 'translate3d(0, -105%, 0)'
          : 'translate3d(0, 0, 0)',
        transition: isExitingNow
          ? 'transform 260ms cubic-bezier(0.76, 0, 0.24, 1), opacity 240ms ease'
          : 'transform 650ms cubic-bezier(0.76, 0, 0.24, 1)',
        boxShadow: isSlidingOut
          ? '0 28px 72px rgba(30, 28, 26, 0.32)'
          : 'none',
        willChange: 'transform',
      }}
    >
      {/* Keyframes nội bộ riêng cho hoạt cảnh 2 tranh thật — không đụng vào file CSS khác */}
      <style>{`
        @keyframes gtqtPhotoShutterLift {
          0% {
            transform: translate3d(0, 0%, 0);
          }
          100% {
            transform: translate3d(0, -102%, 0);
          }
        }

        @keyframes gtqtPhotoLampBreath {
          0%, 100% {
            opacity: 0.72;
            transform: translate(-50%, -50%) scale(0.98);
          }
          35% {
            opacity: 0.96;
            transform: translate(-50%, -50%) scale(1.05);
          }
          65% {
            opacity: 0.8;
            transform: translate(-50%, -50%) scale(1);
          }
          85% {
            opacity: 0.94;
            transform: translate(-50%, -50%) scale(1.03);
          }
        }

        @keyframes gtqtPhotoFreezeFlash {
          0% {
            opacity: 0;
          }
          36% {
            opacity: 0.3;
          }
          100% {
            opacity: 0;
          }
        }

        @keyframes gtqtPhotoSketchClipWipe {
          0% {
            clip-path: polygon(0 0, 0 0, -15% 100%, 0 100%);
          }
          100% {
            clip-path: polygon(0 0, 115% 0, 100% 100%, 0 100%);
          }
        }

        @keyframes gtqtPhotoWipeBeam {
          0% {
            left: -14%;
            opacity: 0;
          }
          10% {
            opacity: 0.92;
          }
          88% {
            opacity: 0.88;
          }
          100% {
            left: 112%;
            opacity: 0;
          }
        }

        @keyframes gtqtPhotoStampSlam {
          0% {
            opacity: 0;
            transform: rotate(-14deg) scale(2.1);
          }
          60% {
            opacity: 1;
            transform: rotate(-14deg) scale(0.95);
          }
          100% {
            opacity: 0.96;
            transform: rotate(-14deg) scale(1);
          }
        }

        @keyframes gtqtPhotoPaperShake {
          0% {
            transform: translate3d(0, 0, 0);
          }
          24% {
            transform: translate3d(1.5px, 1.5px, 0);
          }
          54% {
            transform: translate3d(-1.5px, -1px, 0);
          }
          80% {
            transform: translate3d(1px, -0.5px, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }

        .gtqt-photo-shutter {
          animation: gtqtPhotoShutterLift 1050ms cubic-bezier(0.22, 1, 0.36, 1) 30ms forwards;
          will-change: transform;
        }

        .gtqt-photo-lamp-glow {
          animation: gtqtPhotoLampBreath 1.2s ease-in-out infinite;
          will-change: opacity, transform;
        }

        .gtqt-photo-freeze-flash {
          animation: gtqtPhotoFreezeFlash 180ms ease-out forwards;
          will-change: opacity;
        }

        .gtqt-photo-sketch-wipe {
          animation: gtqtPhotoSketchClipWipe 850ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
          will-change: clip-path;
        }

        .gtqt-photo-wipe-beam {
          animation: gtqtPhotoWipeBeam 850ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
          will-change: left, opacity;
        }

        .gtqt-photo-stamp-slam {
          transform-origin: center;
          animation: gtqtPhotoStampSlam 320ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform, opacity;
        }

        .gtqt-photo-paper-shake {
          animation: gtqtPhotoPaperShake 150ms linear 185ms 1;
        }
      `}</style>

      {/* Nền giấy vintage #F5EFE6 mở ra từ Chặng 3-4, trước đó là nền tối ấm cửa tiệm */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          backgroundColor: isSketching ? '#F5EFE6' : '#132257',
        }}
      />

      {/* Lớp vân giấy báo cổ nhẹ bao phủ toàn nền tờ báo */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700 mix-blend-multiply"
        style={{
          backgroundImage: NEWSPRINT_GRAIN_DATA_URI,
          opacity: isFramed ? 0.22 : 0,
        }}
      />

      {/* Nút Bỏ qua gọn ở góc trên phải (z-[2100]) */}
      <button
        type="button"
        onClick={handleSkip}
        className={`fixed top-5 right-6 z-[2100] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-sans font-semibold tracking-wide transition-all duration-300 backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA652B] ${
          isFramed
            ? 'bg-[#F5EFE6]/92 text-[#1E1C1A] border border-[#1E1C1A]/28 hover:bg-[#132257] hover:text-[#F5EFE6] hover:border-[#132257]'
            : 'bg-[#132257]/72 text-[#F5EFE6] border border-[#F5EFE6]/28 hover:bg-[#EA652B] hover:border-[#EA652B]'
        }`}
      >
        <span>Bỏ qua</span>
        <span aria-hidden="true">↗</span>
      </button>

      {/* TRANG NHẤT TỜ BÁO GIẤY SAIGON EDITORIAL (#F5EFE6) */}
      <div
        className={`relative w-full h-full flex items-center justify-center p-5 lg:p-8 ${
          isStamped ? 'gtqt-photo-paper-shake' : ''
        }`}
      >
        <div
          className="relative w-full max-w-[1080px] bg-[#F5EFE6] text-[#1E1C1A] px-7 py-6 lg:px-10 lg:py-7 overflow-visible transition-all duration-500"
          style={{
            border: isFramed
              ? '1px solid rgba(30, 28, 26, 0.24)'
              : '1px solid transparent',
            boxShadow: isFramed
              ? '0 20px 50px rgba(30, 28, 26, 0.09), inset 0 0 0 4px #F5EFE6, inset 0 0 0 5px rgba(30, 28, 26, 0.14)'
              : 'none',
          }}
        >
          {/* Vân giấy nhẹ bên trong mặt báo */}
          <div
            className="absolute inset-0 pointer-events-none mix-blend-multiply transition-opacity duration-500"
            style={{
              backgroundImage: NEWSPRINT_GRAIN_DATA_URI,
              opacity: isFramed ? 0.16 : 0,
            }}
          />

          {/* ĐẦU BÁO (MASTHEAD) — hiện mượt ở Chặng 4 */}
          <header
            className="relative z-10 transition-all duration-500"
            style={{
              opacity: isFramed ? 1 : 0,
              transform: isFramed ? 'translateY(0)' : 'translateY(-10px)',
            }}
          >
            {/* Đường kẻ đôi trên cùng */}
            <div className="border-t-2 border-[#1E1C1A] pt-[3px]">
              <div className="border-t border-[#1E1C1A]/65 pt-3 pb-2.5">
                <div className="flex items-center justify-between gap-5">
                  {/* Khối số báo bên trái */}
                  <div className="w-36 lg:w-44 px-2.5 py-1.5 border border-[#1E1C1A]/30 bg-[#EAE1D3]/55 shrink-0">
                    <p className="font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-[#132257] leading-tight">
                      SỐ ĐẶC BIỆT · 2026
                    </p>
                    <p className="font-serif-editorial italic text-[10px] text-[#5E5A54] mt-0.5">
                      Ấn bản TP. Hồ Chí Minh
                    </p>
                  </div>

                  {/* Tiêu đề chính Playfair Display */}
                  <div className="flex-1 text-center">
                    <h1 className="font-editorial-display text-3xl lg:text-[3.05rem] font-bold tracking-[0.04em] text-[#1E1C1A] leading-[1.15]">
                      GÓC THỢ QUANH TA
                    </h1>
                  </div>

                  {/* Ô họa tiết kẻ mảnh báo giấy cổ bên phải */}
                  <div className="w-36 lg:w-44 px-2.5 py-1.5 border border-[#1E1C1A]/30 bg-[#EAE1D3]/55 shrink-0 text-right">
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-[#AD2E24] leading-tight">
                      SAIGON EDITORIAL
                    </p>
                    <p className="font-serif-editorial italic text-[10px] text-[#5E5A54] mt-0.5">
                      Lưu giữ nhịp nghề phố thị
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Dòng phụ đề & đường kẻ đôi dưới Masthead */}
            <div className="border-t border-[#1E1C1A]/75 border-b-2 border-b-[#1E1C1A] py-1.5 mb-5">
              <div className="flex items-center justify-between gap-4 px-1">
                <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5E5A54]">
                  SỐ ĐẶC BIỆT · 2026
                </span>
                <p className="text-center font-sans text-[11px] lg:text-xs font-semibold uppercase tracking-[0.18em] text-[#132257]">
                  BẢN TIN SÀI GÒN · SMALL CORNERS, TIMELESS STORIES
                </p>
                <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5E5A54]">
                  PHÁT HÀNH TẠI SÀI GÒN
                </span>
              </div>
            </div>
          </header>

          {/* BỐ CỤC TỜ BÁO 3 CỘT CHUẨN SAIGON EDITORIAL */}
          <div className="relative z-10 grid grid-cols-12 gap-5 items-stretch overflow-visible">
            {/* CỘT PHỤ TRÁI */}
            <aside
              className="col-span-3 flex flex-col justify-between pr-4 border-r border-[#1E1C1A]/20 transition-opacity duration-500"
              style={{ opacity: isFramed ? 1 : 0 }}
            >
              <div className="space-y-3">
                <div className="border-b border-[#1E1C1A]/25 pb-2">
                  <p className="font-editorial-display text-base font-bold text-[#AD2E24] leading-snug">
                    Nhịp nghề phố thị
                  </p>
                  <p className="font-serif-editorial italic text-[11px] text-[#5E5A54] mt-0.5">
                    Ký sự sáng sớm · Sài Gòn
                  </p>
                </div>

                {/* Các vạch dòng chữ báo tối giản màu mực nâu xám */}
                <div className="space-y-2 pt-0.5">
                  {paperBarsLeft.map((widthClass, idx) => (
                    <span
                      key={idx}
                      className={`block h-[2px] rounded-full ${widthClass} ${
                        idx % 4 === 0 ? 'bg-[#5E5A54]/42' : 'bg-[#5E5A54]/22'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-dashed border-[#1E1C1A]/20 space-y-1.5">
                <span className="block h-[2px] w-4/5 bg-[#19338A]/32 rounded-full" />
                <span className="block h-[2px] w-3/5 bg-[#5E5A54]/22 rounded-full" />
              </div>
            </aside>

            {/* CỘT TRUNG TÂM: Ô ẢNH TỶ LỆ 16:9 */}
            <div className="col-span-6 flex flex-col justify-center overflow-visible">
              <div
                ref={slotRef}
                className="relative w-full aspect-[16/9] overflow-visible"
              >
                {/* Khung tranh thật 16:9: Phủ toàn màn hình ở Chặng 1–3, thu nhỏ mượt vào ô báo ở Chặng 4 */}
                <div
                  className="relative w-full h-full z-30"
                  style={frameTransformStyle}
                >
                  <div
                    className={`relative w-full h-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isFramed ? 'p-1.5 bg-[#FAF6EE]' : 'p-0 bg-transparent'
                    }`}
                    style={{
                      border: isFramed
                        ? '1px solid rgba(30, 28, 26, 0.35)'
                        : '1px solid transparent',
                      boxShadow: isFramed
                        ? '0 6px 20px rgba(30, 28, 26, 0.09)'
                        : 'none',
                    }}
                  >
                    {/* Lõi khung hình tỷ lệ 16:9 khóa chặt 2 ảnh chồng khít tuyệt đối 0px sai lệch */}
                    <div className="relative w-full h-full overflow-hidden bg-[#1E1C1A]">
                      {/* Wrapper máy quay lùi chậm (scale 1.05 -> 1) áp chung cho cả 2 ảnh */}
                      <div
                        className="relative w-full h-full"
                        style={cameraScaleStyle}
                      >
                        {/* 1. BẢN TRANH MÀU CỬA TIỆM */}
                        <img
                          src={colorSrc}
                          alt="Tranh màu cửa tiệm sửa đồ Sài Gòn buổi sáng"
                          loading="eager"
                          decoding="sync"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onError={() => {
                            if (colorSrc !== FALLBACK_COLOR_IMAGE) {
                              setColorSrc(FALLBACK_COLOR_IMAGE);
                            }
                          }}
                          className="absolute inset-0 w-full h-full object-cover select-none"
                        />

                        {/* CHẶNG 2: Quầng sáng đèn trần ấm áp đặt đúng tọa độ bóng đèn (top: 21%; left: 50%) */}
                        <div
                          className={`pointer-events-none absolute w-[48%] aspect-square rounded-full mix-blend-screen transition-opacity duration-500 ${
                            isLampWarm && !isFrozen
                              ? 'gtqt-photo-lamp-glow'
                              : ''
                          }`}
                          style={{
                            top: '21%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            opacity: isLampWarm ? 0.9 : 0,
                            background:
                              'radial-gradient(circle, rgba(255, 241, 189, 0.88) 0%, rgba(252, 207, 118, 0.46) 32%, rgba(234, 145, 58, 0.16) 62%, rgba(234, 145, 58, 0) 78%)',
                          }}
                        />

                        {/* CHẶNG 3: BẢN NÉT VẼ XÁM/MỰC CHỒNG KHÍT 100% + QUÉT CLIP-PATH CHÉO TỪ TRÁI SANG PHẢI */}
                        <img
                          src={sketchSrc}
                          alt="Bản ký họa mực đen cửa tiệm Sài Gòn trên giấy báo cổ"
                          loading="eager"
                          decoding="sync"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onError={() => {
                            if (sketchSrc !== FALLBACK_SKETCH_IMAGE) {
                              setSketchSrc(FALLBACK_SKETCH_IMAGE);
                            }
                          }}
                          className={`absolute inset-0 w-full h-full object-cover select-none ${
                            isSketching ? 'gtqt-photo-sketch-wipe' : ''
                          }`}
                          style={{
                            filter: 'contrast(1.18) brightness(1.14) sepia(0.16)',
                            clipPath: isSketching
                              ? undefined
                              : 'polygon(0 0, 0 0, -15% 100%, 0 100%)',
                          }}
                        />

                        {/* Lớp vân giấy báo mờ phủ lên bản nét vẽ ở Chặng 3+ */}
                        <div
                          className="pointer-events-none absolute inset-0 mix-blend-multiply transition-opacity duration-700"
                          style={{
                            backgroundImage: NEWSPRINT_GRAIN_DATA_URI,
                            opacity: isSketching ? 0.2 : 0,
                          }}
                        />

                        {/* Vệt sáng mảnh chạy dọc theo đường quét chéo ở Chặng 3 */}
                        {stage === 3 && (
                          <div
                            className="gtqt-photo-wipe-beam pointer-events-none absolute -top-[10%] -bottom-[10%] w-5"
                            style={{
                              transform: 'skewX(-14deg)',
                              background:
                                'linear-gradient(90deg, rgba(255,248,235,0) 0%, rgba(255,248,235,0.85) 48%, rgba(247,201,126,0.48) 56%, rgba(255,248,235,0) 100%)',
                            }}
                          />
                        )}

                        {/* Chớp sáng phim siêu dịu tại mốc 1850ms (0 -> 0.3 -> 0 trong 180ms) */}
                        {showFreezeFlash && (
                          <div className="gtqt-photo-freeze-flash pointer-events-none absolute inset-0 bg-[#FFF8EB]" />
                        )}
                      </div>

                      {/* CHẶNG 1 (0–1100ms): CỬA CUỐN SẮT NAN NGANG VINTAGE KÉO LÊN TRÊN */}
                      <div
                        className="gtqt-photo-shutter pointer-events-none absolute inset-0 z-20 flex flex-col justify-end"
                        style={{
                          backgroundImage:
                            'linear-gradient(90deg, rgba(11, 18, 42, 0.48) 0%, rgba(255, 255, 255, 0.05) 26%, rgba(255, 255, 255, 0.02) 55%, rgba(11, 18, 42, 0.42) 100%), repeating-linear-gradient(180deg, #1E2B4D 0px, #263661 1.5px, #19264A 6px, #132257 9px, #0D173A 10px)',
                          boxShadow:
                            'inset 6px 0 10px rgba(8, 13, 30, 0.55), inset -6px 0 10px rgba(8, 13, 30, 0.55)',
                        }}
                      >
                        {/* Thanh đáy sắt cửa cuốn + 2 tay nắm cửa cuốn vintage */}
                        <div className="relative h-4 w-full bg-gradient-to-b from-[#233460] via-[#152452] to-[#0E193C] border-t border-[#6F84B5]/40 flex items-center justify-center gap-16">
                          <span className="w-10 h-1.5 rounded-[1px] bg-[#0B132E] border border-[#7E92BE]/45 shadow-inner" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#101B40] border border-[#7E92BE]/40 flex items-center justify-center">
                            <span className="w-[2px] h-1 rounded-full bg-[#070D21]" />
                          </span>
                          <span className="w-10 h-1.5 rounded-[1px] bg-[#0B132E] border border-[#7E92BE]/45 shadow-inner" />
                        </div>

                        {/* Khe sáng vàng cam #F7C97E phát ra dưới chân cửa cuốn */}
                        <div
                          className="h-[2px] w-full bg-[#F7C97E]"
                          style={{
                            boxShadow:
                              '0 0 10px 3px rgba(247, 201, 126, 0.8), 0 3px 14px 4px rgba(247, 201, 126, 0.45)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* CHẶNG 5: CON DẤU MỘC ĐỎ VINTAGE (-14deg) NEO GÓC DƯỚI BÊN PHẢI KHUNG TRANH */}
                {isStamped && (
                  <div
                    className="gtqt-photo-stamp-slam pointer-events-none absolute -bottom-10 -right-10 lg:-right-12 w-32 h-32 lg:w-36 lg:h-36 z-40"
                    aria-hidden="false"
                  >
                    <PublishedVintageStamp />
                  </div>
                )}
              </div>

              {/* Chú thích ảnh dưới ô tranh báo */}
              <div
                className="mt-2.5 pt-2 border-t border-[#1E1C1A]/20 flex items-center justify-between gap-2 text-[11px] text-[#5E5A54] transition-opacity duration-500"
                style={{ opacity: isFramed ? 1 : 0 }}
              >
                <span className="font-serif-editorial italic">
                  Ký họa góc tiệm sửa đồ buổi sáng — TP. Hồ Chí Minh
                </span>
                <span className="font-sans uppercase tracking-[0.12em] text-[10px] text-[#19338A] font-semibold shrink-0">
                  SỐ ĐẶC BIỆT · 2026
                </span>
              </div>
            </div>

            {/* CỘT PHỤ PHẢI */}
            <aside
              className="col-span-3 flex flex-col justify-between pl-4 border-l border-[#1E1C1A]/20 transition-opacity duration-500"
              style={{ opacity: isFramed ? 1 : 0 }}
            >
              <div className="space-y-3">
                <div className="border-b border-[#1E1C1A]/25 pb-2">
                  <p className="font-editorial-display text-base font-bold text-[#132257] leading-snug">
                    Chuyện hẻm Sài Gòn
                  </p>
                  <p className="font-serif-editorial italic text-[11px] text-[#5E5A54] mt-0.5">
                    Bản đồ ký ức cộng đồng
                  </p>
                </div>

                {/* Các vạch dòng chữ báo tối giản màu mực nâu xám */}
                <div className="space-y-2 pt-0.5">
                  {paperBarsRight.map((widthClass, idx) => (
                    <span
                      key={idx}
                      className={`block h-[2px] rounded-full ${widthClass} ${
                        idx % 3 === 0 ? 'bg-[#5E5A54]/40' : 'bg-[#5E5A54]/22'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-dashed border-[#1E1C1A]/20 space-y-1.5">
                <span className="block h-[2px] w-full bg-[#EA652B]/35 rounded-full" />
                <span className="block h-[2px] w-2/3 bg-[#5E5A54]/22 rounded-full" />
              </div>
            </aside>
          </div>

          {/* Chân trang báo kẻ mảnh */}
          <footer
            className="relative z-10 mt-5 pt-2.5 border-t border-[#1E1C1A]/35 flex items-center justify-between gap-4 transition-opacity duration-500"
            style={{ opacity: isFramed ? 1 : 0 }}
          >
            <div className="flex-1 space-y-1.5 max-w-[260px]">
              <span className="block h-[1.5px] w-full bg-[#5E5A54]/26 rounded-full" />
              <span className="block h-[1.5px] w-3/4 bg-[#5E5A54]/18 rounded-full" />
            </div>
            <span className="font-serif-editorial italic text-[11px] text-[#5E5A54] shrink-0">
              Hỏng đâu sửa liền · Thợ giỏi gần bên
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
