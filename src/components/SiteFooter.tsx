import { ArrowUpRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { GTQT_LOGO_SRC, PROJECT_CONTACT_EMAIL } from '../data/team';
import type { AdminAccount, AppTab } from '../types/artisan';
import { canAccessAdminDashboard } from '../utils/storage';

interface SiteFooterProps {
  currentUser: AdminAccount | null;
  isAvatarEnabled?: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
}

/**
 * Footer chung toàn web theo concept THE NEIGHBORHOOD CRAFT:
 * - Nền Xanh Chàm Đêm #162442 + đường chỉ may nét đứt Cam Đất #D46534/65
 * - Không giới hạn chiều cao, luôn hiển thị trọn vẹn ở đáy trang (trừ /ban-do & /quan-tri)
 */
export function SiteFooter({
  currentUser,
  isAvatarEnabled = false,
  onNavigate,
  onOpenAuth,
  onOpenAdmin,
}: SiteFooterProps) {
  const canManage = currentUser
    ? canAccessAdminDashboard(currentUser.role)
    : false;

  return (
    <footer className="w-full shrink-0 bg-[#162442] text-[#F7F2E8] border-t-2 border-dashed border-[#D46534]/65 relative z-10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-24 sm:pt-12 sm:pb-24 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          {/* Cột 1: Thương hiệu */}
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4A27E] rounded-xl"
            >
              <img
                src={GTQT_LOGO_SRC}
                alt="Logo Góc Thợ Quanh Ta"
                className="w-10 h-10 rounded-full bg-[#FAF6EE] p-0.5 object-cover shrink-0 ring-1 ring-[#F7F2E8]/25 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display text-[#FAF6EE] font-bold tracking-wide text-base group-hover:text-[#F4A27E] transition-colors">
                GÓC THỢ QUANH TA
              </span>
            </button>

            <p className="font-serif-editorial italic text-[#F4A27E] text-sm mt-2">
              &ldquo;Hỏng đâu sửa liền – Thợ giỏi gần bên.&rdquo;
            </p>

            <p className="text-xs sm:text-sm text-[#E6DFD3]/75 leading-relaxed mt-3 max-w-sm">
              Nền tảng bản đồ cộng đồng kết nối người dân Sài Gòn với những cô
              chú thợ sửa đồ lành nghề quanh nhà, lan tỏa lối sống bền vững.
            </p>
          </div>

          {/* Cột 2: Khám phá */}
          <div className="md:col-span-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#F4A27E] mb-3.5">
              KHÁM PHÁ
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#FAF6EE] transition-colors"
                >
                  Trang chủ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#FAF6EE] transition-colors"
                >
                  Bản đồ thợ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  title={isAvatarEnabled ? undefined : 'Sắp ra mắt'}
                  onClick={() => onNavigate('avatar')}
                  className={`inline-flex items-center gap-1.5 text-sm transition-colors ${
                    isAvatarEnabled
                      ? 'text-[#E6DFD3]/80 hover:text-[#FAF6EE]'
                      : 'text-[#E6DFD3]/65 hover:text-[#FAF6EE]'
                  }`}
                >
                  {!isAvatarEnabled && (
                    <Lock className="w-3.5 h-3.5 text-[#E6DFD3]/60 shrink-0" />
                  )}
                  <span>Góc Avatar</span>
                  {!isAvatarEnabled && (
                    <span className="font-mono text-[10px] text-[#E6DFD3]/55">
                      · Sắp ra mắt
                    </span>
                  )}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#FAF6EE] transition-colors"
                >
                  Bản tin
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#FAF6EE] transition-colors"
                >
                  Cộng đồng
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#FAF6EE] transition-colors"
                >
                  Về dự án
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Cộng đồng */}
          <div className="md:col-span-4">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#F4A27E] mb-3.5">
              CỘNG ĐỒNG
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('suggest')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#F4A27E] transition-colors"
                >
                  Đề xuất góc thợ mới
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-sm text-[#E6DFD3]/80 hover:text-[#F4A27E] transition-colors"
                >
                  Đăng ký góc nghề
                </button>
              </li>
              <li>
                <a
                  href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-sm text-[#E6DFD3]/80 hover:text-[#F4A27E] transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[#F4A27E] shrink-0" />
                  <span>{PROJECT_CONTACT_EMAIL}</span>
                </a>
              </li>
              <li className="pt-0.5">
                {currentUser ? (
                  canManage ? (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7D7C4] hover:text-[#F4A27E] transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Trang Quản trị</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[#E6DFD3]/70">
                      Thành viên:{' '}
                      <strong className="text-[#FAF6EE] font-semibold">
                        {currentUser.displayName || currentUser.name}
                      </strong>
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1 text-sm text-[#E6DFD3]/80 hover:text-[#F4A27E] transition-colors"
                  >
                    <span>Đăng nhập / Quản trị</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </li>
            </ul>

            <p className="mt-4 pt-3 border-t border-dashed border-[#F7F2E8]/15 text-[11px] font-mono uppercase tracking-[0.14em] text-[#E6DFD3]/70">
              THE NEIGHBORHOOD CRAFT · TP. HỒ CHÍ MINH
            </p>
          </div>
        </div>

        {/* Thanh bản quyền dưới cùng */}
        <div className="mt-9 pt-6 border-t border-[#F7F2E8]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#E6DFD3]/60 sm:pr-14">
          <p>© 2026 Góc Thợ Quanh Ta · Dự án cộng đồng Team WHO</p>
          <p>Sinh viên Phân hiệu Trường ĐH Ngoại thương tại TP.HCM (FTU2)</p>
        </div>
      </div>
    </footer>
  );
}
