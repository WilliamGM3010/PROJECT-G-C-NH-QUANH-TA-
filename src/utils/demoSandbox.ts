/**
 * Cờ trạng thái toàn cục Chế độ Sandbox cho Thuyết trình Demo / Quay Video Demo.
 * Khi đang bật (true): mọi thao tác Gửi lời khen, Gửi đề xuất góc thợ mới,
 * hoặc Duyệt cộng đồng chỉ cập nhật state cục bộ trên giao diện để trình diễn,
 * TUYỆT ĐỐI KHÔNG gọi INSERT/UPDATE/DELETE thật lên Supabase hay làm bẩn localStorage.
 */

const SANDBOX_CHANGE_EVENT = 'gtqt:demo-sandbox-change';

let demoSandboxActive = false;

export function isDemoSandboxActive(): boolean {
  return demoSandboxActive;
}

export function setDemoSandboxActive(active: boolean): void {
  if (demoSandboxActive === active) return;
  demoSandboxActive = active;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ active: boolean }>(SANDBOX_CHANGE_EVENT, {
        detail: { active },
      })
    );
  }
}

export function subscribeDemoSandbox(
  listener: (active: boolean) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ active?: boolean }>).detail;
    listener(Boolean(detail?.active));
  };
  window.addEventListener(SANDBOX_CHANGE_EVENT, handler);
  return () => window.removeEventListener(SANDBOX_CHANGE_EVENT, handler);
}
