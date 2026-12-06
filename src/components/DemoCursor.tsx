import { useEffect, useState } from 'react';
import { useDemoPresentation } from '../contexts/DemoPresentationContext';

interface RippleBurst {
  id: number;
  x: number;
  y: number;
}

/**
 * Lớp phủ Con trỏ ảo nhẹ (DemoCursor) cho chế độ Thuyết trình Demo & Xuất Video Canva:
 * - Di chuyển mượt theo tọa độ getBoundingClientRect() của phần tử đích.
 * - Hiện vòng tròn lan nhẹ (click ripple) + nhấn nhẹ mỗi khi bấm nút.
 * - Luôn hiển thị kể cả khi bật Chế độ Sạch cho Canva (Clean Record Mode).
 * - Đặt 100% React Hooks ở đầu component (không bao giờ vi phạm React Error #310).
 */
export function DemoCursor() {
  const { demoCursor } = useDemoPresentation();
  const [ripples, setRipples] = useState<RippleBurst[]>([]);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (!demoCursor.visible || demoCursor.clickTick === 0) return;

    const burstId = demoCursor.clickTick;
    setIsPressed(true);
    setRipples((prev) => [
      ...prev.slice(-3),
      { id: burstId, x: demoCursor.x, y: demoCursor.y },
    ]);

    const releaseTimer = window.setTimeout(() => {
      setIsPressed(false);
    }, 170);

    const cleanupTimer = window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== burstId));
    }, 620);

    return () => {
      window.clearTimeout(releaseTimer);
      window.clearTimeout(cleanupTimer);
    };
  }, [demoCursor.clickTick, demoCursor.visible, demoCursor.x, demoCursor.y]);

  if (!demoCursor.visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[10050] pointer-events-none overflow-hidden select-none"
    >
      {/* Vòng tròn lan nhẹ (Click Ripple) mỗi khi bấm nút */}
      {ripples.map((burst) => (
        <span
          key={burst.id}
          style={{
            left: `${burst.x}px`,
            top: `${burst.y}px`,
          }}
          className="fixed -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full border-2 border-[#EA652B] bg-[#EA652B]/18 animate-ping"
        />
      ))}

      {/* Con trỏ mũi tên Saigon Editorial di chuyển mượt */}
      <div
        style={{
          transform: `translate3d(${demoCursor.x}px, ${demoCursor.y}px, 0) scale(${
            isPressed ? 0.86 : 1
          })`,
          transition:
            'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
        }}
        className="fixed top-0 left-0 will-change-transform"
      >
        {/* Điểm sáng mờ phía dưới đầu mũi tên */}
        <span
          className={`absolute -top-2 -left-2 w-4 h-4 rounded-full bg-[#EA652B]/28 transition-transform duration-150 ${
            isPressed ? 'scale-150 opacity-90' : 'scale-100 opacity-50'
          }`}
        />

        {/* Mũi tên con trỏ sắc nét với viền kem #F5EFE6 và nền Indigo #19338A */}
        <svg
          width="30"
          height="32"
          viewBox="0 0 28 30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="-translate-x-[2px] -translate-y-[2px] drop-shadow-[0_4px_10px_rgba(22,36,66,0.38)]"
        >
          <path
            d="M3.2 2.4L23.5 14.2L14.2 16.4L18.4 25.2L14.4 27.1L10.2 18.2L3.8 23.4L3.2 2.4Z"
            fill="#19338A"
            stroke="#FAF6EF"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>

        {/* Nhãn hành động cực gọn khi cần (tắt khi không có label) */}
        {demoCursor.label && (
          <div className="ml-5 -mt-1 px-2.5 py-0.5 rounded-full bg-[#162442]/92 text-[#F5EFE6] border border-[#F5EFE6]/25 shadow-md text-[10.5px] font-sans font-semibold whitespace-nowrap">
            {demoCursor.label}
          </div>
        )}
      </div>
    </div>
  );
}
