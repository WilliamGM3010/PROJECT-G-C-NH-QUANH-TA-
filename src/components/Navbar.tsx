import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  ChevronDown,
  Compass,
  History,
  Home,
  Info,
  Lock,
  LogOut,
  Menu,
  Newspaper,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { GTQT_LOGO_SRC } from '../data/team';
import type { AdminAccount, AppTab } from '../types/artisan';
import {
  canAccessAdminDashboard,
  getRoleDisplayLabel,
  normalizeAccountRole,
} from '../utils/storage';

interface AccountMenuProps {
  currentUser: AdminAccount;
  badgeEmoji?: string | null;
  avatarSnapshotUrl?: string | null;
  isAvatarEnabled?: boolean;
  favoritesCount: number;
  contributionsCount: number;
  pendingCount?: number;
  compact?: boolean;
  onOpenAvatar?: () => void;
  onOpenBadge: () => void;
  onOpenSaved: () => void;
  onOpenContributions: () => void;
  onSuggestArtisan?: () => void;
  onOpenGuide?: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export function AccountMenuDropdown({
  currentUser,
  badgeEmoji,
  avatarSnapshotUrl,
  isAvatarEnabled = false,
  favoritesCount,
  contributionsCount,
  pendingCount = 0,
  compact = false,
  onOpenAvatar,
  onOpenBadge,
  onOpenSaved,
  onOpenContributions,
  onSuggestArtisan,
  onOpenGuide,
  onOpenAdmin,
  onLogout,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const normalizedRole = normalizeAccountRole(currentUser.role);
  const canManage = canAccessAdminDashboard(normalizedRole);
  const displayName = currentUser.displayName || currentUser.name;
  const initial = displayName.trim().charAt(0).toUpperCase() || 'U';

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] ${
          compact
            ? 'h-9 pl-1.5 pr-2.5 bg-[#FAF6EF] border-[#1E1C1A]/24 text-xs'
            : 'h-9 pl-1.5 pr-3 bg-transparent hover:bg-[#FAF6EF] border-[#1E1C1A]/26 hover:border-[#1E1C1A] text-sm'
        }`}
      >
        <span
          className={`rounded-full overflow-hidden flex items-center justify-center font-bold text-[#F5EFE6] shrink-0 ${
            compact ? 'w-6 h-6 text-[11px]' : 'w-6.5 h-6.5 text-xs'
          } ${
            isAvatarEnabled && avatarSnapshotUrl
              ? 'bg-[#E7F7F2] ring-1 ring-[#EA652B]/35'
              : canManage
                ? 'bg-[#19338A]'
                : 'bg-[#EA652B]'
          }`}
        >
          {isAvatarEnabled && avatarSnapshotUrl ? (
            <img
              src={avatarSnapshotUrl}
              alt={`Avatar của ${displayName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            initial
          )}
        </span>

