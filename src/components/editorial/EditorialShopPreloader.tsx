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
  /** Gọi khi hoạt cảnh hoàn tất (5200ms) hoặc khi người dùng bấm Bỏ qua */
  onComplete: () => void;
}

export const MOBILE_PRELOADER_MEDIA_QUERY = '(max-width: 767px)';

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

interface UnifiedWorkshopCanvasProps {
  isFrozen: boolean;
  isWatercolor: boolean;
  showFlash: boolean;
}

/**
 * KHUNG CẢNH SVG THỐNG NHẤT DUY NHẤT (UnifiedWorkshopCanvas) cho toàn bộ Giai đoạn 1 -> 4:
 * - Giai đoạn 1: 3 tấm cửa cuốn / cổng sắt mở dần lệch pha, ánh nắng sớm tràn xuống vỉa hè.
 * - Giai đoạn 2: Tiệm sáng ấm tông phim tài liệu, 3 bóng người thợ di chuyển sắp xếp bàn ghế, dụng cụ.
 * - Giai đoạn 3: ĐÓNG BĂNG CHÍNH XÁC tại pixel hiện tại (.is-frozen), đồ nét mực vẽ tay (#ink-sketch)
 *   và hóa màu nước loang (#watercolor-wash + #paper-grain + viền giấy cotton mộc) trực tiếp lên
 *   đúng hình khối & bóng người đang đứng yên.
 * - Giai đoạn 4: Giữ nguyên khung SVG này thu nhỏ mượt mà vào đúng ô tranh giữa trang báo.
 */
