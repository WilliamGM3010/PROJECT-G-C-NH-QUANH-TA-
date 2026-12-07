import { ArrowUpRight, Lock, Mail, RotateCcw, ShieldCheck } from 'lucide-react';
import { GTQT_LOGO_SRC, PROJECT_CONTACT_EMAIL } from '../data/team';
import type { AdminAccount, AppTab } from '../types/artisan';
import { canAccessAdminDashboard } from '../utils/storage';
import { VintageStamp } from './editorial/CraftDecor';

interface SiteFooterProps {
  currentUser: AdminAccount | null;
  isAvatarEnabled?: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onReplayIntro?: () => void;
}

/**
 * Footer Saigon Editorial – Contemporary Vintage:
 * - Nền Deep Indigo #132257 + đường chỉ đỏ nét đứt ở mép trên
 * - Chữ display khổ lớn GÓC THỢ QUANH TA màu Workshop Orange #EA652B
 * - Không giới hạn chiều cao, hiển thị trọn vẹn 3 cột liên kết (trừ /ban-do & /quan-tri)
 */
export function SiteFooter({
  currentUser,
  isAvatarEnabled = false,
  onNavigate,
  onOpenAuth,
  onOpenAdmin,
  onReplayIntro,
}: SiteFooterProps) {
  const canManage = currentUser
    ? canAccessAdminDashboard(currentUser.role)
    : false;

  return (
    <footer className="w-full shrink-0 bg-[#132257] text-[#F5EFE6] border-t-2 border-dashed border-[#AD2E24]/80 relative z-10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-24 sm:pt-12 sm:pb-24 lg:py-14">
        {/* Dải Display Print Spread khổ lớn */}
        <div className="pb-8 mb-9 border-b border-[#F5EFE6]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans font-semibold text-[10.5px] uppercase tracking-[0.1em] text-[#F5EFE6]/70 mb-2">
              <span className="whitespace-nowrap">SAIGON EDITORIAL</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">SMALL CORNERS,</span>
              <span className="whitespace-nowrap">TIMELESS STORIES</span>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA652B] rounded"
            >
              <span className="block font-editorial-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#EA652B] leading-[1.22] text-balance group-hover:text-[#F5EFE6] transition-colors">
                <span className="whitespace-nowrap">GÓC THỢ</span>{' '}
                <span className="whitespace-nowrap">QUANH TA</span>
              </span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <VintageStamp tone="orange" size={78} className="opacity-85" />
          </div>
        </div>

        {/* 3 cột thông tin & liên kết rõ ràng */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          {/* Cột 1: Thương hiệu */}
          <div className="md:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA652B] rounded-xl"
            >
              <img
                src={GTQT_LOGO_SRC}
                alt="Logo Góc Thợ Quanh Ta"
                className="w-10 h-10 rounded-full bg-[#F5EFE6] p-0.5 object-cover shrink-0 ring-1 ring-[#F5EFE6]/30 transition-transform duration-200 group-hover:scale-105"
              />
              <div>
                <span className="block font-editorial-display text-[#F5EFE6] font-semibold tracking-wide text-base group-hover:text-[#EA652B] transition-colors">
                  Góc Thợ Quanh Ta
                </span>
                <span className="block font-serif-editorial italic text-[#EA652B] text-xs">
                  &ldquo;Hỏng đâu sửa liền – Thợ giỏi gần bên.&rdquo;
                </span>
              </div>
            </button>

            <p className="text-xs sm:text-sm text-[#F5EFE6]/78 leading-relaxed max-w-sm">
              Ấn phẩm &amp; bản đồ cộng đồng kết nối người dân{' '}
              <span className="whitespace-nowrap">TP.HCM</span> với những cô chú
              thợ sửa đồ lành nghề ở từng góc phố, lan tỏa lối sống trân trọng đồ
              cũ và bền vững.
            </p>
          </div>

          {/* Cột 2: Khám phá */}
          <div className="md:col-span-3">
            <h3 className="text-[11px] font-sans font-semibold uppercase tracking-[0.1em] text-[#EA652B] mb-3.5">
              KHÁM PHÁ
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Trang chủ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Bản đồ thợ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  title={isAvatarEnabled ? undefined : 'Sắp ra mắt'}
                  onClick={() => onNavigate('avatar')}
                  className="inline-flex items-center gap-1.5 text-sm text-[#F5EFE6]/75 hover:text-[#EA652B] transition-colors"
                >
                  {!isAvatarEnabled && (
                    <Lock className="w-3.5 h-3.5 text-[#F5EFE6]/60 shrink-0" />
                  )}
                  <span>Góc Avatar</span>
                  {!isAvatarEnabled && (
                    <span className="font-mono text-[10px] text-[#F5EFE6]/55">
                      · Sắp ra mắt
                    </span>
                  )}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('news')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Bản tin
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Cộng đồng
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Về dự án
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Hướng dẫn sử dụng
                </button>
              </li>
            </ul>
          </div>

          {/* Cột 3: Cộng đồng & Liên hệ */}
          <div className="md:col-span-4">
            <h3 className="text-[11px] font-sans font-semibold uppercase tracking-[0.1em] text-[#EA652B] mb-3.5">
              CỘNG ĐỒNG
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('suggest')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Đề xuất góc thợ mới ↳
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Đăng ký góc nghề ↳
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                >
                  Câu hỏi thường gặp
                </button>
              </li>
              <li>
                <a
                  href={`mailto:${PROJECT_CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[#EA652B] shrink-0" />
                  <span>{PROJECT_CONTACT_EMAIL}</span>
                </a>
              </li>
              <li className="pt-0.5">
                {currentUser ? (
                  canManage ? (
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#EA652B] hover:text-[#F5EFE6] transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Trang Quản trị</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[#F5EFE6]/70">
                      Thành viên:{' '}
                      <strong className="text-[#F5EFE6] font-semibold">
                        {currentUser.displayName || currentUser.name}
                      </strong>
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1 text-sm text-[#F5EFE6]/82 hover:text-[#EA652B] transition-colors"
                  >
                    <span>Đăng nhập / Quản trị</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </li>
              {onReplayIntro && (
                <li className="hidden md:block pt-0.5">
                  <button
                    type="button"
                    onClick={onReplayIntro}
                    className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#F5EFE6]/72 hover:text-[#EA652B] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>Xem lại mở màn</span>
                  </button>
                </li>
              )}
            </ul>

            <p className="mt-4 pt-3 border-t border-dashed border-[#F5EFE6]/18 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-sans font-semibold uppercase tracking-[0.09em] text-[#F5EFE6]/68">
              <span className="whitespace-nowrap">SMALL CORNERS</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">TIMELESS STORIES</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">TP. HỒ CHÍ MINH</span>
            </p>
          </div>
        </div>

        {/* Thanh bản quyền dưới cùng */}
        <div className="mt-9 pt-6 border-t border-[#F5EFE6]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#F5EFE6]/65 sm:pr-14">
          <p>
            © 2026 <span className="whitespace-nowrap">Góc Thợ Quanh Ta</span> ·
            Dự án cộng đồng <span className="whitespace-nowrap">Team WHO</span>
          </p>
          <p>
            Sinh viên Phân hiệu Trường ĐH Ngoại thương tại{' '}
            <span className="whitespace-nowrap">TP.HCM</span> (
            <span className="whitespace-nowrap">FTU2</span>)
          </p>
        </div>
      </div>
    </footer>
  );
}
