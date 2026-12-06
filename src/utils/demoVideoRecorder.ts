/**
 * Tiện ích quay video thẻ trình duyệt hiện tại (Tab Capture) dùng MediaRecorder API
 * cho tính năng Xuất Video Demo từng bước thuyết trình của GÓC THỢ QUANH TA.
 */

export interface RecordingFormat {
  mimeType: string;
  ext: 'mp4' | 'webm';
  label: string;
}

const PREFERRED_MIME_CANDIDATES: Array<{
  mimeType: string;
  ext: 'mp4' | 'webm';
  label: string;
}> = [
  { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4', label: 'MP4 (H.264)' },
  { mimeType: 'video/mp4', ext: 'mp4', label: 'MP4' },
  { mimeType: 'video/webm;codecs=vp9', ext: 'webm', label: 'WebM (VP9)' },
  { mimeType: 'video/webm', ext: 'webm', label: 'WebM' },
];

export function isTabVideoRecordingSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getDisplayMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

export function getPreferredRecordingFormat(): RecordingFormat {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm', label: 'WebM' };
  }

  for (const candidate of PREFERRED_MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Bỏ qua nếu trình duyệt báo lỗi khi kiểm tra codec
    }
  }

  return { mimeType: '', ext: 'webm', label: 'WebM' };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Giải phóng bộ nhớ sau khi trình duyệt kịp nhận lệnh tải file
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 2000);
}

export interface RecordSegmentOptions {
  signal?: AbortSignal;
  onProgress?: (elapsedMs: number, progressPct: number) => void;
}

export interface RecordSegmentResult {
  filename: string;
  ext: 'mp4' | 'webm';
  cancelled: boolean;
}

/**
 * Quản lý 1 MediaStream quay thẻ trình duyệt dùng chung qua nhiều phân đoạn liên tiếp
 * để người dùng chỉ cần cấp quyền chọn thẻ 1 lần duy nhất.
 */
export class TabVideoRecorder {
  private stream: MediaStream | null = null;
  private activeRecorder: MediaRecorder | null = null;
  private stopTimer: number | null = null;
  private progressTimer: number | null = null;
  private cancelCurrentSegment: (() => void) | null = null;

  public isStreamActive(): boolean {
    if (!this.stream) return false;
    return this.stream
      .getVideoTracks()
      .some((track) => track.readyState === 'live');
  }

  public async requestTabStream(
    onTrackEnded?: () => void
  ): Promise<MediaStream> {
    if (this.isStreamActive() && this.stream) {
      return this.stream;
    }

    if (!isTabVideoRecordingSupported()) {
      throw new Error(
        'Trình duyệt hiện tại chưa hỗ trợ quay video thẻ trình duyệt (cần Chrome/Edge trên máy tính).'
      );
    }

    // Dùng ép kiểu any vì preferCurrentTab là thuộc tính mở rộng chuẩn Chromium
    const displayOptions: DisplayMediaStreamOptions = {
      video: {
        displaySurface: 'browser',
        frameRate: 30,
      } as MediaTrackConstraints,
      audio: false,
      preferCurrentTab: true,
    } as DisplayMediaStreamOptions;

    const stream = await navigator.mediaDevices.getDisplayMedia(displayOptions);
    this.stream = stream;

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.addEventListener(
        'ended',
        () => {
          this.stopAll();
          onTrackEnded?.();
        },
        { once: true }
      );
    }

