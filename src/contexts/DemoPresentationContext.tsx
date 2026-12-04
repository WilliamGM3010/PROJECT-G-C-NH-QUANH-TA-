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
  getPreferredRecordingFormat,
  isTabVideoRecordingSupported,
  TabVideoRecorder,
} from '../utils/demoVideoRecorder';

export const DEMO_ACTION_EVENT = 'gtqt:demo-action';

export type DemoActionDetail =
  | { type: 'fill-search'; query: string; scrollToSearch?: boolean }
  | { type: 'clear-search' }
  | { type: 'open-price-modal' }
  | { type: 'close-price-modal' }
  | { type: 'close-modals' }
  | { type: 'open-first-article' }
  | { type: 'close-article' };

export function dispatchDemoAction(detail: DemoActionDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<DemoActionDetail>(DEMO_ACTION_EVENT, { detail }));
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

export interface DemoPresentationContextValue {
  isDemoActive: boolean;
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
  // Xuất Video Demo từng bước
  isVideoExportSupported: boolean;
  preferredVideoExt: 'mp4' | 'webm';
  preferredVideoLabel: string;
  isVideoExportModalOpen: boolean;
  openVideoExportModal: () => void;
  closeVideoExportModal: () => void;
  hideHudWhileRecording: boolean;
  setHideHudWhileRecording: (hidden: boolean) => void;
  isRecording: boolean;
  recordingMode: 'idle' | 'single' | 'batch';
  recordingStepNumber: number | null;
  recordingProgressPct: number;
  recordingRemainingSec: number;
  stepRecordingStatuses: Record<number, StepRecordingStatus>;
  startBatchRecording: () => Promise<void>;
  recordSingleStep: (stepNumber: number) => Promise<void>;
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

function waitMs(ms: number, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(false);
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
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
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeSearchPreset, setActiveSearchPreset] = useState('hở keo');

  // Trạng thái xuất Video Demo từng tính năng
  const [isVideoExportModalOpen, setIsVideoExportModalOpen] = useState(false);
  const [hideHudWhileRecording, setHideHudWhileRecording] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'idle' | 'single' | 'batch'>(
    'idle'
  );
  const [recordingStepNumber, setRecordingStepNumber] = useState<number | null>(
    null
  );
  const [recordingProgressPct, setRecordingProgressPct] = useState(0);
  const [recordingRemainingSec, setRecordingRemainingSec] = useState(0);
  const [stepRecordingStatuses, setStepRecordingStatuses] = useState<
    Record<number, StepRecordingStatus>
  >({});

  const recorderRef = useRef<TabVideoRecorder | null>(null);
  const recordingAbortRef = useRef<AbortController | null>(null);
  const stepActionTimersRef = useRef<number[]>([]);

  const isVideoExportSupported = useMemo(() => isTabVideoRecordingSupported(), []);
  const recordingFormat = useMemo(() => getPreferredRecordingFormat(), []);

  const clearStepActionTimers = useCallback(() => {
    stepActionTimersRef.current.forEach((id) => window.clearTimeout(id));
    stepActionTimersRef.current = [];
  }, []);

