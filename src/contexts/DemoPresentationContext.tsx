import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getElementTargetPoint,
  scrollElementIntoViewForDemo,
  simulateTyping,
  waitDemoMs,
  waitForVisibleElement,
} from '../utils/demoAutomation';
import { setDemoSandboxActive } from '../utils/demoSandbox';
import {
  getPreferredRecordingFormat,
  isTabVideoRecordingSupported,
  TabVideoRecorder,
} from '../utils/demoVideoRecorder';

export const DEMO_ACTION_EVENT = 'gtqt:demo-action';

export type DemoActionDetail =
  | { type: 'fill-search'; query: string; scrollToSearch?: boolean }
  | { type: 'clear-search' }
  | { type: 'reset-map-filters' }
  | { type: 'open-price-modal' }
  | { type: 'close-price-modal' }
  | { type: 'close-modals' }
  | { type: 'open-first-article' }
  | { type: 'close-article' }
  | { type: 'ensure-demo-pending' }
  | { type: 'admin-open-pending-tab' }
  | { type: 'cleanup-demo-sandbox' };

export function dispatchDemoAction(detail: DemoActionDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<DemoActionDetail>(DEMO_ACTION_EVENT, { detail })
  );
}

export type DemoRouteTarget =
  | 'home'
  | 'explore'
  | 'first-artisan'
  | 'news'
  | 'community'
  | 'admin'
  | 'avatar'
  | 'closing';

export interface DemoStepVideoSpec {
  filenameBase: string;
  durationMs: number;
  durationLabel: string;
}

export interface DemoStepConfig {
  stepNumber: number;
  stageNumber: 1 | 2 | 3 | 4;
  stageLabel: string;
  title: string;
  routeTarget: DemoRouteTarget;
  routeDisplay: string;
  highlights: string[];
  targetSeconds: number;
  infraBadges?: string[];
  searchPresets?: string[];
  videoSpec?: DemoStepVideoSpec;
}

export type InteractiveSceneNumber = 1 | 2 | 3 | 4;

export interface InteractiveSceneConfig {
  sceneNumber: InteractiveSceneNumber;
  shortLabel: string;
  title: string;
  subtitle: string;
  routeDisplay: string;
  filenameBase: string;
  estimatedDurationMs: number;
  durationLabel: string;
}

export const INTERACTIVE_DEMO_SCENES: InteractiveSceneConfig[] = [
  {
    sceneNumber: 1,
    shortLabel: 'Cảnh 1',
    title: 'Tìm & lọc trên Bản đồ thợ',
    subtitle:
      'Tự gõ "sửa khóa" → bấm lọc danh mục → bấm thẻ tiệm đầu tiên mở chi tiết & dịch chuyển bản đồ.',
    routeDisplay: '/ban-do',
    filenameBase: 'GTQT-Canh-01-Tim-loc-Ban-do',
    estimatedDurationMs: 9500,
    durationLabel: '~9.5s',
  },
  {
    sceneNumber: 2,
    shortLabel: 'Cảnh 2',
    title: 'Gửi lời khen / cảm ơn thợ',
    subtitle:
      'Cuộn tới Góc khen ngợi → tự gõ lời cảm ơn → bấm Gửi → hiện toast & hiển thị ngay lên danh sách (Sandbox).',
    routeDisplay: '/tho/:id',
    filenameBase: 'GTQT-Canh-02-Gui-loi-khen',
    estimatedDurationMs: 9500,
    durationLabel: '~9.5s',
  },
  {
    sceneNumber: 3,
    shortLabel: 'Cảnh 3',
    title: 'Tự điền Form Đề xuất góc thợ mới',
    subtitle:
      'Mở form đề xuất → tự gõ "Góc sửa giày Chú Bảy", chọn Sửa giày dép, dán link Maps tự định vị → bấm Gửi (Sandbox).',
    routeDisplay: '/cong-dong',
    filenameBase: 'GTQT-Canh-03-De-xuat-Goc-tho',
    estimatedDurationMs: 14500,
    durationLabel: '~14.5s',
  },
  {
    sceneNumber: 4,
    shortLabel: 'Cảnh 4',
    title: 'Duyệt cộng đồng trên Quản trị',
    subtitle:
      'Mở mục Duyệt cộng đồng → hiện mục demo vừa tạo → con trỏ bấm "Duyệt hiển thị" → chuyển trạng thái Đã duyệt (Sandbox).',
    routeDisplay: '/quan-tri',
    filenameBase: 'GTQT-Canh-04-Duyet-Cong-dong',
    estimatedDurationMs: 8500,
    durationLabel: '~8.5s',
  },
];

