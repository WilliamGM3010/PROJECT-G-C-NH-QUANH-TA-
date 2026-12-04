import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Film,
  Loader2,
  Video,
  X,
} from 'lucide-react';
import {
  useDemoPresentation,
  VIDEO_RECORDABLE_STEPS,
} from '../contexts/DemoPresentationContext';

/**
 * Hộp thoại Xuất File Video Demo cho từng bước thuyết trình (Bước 1 -> Bước 9)
 * theo ngôn ngữ Saigon Editorial (#F5EFE6, viền hairline 1px).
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
    startBatchRecording,
    recordSingleStep,
  } = useDemoPresentation();

  if (!isVideoExportModalOpen) {
    return null;
  }

  const completedCount = VIDEO_RECORDABLE_STEPS.filter(
    (step) => stepRecordingStatuses[step.stepNumber] === 'done'
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xuất Video Demo từng tính năng"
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
              <span>TƯ LIỆU SLIDE &amp; DỰ PHÒNG OFFLINE</span>
            </p>
            <h2 className="font-editorial-display text-xl sm:text-2xl font-bold text-[#132257] leading-snug">
              Xuất Video Demo từng tính năng
            </h2>
            <p className="font-serif-editorial italic text-xs sm:text-[13px] text-[#5A544C]">
              Chọn &ldquo;Thẻ này (This Tab)&rdquo; khi trình duyệt hỏi quyền —
              hệ thống sẽ tự động điều hướng, chạy tương tác demo và tải từng
              clip định dạng{' '}
              <span className="not-italic font-mono font-bold text-[#19338A]">
                .{preferredVideoExt} ({preferredVideoLabel})
              </span>{' '}
              xuống máy.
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

        {/* Thanh tùy chọn & Nút quay tự động toàn bộ 9 bước */}
        <div className="px-5 sm:px-7 py-4 bg-[#EAE1D3]/45 border-b border-[#1E1C1A]/14 space-y-3.5 shrink-0">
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Công tắc ẩn HUD khi quay */}
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={hideHudWhileRecording}
                onClick={() => setHideHudWhileRecording(!hideHudWhileRecording)}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                  hideHudWhileRecording ? 'bg-[#19338A]' : 'bg-[#1E1C1A]/25'
                }`}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full bg-[#FAF6EF] shadow-xs transition-transform ${
                    hideHudWhileRecording ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
              <span className="text-xs sm:text-[13px] font-medium text-[#1E1C1A] leading-snug">
                Ẩn thanh điều khiển HUD khi quay để video sạch toàn màn hình
              </span>
            </label>

            {/* Nút chính: Quay & Xuất tự động tất cả 9 video */}
            <button
              type="button"
              disabled={!isVideoExportSupported || isRecording}
              onClick={() => void startBatchRecording()}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] disabled:opacity-50 text-[#F5EFE6] text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-4 h-4 shrink-0" />
              <span>Quay &amp; Xuất tự động tất cả 9 video</span>
            </button>
          </div>
        </div>

        {/* Danh sách 9 bước quay riêng biệt */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-sans font-semibold uppercase tracking-[0.09em] text-[#5A544C] pb-1">
            <span>DANH SÁCH 9 PHÂN ĐOẠN DEMO</span>
            <span className="tabular-nums">
              Đã tải: {completedCount} / {VIDEO_RECORDABLE_STEPS.length}
            </span>
          </div>

          <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-[#1E1C1A]/12">
            {VIDEO_RECORDABLE_STEPS.map((step) => {
              const status = stepRecordingStatuses[step.stepNumber] ?? 'idle';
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
                        {status === 'error' && <span>Lỗi quay — thử lại</span>}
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
        </div>

        {/* Chân hộp thoại */}
        <footer className="px-5 sm:px-7 py-3 bg-[#FAF6EF] border-t border-[#1E1C1A]/14 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5A544C] shrink-0">
          <span>
            Mẹo: Khi đang quay, bấm phím <strong className="font-mono text-[#1E1C1A]">Esc</strong> hoặc nút{' '}
            <strong className="text-[#AD2E24]">Dừng quay</strong> ở mép trên để dừng ngay và giải phóng luồng màn hình.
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
