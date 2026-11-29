import { ArrowUpRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import {
  FTU_LOGO_SRC,
  GTQT_LOGO_SRC,
  PROJECT_CONTACT_EMAIL,
} from '../data/team';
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
 * - Nền Xanh Chàm Đêm #162442 + đường chỉ may nét đứt Cam Đất #D46534/60
 * - Co-branding Logo tròn GTQT | Logo tròn FTU trên nền sáng #FAF6EE
 * - Tự động ẩn trên Bản đồ (/ban-do) và Khu Quản Trị (/quan-tri)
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
    <footer className="bg-[#162442] border-t-2 border-dashed border-[#D46534]/60 text-[#F7F2E8] pb-24 lg:pb-12 overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10">
          {/* Cột 1: Co-branding GTQT & Team WHO - FTU */}
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="inline-flex items-center gap-2.5 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4A27E] rounded-xl"
              >
                <span className="w-10 h-10 rounded-full bg-[#FAF6EE] p-1 shrink-0 ring-1 ring-[#F7F2E8]/25 shadow-xs transition-transform duration-200 group-hover:scale-105 flex items-center justify-center">
                  <img
                    src={GTQT_LOGO_SRC}
                    alt="Logo Góc Thợ Quanh Ta"
                    className="w-full h-full rounded-full object-cover"
                  />
                </span>
                <span className="font-display text-[15px] font-extrabold tracking-tight text-[#F7F2E8] group-hover:text-[#F4A27E] transition-colors">
                  GÓC THỢ QUANH TA
                </span>
              </button>

              <span
                aria-hidden="true"
                className="h-6 w-px bg-[#F7F2E8]/20 shrink-0"
              />

              <span className="w-10 h-10 rounded-full bg-[#FAF6EE] p-1 ring-1 ring-[#F7F2E8]/25 shadow-xs shrink-0 flex items-center justify-center">
                <img
                  src={FTU_LOGO_SRC}
                  alt="Logo Trường Đại học Ngoại thương"
                  className="w-full h-full rounded-full object-cover"
                />
              </span>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-[#E6DFD3]/75 max-w-sm">
              Nền tảng cộng đồng phi lợi nhuận giúp sinh viên và người dân
              TP.HCM tìm nhanh cô chú thợ sửa chữa lành nghề gần nhà, lan tỏa
              lối sống xanh bền vững.
            </p>

            <div className="pt-0.5 leading-snug">
              <p className="text-[11px] font-bold tracking-[0.08em] text-[#F4A27E] uppercase">
                Team WHO · Lớp Học phần KDO441
              </p>
              <p className="text-[11px] text-[#E6DFD3]/75 mt-0.5">
                Phân hiệu Trường ĐH Ngoại thương tại TP.HCM
              </p>
            </div>
          </div>

          {/* Cột 2: Khám phá nhanh (6 trang chính) */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7F2E8]">
              Khám phá
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#E6DFD3]/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#F4A27E] transition-colors"
                >
                  Trang chủ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-[#F4A27E] transition-colors"
                >
                  Bản đồ thợ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  title={isAvatarEnabled ? undefined : 'Sắp ra mắt'}
                  onClick={() => onNavigate('avatar')}
                  className={`inline-flex items-center gap-1.5 hover:text-[#F4A27E] transition-colors ${
                    isAvatarEnabled
                      ? 'font-semibold text-[#F7D7C4]'
                      : 'text-[#E6DFD3]/65'
                  }`}
                >
                  {!isAvatarEnabled && (
                    <Lock className="w-3 h-3 text-[#E6DFD3]/55 shrink-0" />
                  )}
                  <span>Góc Thợ Avatar</span>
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
                  className="hover:text-[#F4A27E] transition-colors"
                >
                  Bản tin cộng đồng
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="hover:text-[#F4A27E] transition-colors"
                >
                  Cộng đồng &amp; Đóng góp
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#F4A27E] transition-colors"
                >
                  Về dự án &amp; Team WHO
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Liên hệ & Đồng hành */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#F7F2E8]">
              Đồng hành &amp; Liên hệ
            </h3>
            <div className="space-y-2.5 text-xs sm:text-[13px]">
              <a
                href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 text-[#F7F2E8] hover:text-[#F4A27E] font-medium transition-colors break-all"
              >
                <Mail className="w-3.5 h-3.5 text-[#F4A27E] shrink-0" />
                <span>{PROJECT_CONTACT_EMAIL}</span>
              </a>

              <p className="text-xs text-[#E6DFD3]/75 leading-relaxed">
                Số 15 Đường D5, Phường 25, Quận Bình Thạnh, TP. Hồ Chí Minh
                (FTU Cơ sở II).
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
                {currentUser ? (
                  canManage ? (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#F7D7C4] hover:text-[#F4A27E] transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Trang Quản trị</span>
                    </button>
                  ) : (
                    <span className="text-[#E6DFD3]/75">
                      Đang đăng nhập:{' '}
                      <strong className="text-[#F7F2E8] font-semibold">
                        {currentUser.displayName || currentUser.name}
                      </strong>
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1 font-semibold text-[#F7D7C4] hover:text-[#F4A27E] transition-colors"
                  >
                    <span>Đăng nhập thành viên</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Dòng bản quyền & nguyên tắc cộng đồng */}
        <div className="mt-10 pt-5 border-t border-dashed border-[#F7F2E8]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11.5px] text-[#E6DFD3]/65">
          <p>
            © 2026 Góc Thợ Quanh Ta · Dự án cộng đồng bởi Team WHO (KDO441 — FTU
            HCMC).
          </p>
          <p className="text-[#E6DFD3]/75">
            Phi lợi nhuận · Tôn trọng người thợ · Sống xanh bền vững
          </p>
        </div>
      </div>
    </footer>
  );
}
