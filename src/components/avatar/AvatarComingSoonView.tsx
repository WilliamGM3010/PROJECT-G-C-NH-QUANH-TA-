import { ArrowRight, Compass, Eye, Home, Lock, Sparkles } from 'lucide-react';
import type { AppTab } from '../../types/artisan';

interface AvatarComingSoonViewProps {
  canPreviewAdmin?: boolean;
  onNavigate: (tab: AppTab) => void;
  onEnableAdminPreview?: () => void;
}

/**
 * Màn hình "Tính năng sắp ra mắt" khi Góc Thợ Avatar đang ở trạng thái khóa (isAvatarEnabled === false).
 * Đồng bộ 100% bảng màu và tinh thần THE NEIGHBORHOOD CRAFT.
 */
export function AvatarComingSoonView({
  canPreviewAdmin = false,
  onNavigate,
  onEnableAdminPreview,
}: AvatarComingSoonViewProps) {
  return (
    <section className="min-h-[calc(100dvh-14rem)] bg-[#F7F2E8] flex items-center justify-center px-5 py-12 sm:py-16">
      <div className="w-full max-w-2xl">
        <div className="relative rounded-[28px] bg-[#FBF8F1] border border-dashed border-[#DFD3C2] shadow-[0_14px_40px_rgba(37,41,46,0.06)] px-6 py-10 sm:px-12 sm:py-14 text-center overflow-hidden">
          {/* Góc nhấn tinh tế như đường chỉ khâu thủ công */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-[22px] border border-[#E8DFD1]/70"
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* Huy hiệu tròn tông kem - cam gạch kết hợp ổ khóa & lấp lánh */}
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#FDF1E4] to-[#F6DFC9] border border-[#D46534]/30 shadow-[0_8px_20px_rgba(212,101,52,0.14)] flex items-center justify-center">
              <Lock className="w-8 h-8 text-[#D46534]" strokeWidth={2} />
              <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[#F7F2E8] border border-[#D46534]/35 flex items-center justify-center shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#1B3B82]" />
              </span>
            </div>

            {/* Nhãn nhỏ phía trên */}
            <p className="mt-6 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#D46534]">
              GÓC THỢ AVATAR · SẮP RA MẮT
            </p>

            {/* Tiêu đề chính */}
            <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#25292E]">
              Tính năng sắp ra mắt!
            </h1>

            {/* Đoạn giới thiệu gợi tò mò */}
            <p className="mt-4 max-w-lg font-serif-editorial text-[15px] sm:text-base leading-relaxed text-[#524E48]">
              Tụi mình đang hoàn thiện xưởng tạo nhân vật Chibi mang đậm chất
              hẻm phố và góc nghề Sài Gòn. Sắp tới bạn sẽ có thể tùy chỉnh nhân
              vật riêng, tích điểm GP mỗi khi sửa đồ và mở khóa nhiều trang
              phục thủ công độc đáo.
            </p>

            {/* 2 nút hành động chính / phụ */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-2xl bg-[#1B3B82] hover:bg-[#152F68] text-[#F7F2E8] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1B3B82]"
              >
                <Compass className="w-4 h-4" />
                <span>Khám phá Bản đồ thợ</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-2xl bg-white hover:bg-[#F7F2E8] text-[#25292E] border border-[#DFD3C2] hover:border-[#1B3B82]/45 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1B3B82]"
              >
                <Home className="w-4 h-4 text-[#615D57]" />
                <span>Về Trang chủ</span>
              </button>
            </div>
          </div>
        </div>

        {/* Nút Xem trước kín đáo dành riêng cho Super Admin & Cộng tác viên */}
        {canPreviewAdmin && onEnableAdminPreview && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={onEnableAdminPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#615D57] hover:text-[#1B3B82] hover:bg-white/75 border border-transparent hover:border-dashed hover:border-[#DFD3C2] transition-all"
            >
              <Eye className="w-3.5 h-3.5 text-[#D46534]" />
              <span>Chế độ Quản trị: Xem trước giao diện Avatar</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