  const scheduleStepTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    stepActionTimersRef.current.push(id);
  }, []);

  // Thực thi điều hướng & hiệu ứng tự động cho từng bước kịch bản
  const executeStep = useCallback(
    (stepIndex: number) => {
      clearStepActionTimers();
      const clamped = Math.max(0, Math.min(DEMO_STEPS.length - 1, stepIndex));
      const step = DEMO_STEPS[clamped];
      setCurrentStepIndex(clamped);

      if (step.routeTarget === 'closing') {
        dispatchDemoAction({ type: 'close-modals' });
        return;
      }

      // Đóng modal cũ trước khi chuyển sang các bước khác Bước 5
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
    [clearStepActionTimers, navigateToDemoRoute, scheduleStepTimer]
  );

  const startDemo = useCallback(() => {
    onSuppressPreloader();
    setIsVideoExportModalOpen(false);
    setIsHudHidden(false);
    setElapsedSeconds(0);
    setIsDemoActive(true);

    // Mở toàn màn hình an toàn (không vỡ nếu trình duyệt từ chối)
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
    clearStepActionTimers();
    dispatchDemoAction({ type: 'close-modals' });
    setIsDemoActive(false);
    setIsHudHidden(false);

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
  }, [clearStepActionTimers, navigateToDemoRoute]);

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

  // Chạy các micro-action mượt trong thời gian quay video từng bước
  const runRecordingChoreography = useCallback(
    async (stepNumber: number, signal: AbortSignal) => {
      switch (stepNumber) {
        case 1: {
          if (!(await waitMs(1800, signal))) return;
          smoothScrollToY(420);
          if (!(await waitMs(2800, signal))) return;
          smoothScrollToY(960);
          if (!(await waitMs(2200, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 2: {
          if (!(await waitMs(700, signal))) return;
          dispatchDemoAction({
            type: 'fill-search',
            query: 'hở keo',
            scrollToSearch: true,
          });
          if (!(await waitMs(2600, signal))) return;
          smoothScrollToY(780);
          if (!(await waitMs(2600, signal))) return;
          dispatchDemoAction({
            type: 'fill-search',
            query: 'shoe repair',
            scrollToSearch: true,
          });
          break;
        }
        case 3: {
          // Trên trang bản đồ Floating Map: giữ nguyên góc nhìn sạch để hiển thị đầy đủ ghim và giao diện
          await waitMs(2500, signal);
          break;
        }
        case 4: {
          if (!(await waitMs(2000, signal))) return;
          smoothScrollToY(520);
          if (!(await waitMs(2800, signal))) return;
          smoothScrollToY(1040);
          if (!(await waitMs(2000, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 5: {
          if (!(await waitMs(900, signal))) return;
          dispatchDemoAction({ type: 'open-price-modal' });
          break;
        }
        case 6: {
          if (!(await waitMs(1200, signal))) return;
          smoothScrollToY(320);
          if (!(await waitMs(1800, signal))) return;
          dispatchDemoAction({ type: 'open-first-article' });
          if (!(await waitMs(2200, signal))) return;
          smoothScrollToY(480);
          break;
        }
        case 7: {
          if (!(await waitMs(1800, signal))) return;
          smoothScrollToY(540);
          if (!(await waitMs(2800, signal))) return;
          smoothScrollToY(1080);
          break;
        }
        case 8: {
          if (!(await waitMs(1800, signal))) return;
          smoothScrollToY(420);
          if (!(await waitMs(2600, signal))) return;
          smoothScrollToY(0);
          break;
        }
        case 9: {
          if (!(await waitMs(2000, signal))) return;
          smoothScrollToY(380);
          if (!(await waitMs(2500, signal))) return;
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
    recorderRef.current?.stopAll();
    clearStepActionTimers();
    dispatchDemoAction({ type: 'close-modals' });
    setIsRecording(false);
    setRecordingMode('idle');
    setRecordingStepNumber(null);
    setRecordingProgressPct(0);
    setRecordingRemainingSec(0);
    setIsDemoActive(false);
    navigateToDemoRoute('admin');
    setIsVideoExportModalOpen(true);
  }, [clearStepActionTimers, navigateToDemoRoute]);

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
      if (!recorderRef.current) {
        recorderRef.current = new TabVideoRecorder();
      }
      const recorder = recorderRef.current;

      const controller = new AbortController();
      recordingAbortRef.current = controller;

      try {
        await recorder.requestTabStream(() => {
          // Người dùng bấm "Dừng chia sẻ" trên thanh trình duyệt
          controller.abort();
        });
      } catch {
        recordingAbortRef.current = null;
        onNotify?.(
          'Đã hủy xin quyền quay thẻ trình duyệt — bạn có thể bấm thử lại bất cứ lúc nào.'
        );
        return;
      }

      setIsVideoExportModalOpen(false);
      setIsRecording(true);
      setRecordingMode(mode);
      setIsDemoActive(true);

      let completedCount = 0;

      try {
        for (const stepNum of stepNumbers) {
          if (controller.signal.aborted) break;
          const stepIndex = DEMO_STEPS.findIndex(
            (s) => s.stepNumber === stepNum
          );
          const step = DEMO_STEPS[stepIndex];
          if (!step?.videoSpec) continue;

          setRecordingStepNumber(stepNum);
          setRecordingProgressPct(0);
          setRecordingRemainingSec(Math.ceil(step.videoSpec.durationMs / 1000));
          setStepRecordingStatuses((prev) => ({
            ...prev,
            [stepNum]: 'recording',
          }));

          // Điều hướng tới trang đích của bước này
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

          // Chờ nhẹ để giao diện & tile bản đồ vẽ ổn định trước khi bắt đầu ghi hình
          const ready = await waitMs(stepNum === 3 ? 1100 : 650, controller.signal);
          if (!ready || controller.signal.aborted) break;

          // Chạy song song: quay clip đúng durationMs + micro-action demo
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

          // Khoảng nghỉ ngắn giữa các bước để trình duyệt tải xong file trước đó
          if (mode === 'batch' && stepNum !== stepNumbers[stepNumbers.length - 1]) {
            await waitMs(450, controller.signal);
          }
        }
      } catch (err) {
        const currentNum = recordingStepNumber;
        if (currentNum !== null) {
          setStepRecordingStatuses((prev) => ({
            ...prev,
            [currentNum]: 'error',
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
        setIsRecording(false);
        setRecordingMode('idle');
        setRecordingStepNumber(null);
        setRecordingProgressPct(0);
        setRecordingRemainingSec(0);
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
      isRecording,
      navigateToDemoRoute,
      onNotify,
      onSuppressPreloader,
      recordingStepNumber,
      runRecordingChoreography,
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

  // Bắt phím chuẩn cho mọi loại bút thuyết trình (Logitech, Baseus, Ugreen...)
  useEffect(() => {
    if (!isDemoActive && !isRecording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Khi đang quay video: chỉ nghe phím Esc để dừng quay an toàn
      if (isRecording) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          stopRecording();
        }
        return;
      }

      if (!isDemoActive) return;

      // Không chặn thao tác khi con trỏ đang gõ chữ trong input / textarea
      if (isEditableElement(event.target)) {
        return;
      }

      const key = event.key;

      // Next (chuyển bước kế tiếp)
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

      // Back (lùi bước trước)
      if (key === 'ArrowLeft' || key === 'PageUp' || key === 'ArrowUp') {
        event.preventDefault();
        prevStep();
        return;
      }

      // Ẩn / hiện HUD (H hoặc nút màn hình đen '.' / 'B' trên bút thuyết trình)
      if (
        key === 'h' ||
        key === 'H' ||
        key === '.' ||
        key === 'b' ||
        key === 'B'
      ) {
        event.preventDefault();
        toggleHudHidden();
        return;
      }

      // Thoát chế độ thuyết trình
      if (key === 'Escape') {
        event.preventDefault();
        exitDemo();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [
    isDemoActive,
    isRecording,
    nextStep,
    prevStep,
    toggleHudHidden,
    exitDemo,
    stopRecording,
  ]);

  // Dọn dẹp stream khi unmount
  useEffect(() => {
    return () => {
      clearStepActionTimers();
      recorderRef.current?.stopAll();
    };
  }, [clearStepActionTimers]);

  const currentStep = DEMO_STEPS[currentStepIndex] ?? DEMO_STEPS[0];

  const value = useMemo<DemoPresentationContextValue>(
    () => ({
      isDemoActive,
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
      startBatchRecording,
      recordSingleStep,
      stopRecording,
    }),
    [
      isDemoActive,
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
      startBatchRecording,
      recordSingleStep,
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
