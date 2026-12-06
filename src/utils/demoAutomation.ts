/**
 * Tiện ích tự động hóa DOM & Auto-Typist cho Chế độ Thuyết trình Demo Trực tiếp
 * và Xuất Video Demo cho Canva.
 * - Hỗ trợ chuẩn React controlled input & textarea bằng native value setter + Event('input').
 * - Hỗ trợ AbortSignal để dừng tức thì khi người dùng đổi cảnh hoặc bấm ESC.
 */

export function waitDemoMs(ms: number, signal?: AbortSignal): Promise<boolean> {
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

function setNativeInputValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string
): void {
  const proto =
    element instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && typeof descriptor.set === 'function') {
    descriptor.set.call(element, value);
  } else {
    element.value = value;
  }
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Hiệu ứng tự gõ chữ mượt mà từng ký tự vào React controlled input/textarea.
 * Cập nhật 100% React state thật thông qua native value setter + input event.
 */
export async function simulateTyping(
  element: HTMLInputElement | HTMLTextAreaElement,
  text: string,
  speedMs = 55,
  signal?: AbortSignal
): Promise<boolean> {
  if (signal?.aborted) return false;

  element.focus({ preventScroll: true });
  setNativeInputValue(element, '');

  if (!(await waitDemoMs(120, signal))) return false;

  const chars = Array.from(text);
  let current = '';

  for (let i = 0; i < chars.length; i += 1) {
    if (signal?.aborted) return false;
    current += chars[i];
    setNativeInputValue(element, current);

    // Nhịp gõ tự nhiên: hơi chậm nhẹ ở dấu câu và khoảng trắng
    const ch = chars[i];
    const jitter =
      ch === ',' || ch === '.' || ch === '!' || ch === '—'
        ? Math.round(speedMs * 1.45)
        : ch === ' '
          ? Math.round(speedMs * 1.1)
          : speedMs;

    if (!(await waitDemoMs(Math.max(12, jitter), signal))) {
      return false;
    }
  }

  element.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function isElementVisible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  return true;
}

/**
 * Tìm phần tử hiển thị trên màn hình theo CSS selector (có chờ xuất hiện sau chuyển trang/modal).
 */
export async function waitForVisibleElement<T extends HTMLElement = HTMLElement>(
  selector: string,
  timeoutMs = 3500,
  signal?: AbortSignal
): Promise<T | null> {
  const startedAt = performance.now();

  while (performance.now() - startedAt < timeoutMs) {
    if (signal?.aborted) return null;
    const candidates = Array.from(document.querySelectorAll(selector));
    const visible = candidates.find(isElementVisible);
    if (visible) {
      return visible as T;
    }
    if (!(await waitDemoMs(90, signal))) return null;
  }

  return null;
}

/**
 * Cuộn mượt phần tử vào vùng nhìn thấy trước khi đưa con trỏ ảo tới.
 */
export async function scrollElementIntoViewForDemo(
  element: HTMLElement,
  signal?: AbortSignal
): Promise<boolean> {
  if (signal?.aborted) return false;
  try {
    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  } catch {
    element.scrollIntoView();
  }
  return waitDemoMs(420, signal);
}

/**
 * Lấy tọa độ trung tâm (hoặc lệch nhẹ tự nhiên) của phần tử đích để điều hướng con trỏ ảo.
 */
export function getElementTargetPoint(
  element: HTMLElement
): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  const x = Math.max(
    16,
    Math.min(window.innerWidth - 16, rect.left + rect.width * 0.5)
  );
  const y = Math.max(
    16,
    Math.min(window.innerHeight - 16, rect.top + rect.height * 0.5)
  );
  return { x, y };
}