        <span
          className={`font-semibold text-[#1E1C1A] truncate ${
            compact ? 'max-w-[88px]' : 'max-w-[136px]'
          }`}
        >
          {displayName}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#5A544C] shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 bg-[#FAF6EF] border border-[#1E1C1A]/20 shadow-[0_12px_32px_rgba(30,28,26,0.14)] py-2 z-[60] overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-dashed border-[#1E1C1A]/18 bg-[#F5EFE6] space-y-1">
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-[#AD2E24] shrink-0" />
              <p className="text-xs font-bold text-[#1E1C1A] truncate">
                {displayName}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono text-[#5A544C] truncate">
                @{currentUser.username}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap border ${
                  normalizedRole === 'Super Admin'
                    ? 'bg-[#EA652B]/12 text-[#AD2E24] border-[#EA652B]/35'
                    : normalizedRole === 'Cộng tác viên'
                      ? 'bg-[#19338A]/10 text-[#19338A] border-[#19338A]/25'
                      : 'bg-white border-[#1E1C1A]/18 text-[#5A544C]'
                }`}
              >
                {getRoleDisplayLabel(normalizedRole)}
              </span>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5">
            {onOpenAvatar && (
              <button
                type="button"
                role="menuitem"
                title={isAvatarEnabled ? 'Góc Thợ Avatar' : 'Sắp ra mắt'}
                onClick={() => {
                  setOpen(false);
                  onOpenAvatar();
                }}
                className={`w-full min-h-[40px] px-3 py-2 text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
                  isAvatarEnabled
                    ? 'text-[#19338A] bg-[#F5EFE6] hover:bg-[#EAE1D3]'
                    : 'text-[#5A544C] bg-[#F5EFE6]/70 hover:bg-[#EAE1D3] opacity-80'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {isAvatarEnabled ? (
                    <Sparkles className="w-4 h-4 text-[#EA652B]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#7A736A]" />
                  )}
                  <span>Góc Thợ Avatar</span>
                </span>
                <span
                  className={`font-mono text-[10px] font-bold uppercase ${
                    isAvatarEnabled ? 'text-[#EA652B]' : 'text-[#7A736A]'
                  }`}
                >
                  {isAvatarEnabled ? '2D' : 'Sắp ra mắt'}
                </span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenBadge();
              }}
              className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3]/60 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Award className="w-4 h-4 text-[#EA652B]" />
                <span>Hồ sơ &amp; Huy hiệu của tôi</span>
              </span>
              <span className="text-xs" aria-hidden="true">
                {badgeEmoji || '🏅'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenSaved();
              }}
              className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3]/60 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Bookmark className="w-4 h-4 text-[#EA652B]" />
                <span>Góc thợ đã lưu</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] border border-[#1E1C1A]/18 text-[#19338A] text-[11px] font-mono font-bold tabular-nums">
                {favoritesCount}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenContributions();
              }}
              className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3]/60 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <History className="w-4 h-4 text-[#19338A]" />
                <span>Lịch sử đóng góp</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#F5EFE6] border border-[#1E1C1A]/18 text-[#19338A] text-[11px] font-mono font-bold tabular-nums">
                {contributionsCount}
              </span>
            </button>

            {onSuggestArtisan && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSuggestArtisan();
                }}
                className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3]/60 flex items-center gap-2.5 transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-[#EA652B]" />
                <span>Đề xuất góc thợ mới</span>
              </button>
            )}

            {onOpenGuide && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenGuide();
                }}
                className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-semibold text-[#1E1C1A] hover:bg-[#EAE1D3]/60 flex items-center gap-2.5 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[#19338A]" />
                <span>Hướng dẫn sử dụng</span>
              </button>
            )}

            {canManage && (
              <>
                <div className="my-1 border-t border-dashed border-[#1E1C1A]/18" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full min-h-[40px] px-3 py-2 text-left text-xs font-bold text-[#19338A] bg-[#19338A]/8 hover:bg-[#19338A]/14 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Trang Quản trị</span>
                  </span>
                  {pendingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EA652B] text-white text-[10px] font-mono font-bold tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </>
            )}

            <div className="my-1 border-t border-dashed border-[#1E1C1A]/18" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full min-h-[38px] px-3 py-2 text-left text-xs font-semibold text-[#AD2E24] hover:bg-[#AD2E24]/8 flex items-center gap-2.5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface NavbarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  currentUser: AdminAccount | null;
  pendingCount?: number;
  favoritesCount: number;
  contributionsCount: number;
  badgeEmoji?: string | null;
  avatarSnapshotUrl?: string | null;
  claimableQuestsCount?: number;
  isAvatarEnabled?: boolean;
  onOpenAuth: () => void;
  onOpenBadge: () => void;
  onOpenSaved: () => void;
  onOpenContributions: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

const DESKTOP_NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'explore', label: 'Bản đồ thợ' },
  { id: 'avatar', label: 'Góc Avatar' },
  { id: 'news', label: 'Bản tin' },
  { id: 'community', label: 'Cộng đồng' },
  { id: 'about', label: 'Về dự án' },
  { id: 'guide', label: 'Hướng dẫn' },
];

