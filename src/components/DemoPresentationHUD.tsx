import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Film,
  MonitorPlay,
  Play,
  Presentation,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Tag,
  X,
} from 'lucide-react';
import {
  DEMO_STEPS,
  dispatchDemoAction,
  INTERACTIVE_DEMO_SCENES,
  useDemoPresentation,
} from '../contexts/DemoPresentationContext';

const LIVE_SITE_URL = 'https://www.gocthoquanhta.io.vn';
const CLOSING_QR_IMAGE_URL = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=12&color=162442&bgcolor=F5EFE6&data=${encodeURIComponent(LIVE_SITE_URL)}`;

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Thanh điều khiển nổi cho Chế độ Thuyết trình Demo Trực tiếp:
 * - Khi bật Chế độ Sạch cho Canva (isCleanRecordMode): ẩn 100% thanh điều khiển & bảng nút bấm,
 *   chỉ để lại đúng giao diện web + con trỏ ảo DemoCursor (bấm ESC để thoát).
 * - Tích hợp Bộ chọn phát riêng từng cảnh (Phát trọn bộ | Cảnh 1–4) chạy Sandbox + Auto-Typist.
 * - Giữ nguyên toàn bộ kịch bản 10 bước bút thuyết trình và nút Xuất Video Demo.
 * - 100% React Hooks đặt ở đầu component trước mọi câu lệnh return sớm.
 */
export function DemoPresentationHUD() {
  const {
    isDemoActive,
    isDemoSandbox,
    isCleanRecordMode,
    toggleCleanRecordMode,
    currentStepIndex,
    currentStep,
    totalSteps,
    isHudHidden,
    elapsedSeconds,
    activeSearchPreset,
    firstArtisanName,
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
    openVideoExportModal,
    hideHudWhileRecording,
    isRecording,
    recordingMode,
    recordingStepNumber,
    recordingProgressPct,
    recordingRemainingSec,
    stopRecording,
  } = useDemoPresentation();

  // 0. Chế độ Sạch cho Canva (Clean Record Mode): ẩn hoàn toàn mọi thanh điều khiển Demo
  if (isCleanRecordMode) {
    return null;
  }

  // 1. Khi đang ghi hình video & người dùng chọn hiện thanh tiến độ tối giản (tắt Clean Record)
  if (isRecording && !hideHudWhileRecording) {
    const isCanvaMode =
      recordingMode === 'canva-batch' || recordingMode === 'canva-single';
    const activeLabel = isCanvaMode
      ? INTERACTIVE_DEMO_SCENES.find((s) => s.sceneNumber === recordingStepNumber)
          ?.title
      : DEMO_STEPS.find((s) => s.stepNumber === recordingStepNumber)?.title;

    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[10000] pointer-events-auto"
      >
        <div className="bg-[#162442]/92 text-[#F5EFE6] border border-[#F5EFE6]/22 shadow-lg px-3.5 py-1.5 rounded-full flex items-center gap-3 text-xs font-sans">
          <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse shrink-0"
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {isCanvaMode
                ? `Đang quay Cảnh ${recordingStepNumber ?? 1}/4`
                : recordingMode === 'batch'
                  ? `Đang quay ${recordingStepNumber ?? 1}/9`
                  : `Đang quay Bước ${recordingStepNumber ?? 1}`}
            </span>
          </span>

          {activeLabel && (
            <span className="hidden sm:inline text-[#F5EFE6]/80 truncate max-w-[200px]">
              {activeLabel}
            </span>
          )}

          <div className="w-16 h-1.5 bg-[#F5EFE6]/20 rounded-full overflow-hidden shrink-0">
            <div
              className="h-full bg-[#EA652B] transition-all duration-150"
              style={{ width: `${recordingProgressPct}%` }}
            />
          </div>

          <span className="font-mono text-[11px] tabular-nums text-[#F5EFE6]/80 whitespace-nowrap">
            {recordingRemainingSec}s
          </span>

          <button
            type="button"
            onClick={stopRecording}
            className="px-2.5 py-1 rounded-full bg-[#AD2E24] hover:bg-[#8E231B] text-[#F5EFE6] text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Dừng quay</span>
          </button>
        </div>
      </div>
    );
  }

  if (isRecording || !isDemoActive) {
    return null;
  }

  // 2. Bước 10 — Lớp phủ Kết màn toàn màn hình mang phong cách Saigon Editorial
  if (currentStep.stepNumber === 10 && activeSceneNumber === null) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kết màn thuyết trình Góc Thợ Quanh Ta"
        className="fixed inset-0 z-[9998] bg-[#162442] text-[#F5EFE6] overflow-y-auto flex items-center justify-center p-5 sm:p-10"
      >
        <div className="fixed top-5 right-6 z-20 flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5EFE6]/22 bg-[#162442]/80 font-mono text-xs tabular-nums text-[#F5EFE6]/85">
            <Clock className="w-3.5 h-3.5 text-[#EA652B]" />
            <span>{formatMmSs(elapsedSeconds)} / 04:00</span>
          </span>
          <button
            type="button"
            onClick={exitDemo}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-[#F5EFE6]/30 bg-[#F5EFE6]/10 hover:bg-[#AD2E24] hover:border-[#AD2E24] text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>Thoát (Esc)</span>
          </button>
        </div>

        <div className="relative w-full max-w-4xl border border-[#F5EFE6]/28 bg-[#162442] p-2 sm:p-3 shadow-2xl">
          <div className="border border-[#F5EFE6]/18 px-6 py-8 sm:px-12 sm:py-11 flex flex-col items-center text-center space-y-7">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#EA652B]">
                BẢN ĐỒ SỐ CỘNG ĐỒNG · TP. HỒ CHÍ MINH · 2026
              </p>
              <h1 className="font-editorial-display text-3xl sm:text-5xl font-bold text-[#F5EFE6] leading-[1.18] text-balance">
                GÓC THỢ QUANH TA
              </h1>
              <p className="font-serif-editorial italic text-lg sm:text-2xl text-[#EAE1D3]/90">
                Small Corners, Timeless Stories
              </p>
            </div>

            <div className="w-full max-w-lg border-t border-dashed border-[#F5EFE6]/24" />

            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-9 bg-[#F5EFE6] text-[#1E1C1A] border border-[#1E1C1A]/20 p-5 sm:p-6 max-w-xl w-full text-left">
              <div className="w-44 h-44 sm:w-48 sm:h-48 shrink-0 border border-[#162442]/25 bg-[#F5EFE6] p-2 flex items-center justify-center">
                <img
                  src={CLOSING_QR_IMAGE_URL}
                  alt="Mã QR truy cập website Góc Thợ Quanh Ta"
                  width={360}
                  height={360}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain block"
                />
              </div>

              <div className="space-y-3 text-center sm:text-left">
                <p className="inline-flex items-center gap-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-[#AD2E24]">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QUÉT MÃ TRẢI NGHIỆM NGAY</span>
                </p>
                <p className="font-editorial-display text-xl font-bold text-[#162442] leading-snug">
                  Mở bản đồ thợ Sài Gòn ngay trên điện thoại của bạn
                </p>
                <p className="font-mono text-xs sm:text-[13px] font-bold text-[#19338A] break-all">
                  www.gocthoquanhta.io.vn
                </p>
                <p className="font-serif-editorial italic text-xs text-[#5A544C] leading-relaxed">
                  Không cần tải app · Hoạt động mượt trên iOS &amp; Android ·
                  Dữ liệu cộng đồng TP.HCM
                </p>
              </div>
            </div>

            <div className="space-y-5 pt-2 w-full max-w-2xl">
              <p className="font-serif-editorial italic text-sm sm:text-base text-[#EAE1D3]/92 border-y border-[#F5EFE6]/16 py-3.5 px-4">
                &ldquo;Tiếp theo: Ban Truyền thông Chiến lược — Bộ nhận diện
                &amp; Hành trình lan tỏa&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={prevStep}
                  className="min-h-[42px] px-5 py-2 rounded-full border border-[#F5EFE6]/30 bg-transparent hover:bg-[#F5EFE6]/10 text-[#F5EFE6] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại Bước 9</span>
                </button>

                <button
                  type="button"
                  onClick={exitDemo}
                  className="min-h-[42px] px-6 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Quay về Quản trị</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. Thanh điều khiển Floating Editorial Bar cố định góc dưới bên trái
  const isNearTimeLimit = elapsedSeconds >= 210;
  const activeInteractiveScene =
    activeSceneNumber !== null
      ? INTERACTIVE_DEMO_SCENES.find((s) => s.sceneNumber === activeSceneNumber)
      : null;

  if (isHudHidden) {
    return (
      <div className="fixed bottom-4 left-4 z-[9999] pointer-events-auto">
        <div className="bg-[#FAF6EF]/95 border border-[#1E1C1A]/24 shadow-[0_10px_28px_rgba(22,36,66,0.18)] px-3 py-2 flex items-center gap-2.5 text-xs font-sans text-[#1E1C1A]">
          <button
            type="button"
            onClick={toggleHudHidden}
            className="inline-flex items-center gap-1.5 font-bold text-[#19338A] hover:text-[#EA652B] transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Hiện điều khiển (H)</span>
          </button>
          <span aria-hidden="true" className="text-[#1E1C1A]/25">
            ·
          </span>
          <button
            type="button"
            onClick={toggleCleanRecordMode}
            title="Ẩn sạch toàn bộ thanh Demo để quay màn hình cho Canva (bấm ESC để thoát)"
            className="inline-flex items-center gap-1 font-semibold text-[#3C5641] hover:text-[#EA652B] transition-colors whitespace-nowrap"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            <span>Sạch cho Canva</span>
          </button>
          <span aria-hidden="true" className="text-[#1E1C1A]/25">
            ·
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums text-[#5A544C]">
            {activeSceneNumber
              ? `Cảnh ${activeSceneNumber}/4`
              : `${currentStep.stepNumber}/${totalSteps}`}
          </span>
          <button
            type="button"
            onClick={exitDemo}
            aria-label="Thoát chế độ thuyết trình"
            className="w-6 h-6 rounded-full hover:bg-[#AD2E24]/12 text-[#5A544C] hover:text-[#AD2E24] flex items-center justify-center transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Thanh điều khiển thuyết trình Demo trực tiếp"
      className="fixed bottom-4 left-4 z-[9999] w-[calc(100vw-2rem)] max-w-[460px] pointer-events-auto"
    >
      <div className="bg-[#FAF6EF]/96 backdrop-blur-xs border border-[#1E1C1A]/24 shadow-[0_16px_40px_rgba(22,36,66,0.22)] text-[#1E1C1A]">
        {/* Dòng trên: Nhãn chặng + Sandbox badge + Đồng hồ + Thu nhỏ + Thoát */}
        <div className="px-4 py-2.5 bg-[#162442] text-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Presentation className="w-3.5 h-3.5 text-[#EA652B] shrink-0" />
            <span className="font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] truncate">
              {activeInteractiveScene
                ? `DEMO TƯƠNG TÁC · CẢNH ${activeInteractiveScene.sceneNumber}/4`
                : `${currentStep.stageLabel} · BƯỚC ${currentStep.stepNumber}/${totalSteps}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              title={`Mốc kịch bản gợi ý: ${formatMmSs(currentStep.targetSeconds)}`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                isNearTimeLimit
                  ? 'bg-[#EA652B]/25 text-[#FBD38D]'
                  : 'bg-[#F5EFE6]/12 text-[#F5EFE6]'
              }`}
            >
              <Clock className="w-3 h-3 shrink-0" />
              <span>{formatMmSs(elapsedSeconds)} / 04:00</span>
            </span>

            <button
              type="button"
              onClick={toggleHudHidden}
              title="Thu nhỏ thanh chú thích (Phím H hoặc .)"
              className="px-2 py-1 rounded-sm hover:bg-[#F5EFE6]/15 text-[11px] font-semibold text-[#F5EFE6]/85 hover:text-[#F5EFE6] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <EyeOff className="w-3 h-3" />
              <span className="hidden sm:inline">Thu gọn</span>
            </button>

            <button
              type="button"
              onClick={exitDemo}
              title="Thoát thuyết trình và quay về Quản trị (Esc)"
              className="px-2 py-1 rounded-sm hover:bg-[#AD2E24] text-[11px] font-bold text-[#F5EFE6]/90 hover:text-[#F5EFE6] inline-flex items-center gap-0.5 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Esc</span>
            </button>
          </div>
        </div>

        {/* Tiện ích 1: Bộ chọn phát riêng từng cảnh (Phát trọn bộ | Cảnh 1–4) + Sandbox */}
        <div className="px-4 py-2.5 bg-[#EAE1D3]/55 border-b border-[#1E1C1A]/14 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="inline-flex items-center gap-1 font-sans font-bold uppercase tracking-[0.09em] text-[#19338A]">
              <Sparkles className="w-3 h-3 text-[#EA652B]" />
              <span>Tự diễn tương tác (Con trỏ ảo + Tự gõ)</span>
            </span>
            {isDemoSandbox && (
              <span
                title="Chế độ Sandbox: mọi thao tác gửi/duyệt chỉ hiển thị cục bộ, không ghi dữ liệu thật lên Supabase"
                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#3C5641] whitespace-nowrap"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>SANDBOX</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                scenePlaybackMode === 'full'
                  ? stopInteractiveScenes()
                  : void playFullInteractiveScenes()
              }
              className={`min-h-[30px] px-2.5 py-1 rounded-sm border text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                scenePlaybackMode === 'full'
                  ? 'bg-[#AD2E24] border-[#AD2E24] text-[#F5EFE6]'
                  : 'bg-[#19338A] border-[#19338A] text-[#F5EFE6] hover:bg-[#132257]'
              }`}
            >
              {scenePlaybackMode === 'full' ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  <span>Dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  <span>Phát trọn bộ</span>
                </>
              )}
            </button>

            {INTERACTIVE_DEMO_SCENES.map((scene) => {
              const isRunningThis = activeSceneNumber === scene.sceneNumber;
              return (
                <button
                  key={scene.sceneNumber}
                  type="button"
                  title={`${scene.shortLabel}: ${scene.title}`}
                  onClick={() =>
                    isRunningThis
                      ? stopInteractiveScenes()
                      : void playInteractiveScene(scene.sceneNumber)
                  }
                  className={`min-h-[30px] px-2.5 py-1 rounded-sm border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                    isRunningThis
                      ? 'bg-[#EA652B] border-[#EA652B] text-[#F5EFE6]'
                      : 'bg-[#FAF6EF] border-[#1E1C1A]/20 text-[#1E1C1A] hover:border-[#19338A] hover:text-[#19338A]'
                  }`}
                >
                  <span>{scene.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dòng giữa: Tiêu đề cảnh đang diễn HOẶC tiêu đề bước 1–9 */}
        <div className="px-4 py-3 space-y-2">
          {activeInteractiveScene ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial-display text-base font-bold text-[#132257] leading-snug">
                  {activeInteractiveScene.shortLabel}:{' '}
                  {activeInteractiveScene.title}
                </h2>
                <span className="font-mono text-[10.5px] font-semibold text-[#EA652B] whitespace-nowrap shrink-0">
                  {activeInteractiveScene.routeDisplay}
                </span>
              </div>
              <p className="text-[12.5px] leading-snug text-[#1E1C1A]/88">
                {activeInteractiveScene.subtitle}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial-display text-base sm:text-[17px] font-bold text-[#132257] leading-snug">
                  {currentStep.title}
                </h2>
                <span className="font-mono text-[10.5px] font-semibold text-[#5A544C] whitespace-nowrap shrink-0">
                  {currentStep.routeDisplay}
                </span>
              </div>

              <ul className="space-y-1.5 text-[13px] leading-snug text-[#1E1C1A]/90">
                {currentStep.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="text-[#AD2E24] font-bold mt-[1px] shrink-0"
                    >
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {currentStep.infraBadges && currentStep.infraBadges.length > 0 && (
                <div className="pt-2 border-t border-dashed border-[#1E1C1A]/18 font-mono text-[11px] font-semibold text-[#19338A] leading-relaxed">
                  {currentStep.infraBadges.join(' · ')}
                </div>
              )}

              {currentStep.searchPresets &&
                currentStep.searchPresets.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-[#1E1C1A]/18 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A544C] mr-1">
                      <Search className="w-3 h-3 text-[#AD2E24]" />
                      <span>Thử nhanh:</span>
                    </span>
                    {currentStep.searchPresets.map((preset) => {
                      const isSelected = activeSearchPreset === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => triggerSearchPreset(preset)}
                          className={`px-2.5 py-1 rounded-sm border text-xs font-semibold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#19338A] border-[#19338A] text-[#F5EFE6]'
                              : 'bg-[#F5EFE6] border-[#1E1C1A]/20 text-[#1E1C1A] hover:border-[#19338A] hover:text-[#19338A]'
                          }`}
                        >
                          &ldquo;{preset}&rdquo;
                        </button>
                      );
                    })}
                  </div>
                )}

              {currentStep.stepNumber === 4 && firstArtisanName && (
                <p className="pt-1.5 border-t border-dashed border-[#1E1C1A]/18 font-serif-editorial italic text-xs text-[#5A544C]">
                  Đang trình diễn hồ sơ thực tế:{' '}
                  <strong className="not-italic font-sans font-semibold text-[#1E1C1A]">
                    {firstArtisanName}
                  </strong>
                </p>
              )}

              {currentStep.stepNumber === 5 && (
                <div className="pt-2 border-t border-dashed border-[#1E1C1A]/18">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchDemoAction({ type: 'open-price-modal' })
                    }
                    className="px-3 py-1 rounded-sm border border-[#EA652B]/40 bg-[#EA652B]/10 hover:bg-[#EA652B] text-[#AD2E24] hover:text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Mở lại bảng So sánh giá</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* Tiện ích 2: Chế độ Sạch cho Canva & Xuất Video Demo */}
          <div className="pt-2 border-t border-dashed border-[#1E1C1A]/18 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleCleanRecordMode}
              title="Ẩn toàn bộ thanh điều khiển Demo (chỉ giữ web + con trỏ ảo, bấm ESC để thoát)"
              className="flex-1 min-h-[34px] px-3 py-1.5 rounded-sm border border-[#3C5641]/45 bg-[#3C5641]/10 hover:bg-[#3C5641] text-[#2B4230] hover:text-[#F5EFE6] text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <MonitorPlay className="w-3.5 h-3.5 shrink-0" />
              <span>Chế độ Sạch cho Canva</span>
            </button>

            <button
              type="button"
              onClick={openVideoExportModal}
              title="Mở bảng Xuất Video Demo (tự động bật Chế độ Sạch khi quay)"
              className="min-h-[34px] px-3 py-1.5 rounded-sm bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Film className="w-3.5 h-3.5 shrink-0" />
              <span>Xuất Video Demo</span>
            </button>
          </div>
        </div>

        {/* Dòng đáy: Thanh tiến trình 10 đoạn + nút Trước / Tiếp */}
        <div className="px-4 py-2.5 bg-[#F5EFE6] border-t border-[#1E1C1A]/14 space-y-2.5">
          <div
            className="grid grid-cols-10 gap-1"
            role="tablist"
            aria-label="Tiến trình 10 bước thuyết trình"
          >
            {DEMO_STEPS.map((step, idx) => {
              const isCurrent =
                activeSceneNumber === null && idx === currentStepIndex;
              const isCompleted =
                activeSceneNumber === null && idx < currentStepIndex;
              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  title={`Bước ${step.stepNumber}: ${step.title}`}
                  onClick={() => goToStep(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    isCurrent
                      ? 'bg-[#EA652B]'
                      : isCompleted
                        ? 'bg-[#19338A]'
                        : 'bg-[#1E1C1A]/16 hover:bg-[#1E1C1A]/35'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevStep}
              disabled={currentStepIndex === 0}
              className="min-h-[36px] px-3.5 py-1.5 rounded-full border border-[#1E1C1A]/20 bg-[#FAF6EF] hover:border-[#19338A] hover:text-[#19338A] disabled:opacity-40 text-xs font-semibold text-[#1E1C1A] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trước</span>
            </button>

            <span className="font-mono text-[10px] text-[#5A544C] hidden sm:inline whitespace-nowrap">
              Bút bấm: Next / Space · Ẩn: H
            </span>

            <button
              type="button"
              onClick={nextStep}
              disabled={currentStepIndex >= totalSteps - 1}
              className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#19338A] hover:bg-[#132257] disabled:opacity-40 text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>
                {currentStepIndex === totalSteps - 2 ? 'Kết màn QR' : 'Tiếp'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
