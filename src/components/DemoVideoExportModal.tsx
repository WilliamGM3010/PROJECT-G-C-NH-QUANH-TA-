import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Film,
  Loader2,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  INTERACTIVE_DEMO_SCENES,
  useDemoPresentation,
  VIDEO_RECORDABLE_STEPS,
} from '../contexts/DemoPresentationContext';

/**
 * Hộp thoại Xuất File Video Demo:
 * - Tab 1 (Mặc định): 4 Cảnh Tương Tác Thật cho slide Canva (Con trỏ ảo + Tự gõ chữ + Sandbox + Clean Record Mode).
 * - Tab 2: 9 Bước Thuyết trình truyền thống (Bước 1 -> Bước 9).
 * - 100% React Hooks đặt ở đầu component trước mọi câu lệnh return sớm.
 */
export function DemoVideoExportModal() {
  const {
    isVideoExportSupported,
    preferredVideoExt,
    preferredVideoLabel,
    isVideoExportModalOpen,
    closeVideoExportModal,
    hideHudWhileRecording,
    setHideHudWhileRecording,
    isRecording,
    stepRecordingStatuses,
    sceneRecordingStatuses,
    startBatchRecording,
    recordSingleStep,
    startCanvaScenesBatchRecording,
    recordSingleCanvaScene,
  } = useDemoPresentation();

  const [exportTab, setExportTab] = useState<'canva' | 'steps'>('canva');

  if (!isVideoExportModalOpen) {
    return null;
  }

  const completedScenesCount = INTERACTIVE_DEMO_SCENES.filter(
    (scene) => sceneRecordingStatuses[scene.sceneNumber] === 'done'
  ).length;

  const completedStepsCount = VIDEO_RECORDABLE_STEPS.filter(
    (step) => stepRecordingStatuses[step.stepNumber] === 'done'
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xuất Video Demo cho Canva và Thuyết trình"
      onClick={closeVideoExportModal}
      className="fixed inset-0 z-[1250] bg-[#132257]/68 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-[#F5EFE6] text-[#1E1C1A] border border-[#1E1C1A]/24 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Đầu hộp thoại */}
        <header className="px-5 sm:px-7 py-4 sm:py-5 bg-[#FAF6EF] border-b border-[#1E1C1A]/16 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] inline-flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              <span>XUẤT VIDEO 16:9 CHO SLIDE CANVA &amp; DỰ PHÒNG OFFLINE</span>
            </p>
            <h2 className="font-editorial-display text-xl sm:text-2xl font-bold text-[#132257] leading-snug">
              Xuất Video Demo tương tác thật
            </h2>
            <p className="font-serif-editorial italic text-xs sm:text-[13px] text-[#5A544C]">
              Chọn &ldquo;Thẻ này (This Tab)&rdquo; khi trình duyệt hỏi quyền —
              hệ thống tự bật{' '}
              <strong className="not-italic font-sans font-semibold text-[#3C5641]">
                Chế độ Sạch cho Canva
              </strong>{' '}
              &amp;{' '}
              <strong className="not-italic font-sans font-semibold text-[#19338A]">
                Sandbox
              </strong>
              , tải clip{' '}
              <span className="not-italic font-mono font-bold text-[#19338A]">
                .{preferredVideoExt} ({preferredVideoLabel})
              </span>{' '}
              mượt mà xuống máy.
            </p>
          </div>

          <button
            type="button"
            onClick={closeVideoExportModal}
            aria-label="Đóng bảng xuất video"
            className="w-9 h-9 rounded-full border border-[#1E1C1A]/18 bg-[#F5EFE6] hover:bg-[#19338A] text-[#1E1C1A] hover:text-[#F5EFE6] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Chuyển đổi giữa 4 Cảnh Tương Tác Canva & 9 Bước Thuyết trình */}
        <div className="px-5 sm:px-7 pt-3.5 bg-[#FAF6EF] border-b border-[#1E1C1A]/14 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExportTab('canva')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              exportTab === 'canva'
                ? 'border-[#EA652B] text-[#132257]'
                : 'border-transparent text-[#5A544C] hover:text-[#1E1C1A]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EA652B]" />
            <span>4 Cảnh Tương Tác Canva (Con trỏ ảo + Tự gõ)</span>
          </button>

          <button
            type="button"
            onClick={() => setExportTab('steps')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              exportTab === 'steps'
                ? 'border-[#19338A] text-[#132257]'
                : 'border-transparent text-[#5A544C] hover:text-[#1E1C1A]'
            }`}
          >
            <Film className="w-3.5 h-3.5 text-[#19338A]" />
            <span>9 Bước Thuyết trình (4 phút)</span>
          </button>
        </div>

        {/* Thanh tùy chọn & Nút quay tự động */}
        <div className="px-5 sm:px-7 py-4 bg-[#EAE1D3]/45 border-b border-[#1E1C1A]/14 space-y-3 shrink-0">
          {!isVideoExportSupported && (
            <div className="border border-[#AD2E24]/35 bg-[#AD2E24]/8 px-3.5 py-2.5 text-xs text-[#AD2E24] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Trình duyệt hiện tại chưa hỗ trợ API quay thẻ trình duyệt
                (getDisplayMedia / MediaRecorder). Hãy mở trang trên Chrome hoặc
                Edge trên máy tính để xuất video.
              </span>
            </div>
          )}

          {exportTab === 'canva' ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs text-[#1E1C1A]">
                <p className="inline-flex items-center gap-1.5 font-bold text-[#3C5641]">
                  <MonitorPlay className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Tự bật Chế độ Sạch cho Canva (chỉ còn web + con trỏ ảo)
                  </span>
                </p>
                <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[#5A544C]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#19338A] shrink-0" />
                  <span>
                    Chế độ Sandbox an toàn — tuyệt đối không ghi dữ liệu rác lên
                    Supabase.
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={!isVideoExportSupported || isRecording}
                onClick={() => void startCanvaScenesBatchRecording()}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] disabled:opacity-50 text-[#F5EFE6] text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>Quay &amp; Xuất trọn bộ 4 cảnh Canva</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <button
                  type="button"
                  role="switch"
                  aria-checked={hideHudWhileRecording}
                  onClick={() =>
                    setHideHudWhileRecording(!hideHudWhileRecording)
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    hideHudWhileRecording ? 'bg-[#19338A]' : 'bg-[#1E1C1A]/25'
                  }`}
                >
                  <span
                    className={`block w-4.5 h-4.5 rounded-full bg-[#FAF6EF] shadow-xs transition-transform ${
                      hideHudWhileRecording
                        ? 'translate-x-5.5'
                        : 'translate-x-0.5'
                    }`}
                  />
                </button>
                <span className="text-xs sm:text-[13px] font-medium text-[#1E1C1A] leading-snug">
                  Tự động bật Chế độ Sạch khi quay để video không dính thanh HUD
                </span>
              </label>

              <button
                type="button"
                disabled={!isVideoExportSupported || isRecording}
                onClick={() => void startBatchRecording()}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#19338A] hover:bg-[#132257] disabled:opacity-50 text-[#F5EFE6] text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-4 h-4 shrink-0" />
                <span>Quay &amp; Xuất tự động tất cả 9 video</span>
              </button>
            </div>
          )}
        </div>

        {/* Nội dung danh sách theo tab */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-2.5">
          {exportTab === 'canva' ? (
            <>
              <div className="flex items-center justify-between text-[11px] font-sans font-semibold uppercase tracking-[0.09em] text-[#5A544C] pb-1">
                <span>4 CẢNH TƯƠNG TÁC THẬT CHO MOCKUP CANVA</span>
                <span className="tabular-nums">
                  Đã tải: {completedScenesCount} /{' '}
                  {INTERACTIVE_DEMO_SCENES.length}
                </span>
              </div>

              <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-[#1E1C1A]/12">
                {INTERACTIVE_DEMO_SCENES.map((scene) => {
                  const status =
                    sceneRecordingStatuses[scene.sceneNumber] ?? 'idle';
                  const filename = `${scene.filenameBase}.${preferredVideoExt}`;
                  return (
                    <div
                      key={scene.sceneNumber}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5EFE6]/70 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-sm bg-[#EA652B]/14 text-[#AD2E24] font-mono text-[11px] font-bold whitespace-nowrap shrink-0">
                            {scene.shortLabel}
                          </span>
                          <p className="font-sans text-sm font-bold text-[#1E1C1A] truncate">
                            {scene.title}
                          </p>
                          <span className="font-mono text-[10.5px] text-[#5A544C] shrink-0">
                            {scene.routeDisplay}
                          </span>
                        </div>

                        <p className="text-xs text-[#5A544C] leading-relaxed">
                          {scene.subtitle}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#5A544C]">
                          <span className="font-mono text-[#19338A] truncate max-w-[260px] sm:max-w-xs">
                            {filename}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
                            <Clock className="w-3 h-3" />
                            {scene.durationLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                              status === 'done'
                                ? 'text-[#3C5641]'
                                : status === 'recording'
                                  ? 'text-[#EA652B]'
                                  : status === 'error'
                                    ? 'text-[#AD2E24]'
                                    : 'text-[#5A544C]'
                            }`}
                          >
                            {status === 'done' && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đã tải xong ✓</span>
                              </>
                            )}
                            {status === 'recording' && (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Đang quay...</span>
                              </>
                            )}
                            {status === 'error' && (
                              <span>Lỗi quay — thử lại</span>
                            )}
                            {status === 'idle' && <span>Sẵn sàng quay</span>}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!isVideoExportSupported || isRecording}
                        onClick={() =>
                          void recordSingleCanvaScene(scene.sceneNumber)
                        }
                        className="min-h-[36px] px-3.5 py-1.5 rounded-full border border-[#EA652B]/40 bg-[#F5EFE6] hover:bg-[#EA652B] text-[#AD2E24] hover:text-[#F5EFE6] disabled:opacity-45 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Video className="w-3.5 h-3.5 shrink-0" />
                        <span>Quay lẻ cảnh này</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-[11px] font-sans font-semibold uppercase tracking-[0.09em] text-[#5A544C] pb-1">
                <span>DANH SÁCH 9 PHÂN ĐOẠN DEMO</span>
                <span className="tabular-nums">
                  Đã tải: {completedStepsCount} /{' '}
                  {VIDEO_RECORDABLE_STEPS.length}
                </span>
              </div>

              <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-[#1E1C1A]/12">
                {VIDEO_RECORDABLE_STEPS.map((step) => {
                  const status =
                    stepRecordingStatuses[step.stepNumber] ?? 'idle';
                  const filename = `${step.videoSpec.filenameBase}.${preferredVideoExt}`;
                  return (
                    <div
                      key={step.stepNumber}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5EFE6]/70 transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#AD2E24] tabular-nums shrink-0">
                            0{step.stepNumber}
                          </span>
                          <p className="font-sans text-sm font-bold text-[#1E1C1A] truncate">
                            {step.title}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-[#5A544C] pl-6">
                          <span className="font-mono text-[#19338A] truncate max-w-[260px] sm:max-w-xs">
                            {filename}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
                            <Clock className="w-3 h-3" />
                            {step.videoSpec.durationLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                              status === 'done'
                                ? 'text-[#3C5641]'
                                : status === 'recording'
                                  ? 'text-[#EA652B]'
                                  : status === 'error'
                                    ? 'text-[#AD2E24]'
                                    : 'text-[#5A544C]'
                            }`}
                          >
                            {status === 'done' && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đã tải xong ✓</span>
                              </>
                            )}
                            {status === 'recording' && (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Đang quay...</span>
                              </>
                            )}
                            {status === 'error' && (
                              <span>Lỗi quay — thử lại</span>
                            )}
                            {status === 'idle' && <span>Chờ quay</span>}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!isVideoExportSupported || isRecording}
                        onClick={() => void recordSingleStep(step.stepNumber)}
                        className="min-h-[34px] px-3.5 py-1.5 rounded-full border border-[#19338A]/30 bg-[#F5EFE6] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] disabled:opacity-45 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Video className="w-3.5 h-3.5 shrink-0" />
                        <span>Quay lẻ bước này</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Chân hộp thoại */}
        <footer className="px-5 sm:px-7 py-3 bg-[#FAF6EF] border-t border-[#1E1C1A]/14 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5A544C] shrink-0">
          <span>
            Mẹo: Khi đang quay ở Chế độ Sạch, bấm phím{' '}
            <strong className="font-mono text-[#1E1C1A]">Esc</strong> để dừng
            ngay và giải phóng luồng màn hình.
          </span>
          <button
            type="button"
            onClick={closeVideoExportModal}
            className="text-xs font-semibold text-[#19338A] hover:underline whitespace-nowrap"
          >
            Đóng lại
          </button>
        </footer>
      </div>
    </div>
  );
}