function isNavItemActive(navId: AppTab, activeTab: AppTab): boolean {
  if (navId === activeTab) return true;
  if (navId === 'explore' && activeTab === 'artisan') return true;
  if (navId === 'community' && activeTab === 'suggest') return true;
  return false;
}

/**
 * Minimalist Magazine Header (Saigon Editorial – Contemporary Vintage):
 * - Nền Vintage Cream #F5EFE6/95 + đường kẻ hairline 1px dưới đáy
 * - Trái: Logo tròn GTQT + tiêu đề Playfair Display
 * - Giữa: Các mục text phân tách tinh tế bằng dấu `/` và gạch chân Terracotta Red #AD2E24 khi active
 * - Phải: Nút Đăng nhập dạng viên thuốc viền mảnh (rounded-full border border-[#1E1C1A]/28)
 */
export function DesktopNavbar({
  activeTab,
  onChangeTab,
  currentUser,
  pendingCount = 0,
  favoritesCount,
  contributionsCount,
  badgeEmoji,
  avatarSnapshotUrl,
  claimableQuestsCount = 0,
  isAvatarEnabled = false,
  onOpenAuth,
  onOpenBadge,
  onOpenSaved,
  onOpenContributions,
  onOpenAdmin,
  onLogout,
}: NavbarProps) {
  return (
    <header className="hidden lg:flex items-center justify-between gap-6 h-16 px-8 bg-[#F5EFE6]/95 border-b border-[#1E1C1A]/14 sticky top-0 z-40 shrink-0">
      {/* Trái: Logo chính thức & Playfair Display Wordmark */}
      <button
        type="button"
        onClick={() => onChangeTab('home')}
        className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] px-1 py-1"
      >
        <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-[#1E1C1A]/20 bg-[#F5EFE6] transition-transform duration-200 group-hover:scale-105">
          <img
            src={GTQT_LOGO_SRC}
            alt="Logo Góc Thợ Quanh Ta"
            className="w-full h-full object-cover scale-[1.07]"
          />
        </span>
        <span className="font-editorial-display text-[17px] font-bold tracking-tight text-[#1E1C1A] group-hover:text-[#AD2E24] transition-colors">
          GÓC THỢ QUANH TA
        </span>
      </button>

      {/* Giữa: 6 liên kết tách nhẹ bằng dấu `/` + gạch chân Terracotta Red #AD2E24 */}
      <nav aria-label="Điều hướng chính" className="flex items-center gap-2.5 xl:gap-3.5">
        {DESKTOP_NAV_ITEMS.map(({ id, label }, idx) => {
          const isActive = isNavItemActive(id, activeTab);
          const isLockedAvatar = id === 'avatar' && !isAvatarEnabled;
          return (
            <Fragment key={id}>
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className="text-[#1E1C1A]/25 text-xs font-mono select-none"
                >
                  /
                </span>
              )}
              <button
                type="button"
                title={isLockedAvatar ? 'Sắp ra mắt' : undefined}
                onClick={() => onChangeTab(id)}
                className={`relative py-2 px-1 text-[13.5px] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] ${
                  isActive
                    ? 'text-[#1E1C1A] font-bold'
                    : 'text-[#5A544C] hover:text-[#1E1C1A] font-medium'
                } ${isLockedAvatar ? 'opacity-75' : ''}`}
              >
                {id === 'avatar' &&
                  (isAvatarEnabled ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#EA652B]" />
                  ) : (
                    <Lock className="w-3 h-3 text-[#7A736A]" />
                  ))}
                <span>{label}</span>
                {id === 'avatar' &&
                  isAvatarEnabled &&
                  claimableQuestsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#EA652B] text-white font-mono text-[10px] leading-none font-bold">
                      {claimableQuestsCount}
                    </span>
                  )}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#AD2E24]" />
                )}
              </button>
            </Fragment>
          );
        })}
      </nav>

      {/* Phải: Nút Đăng nhập viên thuốc viền mảnh hoặc Menu tài khoản */}
      <div className="flex items-center justify-end min-w-[140px] shrink-0">
        {currentUser ? (
          <AccountMenuDropdown
            currentUser={currentUser}
            badgeEmoji={badgeEmoji}
            avatarSnapshotUrl={avatarSnapshotUrl}
            isAvatarEnabled={isAvatarEnabled}
            favoritesCount={favoritesCount}
            contributionsCount={contributionsCount}
            pendingCount={pendingCount}
            onOpenAvatar={() => onChangeTab('avatar')}
            onOpenBadge={onOpenBadge}
            onOpenSaved={onOpenSaved}
            onOpenContributions={onOpenContributions}
            onSuggestArtisan={() => onChangeTab('suggest')}
            onOpenGuide={() => onChangeTab('guide')}
            onOpenAdmin={onOpenAdmin}
            onLogout={onLogout}
          />
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="h-9 px-4 rounded-full bg-transparent hover:bg-[#1E1C1A] text-[#1E1C1A] hover:text-[#F5EFE6] border border-[#1E1C1A]/28 hover:border-[#1E1C1A] text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#19338A]"
          >
            Đăng nhập
          </button>
        )}
      </div>
    </header>
  );
}