export const DEMO_STEPS: DemoStepConfig[] = [
  {
    stepNumber: 1,
    stageNumber: 1,
    stageLabel: 'CHẶNG 1/4 · TỔNG QUAN',
    title: 'Tổng quan Web App GÓC THỢ QUANH TA',
    routeTarget: 'home',
    routeDisplay: '/',
    targetSeconds: 0,
    highlights: [
      'Nền tảng bản đồ số & lưu trữ cộng đồng tôn vinh các góc thợ thủ công Sài Gòn.',
      'Ngôn ngữ Saigon Editorial — mở ngay trên trình duyệt, không cần cài đặt ứng dụng.',
    ],
    infraBadges: [
      'React',
      'TypeScript',
      'Leaflet/OSM',
      'Supabase',
      'Vercel',
      'Zero-Install',
    ],
    videoSpec: {
      filenameBase: 'GTQT-01-Trang-chu-Editorial',
      durationMs: 8500,
      durationLabel: '8.5s',
    },
  },
  {
    stepNumber: 2,
    stageNumber: 2,
    stageLabel: 'CHẶNG 2/4 · HÀNH TRÌNH NGƯỜI DÙNG',
    title: 'Tìm kiếm song ngữ & Lọc 168 Phường/Xã',
    routeTarget: 'home',
    routeDisplay: '/',
    targetSeconds: 40,
    highlights: [
      'Hiểu từ khóa tình huống thực tế (Việt – Anh) như "hở keo", "shoe repair", "bóp eo".',
      'Bộ lọc liên thông Quận/Huyện quen thuộc ↔ 168 Phường/Xã mới TP.HCM.',
    ],
    searchPresets: ['hở keo', 'shoe repair', 'bóp eo'],
    videoSpec: {
      filenameBase: 'GTQT-02-Tim-kiem-Song-ngu-168-Phuong-Xa',
      durationMs: 9000,
      durationLabel: '9s',
    },
  },
  {
    stepNumber: 3,
    stageNumber: 2,
    stageLabel: 'CHẶNG 2/4 · HÀNH TRÌNH NGƯỜI DÙNG',
    title: 'Bản đồ tương tác Floating Map UI',
    routeTarget: 'explore',
    routeDisplay: '/ban-do',
    targetSeconds: 75,
    highlights: [
      'Ghim giọt nước phân màu trực quan theo 6 ngành nghề thủ công.',
      'Định vị GPS tính khoảng cách Haversine, chỉ đường OSRM & tự đổi nền bản đồ dự phòng.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-03-Ban-do-Floating-Map-GPS-OSRM',
      durationMs: 9000,
      durationLabel: '9s',
    },
  },
  {
    stepNumber: 4,
    stageNumber: 2,
    stageLabel: 'CHẶNG 2/4 · HÀNH TRÌNH NGƯỜI DÙNG',
    title: 'Hồ sơ cô chú thợ & Kết nối 1 chạm',
    routeTarget: 'first-artisan',
    routeDisplay: '/tho/:id',
    targetSeconds: 105,
    highlights: [
      'Bảng giá minh bạch, câu chuyện nghề sổ tay & album góc tiệm thực địa.',
      'Nút Gọi ngay, Chỉ đường Google Maps, Đọc chỉ đường tiếng Việt & Thẻ Mã QR in dán.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-04-Ho-so-Co-Chu-Tho-Ket-noi-1-cham',
      durationMs: 9000,
      durationLabel: '9s',
    },
  },
  {
    stepNumber: 5,
    stageNumber: 3,
    stageLabel: 'CHẶNG 3/4 · TÍNH NĂNG ĐẶC BIỆT',
    title: 'Đặc biệt #1: Công cụ So sánh chi phí',
    routeTarget: 'first-artisan',
    routeDisplay: '/tho/:id',
    targetSeconds: 130,
    highlights: [
      'Đối chiếu trực tiếp chi phí sửa món đồ cũ với giá mua mới trên thị trường.',
      'Khuyến khích sinh viên sống tiết kiệm 60–80% và giảm rác thải thời trang nhanh.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-05-So-sanh-Chi-phi-Sua-vs-Mua-moi',
      durationMs: 8500,
      durationLabel: '8.5s',
    },
  },
  {
    stepNumber: 6,
    stageNumber: 3,
    stageLabel: 'CHẶNG 3/4 · TÍNH NĂNG ĐẶC BIỆT',
    title: 'Đặc biệt #2: Sài Gòn Journal gắn Bản đồ',
    routeTarget: 'news',
    routeDisplay: '/ban-tin',
    targetSeconds: 155,
    highlights: [
      'Ấn phẩm Masthead Xanh Chàm Đêm gồm 4 chuyên mục phóng sự & cẩm nang sửa đồ.',
      'Liên kết 2 chiều: đọc câu chuyện nghề → bấm 1 chạm mở ngay hồ sơ & ghim bản đồ.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-06-Sai-Gon-Journal-Gan-Ban-do',
      durationMs: 9000,
      durationLabel: '9s',
    },
  },
  {
    stepNumber: 7,
    stageNumber: 3,
    stageLabel: 'CHẶNG 3/4 · TÍNH NĂNG ĐẶC BIỆT',
    title: 'Đặc biệt #3: "Dữ liệu sống" từ Cộng đồng',
    routeTarget: 'community',
    routeDisplay: '/cong-dong',
    targetSeconds: 175,
    highlights: [
      'Masthead Xanh Rêu Trầm — biểu mẫu đề xuất góc thợ dán link Google Maps tự định vị.',
      'Cơ chế cộng đồng xác nhận thông tin & báo cáo trạng thái giúp bản đồ luôn sống.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-07-Cong-dong-Du-lieu-Song',
      durationMs: 8500,
      durationLabel: '8.5s',
    },
  },
  {
    stepNumber: 8,
    stageNumber: 4,
    stageLabel: 'CHẶNG 4/4 · QUẢN TRỊ & MỞ RỘNG',
    title: 'Hệ thống Quản trị & Phân quyền vận hành',
    routeTarget: 'admin',
    routeDisplay: '/quan-tri',
    targetSeconds: 195,
    highlights: [
      'Phân quyền Super Admin & Cộng tác viên, duyệt đề xuất cộng đồng & Nhật ký Audit Log.',
      'Xuất thẻ in QR tiệm, nhập/xuất CSV-JSON và cảnh báo hồ sơ quá 30 ngày chưa xác minh.',
    ],
    videoSpec: {
      filenameBase: 'GTQT-08-Quan-tri-Phan-quyen-Audit-QR',
      durationMs: 8500,
      durationLabel: '8.5s',
    },
  },
  {
    stepNumber: 9,
    stageNumber: 4,
    stageLabel: 'CHẶNG 4/4 · QUẢN TRỊ & MỞ RỘNG',
    title: 'Feature Flags & Tầm nhìn Góc Thợ Avatar',
    routeTarget: 'avatar',
    routeDisplay: '/avatar',
    targetSeconds: 215,
    highlights: [
      'Điều khiển khóa/mở "Sắp ra mắt" tức thời qua bảng Supabase site_settings.',
      'Lộ trình Gamification: 8 phân khu tủ đồ, Chibi 2D 9 lớp & nhiệm vụ tích Điểm Góc (GP).',
    ],
    videoSpec: {
      filenameBase: 'GTQT-09-Feature-Flags-Goc-Tho-Avatar',
      durationMs: 8500,
      durationLabel: '8.5s',
    },
  },
  {
    stepNumber: 10,
    stageNumber: 4,
    stageLabel: 'KẾT MÀN · CHUYỂN GIAO',
    title: 'Kết màn & Quét QR trải nghiệm trực tiếp',
    routeTarget: 'closing',
    routeDisplay: 'gocthoquanhta.io.vn',
    targetSeconds: 235,
    highlights: [
      'Mời giảng viên và cả lớp quét mã QR trải nghiệm trực tiếp trên điện thoại.',
      'Chuyển giao sang Ban Truyền thông Chiến lược.',
    ],
  },
];

export const VIDEO_RECORDABLE_STEPS = DEMO_STEPS.filter(
  (step): step is DemoStepConfig & { videoSpec: DemoStepVideoSpec } =>
    Boolean(step.videoSpec)
);

export type StepRecordingStatus = 'idle' | 'recording' | 'done' | 'error';

export interface DemoCursorState {
  visible: boolean;
  x: number;
  y: number;
  clickTick: number;
  label?: string;
}

export interface DemoPresentationContextValue {
  isDemoActive: boolean;
  isDemoSandbox: boolean;
  isCleanRecordMode: boolean;
  setCleanRecordMode: (clean: boolean) => void;
  toggleCleanRecordMode: () => void;
  demoCursor: DemoCursorState;
  currentStepIndex: number;
  currentStep: DemoStepConfig;
  totalSteps: number;
  isHudHidden: boolean;
  elapsedSeconds: number;
  activeSearchPreset: string;
  firstArtisanName: string | null;
  startDemo: () => void;
  exitDemo: () => void;
  goToStep: (index: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  toggleHudHidden: () => void;
  setHudHidden: (hidden: boolean) => void;
  triggerSearchPreset: (query: string) => void;
  // 4 Cảnh tương tác thật (Con trỏ ảo + Auto-typist + Sandbox)
  activeSceneNumber: InteractiveSceneNumber | null;
  scenePlaybackMode: 'idle' | 'full' | 'single';
  playFullInteractiveScenes: () => Promise<void>;
  playInteractiveScene: (sceneNumber: InteractiveSceneNumber) => Promise<void>;
  stopInteractiveScenes: () => void;
  // Xuất Video Demo (4 cảnh Canva + 9 bước thuyết trình)
  isVideoExportSupported: boolean;
  preferredVideoExt: 'mp4' | 'webm';
  preferredVideoLabel: string;
  isVideoExportModalOpen: boolean;
  openVideoExportModal: () => void;
  closeVideoExportModal: () => void;
  hideHudWhileRecording: boolean;
  setHideHudWhileRecording: (hidden: boolean) => void;
  isRecording: boolean;
  recordingMode: 'idle' | 'single' | 'batch' | 'canva-single' | 'canva-batch';
  recordingStepNumber: number | null;
  recordingProgressPct: number;
  recordingRemainingSec: number;
  stepRecordingStatuses: Record<number, StepRecordingStatus>;
  sceneRecordingStatuses: Record<number, StepRecordingStatus>;
  startBatchRecording: () => Promise<void>;
  recordSingleStep: (stepNumber: number) => Promise<void>;
  startCanvaScenesBatchRecording: () => Promise<void>;
  recordSingleCanvaScene: (sceneNumber: InteractiveSceneNumber) => Promise<void>;
  stopRecording: () => void;
}

const DemoPresentationContext =
  createContext<DemoPresentationContextValue | null>(null);

interface DemoPresentationProviderProps {
  children: ReactNode;
  navigateToDemoRoute: (target: DemoRouteTarget) => void;
  onSuppressPreloader: () => void;
  onNotify?: (message: string) => void;
  firstArtisanName?: string | null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.isContentEditable);
}