    return stream;
  }

  public recordSegment(
    filenameBase: string,
    durationMs: number,
    options?: RecordSegmentOptions
  ): Promise<RecordSegmentResult> {
    return new Promise((resolve, reject) => {
      if (!this.stream || !this.isStreamActive()) {
        reject(new Error('Luồng quay màn hình đã đóng hoặc chưa được cấp quyền.'));
        return;
      }

      const format = getPreferredRecordingFormat();
      const filename = `${filenameBase}.${format.ext}`;

      if (options?.signal?.aborted) {
        resolve({ filename, ext: format.ext, cancelled: true });
        return;
      }

      const chunks: BlobPart[] = [];
      let isCancelled = false;
      let settled = false;

      const cleanupTimers = () => {
        if (this.stopTimer !== null) {
          window.clearTimeout(this.stopTimer);
          this.stopTimer = null;
        }
        if (this.progressTimer !== null) {
          window.clearInterval(this.progressTimer);
          this.progressTimer = null;
        }
        if (options?.signal) {
          options.signal.removeEventListener('abort', handleAbort);
        }
        this.cancelCurrentSegment = null;
      };

      let recorder: MediaRecorder;
      try {
        const recorderOptions: MediaRecorderOptions = {
          videoBitsPerSecond: 4_500_000,
        };
        if (format.mimeType) {
          recorderOptions.mimeType = format.mimeType;
        }
        recorder = new MediaRecorder(this.stream, recorderOptions);
      } catch {
        recorder = new MediaRecorder(this.stream);
      }

      this.activeRecorder = recorder;

      const finishCancelled = () => {
        if (settled) return;
        isCancelled = true;
        cleanupTimers();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Bỏ qua lỗi dừng recorder
          }
        }
        this.activeRecorder = null;
        settled = true;
        resolve({ filename, ext: format.ext, cancelled: true });
      };

      const handleAbort = () => {
        finishCancelled();
      };

      this.cancelCurrentSegment = finishCancelled;
      if (options?.signal) {
        options.signal.addEventListener('abort', handleAbort, { once: true });
      }

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        if (settled) return;
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;
        reject(new Error('Không thể ghi hình phân đoạn video này.'));
      };

      recorder.onstop = () => {
        if (settled) return;
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;

        if (isCancelled) {
          resolve({ filename, ext: format.ext, cancelled: true });
          return;
        }

        const blobType =
          recorder.mimeType || format.mimeType || 'video/webm';
        const blob = new Blob(chunks, { type: blobType });
        if (blob.size > 0) {
          triggerBlobDownload(blob, filename);
        }
        options?.onProgress?.(durationMs, 100);
        resolve({ filename, ext: format.ext, cancelled: false });
      };

      const startedAt = performance.now();
      options?.onProgress?.(0, 0);

      this.progressTimer = window.setInterval(() => {
        const elapsed = Math.min(durationMs, performance.now() - startedAt);
        const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
        options?.onProgress?.(elapsed, pct);
      }, 120);

      try {
        recorder.start(250);
      } catch (err) {
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;
        reject(err);
        return;
      }

      this.stopTimer = window.setTimeout(() => {
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Bỏ qua nếu recorder đã dừng
          }
        }
      }, durationMs);
    });
  }

  /**
   * Ghi hình 1 phân đoạn đồng bộ chính xác theo vòng đời hàm tương tác thực tế `runAction`.
   * Tự động kết thúc và tải file ngay khi kịch bản chạy xong (hoặc chạm ngưỡng maxDurationMs).
   */
  public recordWithAction(
    filenameBase: string,
    estimatedDurationMs: number,
    runAction: (signal: AbortSignal) => Promise<void>,
    options?: RecordSegmentOptions & { maxDurationMs?: number; tailHoldMs?: number }
  ): Promise<RecordSegmentResult> {
    return new Promise((resolve, reject) => {
      if (!this.stream || !this.isStreamActive()) {
        reject(new Error('Luồng quay màn hình đã đóng hoặc chưa được cấp quyền.'));
        return;
      }

      const format = getPreferredRecordingFormat();
      const filename = `${filenameBase}.${format.ext}`;

      if (options?.signal?.aborted) {
        resolve({ filename, ext: format.ext, cancelled: true });
        return;
      }

      const chunks: BlobPart[] = [];
      let isCancelled = false;
      let settled = false;
      const actionController = new AbortController();
      const maxDurationMs = Math.max(
        estimatedDurationMs + 12000,
        options?.maxDurationMs ?? 35000
      );
      const tailHoldMs = options?.tailHoldMs ?? 550;

      const cleanupTimers = () => {
        if (this.stopTimer !== null) {
          window.clearTimeout(this.stopTimer);
          this.stopTimer = null;
        }
        if (this.progressTimer !== null) {
          window.clearInterval(this.progressTimer);
          this.progressTimer = null;
        }
        if (options?.signal) {
          options.signal.removeEventListener('abort', handleAbort);
        }
        this.cancelCurrentSegment = null;
      };

      let recorder: MediaRecorder;
      try {
        const recorderOptions: MediaRecorderOptions = {
          videoBitsPerSecond: 5_000_000,
        };
        if (format.mimeType) {
          recorderOptions.mimeType = format.mimeType;
        }
        recorder = new MediaRecorder(this.stream, recorderOptions);
      } catch {
        recorder = new MediaRecorder(this.stream);
      }

      this.activeRecorder = recorder;

      const finishCancelled = () => {
        if (settled) return;
        isCancelled = true;
        actionController.abort();
        cleanupTimers();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Bỏ qua lỗi dừng recorder
          }
        }
        this.activeRecorder = null;
        settled = true;
        resolve({ filename, ext: format.ext, cancelled: true });
      };

      const handleAbort = () => {
        finishCancelled();
      };

      this.cancelCurrentSegment = finishCancelled;
      if (options?.signal) {
        options.signal.addEventListener('abort', handleAbort, { once: true });
      }

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        if (settled) return;
        actionController.abort();
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;
        reject(new Error('Không thể ghi hình phân đoạn video này.'));
      };

      recorder.onstop = () => {
        if (settled) return;
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;

        if (isCancelled) {
          resolve({ filename, ext: format.ext, cancelled: true });
          return;
        }

        const blobType =
          recorder.mimeType || format.mimeType || 'video/webm';
        const blob = new Blob(chunks, { type: blobType });
        if (blob.size > 0) {
          triggerBlobDownload(blob, filename);
        }
        options?.onProgress?.(estimatedDurationMs, 100);
        resolve({ filename, ext: format.ext, cancelled: false });
      };

      const startedAt = performance.now();
      options?.onProgress?.(0, 0);

      this.progressTimer = window.setInterval(() => {
        const elapsed = performance.now() - startedAt;
        const pct = Math.min(96, Math.round((elapsed / estimatedDurationMs) * 100));
        options?.onProgress?.(elapsed, pct);
      }, 140);

      try {
        recorder.start(250);
      } catch (err) {
        actionController.abort();
        cleanupTimers();
        this.activeRecorder = null;
        settled = true;
        reject(err);
        return;
      }

      // Ngưỡng an toàn tối đa tránh ghi vô hạn nếu người dùng tương tác ngoài dự kiến
      this.stopTimer = window.setTimeout(() => {
        actionController.abort();
        if (recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {
            // Bỏ qua
          }
        }
      }, maxDurationMs);

      void runAction(actionController.signal)
        .catch(() => {
          // Lỗi hoặc hủy được xử lý ở bước dừng phía dưới
        })
        .finally(() => {
          if (settled || isCancelled || options?.signal?.aborted) return;
          window.setTimeout(() => {
            if (settled || isCancelled) return;
            if (recorder.state !== 'inactive') {
              try {
                recorder.stop();
              } catch {
                // Bỏ qua
              }
            }
          }, tailHoldMs);
        });
    });
  }

  public stopAll(): void {
    if (this.cancelCurrentSegment) {
      this.cancelCurrentSegment();
      this.cancelCurrentSegment = null;
    }

    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }

    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }

    if (this.activeRecorder && this.activeRecorder.state !== 'inactive') {
      try {
        this.activeRecorder.stop();
      } catch {
        // Bỏ qua
      }
    }
    this.activeRecorder = null;

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Bỏ qua
        }
      });
      this.stream = null;
    }
  }
}
