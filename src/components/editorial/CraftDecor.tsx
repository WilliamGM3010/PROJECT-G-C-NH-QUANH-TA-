import { RotateCcw } from 'lucide-react';
import type { CraftGroupId } from '../../utils/searchArtisans';

/**
 * Dấu đóng mộc tròn vintage ("SÀI GÒN · GÓC THỢ QUANH TA · EST. 2026")
 */
export function VintageStamp({
  className = '',
  tone = 'terracotta',
  size = 96,
  label,
}: {
  className?: string;
  tone?: 'terracotta' | 'indigo' | 'orange' | 'cream';
  size?: number;
  label?: string;
}) {
  const strokeColor =
    tone === 'indigo'
      ? '#19338A'
      : tone === 'orange'
        ? '#EA652B'
        : tone === 'cream'
          ? '#F5EFE6'
          : '#AD2E24';

  if (label) {
    return (
      <span
        style={{ borderColor: strokeColor, color: strokeColor }}
        className={`inline-flex items-center px-2.5 py-0.5 rounded-sm border border-dashed font-sans text-[10.5px] font-bold uppercase tracking-[0.09em] leading-tight select-none whitespace-nowrap -rotate-1 ${className}`}
      >
        {label}
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`select-none pointer-events-none ${className}`}
    >
      <defs>
        <path
          id="gtqtStampCircle"
          d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
        />
      </defs>
      <circle
        cx="60"
        cy="60"
        r="55"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.2"
        strokeDasharray="3 2.5"
        opacity="0.72"
      />
      <circle
        cx="60"
        cy="60"
        r="34"
        fill="none"
        stroke={strokeColor}
        strokeWidth="0.9"
        opacity="0.55"
      />
      <text
        fill={strokeColor}
        fontSize="8.2"
        fontWeight="700"
        letterSpacing="1.35"
        fontFamily="'Be Vietnam Pro', sans-serif"
      >
        <textPath href="#gtqtStampCircle" startOffset="0%">
          SÀI GÒN · GÓC THỢ QUANH TA · EST. 2026 ·
        </textPath>
      </text>
      <text
        x="60"
        y="57"
        textAnchor="middle"
        fill={strokeColor}
        fontSize="11"
        fontStyle="italic"
        fontFamily="'Playfair Display', Georgia, serif"
        fontWeight="600"
      >
        Small
      </text>
      <text
        x="60"
        y="70"
        textAnchor="middle"
        fill={strokeColor}
        fontSize="9.5"
        fontFamily="'Playfair Display', Georgia, serif"
        fontWeight="600"
      >
        Corners
      </text>
    </svg>
  );
}

/**
 * Nét gạch chân vẽ tay màu Terracotta / Workshop Orange dùng nhấn từ khóa
 */