function smoothScrollToY(y: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  } catch {
    window.scrollTo(0, Math.max(0, y));
  }
}

export function DemoPresentationProvider({
  children,
  navigateToDemoRoute,
  onSuppressPreloader,
  onNotify,
  firstArtisanName = null,
}: DemoPresentationProviderProps) {
  const [isDemoActive, setIsDemoActive] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isHudHidden, setIsHudHidden] = useState(false);
  const [isCleanRecordMode, setIsCleanRecordMode] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeSearchPreset, setActiveSearchPreset] = useState('hở keo');

  // Trạng thái Con trỏ ảo & 4 Cảnh tương tác Sandbox
  const [demoCursor, setDemoCursor] = useState<DemoCursorState>({
    visible: false,
    x: 420,
    y: 260,
    clickTick: 0,
    label: undefined,
  });
  const [activeSceneNumber, setActiveSceneNumber] =
    useState<InteractiveSceneNumber | null>(null);
  const [scenePlaybackMode, setScenePlaybackMode] = useState<
    'idle' | 'full' | 'single'
  >('idle');

  // Trạng thái xuất Video Demo (9 bước & 4 cảnh Canva)
  const [isVideoExportModalOpen, setIsVideoExportModalOpen] = useState(false);
  const [hideHudWhileRecording, setHideHudWhileRecording] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<
    'idle' | 'single' | 'batch' | 'canva-single' | 'canva-batch'
  >('idle');
  const [recordingStepNumber, setRecordingStepNumber] = useState<number | null>(
    null
  );
  const [recordingProgressPct, setRecordingProgressPct] = useState(0);
  const [recordingRemainingSec, setRecordingRemainingSec] = useState(0);
  const [stepRecordingStatuses, setStepRecordingStatuses] = useState<
    Record<number, StepRecordingStatus>
  >({});
  const [sceneRecordingStatuses, setSceneRecordingStatuses] = useState<
    Record<number, StepRecordingStatus>
  >({});

  const recorderRef = useRef<TabVideoRecorder | null>(null);
  const recordingAbortRef = useRef<AbortController | null>(null);
  const sceneAbortRef = useRef<AbortController | null>(null);
  const stepActionTimersRef = useRef<number[]>([]);

  const isVideoExportSupported = useMemo(() => isTabVideoRecordingSupported(), []);
  const recordingFormat = useMemo(() => getPreferredRecordingFormat(), []);

  // Cờ Sandbox toàn cục: bật bất cứ khi nào đang Demo, đang chạy cảnh tương tác hoặc đang quay video
  const isDemoSandbox =
    isDemoActive || isRecording || activeSceneNumber !== null;

  useEffect(() => {
    setDemoSandboxActive(isDemoSandbox);
  }, [isDemoSandbox]);

  const clearStepActionTimers = useCallback(() => {
    stepActionTimersRef.current.forEach((id) => window.clearTimeout(id));
    stepActionTimersRef.current = [];
  }, []);

  const scheduleStepTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    stepActionTimersRef.current.push(id);
  }, []);

  // Helpers điều khiển Con trỏ ảo (DemoCursor)
  const hideCursor = useCallback(() => {
    setDemoCursor((prev) =>
      prev.visible ? { ...prev, visible: false, label: undefined } : prev
    );
  }, []);

  const moveCursorToPoint = useCallback(
    async (
      x: number,
      y: number,
      signal?: AbortSignal,
      label?: string,
      travelMs = 560
    ): Promise<boolean> => {
      if (signal?.aborted) return false;
      setDemoCursor((prev) => ({
        ...prev,
        visible: true,
        x,
        y,
        label,
      }));
      return waitDemoMs(travelMs, signal);
    },
    []
  );

  const moveCursorToElement = useCallback(
    async (
      element: HTMLElement,
      signal?: AbortSignal,
      options?: { scroll?: boolean; label?: string; travelMs?: number }
    ): Promise<boolean> => {
      if (signal?.aborted) return false;
      if (options?.scroll !== false) {
        if (!(await scrollElementIntoViewForDemo(element, signal))) {
          return false;
        }
      }
      const pt = getElementTargetPoint(element);
      return moveCursorToPoint(
        pt.x,
        pt.y,
        signal,
        options?.label,
        options?.travelMs ?? 560
      );
    },
    [moveCursorToPoint]
  );

  const triggerCursorClickAtElement = useCallback(
    async (
      element: HTMLElement,
      signal?: AbortSignal,
      options?: {
        scroll?: boolean;
        label?: string;
        skipNativeClick?: boolean;
        afterClickWaitMs?: number;
      }
    ): Promise<boolean> => {
      const arrived = await moveCursorToElement(element, signal, {
        scroll: options?.scroll,
        label: options?.label,
      });
      if (!arrived || signal?.aborted) return false;

      // Hiệu ứng Click Ripple + nhấn nhẹ
      setDemoCursor((prev) => ({
        ...prev,
        visible: true,
        clickTick: prev.clickTick + 1,
      }));

      if (!(await waitDemoMs(140, signal))) return false;

      if (!options?.skipNativeClick) {
        element.click();
      }

      return waitDemoMs(options?.afterClickWaitMs ?? 280, signal);
    },
    [moveCursorToElement]
  );

  const typeIntoElementWithCursor = useCallback(
    async (
      element: HTMLInputElement | HTMLTextAreaElement,
      text: string,
      speedMs: number,
      signal?: AbortSignal,
      options?: { scroll?: boolean; label?: string }
    ): Promise<boolean> => {
      const clicked = await triggerCursorClickAtElement(element, signal, {
        scroll: options?.scroll,
        label: options?.label,
        skipNativeClick: true,
        afterClickWaitMs: 120,
      });
      if (!clicked || signal?.aborted) return false;

      return simulateTyping(element, text, speedMs, signal);
    },
    [triggerCursorClickAtElement]
  );

  /**
   * KỊCH BẢN 4 CẢNH TƯƠNG TÁC THẬT (CHẾ ĐỘ SANDBOX — KHÔNG GHI RÁC SUPABASE)
   */
  const runInteractiveScene = useCallback(
    async (
      sceneNumber: InteractiveSceneNumber,
      signal: AbortSignal
    ): Promise<boolean> => {
      setDemoSandboxActive(true);
      setActiveSceneNumber(sceneNumber);

      // Xuất hiện con trỏ ảo nhẹ tại vị trí trung tâm nếu chưa hiện
      if (typeof window !== 'undefined') {
        setDemoCursor((prev) =>
          prev.visible
            ? prev
            : {
                visible: true,
                x: Math.round(window.innerWidth * 0.52),
                y: Math.round(window.innerHeight * 0.42),
                clickTick: prev.clickTick,
                label: undefined,
              }
        );
      }

      switch (sceneNumber) {
        // =============================================================
        // CẢNH 1: TÌM & LỌC TRÊN BẢN ĐỒ THỢ (/ban-do)
        // =============================================================
        case 1: {
          dispatchDemoAction({ type: 'close-modals' });
          dispatchDemoAction({ type: 'reset-map-filters' });
          navigateToDemoRoute('explore');
          if (!(await waitDemoMs(750, signal))) return false;

          // 1. Di chuyển tới ô tìm kiếm trên /ban-do & tự gõ "sửa khóa"
          const searchInput = await waitForVisibleElement<HTMLInputElement>(
            '[data-demo-target="map-search-input"]',
            3500,
            signal
          );
          if (!searchInput || signal.aborted) return false;

          if (
            !(await typeIntoElementWithCursor(searchInput, 'sửa khóa', 62, signal, {
              scroll: false,
            }))
          ) {
            return false;
          }
          if (!(await waitDemoMs(650, signal))) return false;

          // 2. Bấm lọc danh mục "Sửa khóa"
          const categoryBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="map-category-Sửa khóa"]',
            2500,
            signal
          );
          if (categoryBtn && !signal.aborted) {
            const alreadyPressed =
              categoryBtn.getAttribute('aria-pressed') === 'true';
            if (
              !(await triggerCursorClickAtElement(categoryBtn, signal, {
                scroll: false,
                skipNativeClick: alreadyPressed,
                afterClickWaitMs: 650,
              }))
            ) {
              return false;
            }
          }

          // 3. Bấm vào thẻ tiệm đầu tiên để mở chi tiết & dịch chuyển bản đồ
          let firstCardBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="map-artisan-card-btn"]',
            2500,
            signal
          );
          if (!firstCardBtn && !signal.aborted) {
            // Dự phòng nếu dữ liệu hiện tại chưa có tiệm sửa khóa: bỏ lọc để chọn thẻ đầu tiên
            dispatchDemoAction({ type: 'reset-map-filters' });
            if (!(await waitDemoMs(450, signal))) return false;
            firstCardBtn = await waitForVisibleElement<HTMLButtonElement>(
              '[data-demo-target="map-artisan-card-btn"]',
              2500,
              signal
            );
          }

          if (firstCardBtn && !signal.aborted) {
            if (
              !(await triggerCursorClickAtElement(firstCardBtn, signal, {
                scroll: true,
                afterClickWaitMs: 1850,
              }))
            ) {
              return false;
            }
          }
          return !signal.aborted;
        }

        // =============================================================
        // CẢNH 2: GỬI LỜI KHEN / CẢM ƠN THỢ (/tho/:id)
        // =============================================================
        case 2: {
          dispatchDemoAction({ type: 'close-modals' });
          navigateToDemoRoute('first-artisan');
          if (!(await waitDemoMs(650, signal))) return false;

          // Cuộn tới khu vực Góc khen ngợi
          const praiseSection = await waitForVisibleElement<HTMLElement>(
            '[data-demo-target="praise-section"]',
            3500,
            signal
          );
          if (praiseSection && !signal.aborted) {
            if (!(await scrollElementIntoViewForDemo(praiseSection, signal))) {
              return false;
            }
          }

          // Tự gõ lời cảm ơn vào ô textarea controlled của React
          const praiseTextarea =
            await waitForVisibleElement<HTMLTextAreaElement>(
              '[data-demo-target="praise-textarea"]',
              3000,
              signal
            );
          if (!praiseTextarea || signal.aborted) return false;

          if (
            !(await typeIntoElementWithCursor(
              praiseTextarea,
              'Chú sửa rất kỹ, giá sinh viên và cực kỳ nhiệt tình!',
              50,
              signal,
              { scroll: true }
            ))
          ) {
            return false;
          }
          if (!(await waitDemoMs(420, signal))) return false;

          // Bấm nút "Gửi lời khen" -> Sandbox cập nhật state & hiện toast (KHÔNG ghi Supabase)
          const submitPraiseBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="praise-submit-btn"]',
            2500,
            signal
          );
          if (submitPraiseBtn && !signal.aborted) {
            if (
              !(await triggerCursorClickAtElement(submitPraiseBtn, signal, {
                scroll: true,
                afterClickWaitMs: 450,
              }))
            ) {
              return false;
            }
          }

          // Cuộn nhẹ xuống danh sách lời khen để thấy rõ lời khen mới nhất vừa đăng
          const praiseList = await waitForVisibleElement<HTMLElement>(
            '[data-demo-target="praise-list"]',
            2000,
            signal
          );
          if (praiseList && !signal.aborted) {
            await scrollElementIntoViewForDemo(praiseList, signal);
          }

          return waitDemoMs(1750, signal);
        }

        // =============================================================
        // CẢNH 3: TỰ ĐIỀN FORM "ĐỀ XUẤT GÓC THỢ MỚI" (/cong-dong)
        // =============================================================
        case 3: {
          dispatchDemoAction({ type: 'close-modals' });
          navigateToDemoRoute('community');
          window.scrollTo({ top: 0, behavior: 'auto' });
          if (!(await waitDemoMs(650, signal))) return false;

          // 1. Bấm mở form "Đề xuất góc thợ mới"
          const openSuggestBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="community-open-suggest-btn"]',
            3500,
            signal
          );
          if (!openSuggestBtn || signal.aborted) return false;

          if (
            !(await triggerCursorClickAtElement(openSuggestBtn, signal, {
              scroll: true,
              afterClickWaitMs: 520,
            }))
          ) {
            return false;
          }

          // 2. Gõ Tên tiệm: "Góc sửa giày Chú Bảy"
          const nameInput = await waitForVisibleElement<HTMLInputElement>(
            '[data-demo-target="suggest-name-input"]',
            3000,
            signal
          );
          if (!nameInput || signal.aborted) return false;
          if (
            !(await typeIntoElementWithCursor(
              nameInput,
              'Góc sửa giày Chú Bảy',
              54,
              signal,
              { scroll: true }
            ))
          ) {
            return false;
          }

          // 3. Chọn ngành nghề: "Sửa giày dép"
          const shoeCatBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="suggest-category-Sửa giày dép"]',
            2500,
            signal
          );
          if (shoeCatBtn && !signal.aborted) {
            const isAlreadyActive =
              shoeCatBtn.getAttribute('aria-pressed') === 'true';
            if (
              !(await triggerCursorClickAtElement(shoeCatBtn, signal, {
                scroll: true,
                skipNativeClick: isAlreadyActive,
                afterClickWaitMs: 360,
              }))
            ) {
              return false;
            }
          }

          // 4. Nhập địa chỉ / mốc nhận diện
          const landmarkInput =
            await waitForVisibleElement<HTMLTextAreaElement>(
              '[data-demo-target="suggest-landmark-input"]',
              2500,
              signal
            );
          if (landmarkInput && !signal.aborted) {
            if (
              !(await typeIntoElementWithCursor(
                landmarkInput,
                'Đầu hẻm 15 đường D5, Bình Thạnh — ngay góc cây me cạnh tiệm photocopy',
                34,
                signal,
                { scroll: true }
              ))
            ) {
              return false;
            }
          }

          // 5. Dán link Google Maps mẫu (tự giải mã client-side không cần gọi mạng -> hiện ✓ Đã tự định vị thành công)
          const mapsInput = await waitForVisibleElement<HTMLInputElement>(
            '[data-demo-target="suggest-gmaps-input"]',
            2500,
            signal
          );
          if (mapsInput && !signal.aborted) {
            if (
              !(await typeIntoElementWithCursor(
                mapsInput,
                'https://www.google.com/maps/@10.8007,106.7124,18z',
                22,
                signal,
                { scroll: true }
              ))
            ) {
              return false;
            }
            if (!(await waitDemoMs(680, signal))) return false;
          }

          // 6. Nhập mô tả ngắn về tay nghề
          const storyInput = await waitForVisibleElement<HTMLTextAreaElement>(
            '[data-demo-target="suggest-story-input"]',
            2500,
            signal
          );
          if (storyInput && !signal.aborted) {
            if (
              !(await typeIntoElementWithCursor(
                storyInput,
                'Chú Bảy làm nghề hơn 25 năm, dán keo và may đế rất chắc, giá sinh viên.',
                34,
                signal,
                { scroll: true }
              ))
            ) {
              return false;
            }
          }

          if (!(await waitDemoMs(320, signal))) return false;

          // 7. Bấm nút "Gửi đề xuất chờ duyệt" -> Sandbox lưu cục bộ & hiện thông báo tiếp nhận
          const submitBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="suggest-submit-btn"]',
            2500,
            signal
          );
          if (submitBtn && !signal.aborted) {
            if (
              !(await triggerCursorClickAtElement(submitBtn, signal, {
                scroll: true,
                afterClickWaitMs: 1850,
              }))
            ) {
              return false;
            }
          }

          return !signal.aborted;
        }

        // =============================================================
        // CẢNH 4: DUYỆT CỘNG ĐỒNG TRÊN /quan-tri
        // =============================================================
        case 4: {
          dispatchDemoAction({ type: 'close-modals' });
          // Đảm bảo mục demo "Góc sửa giày Chú Bảy" luôn sẵn sàng kể cả khi chạy lẻ Cảnh 4
          dispatchDemoAction({ type: 'ensure-demo-pending' });
          navigateToDemoRoute('admin');
          window.scrollTo({ top: 0, behavior: 'auto' });
          if (!(await waitDemoMs(700, signal))) return false;

          // 1. Con trỏ di chuyển vào mục "Duyệt cộng đồng" trên thanh điều hướng /quan-tri
          const moderationNavBtn =
            await waitForVisibleElement<HTMLButtonElement>(
              '[data-demo-target="admin-nav-moderation"]',
              3000,
              signal
            );
          if (moderationNavBtn && !signal.aborted) {
            if (
              !(await triggerCursorClickAtElement(moderationNavBtn, signal, {
                scroll: false,
                afterClickWaitMs: 550,
              }))
            ) {
              return false;
            }
          } else {
            dispatchDemoAction({ type: 'admin-open-pending-tab' });
            if (!(await waitDemoMs(550, signal))) return false;
          }

          // 2. Cuộn tới thẻ mục demo vừa tạo ở Cảnh 3 & bấm "Duyệt hiển thị"
          const approveBtn = await waitForVisibleElement<HTMLButtonElement>(
            '[data-demo-target="admin-approve-demo-btn"], [data-demo-target="admin-approve-pending-btn"]',
            3500,
            signal
          );
          if (!approveBtn || signal.aborted) return false;

          if (
            !(await triggerCursorClickAtElement(approveBtn, signal, {
              scroll: true,
              afterClickWaitMs: 2100,
            }))
          ) {
            return false;
          }

          return !signal.aborted;
        }

        default:
          return false;
      }
    },
    [
      navigateToDemoRoute,
      triggerCursorClickAtElement,
      typeIntoElementWithCursor,
    ]
  );

  const stopInteractiveScenes = useCallback(() => {
    sceneAbortRef.current?.abort();
    sceneAbortRef.current = null;
    setActiveSceneNumber(null);
    setScenePlaybackMode('idle');
    hideCursor();
  }, [hideCursor]);

  const playInteractiveScene = useCallback(
    async (sceneNumber: InteractiveSceneNumber) => {
      if (isRecording) return;
      onSuppressPreloader();
      clearStepActionTimers();
      sceneAbortRef.current?.abort();

      const controller = new AbortController();
      sceneAbortRef.current = controller;

      setIsDemoActive(true);
      setScenePlaybackMode('single');
      setActiveSceneNumber(sceneNumber);

      try {
        await runInteractiveScene(sceneNumber, controller.signal);
      } finally {
        if (sceneAbortRef.current === controller) {
          sceneAbortRef.current = null;
          setActiveSceneNumber(null);
          setScenePlaybackMode('idle');
          hideCursor();
        }
      }
    },
    [
      clearStepActionTimers,
      hideCursor,
      isRecording,
      onSuppressPreloader,
      runInteractiveScene,
    ]
  );

  const playFullInteractiveScenes = useCallback(async () => {
    if (isRecording) return;
    onSuppressPreloader();
    clearStepActionTimers();
    sceneAbortRef.current?.abort();

    const controller = new AbortController();
    sceneAbortRef.current = controller;

    setIsDemoActive(true);
    setScenePlaybackMode('full');

    try {
      const sequence: InteractiveSceneNumber[] = [1, 2, 3, 4];
      for (const sceneNum of sequence) {
        if (controller.signal.aborted) break;
        const ok = await runInteractiveScene(sceneNum, controller.signal);
        if (!ok || controller.signal.aborted) break;
        if (sceneNum !== 4) {
          await waitDemoMs(500, controller.signal);
        }
      }
    } finally {
      if (sceneAbortRef.current === controller) {
        sceneAbortRef.current = null;
        setActiveSceneNumber(null);
        setScenePlaybackMode('idle');
        hideCursor();
      }
    }
  }, [
    clearStepActionTimers,
    hideCursor,
    isRecording,
    onSuppressPreloader,
    runInteractiveScene,
  ]);

  // Thực thi điều hướng & hiệu ứng tự động cho từng bước kịch bản 10 nhịp bấm
  const executeStep = useCallback(
    (stepIndex: number) => {
      stopInteractiveScenes();
      clearStepActionTimers();
      const clamped = Math.max(0, Math.min(DEMO_STEPS.length - 1, stepIndex));
      const step = DEMO_STEPS[clamped];
      setCurrentStepIndex(clamped);

      if (step.routeTarget === 'closing') {
        dispatchDemoAction({ type: 'close-modals' });
        return;
      }

      if (step.stepNumber !== 5) {
        dispatchDemoAction({ type: 'close-modals' });
      }

      navigateToDemoRoute(step.routeTarget);

      switch (step.stepNumber) {
        case 1: {
          dispatchDemoAction({ type: 'clear-search' });
          scheduleStepTimer(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 80);
          break;
        }
        case 2: {
          setActiveSearchPreset('hở keo');
          scheduleStepTimer(() => {
            dispatchDemoAction({
              type: 'fill-search',
              query: 'hở keo',
              scrollToSearch: true,
            });
          }, 180);
          break;
        }
        case 3: {
          dispatchDemoAction({ type: 'clear-search' });
          break;
        }
        case 4: {
          scheduleStepTimer(() => {
            dispatchDemoAction({ type: 'close-modals' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 120);
          break;
        }
        case 5: {
          scheduleStepTimer(() => {
            dispatchDemoAction({ type: 'open-price-modal' });
          }, 260);
          break;
        }
        case 6: {
          scheduleStepTimer(() => {
            dispatchDemoAction({ type: 'close-article' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 120);
          break;
        }
        case 7:
        case 8:
        case 9: {
          scheduleStepTimer(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 120);
          break;
        }
        default:
          break;
      }
    },
    [
      clearStepActionTimers,
      navigateToDemoRoute,
      scheduleStepTimer,
      stopInteractiveScenes,
    ]
  );

  const startDemo = useCallback(() => {
    onSuppressPreloader();
    setIsVideoExportModalOpen(false);
    setIsHudHidden(false);
    setIsCleanRecordMode(false);
    setElapsedSeconds(0);
    setIsDemoActive(true);
    setDemoSandboxActive(true);

    try {
      if (
        typeof document !== 'undefined' &&
        !document.fullscreenElement &&
        typeof document.documentElement.requestFullscreen === 'function'
      ) {
        void document.documentElement.requestFullscreen().catch(() => {
          // Bỏ qua nếu trình duyệt chặn fullscreen
        });
      }
    } catch {
      // Bỏ qua
    }

    executeStep(0);
  }, [executeStep, onSuppressPreloader]);

  const exitDemo = useCallback(() => {
    stopInteractiveScenes();
    clearStepActionTimers();
    dispatchDemoAction({ type: 'close-modals' });
    dispatchDemoAction({ type: 'cleanup-demo-sandbox' });
    setDemoSandboxActive(false);
    setIsDemoActive(false);
    setIsHudHidden(false);
    setIsCleanRecordMode(false);

    try {
      if (
        typeof document !== 'undefined' &&
        document.fullscreenElement &&
        typeof document.exitFullscreen === 'function'
      ) {
        void document.exitFullscreen().catch(() => {
          // Bỏ qua
        });
      }
    } catch {
      // Bỏ qua
    }

    navigateToDemoRoute('admin');
  }, [clearStepActionTimers, navigateToDemoRoute, stopInteractiveScenes]);

  const goToStep = useCallback(
    (index: number) => {
      executeStep(index);
    },
    [executeStep]
  );

  const nextStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      const next = Math.min(DEMO_STEPS.length - 1, prev + 1);
      if (next !== prev) {
        executeStep(next);
      }
      return next;
    });
  }, [executeStep]);

  const prevStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      const next = Math.max(0, prev - 1);
      if (next !== prev) {
        executeStep(next);
      }
      return next;
    });
  }, [executeStep]);

  const toggleHudHidden = useCallback(() => {
    setIsHudHidden((prev) => !prev);
  }, []);

  const toggleCleanRecordMode = useCallback(() => {
    setIsCleanRecordMode((prev) => {
      const next = !prev;
      if (next) {
        onNotify?.(
          'Đã bật Chế độ Sạch cho Canva (ẩn toàn bộ thanh Demo · bấm ESC để hiện lại).'
        );
      }
      return next;
    });
  }, [onNotify]);

  const triggerSearchPreset = useCallback((query: string) => {
    setActiveSearchPreset(query);
    dispatchDemoAction({
      type: 'fill-search',
      query,
      scrollToSearch: true,
    });
  }, []);

  // Đồng hồ đếm thời gian thực khi đang bật Thuyết trình Demo
  useEffect(() => {
    if (!isDemoActive || isRecording) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isDemoActive, isRecording]);

  // Chạy các micro-action mượt trong thời gian quay video 9 bước truyền thống
  const runRecordingChoreography = useCallback(
    async (stepNumber: number, signal: AbortSignal) => {
      switch (stepNumber) {
        case 1: {
          if (!(await waitDemoMs(1800, signal))) return;
          smoothScrollToY(420);
          if (!(await waitDemoMs(2800, signal))) return;
          smoothScrollToY(960);
          if (!(await waitDemoMs(2200, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 2: {
          if (!(await waitDemoMs(700, signal))) return;
          dispatchDemoAction({
            type: 'fill-search',
            query: 'hở keo',
            scrollToSearch: true,
          });
          if (!(await waitDemoMs(2600, signal))) return;
          smoothScrollToY(780);
          if (!(await waitDemoMs(2600, signal))) return;
          dispatchDemoAction({
            type: 'fill-search',
            query: 'shoe repair',
            scrollToSearch: true,
          });
          break;
        }
        case 3: {
          await waitDemoMs(2500, signal);
          break;
        }
        case 4: {
          if (!(await waitDemoMs(2000, signal))) return;
          smoothScrollToY(520);
          if (!(await waitDemoMs(2800, signal))) return;
          smoothScrollToY(1040);
          if (!(await waitDemoMs(2000, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 5: {
          if (!(await waitDemoMs(900, signal))) return;
          dispatchDemoAction({ type: 'open-price-modal' });
          break;
        }
        case 6: {
          if (!(await waitDemoMs(1200, signal))) return;
          smoothScrollToY(320);
          if (!(await waitDemoMs(1800, signal))) return;
          dispatchDemoAction({ type: 'open-first-article' });
          if (!(await waitDemoMs(2200, signal))) return;
          smoothScrollToY(480);
          break;
        }
        case 7: {
          if (!(await waitDemoMs(1800, signal))) return;
          smoothScrollToY(540);
          if (!(await waitDemoMs(2800, signal))) return;
          smoothScrollToY(1080);
          break;
        }
        case 8: {
          if (!(await waitDemoMs(1800, signal))) return;
          smoothScrollToY(420);
          if (!(await waitDemoMs(2600, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 9: {
          if (!(await waitDemoMs(2000, signal))) return;
          smoothScrollToY(380);
          if (!(await waitDemoMs(2500, signal))) return;
          smoothScrollToY(0);
          break;
        }
        default:
          break;
      }
    },
    []
  );

  const stopRecording = useCallback(() => {
    recordingAbortRef.current?.abort();
    recordingAbortRef.current = null;
    stopInteractiveScenes();
    recorderRef.current?.stopAll();
    clearStepActionTimers();
    dispatchDemoAction({ type: 'close-modals' });
    dispatchDemoAction({ type: 'cleanup-demo-sandbox' });
    setDemoSandboxActive(false);
    setIsRecording(false);
    setRecordingMode('idle');
    setRecordingStepNumber(null);
    setRecordingProgressPct(0);
    setRecordingRemainingSec(0);
    setIsCleanRecordMode(false);
    setIsDemoActive(false);
    navigateToDemoRoute('admin');
    setIsVideoExportModalOpen(true);
  }, [clearStepActionTimers, navigateToDemoRoute, stopInteractiveScenes]);

  // Quay 1 hoặc trọn bộ 4 Cảnh tương tác cho slide Canva (tự bật Clean Record Mode)
  const executeCanvaSceneVideos = useCallback(
    async (
      sceneNumbers: InteractiveSceneNumber[],
      mode: 'canva-single' | 'canva-batch'
    ) => {
      if (isRecording) return;
      if (!isTabVideoRecordingSupported()) {
        onNotify?.(
          'Trình duyệt hiện chưa hỗ trợ quay video thẻ trình duyệt. Vui lòng dùng Chrome hoặc Edge trên máy tính.'
        );
        return;
      }

      onSuppressPreloader();
      stopInteractiveScenes();
      if (!recorderRef.current) {
        recorderRef.current = new TabVideoRecorder();
      }
      const recorder = recorderRef.current;

      const controller = new AbortController();
      recordingAbortRef.current = controller;

      try {
        await recorder.requestTabStream(() => {
          controller.abort();
        });
      } catch {
        recordingAbortRef.current = null;
        onNotify?.(
          'Đã hủy xin quyền quay thẻ trình duyệt — bạn có thể bấm thử lại bất cứ lúc nào.'
        );
        return;
      }

      setDemoSandboxActive(true);
      setIsVideoExportModalOpen(false);
      setIsRecording(true);
      setRecordingMode(mode);
      setIsDemoActive(true);
      // Tự động bật Clean Record Mode khi quay Video Demo để khung hình 16:9 cực sạch cho Canva
      setIsCleanRecordMode(true);

      let completedCount = 0;
      let activeScene: InteractiveSceneNumber | null = null;

      try {
        for (const sceneNum of sceneNumbers) {
          if (controller.signal.aborted) break;
          const scene = INTERACTIVE_DEMO_SCENES.find(
            (s) => s.sceneNumber === sceneNum
          );
          if (!scene) continue;

          activeScene = sceneNum;
          setRecordingStepNumber(sceneNum);
          setRecordingProgressPct(0);
          setRecordingRemainingSec(Math.ceil(scene.estimatedDurationMs / 1000));
          setSceneRecordingStatuses((prev) => ({
            ...prev,
            [sceneNum]: 'recording',
          }));

          // Chờ nhẹ để modal ẩn hoàn toàn trước khi bắt đầu ghi hình cảnh mới
          const ready = await waitDemoMs(420, controller.signal);
          if (!ready || controller.signal.aborted) break;

          const segmentResult = await recorder.recordWithAction(
            scene.filenameBase,
            scene.estimatedDurationMs,
            async (actionSignal) => {
              await runInteractiveScene(sceneNum, actionSignal);
            },
            {
              signal: controller.signal,
              tailHoldMs: 650,
              onProgress: (elapsedMs, pct) => {
                setRecordingProgressPct(pct);
                const remain = Math.max(
                  0,
                  Math.ceil((scene.estimatedDurationMs - elapsedMs) / 1000)
                );
                setRecordingRemainingSec(remain);
              },
            }
          );

          hideCursor();

          if (segmentResult.cancelled || controller.signal.aborted) {
            setSceneRecordingStatuses((prev) => ({
              ...prev,
              [sceneNum]: 'idle',
            }));
            break;
          }

          completedCount += 1;
          setSceneRecordingStatuses((prev) => ({
            ...prev,
            [sceneNum]: 'done',
          }));

          if (
            mode === 'canva-batch' &&
            sceneNum !== sceneNumbers[sceneNumbers.length - 1]
          ) {
            await waitDemoMs(500, controller.signal);
          }
        }
      } catch (err) {
        if (activeScene !== null) {
          setSceneRecordingStatuses((prev) => ({
            ...prev,
            [activeScene!]: 'error',
          }));
        }
        onNotify?.(
          err instanceof Error
            ? err.message
            : 'Có lỗi xảy ra khi quay video cảnh tương tác.'
        );
      } finally {
        recorder.stopAll();
        recordingAbortRef.current = null;
        hideCursor();
        clearStepActionTimers();
        dispatchDemoAction({ type: 'close-modals' });
        dispatchDemoAction({ type: 'cleanup-demo-sandbox' });
        setDemoSandboxActive(false);
        setActiveSceneNumber(null);
        setScenePlaybackMode('idle');
        setIsRecording(false);
        setRecordingMode('idle');
        setRecordingStepNumber(null);
        setRecordingProgressPct(0);
        setRecordingRemainingSec(0);
        setIsCleanRecordMode(false);
        setIsDemoActive(false);
        navigateToDemoRoute('admin');
        setIsVideoExportModalOpen(true);

        if (completedCount > 0) {
          onNotify?.(
            completedCount === 1
              ? 'Đã xuất xong 1 clip cảnh tương tác sạch cho Canva!'
              : `Đã xuất tự động xong ${completedCount}/${sceneNumbers.length} clip cảnh tương tác sạch cho Canva!`
          );
        }
      }
    },
    [
      clearStepActionTimers,
      hideCursor,
      isRecording,
      navigateToDemoRoute,
      onNotify,
      onSuppressPreloader,
      runInteractiveScene,
      stopInteractiveScenes,
    ]
  );

  const startCanvaScenesBatchRecording = useCallback(async () => {
    setSceneRecordingStatuses({});
    await executeCanvaSceneVideos([1, 2, 3, 4], 'canva-batch');
  }, [executeCanvaSceneVideos]);

  const recordSingleCanvaScene = useCallback(
    async (sceneNumber: InteractiveSceneNumber) => {
      await executeCanvaSceneVideos([sceneNumber], 'canva-single');
    },
    [executeCanvaSceneVideos]
  );

  // Quay 9 bước thuyết trình truyền thống (tự bật Clean Record Mode khi hideHudWhileRecording = true)
  const executeVideoSteps = useCallback(
    async (stepNumbers: number[], mode: 'single' | 'batch') => {
      if (isRecording) return;
      if (!isTabVideoRecordingSupported()) {
        onNotify?.(
          'Trình duyệt hiện chưa hỗ trợ quay video thẻ trình duyệt. Vui lòng dùng Chrome hoặc Edge trên máy tính.'
        );
        return;
      }

      onSuppressPreloader();
      stopInteractiveScenes();
      if (!recorderRef.current) {
        recorderRef.current = new TabVideoRecorder();
      }
      const recorder = recorderRef.current;

      const controller = new AbortController();
      recordingAbortRef.current = controller;

      try {
        await recorder.requestTabStream(() => {
          controller.abort();
        });
      } catch {
        recordingAbortRef.current = null;
        onNotify?.(
          'Đã hủy xin quyền quay thẻ trình duyệt — bạn có thể bấm thử lại bất cứ lúc nào.'
        );
        return;
      }

      setDemoSandboxActive(true);
      setIsVideoExportModalOpen(false);
      setIsRecording(true);
      setRecordingMode(mode);
      setIsDemoActive(true);
      if (hideHudWhileRecording) {
        setIsCleanRecordMode(true);
      }

      let completedCount = 0;
      let activeStepNum: number | null = null;

      try {
        for (const stepNum of stepNumbers) {
          if (controller.signal.aborted) break;
          const stepIndex = DEMO_STEPS.findIndex(
            (s) => s.stepNumber === stepNum
          );
          const step = DEMO_STEPS[stepIndex];
          if (!step?.videoSpec) continue;

          activeStepNum = stepNum;
          setRecordingStepNumber(stepNum);
          setRecordingProgressPct(0);
          setRecordingRemainingSec(Math.ceil(step.videoSpec.durationMs / 1000));
          setStepRecordingStatuses((prev) => ({
            ...prev,
            [stepNum]: 'recording',
          }));

          clearStepActionTimers();
          if (stepNum !== 5) {
            dispatchDemoAction({ type: 'close-modals' });
          }
          if (stepNum === 1 || stepNum === 3) {
            dispatchDemoAction({ type: 'clear-search' });
          }
          if (stepNum === 6) {
            dispatchDemoAction({ type: 'close-article' });
          }
          setCurrentStepIndex(stepIndex);
          navigateToDemoRoute(step.routeTarget);
          window.scrollTo({ top: 0, behavior: 'auto' });

          const ready = await waitDemoMs(
            stepNum === 3 ? 1100 : 650,
            controller.signal
          );
          if (!ready || controller.signal.aborted) break;

          const choreographyPromise = runRecordingChoreography(
            stepNum,
            controller.signal
          );
          const segmentResult = await recorder.recordSegment(
            step.videoSpec.filenameBase,
            step.videoSpec.durationMs,
            {
              signal: controller.signal,
              onProgress: (elapsedMs, pct) => {
                setRecordingProgressPct(pct);
                const remain = Math.max(
                  0,
                  Math.ceil((step.videoSpec!.durationMs - elapsedMs) / 1000)
                );
                setRecordingRemainingSec(remain);
              },
            }
          );

          await choreographyPromise.catch(() => {});

          if (segmentResult.cancelled || controller.signal.aborted) {
            setStepRecordingStatuses((prev) => ({
              ...prev,
              [stepNum]: 'idle',
            }));
            break;
          }

          completedCount += 1;
          setStepRecordingStatuses((prev) => ({
            ...prev,
            [stepNum]: 'done',
          }));

          if (
            mode === 'batch' &&
            stepNum !== stepNumbers[stepNumbers.length - 1]
          ) {
            await waitDemoMs(450, controller.signal);
          }
        }
      } catch (err) {
        if (activeStepNum !== null) {
          setStepRecordingStatuses((prev) => ({
            ...prev,
            [activeStepNum!]: 'error',
          }));
        }
        onNotify?.(
          err instanceof Error
            ? err.message
            : 'Có lỗi xảy ra khi quay video demo.'
        );
      } finally {
        recorder.stopAll();
        recordingAbortRef.current = null;
        clearStepActionTimers();
        dispatchDemoAction({ type: 'close-modals' });
        dispatchDemoAction({ type: 'cleanup-demo-sandbox' });
        setDemoSandboxActive(false);
        setIsRecording(false);
        setRecordingMode('idle');
        setRecordingStepNumber(null);
        setRecordingProgressPct(0);
        setRecordingRemainingSec(0);
        setIsCleanRecordMode(false);
        setIsDemoActive(false);
        navigateToDemoRoute('admin');
        setIsVideoExportModalOpen(true);

        if (completedCount > 0) {
          onNotify?.(
            completedCount === 1
              ? 'Đã xuất xong 1 video demo và tải xuống máy!'
              : `Đã xuất tự động xong ${completedCount}/${stepNumbers.length} video demo!`
          );
        }
      }
    },
    [
      clearStepActionTimers,
      hideHudWhileRecording,
      isRecording,
      navigateToDemoRoute,
      onNotify,
      onSuppressPreloader,
      runRecordingChoreography,
      stopInteractiveScenes,
    ]
  );

  const startBatchRecording = useCallback(async () => {
    const allStepNumbers = VIDEO_RECORDABLE_STEPS.map((s) => s.stepNumber);
    setStepRecordingStatuses({});
    await executeVideoSteps(allStepNumbers, 'batch');
  }, [executeVideoSteps]);

  const recordSingleStep = useCallback(
    async (stepNumber: number) => {
      await executeVideoSteps([stepNumber], 'single');
    },
    [executeVideoSteps]
  );

  // Bắt phím chuẩn cho bút thuyết trình & ESC thoát Clean Record Mode / dừng quay
  useEffect(() => {
    if (!isDemoActive && !isRecording && !isCleanRecordMode) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // 1. Khi đang quay video: ESC dừng quay ngay
      if (isRecording) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          stopRecording();
        }
        return;
      }

      // 2. Khi đang ở Chế độ Sạch cho Canva: ESC thoát Clean Record Mode (hiện lại thanh điều khiển)
      if (isCleanRecordMode && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setIsCleanRecordMode(false);
        return;
      }

      if (!isDemoActive) return;

      // Không chặn khi đang gõ trong input/textarea (trừ Escape)
      if (event.key !== 'Escape' && isEditableElement(event.target)) {
        return;
      }

      const key = event.key;

      if (key === 'Escape') {
        event.preventDefault();
        exitDemo();
        return;
      }

      if (
        key === 'ArrowRight' ||
        key === 'PageDown' ||
        key === 'ArrowDown' ||
        key === ' ' ||
        event.code === 'Space'
      ) {
        event.preventDefault();
        nextStep();
        return;
      }

      if (key === 'ArrowLeft' || key === 'PageUp' || key === 'ArrowUp') {
        event.preventDefault();
        prevStep();
        return;
      }

      if (
        key === 'h' ||
        key === 'H' ||
        key === '.' ||
        key === 'b' ||
        key === 'B'
      ) {
        event.preventDefault();
        toggleHudHidden();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [
    isDemoActive,
    isRecording,
    isCleanRecordMode,
    nextStep,
    prevStep,
    toggleHudHidden,
    exitDemo,
    stopRecording,
  ]);

  // Dọn dẹp khi unmount
  useEffect(() => {
    return () => {
      sceneAbortRef.current?.abort();
      clearStepActionTimers();
      recorderRef.current?.stopAll();
      setDemoSandboxActive(false);
    };
  }, [clearStepActionTimers]);

  const currentStep = DEMO_STEPS[currentStepIndex] ?? DEMO_STEPS[0];

  const value = useMemo<DemoPresentationContextValue>(
    () => ({
      isDemoActive,
      isDemoSandbox,
      isCleanRecordMode,
      setCleanRecordMode: setIsCleanRecordMode,
      toggleCleanRecordMode,
      demoCursor,
      currentStepIndex,
      currentStep,
      totalSteps: DEMO_STEPS.length,
      isHudHidden,
      elapsedSeconds,
      activeSearchPreset,
      firstArtisanName,
      startDemo,
      exitDemo,
      goToStep,
      nextStep,
      prevStep,
      toggleHudHidden,
      setHudHidden: setIsHudHidden,
      triggerSearchPreset,
      activeSceneNumber,
      scenePlaybackMode,
      playFullInteractiveScenes,
      playInteractiveScene,
      stopInteractiveScenes,
      isVideoExportSupported,
      preferredVideoExt: recordingFormat.ext,
      preferredVideoLabel: recordingFormat.label,
      isVideoExportModalOpen,
      openVideoExportModal: () => setIsVideoExportModalOpen(true),
      closeVideoExportModal: () => setIsVideoExportModalOpen(false),
      hideHudWhileRecording,
      setHideHudWhileRecording,
      isRecording,
      recordingMode,
      recordingStepNumber,
      recordingProgressPct,
      recordingRemainingSec,
      stepRecordingStatuses,
      sceneRecordingStatuses,
      startBatchRecording,
      recordSingleStep,
      startCanvaScenesBatchRecording,
      recordSingleCanvaScene,
      stopRecording,
    }),
    [
      isDemoActive,
      isDemoSandbox,
      isCleanRecordMode,
      toggleCleanRecordMode,
      demoCursor,
      currentStepIndex,
      currentStep,
      isHudHidden,
      elapsedSeconds,
      activeSearchPreset,
      firstArtisanName,
      startDemo,
      exitDemo,
      goToStep,
      nextStep,
      prevStep,
      toggleHudHidden,
      triggerSearchPreset,
      activeSceneNumber,
      scenePlaybackMode,
      playFullInteractiveScenes,
      playInteractiveScene,
      stopInteractiveScenes,
      isVideoExportSupported,
      recordingFormat.ext,
      recordingFormat.label,
      isVideoExportModalOpen,
      hideHudWhileRecording,
      isRecording,
      recordingMode,
      recordingStepNumber,
      recordingProgressPct,
      recordingRemainingSec,
      stepRecordingStatuses,
      sceneRecordingStatuses,
      startBatchRecording,
      recordSingleStep,
      startCanvaScenesBatchRecording,
      recordSingleCanvaScene,
      stopRecording,
    ]
  );

  return (
    <DemoPresentationContext.Provider value={value}>
      {children}
    </DemoPresentationContext.Provider>
  );
}

export function useDemoPresentation(): DemoPresentationContextValue {
  const ctx = useContext(DemoPresentationContext);
  if (!ctx) {
    throw new Error(
      'useDemoPresentation phải được gọi bên trong DemoPresentationProvider'
    );
  }
  return ctx;
}