function UnifiedWorkshopCanvas({
  isFrozen,
  isWatercolor,
  showFlash,
}: UnifiedWorkshopCanvasProps) {
  const slatYs = [
    122, 140, 158, 176, 194, 212, 230, 248, 266, 284, 302, 320, 338, 356, 374,
    392, 410, 428, 446, 464, 482, 500, 518, 536, 554, 572, 590,
  ];

  return (
    <svg
      viewBox="0 0 1200 720"
      className={`w-full h-full block select-none ${
        isFrozen ? 'is-frozen' : ''
      } ${isWatercolor ? 'is-watercolor' : ''}`}
      role="img"
      aria-label="Cửa tiệm sửa đồ Sài Gòn buổi sáng mở cửa và hóa tranh ký họa màu nước"
    >
      <defs>
        {/* 1. Bộ lọc màu nước loang hữu cơ (#watercolor-wash) */}
        <filter
          id="watercolor-wash"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.028"
            numOctaves="3"
            seed="7"
            result="wcNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wcNoise"
            scale="5.5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* 2. Bộ lọc nét mực bút sắt rung tay (#ink-sketch) */}
        <filter id="ink-sketch" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.05"
            numOctaves="2"
            seed="11"
            result="inkNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="inkNoise"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* 3. Bộ lọc hạt giấy vẽ cotton mịn (#paper-grain) */}
        <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.68"
            numOctaves="4"
            stitchTiles="stitch"
            result="cottonNoise"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.22" />
          </feComponentTransfer>
        </filter>

        {/* Bộ lọc mép giấy màu nước nhám nhẹ cho 4 viền tranh */}
        <filter id="rough-paper-edge" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.036"
            numOctaves="3"
            seed="19"
            result="edgeNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="edgeNoise"
            scale="11"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* Gradients ánh sáng buổi sớm & màu tường Sài Gòn */}
        <linearGradient id="gtqtFacadeWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D8B372" />
          <stop offset="55%" stopColor="#C99D5C" />
          <stop offset="100%" stopColor="#A97D47" />
        </linearGradient>

        <linearGradient id="gtqtInteriorWall" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5D422A" />
          <stop offset="36%" stopColor="#8F693E" />
          <stop offset="78%" stopColor="#C49658" />
          <stop offset="100%" stopColor="#8E6842" />
        </linearGradient>

        <linearGradient id="gtqtFloorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9C7A54" />
          <stop offset="45%" stopColor="#C8AC85" />
          <stop offset="100%" stopColor="#7C858C" />
        </linearGradient>

        <radialGradient id="gtqtLampBeam" cx="50%" cy="14%" r="64%">
          <stop offset="0%" stopColor="#FFF4CC" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#F8D27C" stopOpacity="0.46" />
          <stop offset="68%" stopColor="#E6A94E" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#E6A94E" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="gtqtMorningSpill" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FCE19A" stopOpacity="0.58" />
          <stop offset="58%" stopColor="#F3CA77" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#F3CA77" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="gtqtShutterMetal" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6E777E" />
          <stop offset="45%" stopColor="#8A8E8C" />
          <stop offset="78%" stopColor="#7E776E" />
          <stop offset="100%" stopColor="#5A5D60" />
        </linearGradient>

        <linearGradient id="gtqtSideShutter" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#43575D" />
          <stop offset="100%" stopColor="#324148" />
        </linearGradient>

        <linearGradient id="gtqtWcOchreWash" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E9C67C" stopOpacity="0.72" />
          <stop offset="50%" stopColor="#E2B86B" stopOpacity="0.56" />
          <stop offset="100%" stopColor="#D39D52" stopOpacity="0.65" />
        </linearGradient>

        <linearGradient id="gtqtWcSidewalkWash" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#758A96" stopOpacity="0.58" />
          <stop offset="50%" stopColor="#C8BFA8" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#5B707E" stopOpacity="0.64" />
        </linearGradient>

        {/* ClipPaths cho 3 ô cửa cuốn để cửa cuộn gọn vào hộp trên */}
        <clipPath id="clipShutterLeft">
          <rect x="8" y="68" width="166" height="546" />
        </clipPath>
        <clipPath id="clipShutterCenter">
          <rect x="214" y="108" width="772" height="506" />
        </clipPath>
        <clipPath id="clipShutterRight">
          <rect x="1026" y="68" width="166" height="546" />
        </clipPath>
      </defs>

      {/* Nền giấy kem vintage làm lớp lót cơ bản */}
      <rect x="0" y="0" width="1200" height="720" fill="#F5EFE6" />

      {/* ============================================================
          LỚP MÀU CHÍNH — ÁP DỤNG #watercolor-wash TRỰC TIẾP Ở GIAI ĐOẠN 3
          ============================================================ */}
      <g
        filter={isWatercolor ? 'url(#watercolor-wash)' : undefined}
        style={{ transition: 'filter 550ms ease-out' }}
      >
        {/* 1. MẶT TIỀN TƯỜNG VÀNG ĐẤT SÀI GÒN & 2 CỘT GẠCH */}
        <rect x="0" y="0" width="1200" height="618" fill="url(#gtqtFacadeWall)" />
        {/* Mảng tường loang nắng & vữa cũ */}
        <path
          d="M0 0 H1200 V92 H0 Z"
          fill="#8E6C47"
          opacity={isWatercolor ? 0.32 : 0.65}
          style={{ transition: 'opacity 600ms ease' }}
        />
        <ellipse
          cx="118"
          cy="185"
          rx="125"
          ry="110"
          fill="#E5C07B"
          opacity={isWatercolor ? 0.62 : 0.24}
          style={{ transition: 'opacity 600ms ease' }}
        />
        <ellipse
          cx="1085"
          cy="210"
          rx="130"
          ry="118"
          fill="#DFB36B"
          opacity={isWatercolor ? 0.65 : 0.28}
          style={{ transition: 'opacity 600ms ease' }}
        />

        {/* 2 cột gạch đứng kẹp giữa gian tiệm chính */}
        <rect
          x="174"
          y="64"
          width="40"
          height="550"
          fill={isWatercolor ? '#C88D55' : '#9E744A'}
          style={{ transition: 'fill 650ms ease' }}
        />
        <rect
          x="986"
          y="64"
          width="40"
          height="550"
          fill={isWatercolor ? '#C3854F' : '#946B43'}
          style={{ transition: 'fill 650ms ease' }}
        />

        {/* Ô cửa hông trái (lưới sắt hoa thị Sài Gòn) */}
        <rect
          x="8"
          y="68"
          width="166"
          height="546"
          fill={isWatercolor ? '#5B707E' : '#33444B'}
          opacity={isWatercolor ? 0.55 : 0.92}
          style={{ transition: 'fill 650ms ease, opacity 650ms ease' }}
        />
        <path
          d="M8 68 H174 V116 L160 128 H8 Z"
          fill={isWatercolor ? '#5B707E' : '#3C535A'}
        />

        {/* Ô cửa hông phải + mái hiên gạch đỏ + biển treo tiệm */}
        <rect
          x="1026"
          y="68"
          width="166"
          height="546"
          fill={isWatercolor ? '#6B7E8A' : '#3A454C'}
          opacity={isWatercolor ? 0.48 : 0.9}
          style={{ transition: 'fill 650ms ease, opacity 650ms ease' }}
        />
        {/* Mái hiên sọc nâu gạch bên phải */}
        <path
          d="M1018 58 H1198 V142 L1038 142 Z"
          fill={isWatercolor ? '#B85A3A' : '#96442C'}
          style={{ transition: 'fill 650ms ease' }}
        />
        <path
          d="M1046 58 L1062 142 H1092 L1076 58 Z M1108 58 L1124 142 H1154 L1138 58 Z"
          fill="#EAE1D3"
          opacity={0.28}
        />
        {/* Bảng gỗ treo dọc nhỏ bên trụ phải */}
        <rect
          x="992"
          y="108"
          width="32"
          height="58"
          rx="3"
          fill="#F4E7CF"
          stroke="#B85A3A"
          strokeWidth="2.5"
        />
        <line x1="1000" y1="124" x2="1016" y2="124" stroke="#AD2E24" strokeWidth="2.2" />
        <line x1="1000" y1="136" x2="1016" y2="136" stroke="#AD2E24" strokeWidth="2.2" />
        <line x1="1002" y1="148" x2="1014" y2="148" stroke="#132257" strokeWidth="2" />

        {/* 2. LÒNG CỬA TIỆM CHÍNH (x: 214..986, y: 108..614) */}
        <rect x="214" y="108" width="772" height="506" fill="url(#gtqtInteriorWall)" />

        {/* Lớp màu nước sáng thoáng hòa vào tường tiệm ở Giai đoạn 3 (giảm bóng tối đặc thành màu nước trong) */}
        <g
          opacity={isWatercolor ? 1 : 0}
          style={{ transition: 'opacity 680ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        >
          <rect x="214" y="108" width="772" height="506" fill="url(#gtqtWcOchreWash)" />
          <ellipse cx="470" cy="240" rx="220" ry="135" fill="#F6E6BC" opacity="0.62" />
          <ellipse cx="790" cy="220" rx="180" ry="110" fill="#E2B86B" opacity="0.58" />
          <ellipse cx="310" cy="480" rx="140" ry="95" fill="#B85A3A" opacity="0.24" />
          <ellipse cx="870" cy="495" rx="150" ry="90" fill="#5B707E" opacity="0.28" />
        </g>

        {/* Tường ngăn bên trong & chiều sâu gian tiệm */}
        <polygon
          points="214,108 296,176 296,554 214,614"
          fill={isWatercolor ? '#D29B59' : '#6A4C30'}
          opacity={isWatercolor ? 0.56 : 0.85}
          style={{ transition: 'fill 650ms ease, opacity 650ms ease' }}
        />
        <polygon
          points="986,108 906,176 906,554 986,614"
          fill={isWatercolor ? '#C89154' : '#5F4329'}
          opacity={isWatercolor ? 0.52 : 0.85}
          style={{ transition: 'fill 650ms ease, opacity 650ms ease' }}
        />

        {/* Sàn gạch bông bên trong tiệm */}
        <polygon
          points="214,614 296,548 906,548 986,614"
          fill={isWatercolor ? '#DECAA5' : '#AE8E67'}
          style={{ transition: 'fill 650ms ease' }}
        />

        {/* Vầng sáng đèn dây tóc & ánh nắng ban mai hắt trong tiệm */}
        <g className="gtqt-morning-glow">
          <ellipse
            cx="600"
            cy="355"
            rx="380"
            ry="255"
            fill="url(#gtqtLampBeam)"
            opacity={isWatercolor ? 0.42 : 0.92}
            style={{ transition: 'opacity 600ms ease' }}
          />
        </g>

        {/* Gương treo tường đóng khung gỗ (x: 345..452, y: 235..392) */}
        <rect
          x="344"
          y="232"
          width="110"
          height="160"
          rx="4"
          fill={isWatercolor ? '#B85A3A' : '#6D452B'}
          style={{ transition: 'fill 650ms ease' }}
        />
        <rect
          x="354"
          y="242"
          width="90"
          height="140"
          fill={isWatercolor ? '#D8E1E6' : '#C9C4B4'}
          opacity={isWatercolor ? 0.86 : 0.72}
          style={{ transition: 'fill 650ms ease' }}
        />
        <polygon
          points="354,344 432,242 444,242 444,274 374,382 354,382"
          fill="#FFFFFF"
          opacity="0.32"
        />

        {/* Khung bảng treo đồ nghề & kệ chỉ/xi đánh giày trên tường hậu */}
        <rect
          x="504"
          y="246"
          width="94"
          height="126"
          rx="3"
          fill={isWatercolor ? '#D6C6A7' : '#A9885D'}
          opacity="0.72"
        />
        {/* Kệ dụng cụ: cuộn chỉ, hộp xi, búa nhỏ */}
        <rect x="646" y="294" width="166" height="10" rx="2" fill="#7D5031" />
        <rect x="664" y="268" width="18" height="26" rx="2" fill="#AD2E24" opacity="0.88" />
        <rect x="690" y="274" width="22" height="20" rx="2" fill="#19338A" opacity="0.82" />
        <rect x="720" y="264" width="16" height="30" rx="2" fill="#EA652B" opacity="0.85" />
        <rect x="748" y="276" width="28" height="18" rx="3" fill="#5B707E" opacity="0.88" />

        {/* Quạt treo tường cổ bên góc phải trong tiệm */}
        <circle cx="876" cy="244" r="28" fill="#5B707E" opacity="0.34" />
        <circle cx="876" cy="244" r="9" fill="#3E4E59" opacity="0.65" />

        {/* Bàn đồ nghề thợ gỗ bên trái (máy khâu, đế giày, hộp keo, kéo) */}
        <rect
          x="248"
          y="428"
          width="162"
          height="16"
          rx="2"
          fill={isWatercolor ? '#B85A3A' : '#7B4C2B'}
          style={{ transition: 'fill 650ms ease' }}
        />
        <rect
          x="258"
          y="444"
          width="142"
          height="118"
          fill={isWatercolor ? '#C88D56' : '#653F25'}
          opacity={isWatercolor ? 0.85 : 0.94}
          style={{ transition: 'fill 650ms ease' }}
        />
        {/* Hộp dụng cụ & đế giày đặt trên bàn */}
        <rect x="274" y="402" width="44" height="26" rx="3" fill="#B85A3A" />
        <rect x="330" y="408" width="28" height="20" rx="3" fill="#5B707E" />
        <path d="M368 428 Q378 408 396 416 L400 428 Z" fill="#3B2B22" />

        {/* Ghế thợ gỗ & ghế xoay giữa tiệm (gần gương) */}
        <rect x="448" y="446" width="66" height="12" rx="4" fill="#9E5637" />
        <rect x="456" y="458" width="10" height="94" fill="#6F442B" />
        <rect x="496" y="458" width="10" height="94" fill="#6F442B" />
        <rect x="456" y="498" width="50" height="7" fill="#6F442B" />
        {/* Tựa ghế cong */}
        <path
          d="M446 392 Q480 384 510 392 L506 446 H450 Z"
          fill={isWatercolor ? '#D29F63' : '#855537'}
          opacity="0.88"
        />

        {/* Ghế đẩu gỗ phía bên phải bàn làm việc */}
        <rect x="688" y="486" width="52" height="10" rx="3" fill="#B85A3A" />
        <line x1="698" y1="496" x2="692" y2="554" stroke="#6E442A" strokeWidth="7" />
        <line x1="730" y1="496" x2="736" y2="554" stroke="#6E442A" strokeWidth="7" />

        {/* Tủ gỗ nhỏ góc phải */}
        <rect
          x="798"
          y="444"
          width="98"
          height="112"
          rx="2"
          fill={isWatercolor ? '#C98F54' : '#72492C'}
          style={{ transition: 'fill 650ms ease' }}
        />

        {/* Đèn thả dây tóc treo trần (đung đưa nhẹ, đóng băng ở Stage 3) */}
        <g className="gtqt-lamp-sway gtqt-freeze-target">
          <line x1="600" y1="108" x2="600" y2="162" stroke="#362820" strokeWidth="3" />
          <path d="M578 168 Q600 150 622 168 Z" fill="#46382E" />
          <circle cx="600" cy="173" r="9" fill="#FFF2B8" />
          <circle cx="600" cy="173" r="18" fill="#FFE082" opacity="0.45" />
        </g>

        {/* ============================================================
            3. VỈA HÈ LÁT GẠCH & LÁ VÀNG RƠI SÀI GÒN (y: 608..720)
            ============================================================ */}
        <rect x="0" y="610" width="1200" height="110" fill="url(#gtqtFloorGrad)" />
        {/* Lớp loang xanh xám màu nước trên mặt vỉa hè ở Stage 3 */}
        <rect
          x="0"
          y="610"
          width="1200"
          height="110"
          fill="url(#gtqtWcSidewalkWash)"
          opacity={isWatercolor ? 1 : 0}
          style={{ transition: 'opacity 680ms ease' }}
        />
        {/* Luồng nắng ban mai hắt qua cửa cuốn xuống vỉa hè */}
        <polygon
          className="gtqt-morning-glow"
          points="214,610 986,610 1072,720 128,720"
          fill="url(#gtqtMorningSpill)"
          opacity={isWatercolor ? 0.35 : 0.88}
          style={{ transition: 'opacity 650ms ease' }}
        />
        {/* Đường ron gạch vỉa hè */}
        <g opacity="0.38" stroke="#4D4A45" strokeWidth="1.5">
          <line x1="0" y1="650" x2="1200" y2="650" />
          <line x1="0" y1="690" x2="1200" y2="690" />
          <line x1="180" y1="610" x2="120" y2="720" />
          <line x1="360" y1="610" x2="320" y2="720" />
          <line x1="560" y1="610" x2="545" y2="720" />
          <line x1="760" y1="610" x2="778" y2="720" />
          <line x1="960" y1="610" x2="1008" y2="720" />
        </g>
        {/* Nắp cống gang bên phải vỉa hè */}
        <rect x="932" y="676" width="138" height="22" rx="3" fill="#46525A" opacity="0.6" />

        {/* Lá vàng Sài Gòn khẽ lay trên vỉa hè (đóng băng cùng lúc ở Stage 3) */}
        <g className="gtqt-leaf-drift gtqt-freeze-target">
          <ellipse cx="322" cy="642" rx="11" ry="4.5" transform="rotate(-14 322 642)" fill="#E2B248" />
          <ellipse cx="486" cy="668" rx="9" ry="3.8" transform="rotate(18 486 668)" fill="#D89836" />
          <ellipse cx="776" cy="634" rx="10" ry="4" transform="rotate(-8 776 634)" fill="#E4B852" />
          <ellipse cx="832" cy="662" rx="8" ry="3.5" transform="rotate(24 832 662)" fill="#C98932" />
        </g>

        {/* ============================================================
            4. 3 BÓNG NGƯỜI THỢ ĐANG DI CHUYỂN CHUẨN BỊ ĐẦU NGÀY
               Mỗi <g> bọc CHUNG cả mảng màu + nét mực #ink-sketch để
               khi .is-frozen dừng lại, nét mực vẽ đè KHÍT 100% lên đúng tư thế!
            ============================================================ */}

        {/* BÓNG NGƯỜI 2: Người thợ ngồi/cúi nhẹ trước bàn gương bên trái-giữa */}
        <g className="gtqt-worker-2 gtqt-freeze-target">
          {/* Bóng đổ nền */}
          <ellipse
            cx="474"
            cy="562"
            rx="46"
            ry="10"
            fill="#2B211A"
            opacity={isWatercolor ? 0.16 : 0.34}
            style={{ transition: 'opacity 600ms ease' }}
          />
          {/* Quần xanh xám & thân áo sáng màu nước */}
          <path
            d="M448 468 Q432 500 444 548 L466 550 L472 504 L496 504 L492 552 L512 552 Q518 498 502 468 Z"
            fill={isWatercolor ? '#5B707E' : '#2C2725'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <path
            d="M446 392 Q474 378 506 396 L512 470 L446 472 Q436 432 446 392 Z"
            fill={isWatercolor ? '#DCE0E3' : '#3B322C'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Đầu & tóc */}
          <circle
            cx="478"
            cy="358"
            r="21"
            fill={isWatercolor ? '#D6A684' : '#332924'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <path
            d="M458 354 Q478 330 499 352 Q492 340 478 340 Q464 340 458 354 Z"
            fill="#231F20"
          />
          {/* Nét mực ký họa vẽ trực tiếp lên bóng người 2 khi đóng băng */}
          <g filter="url(#ink-sketch)">
            <path
              pathLength={1}
              className="gtqt-ink-stroke"
              d="M457 358 C457 338 499 338 499 358 C499 374 489 381 478 381 C467 381 457 374 457 358 Z"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              pathLength={1}
              className="gtqt-ink-stroke gtqt-ink-stroke-delay"
              d="M446 392 Q474 378 506 396 L512 470 L446 472 Q436 432 446 392 Z M448 468 Q432 500 444 548 L466 550 L472 504 L496 504 L492 552 L512 552"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* BÓNG NGƯỜI 1: Người thợ đứng nghiêng tay chỉnh ghế / sắp đồ nghề (trung tâm) */}
        <g className="gtqt-worker-1 gtqt-freeze-target">
          {/* Bóng đổ dưới chân */}
          <ellipse
            cx="574"
            cy="576"
            rx="54"
            ry="12"
            fill="#2B211A"
            opacity={isWatercolor ? 0.16 : 0.38}
            style={{ transition: 'opacity 600ms ease' }}
          />
          {/* Chân & quần dài màu nâu gạch / xám tro */}
          <path
            d="M548 464 L540 568 L564 568 L576 494 L592 568 L616 568 L606 464 Z"
            fill={isWatercolor ? '#966858' : '#252120'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Áo sơ mi thợ màu kem ngả xanh xám */}
          <path
            d="M542 362 Q576 346 612 366 L618 466 L544 466 L538 412 Z"
            fill={isWatercolor ? '#E6DFD5' : '#352D28'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Cánh tay đang đưa tới chỉnh dụng cụ */}
          <g className="gtqt-worker-1-arm gtqt-freeze-target">
            <path
              d="M546 376 L502 414 L512 428 L554 398 Z"
              fill={isWatercolor ? '#E2D8CC' : '#352D28'}
              style={{ transition: 'fill 650ms ease' }}
            />
            <circle
              cx="502"
              cy="422"
              r="8"
              fill={isWatercolor ? '#D6A684' : '#352D28'}
              style={{ transition: 'fill 650ms ease' }}
            />
            <path
              pathLength={1}
              filter="url(#ink-sketch)"
              className="gtqt-ink-stroke gtqt-ink-stroke-delay"
              d="M546 376 L502 414 L512 428 L554 398"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          {/* Đầu & mũ lưỡi trai thợ Sài Gòn */}
          <circle
            cx="574"
            cy="332"
            r="21"
            fill={isWatercolor ? '#D6A684' : '#2E2622'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <path
            d="M552 324 Q572 302 598 318 L594 328 L538 330 Z"
            fill={isWatercolor ? '#F3ECE2' : '#231E1C'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Nét mực ký họa ôm khít bóng người 1 khi đóng băng */}
          <g filter="url(#ink-sketch)">
            <path
              pathLength={1}
              className="gtqt-ink-stroke"
              d="M552 324 Q572 302 598 318 L594 328 L538 330 Z M555 332 C555 348 566 355 576 355 C588 355 595 346 595 332"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              pathLength={1}
              className="gtqt-ink-stroke gtqt-ink-stroke-delay"
              d="M542 362 Q576 346 612 366 L618 466 L544 466 Z M548 466 L540 568 L564 568 L576 494 L592 568 L616 568 L606 466"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Nếp gấp áo vẽ tay */}
            <path
              pathLength={1}
              className="gtqt-ink-stroke gtqt-ink-stroke-late"
              d="M578 368 L582 458 M558 414 L574 418 M594 402 L610 410"
              fill="none"
              stroke="#231F20"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* BÓNG NGƯỜI 3: Người thợ bước ngang mang hộp đồ nghề từ bên phải vào */}
        <g className="gtqt-worker-3 gtqt-freeze-target">
          <ellipse
            cx="742"
            cy="588"
            rx="56"
            ry="11"
            fill="#2B211A"
            opacity={isWatercolor ? 0.15 : 0.36}
            style={{ transition: 'opacity 600ms ease' }}
          />
          {/* Bước chân đi tới */}
          <path
            d="M726 476 L702 580 L724 584 L744 508 L766 582 L788 578 L762 476 Z"
            fill={isWatercolor ? '#5B707E' : '#242222'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Thân áo đang bước nhẹ về phía trước */}
          <path
            d="M716 376 Q744 362 770 378 L774 478 L718 478 Z"
            fill={isWatercolor ? '#C88D6B' : '#322B27'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Tay cầm hộp đồ nghề gỗ */}
          <path
            d="M720 392 L690 450 L704 458 L730 410 Z"
            fill={isWatercolor ? '#C88D6B' : '#322B27'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <rect
            x="664"
            y="454"
            width="48"
            height="34"
            rx="4"
            fill={isWatercolor ? '#B85A3A' : '#4E3121'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <path
            d="M678 454 V446 H698 V454"
            fill="none"
            stroke="#2B211A"
            strokeWidth="3"
          />
          {/* Đầu */}
          <circle
            cx="740"
            cy="346"
            r="20"
            fill={isWatercolor ? '#D6A684' : '#2C2420'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <path
            d="M722 342 Q740 320 760 340 Q748 330 736 330 Z"
            fill="#231F20"
          />
          {/* Nét mực ký họa ôm khít bóng người 3 khi đóng băng */}
          <g filter="url(#ink-sketch)">
            <path
              pathLength={1}
              className="gtqt-ink-stroke"
              d="M720 346 C720 326 760 326 760 346 C760 362 750 368 740 368 C730 368 720 362 720 346 Z M716 376 Q744 362 770 378 L774 478 L718 478 Z"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              pathLength={1}
              className="gtqt-ink-stroke gtqt-ink-stroke-delay"
              d="M726 478 L702 580 L724 584 L744 508 L766 582 L788 578 L762 478 M664 454 H712 V488 H664 Z"
              fill="none"
              stroke="#231F20"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* ============================================================
            5. CHIẾC XE ĐẠP CỔ DỰNG BÊN TRÁI VỈA HÈ (x: 24..342)
            ============================================================ */}
        <g>
          <ellipse cx="176" cy="662" rx="138" ry="14" fill="#2A3035" opacity={isWatercolor ? 0.2 : 0.34} />
          {/* Bánh sau & bánh trước */}
          <circle cx="90" cy="596" r="64" fill="none" stroke="#2D3B44" strokeWidth="10" />
          <circle cx="90" cy="596" r="56" fill="none" stroke="#8FA1AC" strokeWidth="2.5" />
          <circle cx="272" cy="598" r="64" fill="none" stroke="#2D3B44" strokeWidth="10" />
          <circle cx="272" cy="598" r="56" fill="none" stroke="#8FA1AC" strokeWidth="2.5" />
          {/* Nan hoa */}
          <g stroke="#5B707E" strokeWidth="1.4" opacity="0.72">
            <line x1="90" y1="534" x2="90" y2="658" />
            <line x1="28" y1="596" x2="152" y2="596" />
            <line x1="46" y1="552" x2="134" y2="640" />
            <line x1="134" y1="552" x2="46" y2="640" />
            <line x1="272" y1="536" x2="272" y2="660" />
            <line x1="210" y1="598" x2="334" y2="598" />
            <line x1="228" y1="554" x2="316" y2="642" />
            <line x1="316" y1="554" x2="228" y2="642" />
          </g>
          {/* Khung xe đạp xanh thép cổ */}
          <path
            d="M90 596 L168 594 L236 516 L138 518 Z M168 594 L132 492 M272 598 L228 486"
            fill="none"
            stroke={isWatercolor ? '#5B707E' : '#3C5968'}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Ghi đông & giỏ xe phía trước */}
          <path
            d="M214 484 L244 484 L256 472"
            fill="none"
            stroke="#36464F"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M244 494 L292 498 L284 538 L242 534 Z"
            fill="#8D9EA8"
            opacity="0.45"
            stroke="#41525D"
            strokeWidth="3"
          />
          {/* Yên da nâu */}
          <path d="M112 490 Q132 480 154 492 Q132 500 112 490 Z" fill="#8C4B2F" />
        </g>

        {/* ============================================================
            6. CHIẾC XE MÁY SÀI GÒN ĐẬU BÊN PHẢI VỈA HÈ (x: 840..1182)
            ============================================================ */}
        <g>
          <ellipse cx="1018" cy="666" rx="146" ry="15" fill="#262C31" opacity={isWatercolor ? 0.22 : 0.4} />
          {/* Bánh trước & bánh sau */}
          <circle cx="910" cy="606" r="56" fill="#2A3138" />
          <circle cx="910" cy="606" r="34" fill="#9AA7AF" />
          <circle cx="910" cy="606" r="14" fill="#414C55" />
          <circle cx="1116" cy="604" r="56" fill="#2A3138" />
          <circle cx="1116" cy="604" r="34" fill="#9AA7AF" />
          <circle cx="1116" cy="604" r="14" fill="#414C55" />
          {/* Thân xe & yếm trắng kem + vỏ xanh xám */}
          <path
            d="M894 552 Q926 488 968 486 L992 566 L1042 572 L1068 516 L1164 522 L1148 594 L1044 614 L966 606 L918 574 Z"
            fill={isWatercolor ? '#5B707E' : '#313D48'}
            style={{ transition: 'fill 650ms ease' }}
          />
          {/* Yếm trong sáng màu */}
          <path
            d="M946 494 L982 496 L1000 572 L968 572 Z"
            fill="#EFE4D2"
            opacity="0.9"
          />
          {/* Yên xe da nâu đậm */}
          <path
            d="M1008 504 Q1074 494 1152 508 L1144 532 Q1072 528 1006 524 Z"
            fill="#342E2B"
          />
          {/* Đầu đèn & kính chiếu hậu */}
          <path
            d="M928 456 Q956 444 980 462 L974 492 L932 490 Z"
            fill={isWatercolor ? '#B85A3A' : '#3E4C58'}
            style={{ transition: 'fill 650ms ease' }}
          />
          <ellipse cx="932" cy="472" rx="9" ry="13" fill="#FFF2C6" />
          <line x1="958" y1="452" x2="976" y2="424" stroke="#2D353C" strokeWidth="3.5" />
          <ellipse cx="980" cy="422" rx="13" ry="7" fill="#CFD8DC" stroke="#2D353C" strokeWidth="2.5" />
          {/* Ống pô xe */}
          <path d="M1050 612 L1158 584 L1162 598 L1054 624 Z" fill="#465057" />
        </g>
      </g>

      {/* ============================================================
          LỚP NÉT MỰC KÝ HỌA (#ink-sketch) VẼ TRỰC TIẾP LÊN TOÀN CẢNH Ở STAGE 3
          ============================================================ */}
      <g filter="url(#ink-sketch)" fill="none" stroke="#231F20" strokeLinecap="round" strokeLinejoin="round">
        {/* Khung kiến trúc mặt tiền & 2 trụ cột */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke"
          strokeWidth="2.8"
          d="M174 64 V614 M214 64 V614 M986 64 V614 M1026 64 V614 M174 108 H1026 M8 614 H1192"
        />
        {/* Chi tiết mái hiên phải & khung cửa hông trái */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-delay"
          strokeWidth="2.2"
          d="M1018 58 H1196 V142 H1038 Z M8 68 H174 M1026 68 H1192 M992 108 H1024 V166 H992 Z"
        />
        {/* Nội thất tiệm: gương, bàn đồ nghề, ghế gỗ, kệ chỉ, đèn trần */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-delay"
          strokeWidth="2.3"
          d="M344 232 H454 V392 H344 Z M354 242 H444 V382 H354 Z M248 428 H410 V444 H248 Z M258 444 V562 H400 V444 M448 446 H514 V458 H448 Z M456 458 V552 M506 458 V552 M646 294 H812 M798 444 H896 V556 H798 Z M688 486 H740 V496 H688 Z"
        />
        {/* Đèn treo & vết nứt tường vẽ tay mộc mạc */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-late"
          strokeWidth="1.8"
          d="M296 176 V548 H906 V176 M214 614 L296 548 M986 614 L906 548 M112 184 L126 218 L118 256 M1064 214 L1076 248 L1068 292 M876 216 A28 28 0 1 0 876 272 A28 28 0 1 0 876 216"
        />
        {/* Nét mực vẽ tay xe đạp bên trái */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-delay"
          strokeWidth="2.6"
          d="M90 532 A64 64 0 1 0 90 660 A64 64 0 1 0 90 532 M272 534 A64 64 0 1 0 272 662 A64 64 0 1 0 272 534 M90 596 L168 594 L236 516 L138 518 Z M168 594 L132 492 M272 598 L228 486 M244 494 L292 498 L284 538 L242 534 Z"
        />
        {/* Nét mực vẽ tay xe máy bên phải */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-delay"
          strokeWidth="2.6"
          d="M910 550 A56 56 0 1 0 910 662 A56 56 0 1 0 910 550 M1116 548 A56 56 0 1 0 1116 660 A56 56 0 1 0 1116 548 M894 552 Q926 488 968 486 L992 566 L1042 572 L1068 516 L1164 522 L1148 594 L1044 614 M1008 504 Q1074 494 1152 508 L1144 532 Q1072 528 1006 524 Z M928 456 Q956 444 980 462 L974 492 L932 490 Z"
        />
        {/* Nét mực vỉa hè & lá rơi */}
        <path
          pathLength={1}
          className="gtqt-ink-stroke gtqt-ink-stroke-late"
          strokeWidth="1.6"
          d="M12 650 H1188 M12 690 H1188 M932 676 H1070 V698 H932 Z"
        />
      </g>

      {/* ============================================================
          7. 3 TẤM CỬA CUỐN / CỔNG SẮT SÀI GÒN (GIAI ĐOẠN 1: 0ms -> 1100ms)
             Mở lệch pha: Trái (0ms) -> Giữa (160ms) -> Phải (280ms)
          ============================================================ */}

      {/* Hộp kỹ thuật cửa cuốn trên cùng */}
      <rect
        x="210"
        y="58"
        width="780"
        height="52"
        rx="2"
        fill={isWatercolor ? '#7C878D' : '#585F65'}
        stroke="#231F20"
        strokeWidth={isWatercolor ? 2.2 : 1}
        style={{ transition: 'fill 650ms ease' }}
      />
      <line x1="214" y1="84" x2="986" y2="84" stroke="#2D3236" strokeWidth="1.5" opacity="0.55" />

      {/* Tấm 1 (Trái — delay 0ms): Cổng sắt xếp cổ Sài Gòn */}
      <g clipPath="url(#clipShutterLeft)">
        <g className="gtqt-shutter-left">
          <rect x="8" y="68" width="166" height="546" fill="url(#gtqtSideShutter)" />
          {/* Hoa văn sắt chéo kiểu cửa kéo Sài Gòn */}
          <g stroke="#8AA0A6" strokeWidth="2.5" opacity="0.45">
            <line x1="24" y1="84" x2="158" y2="218" />
            <line x1="158" y1="84" x2="24" y2="218" />
            <line x1="24" y1="218" x2="158" y2="352" />
            <line x1="158" y1="218" x2="24" y2="352" />
            <line x1="24" y1="352" x2="158" y2="486" />
            <line x1="158" y1="352" x2="24" y2="486" />
            <line x1="24" y1="486" x2="158" y2="604" />
            <line x1="158" y1="486" x2="24" y2="604" />
          </g>
          <rect x="8" y="596" width="166" height="18" fill="#273439" />
        </g>
      </g>

      {/* Tấm 2 (Giữa — delay 160ms): Cửa cuốn nan tôn sóng rộng bản */}
      <g clipPath="url(#clipShutterCenter)">
        <g className="gtqt-shutter-center">
          <rect x="214" y="108" width="772" height="506" fill="url(#gtqtShutterMetal)" />
          {/* Các nan sóng cửa cuốn + vệt rỉ thời gian */}
          {slatYs.map((y) => (
            <g key={y}>
              <line x1="214" y1={y} x2="986" y2={y} stroke="#454B50" strokeWidth="2.2" />
              <line
                x1="214"
                y1={y + 4}
                x2="986"
                y2={y + 4}
                stroke="#B8B9B4"
                strokeWidth="1"
                opacity="0.35"
              />
            </g>
          ))}
          {/* Mảng bụi/rỉ nhẹ tạo chất Sài Gòn cũ */}
          <rect x="240" y="390" width="220" height="160" fill="#8C6239" opacity="0.14" />
          <rect x="700" y="340" width="210" height="190" fill="#7A5230" opacity="0.12" />
          {/* Thanh đáy cửa cuốn + 2 tay nắm sắt */}
          <rect x="214" y="594" width="772" height="20" fill="#464C51" />
          <rect x="462" y="598" width="68" height="10" rx="3" fill="#2A2F33" />
          <rect x="670" y="598" width="68" height="10" rx="3" fill="#2A2F33" />
        </g>
      </g>

      {/* Tấm 3 (Phải — delay 280ms): Cửa cuốn hông phải */}
      <g clipPath="url(#clipShutterRight)">
        <g className="gtqt-shutter-right">
          <rect x="1026" y="68" width="166" height="546" fill="url(#gtqtSideShutter)" />
          <g stroke="#92A1A6" strokeWidth="2.2" opacity="0.38">
            <line x1="1040" y1="120" x2="1178" y2="258" />
            <line x1="1178" y1="120" x2="1040" y2="258" />
            <line x1="1040" y1="258" x2="1178" y2="396" />
            <line x1="1178" y1="258" x2="1040" y2="396" />
            <line x1="1040" y1="396" x2="1178" y2="534" />
            <line x1="1178" y1="396" x2="1040" y2="534" />
          </g>
          <rect x="1026" y="596" width="166" height="18" fill="#283338" />
        </g>
      </g>

      {/* ============================================================
          8. GIAI ĐOẠN 3: HẠT GIẤY VẼ COTTON (#paper-grain) + VIỀN GIẤY KEM MỘC
          ============================================================ */}
      <rect
        x="0"
        y="0"
        width="1200"
        height="720"
        filter="url(#paper-grain)"
        className="mix-blend-multiply pointer-events-none"
        opacity={isWatercolor ? 0.52 : 0}
        style={{ transition: 'opacity 650ms ease' }}
      />

      {/* Viền giấy màu nước kem mộc nhám nhẹ ở 4 mép tranh */}
      <g
        filter="url(#rough-paper-edge)"
        opacity={isWatercolor ? 1 : 0}
        style={{ transition: 'opacity 650ms ease' }}
      >
        <path
          d="M-20 -20 H1220 V740 H-20 Z M26 24 V696 H1174 V24 Z"
          fill="#F5EFE6"
          fillRule="evenodd"
        />
      </g>

      {/* Chớp màn trập nhẹ đúng khoảnh khắc đóng băng 2100ms */}
      {showFlash && (
        <rect
          x="0"
          y="0"
          width="1200"
          height="720"
          fill="#FFFDF7"
          className="gtqt-shutter-flash pointer-events-none"
        />
      )}
    </svg>
  );
}

/**
 * Con dấu mộc đỏ đất vintage (#AD2E24) xoay -14deg cho Giai đoạn 5
 */
function PublishedVintageStamp() {
  return (
    <svg
      viewBox="0 0 220 220"
      className="w-full h-full drop-shadow-[0_2px_6px_rgba(173,46,36,0.22)] select-none"
      aria-label="Con dấu Đã Xuất Bản 2026 - Góc Thợ Quanh Ta Sài Gòn"
    >
      <defs>
        <filter id="gtqt-stamp-distress" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.12"
            numOctaves="2"
            seed="5"
            result="stampNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="stampNoise"
            scale="1.6"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <path
          id="gtqtStampTopArc"
          d="M 32,110 A 78,78 0 1,1 188,110"
          fill="none"
        />
        <path
          id="gtqtStampBottomArc"
          d="M 188,110 A 78,78 0 1,1 32,110"
          fill="none"
        />
      </defs>

      <g filter="url(#gtqt-stamp-distress)" fill="#AD2E24" stroke="#AD2E24">
        {/* Nền mực mờ rất nhẹ để con dấu nổi bật khi đè góc tranh */}
        <circle cx="110" cy="110" r="100" fill="#F5EFE6" fillOpacity="0.82" stroke="none" />

        {/* Viền đôi ngoài & viền trong kiểu con dấu cũ */}
        <circle cx="110" cy="110" r="99" fill="none" strokeWidth="4.2" />
        <circle cx="110" cy="110" r="91" fill="none" strokeWidth="1.4" strokeDasharray="5 2" />
        <circle cx="110" cy="110" r="64" fill="none" strokeWidth="2.2" />

        {/* Chữ uốn vòng cung ngoài */}
        <text
          stroke="none"
          fontSize="12.2"
          fontWeight="800"
          letterSpacing="1.6"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          <textPath href="#gtqtStampTopArc" startOffset="50%" textAnchor="middle">
            ★ GÓC THỢ QUANH TA ★
          </textPath>
        </text>
        <text
          stroke="none"
          fontSize="12"
          fontWeight="700"
          letterSpacing="2.8"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          <textPath href="#gtqtStampBottomArc" startOffset="50%" textAnchor="middle">
            · SÀI GÒN ·
          </textPath>
        </text>

        {/* Thanh ngang kẹp chữ trung tâm */}
        <line x1="56" y1="86" x2="164" y2="86" strokeWidth="1.6" />
        <line x1="56" y1="133" x2="164" y2="133" strokeWidth="1.6" />

        {/* Chữ trung tâm ĐÃ XUẤT BẢN & năm 2026 */}
        <text
          x="110"
          y="108"
          textAnchor="middle"
          stroke="none"
          fontSize="16.5"
          fontWeight="800"
          letterSpacing="0.8"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          ĐÃ XUẤT BẢN
        </text>
        <text
          x="110"
          y="127"
          textAnchor="middle"
          stroke="none"
          fontSize="14"
          fontWeight="700"
          letterSpacing="3"
          fontFamily="'Playfair Display', Georgia, serif"
        >
          2026
        </text>

        {/* 2 ngôi sao nhỏ hai bên */}
        <text x="64" y="125" textAnchor="middle" stroke="none" fontSize="10">
          ★
        </text>
        <text x="156" y="125" textAnchor="middle" stroke="none" fontSize="10">
          ★
        </text>
      </g>
    </svg>
  );
}

/**
 * Màn hình mở màn EditorialShopPreloader (6 chặng · 5200ms)
 * - Chặng 1 (0–1100ms): 3 cửa cuốn mở lệch pha, ánh nắng sớm tràn vỉa hè.
 * - Chặng 2 (1100–2100ms): Tiệm sáng ấm, 3 bóng người thợ di chuyển chuẩn bị dụng cụ.
 * - Chặng 3 (2100–3050ms): Đóng băng chính xác (.is-frozen), đồ nét mực tay + hóa màu nước trực tiếp.
 * - Chặng 4 (3050–3850ms): Thu nhỏ nguyên khung tranh vào chính giữa trang báo Sài Gòn.
 * - Chặng 5 (3850–4550ms): Đóng mộc đỏ đất vintage (-14deg) + rung giấy nhẹ 1.5px.
 * - Chặng 6 (4550–5200ms): Dừng ngắn rồi kéo trang báo trượt lên trên để lộ Trang chủ.
 */
export function EditorialShopPreloader({
  onComplete,
}: EditorialShopPreloaderProps) {
  // Kiểm tra đồng bộ ngay lần render đầu tiên: nếu là điện thoại (< 768px) thì dừng ngay, không nháy hình, không chạy timer, không khóa cuộn
  const [isDone, setIsDone] = useState<boolean>(() => isMobilePreloaderViewport());
  const [stage, setStage] = useState<PreloaderStage>(1);
  const [isExitingNow, setIsExitingNow] = useState(false);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [fullScreenTransform, setFullScreenTransform] = useState<string>(
    'translate3d(0px, 0px, 0) scale(1.65)'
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

  // Nếu khởi tạo trên điện thoại (< 768px), thông báo hoàn tất để cha gỡ component sạch sẽ
  useEffect(() => {
    if (isDone && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [isDone, onComplete]);

  // Khóa cuộn body & theo dõi co trình duyệt xuống < 768px giữa chừng (chỉ chạy khi đang hiển thị trên >= 768px)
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

  // Tính toán chính xác transform từ vị trí ô tranh trên trang báo -> phủ trọn màn hình (Stages 1 -> 3)
  const measureSlotToViewport = useCallback(() => {
    const slotEl = slotRef.current;
    if (!slotEl) return;

    const rect = slotEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dx = vw / 2 - (rect.left + rect.width / 2);
    const dy = vh / 2 - (rect.top + rect.height / 2);

    const isPortrait = vh > vw * 1.05;
    const scale = isPortrait
      ? (vw / rect.width) * 1.02
      : Math.max(vw / rect.width, vh / rect.height) * 1.02;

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

  // Lịch trình 6 chặng chuẩn xác 5200ms (tuyệt đối không chạy timer nếu isDone === true)
  useEffect(() => {
    if (isDone || isExitingNow) return;

    const timers: number[] = [
      window.setTimeout(() => setStage(2), 1100),
      window.setTimeout(() => setStage(3), 2100),
      window.setTimeout(() => setStage(4), 3050),
      window.setTimeout(() => setStage(5), 3850),
      window.setTimeout(() => setStage(6), 4550),
      window.setTimeout(() => finishIntro(), 5200),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isDone, finishIntro, isExitingNow]);

  if (isDone) {
    return null;
  }

  const isFrozen = stage >= 3;
  const isWatercolor = stage >= 3;
  const isFramed = stage >= 4;
  const isStamped = stage >= 5;
  const isSlidingOut = stage === 6 || isExitingNow;

  const canvasTransformStyle: CSSProperties = {
    transform: isFramed
      ? 'translate3d(0px, 0px, 0) scale(1)'
      : fullScreenTransform,
    transition: isMeasured
      ? 'transform 750ms cubic-bezier(0.22, 1, 0.36, 1)'
      : 'none',
    transformOrigin: 'center center',
    willChange: 'transform',
  };

  const paperBarsLeft = [
    'w-full',
    'w-[94%]',
    'w-[88%]',
    'w-full',
    'w-[76%]',
    'w-[96%]',
    'w-[90%]',
    'w-[84%]',
    'w-full',
    'w-[68%]',
  ];

  const paperBarsRight = [
    'w-[95%]',
    'w-full',
    'w-[86%]',
    'w-[92%]',
    'w-[78%]',
    'w-full',
    'w-[88%]',
    'w-[94%]',
    'w-[72%]',
    'w-[82%]',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Màn hình mở màn Góc Thợ Quanh Ta"
      className="fixed inset-0 z-[2000] overflow-hidden select-none"
      style={{
        transform: isSlidingOut ? 'translate3d(0, -105%, 0)' : 'translate3d(0, 0, 0)',
        transition: isExitingNow
          ? 'transform 260ms cubic-bezier(0.76, 0, 0.24, 1), opacity 240ms ease'
          : 'transform 650ms cubic-bezier(0.76, 0, 0.24, 1)',
        boxShadow: isSlidingOut
          ? '0 24px 64px rgba(19, 34, 87, 0.28)'
          : 'none',
        willChange: 'transform',
      }}
    >
      {/* Nền chuyển mượt từ bóng đêm cửa tiệm (Stage 1-2) sang giấy báo Vintage Cream #F5EFE6 */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          backgroundColor: isWatercolor ? '#F5EFE6' : '#1E1C1A',
        }}
      />

      {/* Nút Bỏ qua gọn gàng góc trên phải (z-[2100]) */}
      <button
        type="button"
        onClick={handleSkip}
        className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-[2100] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-sans font-semibold tracking-wide transition-all duration-300 backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA652B] ${
          isFramed
            ? 'bg-[#F5EFE6]/92 text-[#1E1C1A] border border-[#1E1C1A]/24 hover:bg-[#132257] hover:text-[#F5EFE6] hover:border-[#132257]'
            : 'bg-[#1E1C1A]/58 text-[#F5EFE6] border border-[#F5EFE6]/28 hover:bg-[#EA652B] hover:border-[#EA652B]'
        }`}
      >
        <span>Bỏ qua</span>
        <span aria-hidden="true">↗</span>
      </button>

      {/* TRANG BÁO GIẤY SAIGON EDITORIAL (#F5EFE6) */}
      <div
        className={`relative w-full h-full flex items-center justify-center p-3 sm:p-6 lg:p-8 ${
          isStamped ? 'gtqt-paper-shake' : ''
        }`}
      >
        <div
          className="relative w-full max-w-[1060px] bg-[#F5EFE6] text-[#1E1C1A] px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-7 overflow-visible transition-all duration-500"
          style={{
            border: isFramed
              ? '1px solid rgba(30, 28, 26, 0.22)'
              : '1px solid transparent',
            boxShadow: isFramed
              ? '0 18px 46px rgba(30, 28, 26, 0.08), inset 0 0 0 4px #F5EFE6, inset 0 0 0 5px rgba(30, 28, 26, 0.12)'
              : 'none',
          }}
        >
          {/* MASTHEAD TRANG BÁO — hiện mượt ở Stage 4 */}
          <header
            className="transition-all duration-500"
            style={{
              opacity: isFramed ? 1 : 0,
              transform: isFramed ? 'translateY(0)' : 'translateY(-10px)',
            }}
          >
            {/* Kẻ đôi trên cùng */}
            <div className="border-t-2 border-[#1E1C1A] pt-[3px]">
              <div className="border-t border-[#1E1C1A]/65 pt-3 sm:pt-4 pb-2.5 sm:pb-3.5">
                <div className="flex items-center justify-between gap-3 sm:gap-6">
                  {/* Ô kẻ mảnh trang trí trái kiểu báo giấy cổ */}
                  <div className="hidden sm:flex flex-col justify-center gap-1.5 w-24 lg:w-32 px-2.5 py-2 border border-[#1E1C1A]/35 bg-[#EAE1D3]/45 shrink-0">
                    <span className="h-[1.5px] w-full bg-[#1E1C1A]/55 block" />
                    <span className="h-[1.5px] w-4/5 bg-[#1E1C1A]/40 block" />
                    <span className="h-[1.5px] w-full bg-[#1E1C1A]/35 block" />
                  </div>

                  {/* Tiêu đề chính Playfair Display */}
                  <div className="flex-1 text-center">
                    <h1 className="font-editorial-display text-2xl sm:text-4xl lg:text-[3.1rem] font-bold tracking-[0.04em] text-[#1E1C1A] leading-[1.18] py-[0.05em]">
                      GÓC THỢ QUANH TA
                    </h1>
                  </div>

                  {/* Ô kẻ mảnh trang trí phải kiểu báo giấy cổ */}
                  <div className="hidden sm:flex flex-col justify-center gap-1.5 w-24 lg:w-32 px-2.5 py-2 border border-[#1E1C1A]/35 bg-[#EAE1D3]/45 shrink-0">
                    <span className="h-[1.5px] w-full bg-[#1E1C1A]/55 block" />
                    <span className="h-[1.5px] w-3/4 bg-[#1E1C1A]/40 block" />
                    <span className="h-[1.5px] w-full bg-[#1E1C1A]/35 block" />
                  </div>
                </div>
              </div>
            </div>

            {/* Phụ đề báo & đường kẻ đôi dưới Masthead */}
            <div className="border-y border-[#1E1C1A]/75 py-1.5 mb-4 sm:mb-5">
              <p className="text-center font-sans text-[10px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#132257]">
                BẢN TIN SÀI GÒN · SMALL CORNERS, TIMELESS STORIES
              </p>
            </div>
          </header>

          {/* BỐ CỤC 3 CỘT TẠP CHÍ / BÁO GIẤY (Mobile xếp dọc gọn) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-5 items-stretch overflow-visible">
            {/* CỘT TRÁI (Desktop) */}
            <aside
              className="hidden md:flex md:col-span-3 flex-col justify-between pr-4 border-r border-[#1E1C1A]/18 transition-opacity duration-500"
              style={{ opacity: isFramed ? 1 : 0 }}
            >
              <div className="space-y-3">
                <div className="border-b border-[#1E1C1A]/25 pb-2">
                  <p className="font-editorial-display text-base font-bold text-[#AD2E24] leading-snug">
                    Góc phố sáng sớm
                  </p>
                  <p className="font-serif-editorial italic text-[11px] text-[#5E5A54] mt-0.5">
                    Sài Gòn · 06:30 AM
                  </p>
                </div>

                {/* Các thanh chữ mực mảnh giả lập cột báo in */}
                <div className="space-y-2 pt-1">
                  {paperBarsLeft.map((widthClass, idx) => (
                    <span
                      key={idx}
                      className={`block h-[2px] rounded-full ${widthClass} ${
                        idx % 4 === 0 ? 'bg-[#1E1C1A]/32' : 'bg-[#1E1C1A]/16'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/20 space-y-1.5">
                <span className="block h-[2px] w-4/5 bg-[#19338A]/35 rounded-full" />
                <span className="block h-[2px] w-3/5 bg-[#1E1C1A]/18 rounded-full" />
              </div>
            </aside>

            {/* CỘT GIỮA: Ô KHUNG TRANH CHỨA UNIFIED WORKSHOP CANVAS */}
            <div className="md:col-span-6 flex flex-col justify-center overflow-visible">
              <div
                ref={slotRef}
                className="relative w-full aspect-[5/3] overflow-visible"
              >
                {/* Khung SVG thống nhất: Phủ toàn màn hình ở Stage 1–3, thu gọn về scale(1) ở Stage 4 */}
                <div
                  className="relative w-full h-full z-30"
                  style={canvasTransformStyle}
                >
                  <div
                    className="w-full h-full overflow-hidden transition-shadow duration-500"
                    style={{
                      outline: isFramed
                        ? '1px solid rgba(30, 28, 26, 0.28)'
                        : '1px solid transparent',
                      boxShadow: isFramed
                        ? '0 4px 18px rgba(30, 28, 26, 0.08)'
                        : 'none',
                    }}
                  >
                    <UnifiedWorkshopCanvas
                      isFrozen={isFrozen}
                      isWatercolor={isWatercolor}
                      showFlash={stage === 3}
                    />
                  </div>
                </div>

                {/* GIAI ĐOẠN 5: CON DẤU MỘC ĐỎ VINTAGE ĐẬP GÓC DƯỚI PHẢI TRANH */}
                {isStamped && (
                  <div
                    className="gtqt-stamp-slam pointer-events-none absolute -bottom-8 -right-4 sm:-bottom-10 sm:-right-10 md:-right-12 w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 z-40"
                    aria-hidden="false"
                  >
                    <PublishedVintageStamp />
                  </div>
                )}
              </div>

              {/* Chú thích ảnh dưới khung tranh (hiện ở Stage 4) */}
              <div
                className="mt-2.5 pt-2 border-t border-[#1E1C1A]/20 flex items-center justify-between gap-2 text-[11px] text-[#5E5A54] transition-opacity duration-500"
                style={{ opacity: isFramed ? 1 : 0 }}
              >
                <span className="font-serif-editorial italic">
                  Ký họa góc tiệm sửa đồ buổi sáng — TP. Hồ Chí Minh
                </span>
                <span className="hidden sm:inline font-sans uppercase tracking-[0.12em] text-[10px] text-[#19338A] font-semibold">
                  ẤN PHẨM 2026
                </span>
              </div>
            </div>

            {/* CỘT PHẢI (Desktop) */}
            <aside
              className="hidden md:flex md:col-span-3 flex-col justify-between pl-4 border-l border-[#1E1C1A]/18 transition-opacity duration-500"
              style={{ opacity: isFramed ? 1 : 0 }}
            >
              <div className="space-y-3">
                <div className="border-b border-[#1E1C1A]/25 pb-2">
                  <p className="font-editorial-display text-base font-bold text-[#132257] leading-snug">
                    Nhịp nghề vỉa hè
                  </p>
                  <p className="font-serif-editorial italic text-[11px] text-[#5E5A54] mt-0.5">
                    Ký sự cộng đồng
                  </p>
                </div>

                {/* Các thanh chữ mực mảnh giả lập cột báo in */}
                <div className="space-y-2 pt-1">
                  {paperBarsRight.map((widthClass, idx) => (
                    <span
                      key={idx}
                      className={`block h-[2px] rounded-full ${widthClass} ${
                        idx % 3 === 0 ? 'bg-[#1E1C1A]/30' : 'bg-[#1E1C1A]/16'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-[#1E1C1A]/20 space-y-1.5">
                <span className="block h-[2px] w-full bg-[#EA652B]/35 rounded-full" />
                <span className="block h-[2px] w-2/3 bg-[#1E1C1A]/18 rounded-full" />
              </div>
            </aside>

            {/* Hàng cột báo rút gọn cho Mobile (xếp dưới tranh gọn gàng) */}
            <div
              className="grid grid-cols-2 gap-4 pt-3 border-t border-[#1E1C1A]/18 md:hidden transition-opacity duration-500"
              style={{ opacity: isFramed ? 1 : 0 }}
            >
              <div className="space-y-1.5 pr-2 border-r border-[#1E1C1A]/15">
                <p className="font-editorial-display text-xs font-bold text-[#AD2E24]">
                  Góc phố sáng sớm
                </p>
                <span className="block h-[2px] w-full bg-[#1E1C1A]/24 rounded-full" />
                <span className="block h-[2px] w-4/5 bg-[#1E1C1A]/16 rounded-full" />
                <span className="block h-[2px] w-11/12 bg-[#1E1C1A]/16 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <p className="font-editorial-display text-xs font-bold text-[#132257]">
                  Nhịp nghề vỉa hè
                </p>
                <span className="block h-[2px] w-11/12 bg-[#1E1C1A]/24 rounded-full" />
                <span className="block h-[2px] w-full bg-[#1E1C1A]/16 rounded-full" />
                <span className="block h-[2px] w-3/4 bg-[#1E1C1A]/16 rounded-full" />
              </div>
            </div>
          </div>

          {/* Chân trang báo kẻ mảnh */}
          <footer
            className="mt-4 sm:mt-5 pt-2.5 border-t border-[#1E1C1A]/35 flex items-center justify-between gap-4 transition-opacity duration-500"
            style={{ opacity: isFramed ? 1 : 0 }}
          >
            <div className="flex-1 space-y-1.5 max-w-[260px]">
              <span className="block h-[1.5px] w-full bg-[#1E1C1A]/20 rounded-full" />
              <span className="block h-[1.5px] w-3/4 bg-[#1E1C1A]/14 rounded-full" />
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
