import type { Artisan, RouteInfo } from '../types/artisan';
import { formatDistanceKm, formatDistanceMeters, formatDuration } from './geo';

export function isVoiceGuidanceSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopVietnameseSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Bỏ qua lỗi trình duyệt không hỗ trợ cancel
  }
}

/**
 * Đọc văn bản chỉ đường bằng giọng tiếng Việt (Web Speech API).
 * Luôn xử lý an toàn khi thiết bị không hỗ trợ hoặc chưa tải danh sách giọng.
 */
export function speakVietnamese(
  text: string,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (reason: string) => void;
  }
): boolean {
  if (!isVoiceGuidanceSupported()) {
    callbacks?.onError?.('Trình duyệt hiện tại chưa hỗ trợ đọc chỉ đường bằng giọng nói.');
    return false;
  }

  const trimmed = text.trim();
  if (!trimmed) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.98;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const viVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('vi')) ||
      voices.find((v) => v.name.toLowerCase().includes('viet'));
    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.('Không thể phát âm thanh chỉ đường trên thiết bị này.');
    return false;
  }
}

/**
 * Tạo đoạn lời đọc tiếng Việt tự nhiên cho lộ trình thực tế hoặc thông tin vị trí góc thợ.
 */
export function buildVoiceGuidanceScript(params: {
  artisan: Pick<Artisan, 'name' | 'addressLandmark' | 'district'>;
  routeInfo?: RouteInfo | null;
  distanceKm?: number | null;
  busRoutesText?: string;
}): string {
  const { artisan, routeInfo, distanceKm, busRoutesText } = params;
  const parts: string[] = [];

  if (routeInfo) {
    const modeLabel = routeInfo.travelMode === 'walking' ? 'đi bộ' : 'đi xe máy';
    parts.push(
      `Chỉ đường ${modeLabel} đến ${artisan.name}. Quãng đường khoảng ${formatDistanceMeters(
        routeInfo.distanceMeters
      )}, dự kiến ${formatDuration(routeInfo.durationSeconds)}.`
    );

    if (routeInfo.steps && routeInfo.steps.length > 0 && !routeInfo.isFallback) {
      const topSteps = routeInfo.steps.slice(0, 6);
      const stepLines = topSteps.map((s, idx) => `Bước ${idx + 1}: ${s.instruction}`);
      parts.push(stepLines.join('. ') + '.');
    } else {
      parts.push(`Điểm đến tại ${artisan.addressLandmark}, ${artisan.district}.`);
    }
  } else {
    const distPart =
      typeof distanceKm === 'number'
        ? `Cách vị trí của bạn khoảng ${formatDistanceKm(distanceKm)}.`
        : '';
    parts.push(
      `${artisan.name}. Địa chỉ tại ${artisan.addressLandmark}, ${artisan.district}. ${distPart}`
    );
  }

  if (busRoutesText) {
    parts.push(`Gợi ý xe buýt gần đây: ${busRoutesText}.`);
  }

  return parts.join(' ');
}