/**
 * Header tối giản trên Mobile kèm Menu Drawer trượt ngang tiện lợi
 */
export function MobileTopHeader({
  activeTab,
  onChangeTab,
  currentUser,
  pendingCount = 0,
  favoritesCount,
  contributionsCount,
  badgeEmoji,
  avatarSnapshotUrl,
  isAvatarEnabled = false,
  onGoHome,
  onSuggestArtisan,
  onOpenAuth,
  onOpenBadge,
  onOpenSaved,
  onOpenContributions,
  onOpenAdmin,
  onLogout,
}: NavbarProps & {
  onGoHome: () => void;
  onSuggestArtisan: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [drawerOpen]);

  return (
    <>
      <header className="lg:hidden flex items-center justify-between gap-2 h-14 px-4 bg-[#F5EFE6]/95 border-b border-[#1E1C1A]/14 sticky top-0 z-40 shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] py-1"
        >
          <span className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-[#1E1C1A]/20 bg-[#F5EFE6]">
            <img
              src={GTQT_LOGO_SRC}
              alt="Logo Góc Thợ Quanh Ta"
              className="w-full h-full object-cover scale-[1.07]"
            />
          </span>
          <span className="font-editorial-display text-sm font-bold tracking-tight text-[#1E1C1A] truncate">
            GÓC THỢ QUANH TA
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {currentUser ? (
            <AccountMenuDropdown
              compact
              currentUser={currentUser}
              badgeEmoji={badgeEmoji}
              avatarSnapshotUrl={avatarSnapshotUrl}
              isAvatarEnabled={isAvatarEnabled}
              favoritesCount={favoritesCount}
              contributionsCount={contributionsCount}
              pendingCount={pendingCount}
              onOpenAvatar={() => onChangeTab('avatar')}
              onOpenBadge={onOpenBadge}
              onOpenSaved={onOpenSaved}
              onOpenContributions={onOpenContributions}
              onSuggestArtisan={onSuggestArtisan}
              onOpenGuide={() => onChangeTab('guide')}
              onOpenAdmin={onOpenAdmin}
              onLogout={onLogout}
            />
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-9 px-3.5 rounded-full bg-transparent hover:bg-[#1E1C1A] text-[#1E1C1A] hover:text-[#F5EFE6] border border-[#1E1C1A]/28 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Đăng nhập
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở menu điều hướng"
            className="w-9 h-9 rounded-full bg-transparent border border-[#1E1C1A]/24 text-[#1E1C1A] hover:border-[#1E1C1A] flex items-center justify-center transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[70] bg-[#1E1C1A]/50 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-72 max-w-[84vw] h-full bg-[#F5EFE6] border-l border-[#1E1C1A]/18 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-4 h-14 border-b border-[#1E1C1A]/14">
              <span className="font-editorial-display text-base font-bold text-[#1E1C1A]">
                Khám phá
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="w-9 h-9 text-[#5A544C] hover:bg-[#EAE1D3] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
              {DESKTOP_NAV_ITEMS.map(({ id, label }) => {
                const active = isNavItemActive(id, activeTab);
                const isLockedAvatar = id === 'avatar' && !isAvatarEnabled;
                return (
                  <button
                    key={id}
                    type="button"
                    title={isLockedAvatar ? 'Sắp ra mắt' : undefined}
                    onClick={() => {
                      setDrawerOpen(false);
                      onChangeTab(id);
                    }}
                    className={`w-full min-h-[44px] px-4 py-2.5 text-left text-sm font-semibold flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-[#19338A] text-[#F5EFE6]'
                        : 'text-[#1E1C1A] hover:bg-[#EAE1D3]/60'
                    } ${isLockedAvatar ? 'opacity-75' : ''}`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {id === 'avatar' &&
                        (isAvatarEnabled ? (
                          <Sparkles
                            className={`w-4 h-4 ${
                              active ? 'text-[#EA652B]' : 'text-[#EA652B]'
                            }`}
                          />
                        ) : (
                          <Lock
                            className={`w-3.5 h-3.5 ${
                              active ? 'text-[#F5EFE6]/80' : 'text-[#7A736A]'
                            }`}
                          />
                        ))}
                      <span>{label}</span>
                    </span>
                    {isLockedAvatar ? (
                      <span
                        className={`font-mono text-[10px] uppercase ${
                          active ? 'text-[#F5EFE6]/80' : 'text-[#7A736A]'
                        }`}
                      >
                        Sắp ra mắt
                      </span>
                    ) : active ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#EA652B]" />
                    ) : null}
                  </button>
                );
              })}

              <div className="my-3 border-t border-dashed border-[#1E1C1A]/18" />

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onSuggestArtisan();
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Đề xuất góc thợ mới</span>
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileBottomNav({
  activeTab,
  onChangeTab,
  claimableQuestsCount = 0,
  isAvatarEnabled = false,
}: Pick<
  NavbarProps,
  'activeTab' | 'onChangeTab' | 'claimableQuestsCount' | 'isAvatarEnabled'
>) {
  const tabs: { id: AppTab; label: string; Icon: typeof Compass }[] = [
    { id: 'home', label: 'Trang chủ', Icon: Home },
    { id: 'explore', label: 'Bản đồ', Icon: Compass },
    {
      id: 'avatar',
      label: 'Avatar',
      Icon: isAvatarEnabled ? Sparkles : Lock,
    },
    { id: 'news', label: 'Bản tin', Icon: Newspaper },
    { id: 'community', label: 'Cộng đồng', Icon: Users },
    { id: 'about', label: 'Dự án', Icon: Info },
  ];

  return (
    <nav
      aria-label="Điều hướng di động"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F5EFE6] border-t border-[#1E1C1A]/16 shadow-[0_-4px_16px_rgba(30,28,26,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-6 h-16">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = isNavItemActive(id, activeTab);
          const isLockedAvatar = id === 'avatar' && !isAvatarEnabled;
          return (
            <button
              key={id}
              type="button"
              title={isLockedAvatar ? 'Sắp ra mắt' : undefined}
              onClick={() => onChangeTab(id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#19338A] ${
                isActive ? 'text-[#AD2E24]' : 'text-[#5A544C]'
              } ${isLockedAvatar ? 'opacity-75' : ''}`}
            >
              {isActive && (
                <span className="absolute top-0 left-2 right-2 h-[2px] bg-[#AD2E24]" />
              )}
              <span className="relative">
                <Icon
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.3 : 1.8}
                />
                {id === 'avatar' &&
                  isAvatarEnabled &&
                  claimableQuestsCount > 0 && (
                    <span className="absolute -top-1 -right-2 px-1 min-w-[14px] h-[14px] rounded-full bg-[#EA652B] text-white font-mono text-[9px] font-bold flex items-center justify-center">
                      {claimableQuestsCount}
                    </span>
                  )}
              </span>
              <span
                className={`text-[10px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