export function HandDrawnUnderline({
  className = '',
  color = '#EA652B',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 12"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`w-full h-2.5 pointer-events-none ${className}`}
    >
      <path
        d="M2 8.5C44 3.2 122 2.4 178 7.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Minh họa nét mảnh dụng cụ sửa chữa cho từng nhóm nghề thủ công
 */
export function CraftToolLineIcon({
  groupId,
  className = 'w-7 h-7',
}: {
  groupId: CraftGroupId | 'all';
  className?: string;
}) {
  switch (groupId) {
    case 'shoes':
      // Búa đóng giày & đường chỉ đế
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M5 24c0-5 2.8-8.5 6.8-9.5l3 2.5c2.6 2 6.8 2.6 12.2 3.2V24H5z" />
          <path d="M4 24h24v3.2a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 27.2V24z" />
          <path d="M8 26.5h16" strokeDasharray="2.2 2.4" />
          <path d="M22 7l7 5-2.5 3.2-7-5L22 7z" />
          <path d="M24 12.5L18.5 19" />
        </svg>
      );
    case 'tailor':
      // Kéo cắt vải & sợi chỉ uốn
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="9.5" cy="11" r="3.5" />
          <circle cx="9.5" cy="25" r="3.5" />
          <path d="M12.5 13l16 11" />
          <path d="M12.5 23l16-11" />
          <path d="M25 27c2.2 1.2 5 0.2 6-2" strokeDasharray="2 2.2" />
        </svg>
      );
    case 'lock':
      // Chìa khóa đồng & răng chìa
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="11.5" cy="22.5" r="6" />
          <circle cx="11.5" cy="22.5" r="2" />
          <path d="M16 18L29.5 6.5" />
          <path d="M25 10.5l3.5 3.5" />
          <path d="M21.5 13.5l2.5 2.5" />
        </svg>
      );
    case 'watch':
      // Mặt đồng hồ cơ & bánh răng nhỏ
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="9.5" />
          <path d="M18 13v5l3.5 2" />
          <path d="M14 5h8v3.5h-8z" />
          <path d="M14 27.5h8V31h-8z" />
          <path d="M27.5 16.5h2.5v3h-2.5" />
        </svg>
      );
    case 'bag':
      // Balo & khóa kéo
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M14 9V6.5a4 4 0 0 1 8 0V9" />
          <rect x="7" y="9" width="22" height="21" rx="6" />
          <path d="M11 19h14" strokeDasharray="2 2" />
          <rect x="11" y="19" width="14" height="7.5" rx="2.5" />
          <path d="M21 16v3.5" />
        </svg>
      );
    case 'vehicle':
      // Cờ-lê & bánh xe máy / xe đạp
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12.5" cy="22.5" r="7.5" />
          <circle cx="12.5" cy="22.5" r="2.2" />
          <path d="M12.5 15v5.3M12.5 24.7V30M5 22.5h5.3M14.7 22.5H20" opacity="0.7" />
          <path d="M28.5 7.5a4.2 4.2 0 0 0-5.4 5.4l-6.4 6.4 2.8 2.8 6.4-6.4a4.2 4.2 0 0 0 5.4-5.4l-2.4 2.4-2.8-2.8 2.4-2.4z" />
        </svg>
      );
    default:
      // Hộp đồ nghề & kim chỉ
      return (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="6" y="12" width="24" height="17" rx="3" />
          <path d="M13 12V9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" />
          <path d="M6 19h24" />
          <path d="M16 19v3h4v-3" />
        </svg>
      );
  }
}

/**
 * Trạng thái trống (Empty State) chuẩn Editorial với minh họa nét tay dụng cụ sửa chữa
 */
export function EditorialEmptyState({
  title = 'Chưa tìm thấy góc thợ phù hợp',
  description = 'Thử rút gọn từ khóa, chuyển sang Quận/Huyện lân cận hoặc đặt lại bộ lọc để xem toàn bộ danh bạ cô chú thợ Sài Gòn.',
  onReset,
  resetLabel = 'Đặt lại bộ lọc',
  secondaryAction,
  className = '',
}: {
  title?: string;
  description?: string;
  onReset?: () => void;
  resetLabel?: string;
  secondaryAction?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border border-[#1E1C1A]/16 bg-[#F5EFE6] px-6 py-12 text-center ${className}`}
    >
      <div className="mx-auto w-16 h-16 rounded-full border border-[#AD2E24]/30 bg-[#EAE1D3]/60 text-[#AD2E24] flex items-center justify-center mb-4">
        <CraftToolLineIcon groupId="other" className="w-8 h-8" />
      </div>
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#AD2E24] mb-2">
        Danh bạ góc nghề · Không có kết quả khớp
      </p>
      <h3 className="font-editorial-display text-2xl font-semibold text-[#1E1C1A] [text-wrap:balance]">
        {title}
      </h3>
      <p className="mt-2.5 text-sm text-[#5E5A54] max-w-md mx-auto leading-relaxed">
        {description}
      </p>

      {(onReset || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="min-h-[42px] px-5 py-2 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resetLabel}</span>
            </button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

/**
 * Skeleton Loading tông kem giấy kraft #EAE1D3 đồng bộ lưới Hairline
 */
export function EditorialSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#1E1C1A]/16"
      aria-busy="true"
      aria-label="Đang tải danh sách góc thợ"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="border-r border-b border-[#1E1C1A]/16 bg-[#F5EFE6] p-5 space-y-4 animate-pulse"
        >
          <div className="aspect-[4/3] w-full bg-[#EAE1D3]" />
          <div className="flex gap-2">
            <div className="h-5 w-20 rounded-full bg-[#EAE1D3]" />
            <div className="h-5 w-16 rounded-full bg-[#EAE1D3]" />
          </div>
          <div className="h-6 w-3/4 bg-[#EAE1D3]" />
          <div className="h-4 w-full bg-[#EAE1D3]/80" />
          <div className="pt-3 border-t border-[#1E1C1A]/12 flex justify-between">
            <div className="h-4 w-24 bg-[#EAE1D3]" />
            <div className="h-4 w-20 bg-[#EAE1D3]" />
          </div>
        </div>
      ))}
    </div>
  );
}
