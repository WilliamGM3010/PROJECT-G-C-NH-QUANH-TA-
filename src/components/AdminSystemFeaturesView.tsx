import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Database,
  Globe,
  Home,
  Layers,
  Lock,
  Map as MapIcon,
  MapPin,
  Music2,
  Newspaper,
  Search,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ARCHITECTURE_PILLARS,
  FEATURE_CATEGORY_OPTIONS,
  FEATURE_GROUP_META,
  SYSTEM_FEATURES,
  formatSystemFeaturesPlainText,
  type FeatureCategoryId,
  type FeatureGroupId,
  type FeatureIconKey,
  type SystemFeatureItem,
} from '../data/systemFeatures';
import type { BgMusicSettings } from '../services/siteSettingsService';
import type { AppTab } from '../types/artisan';
import { normalizeVietnamese } from '../utils/geo';

interface AdminSystemFeaturesViewProps {
  totalArtisansCount: number;
  publishedArticlesCount: number;
  isAvatarEnabled: boolean;
  bgMusicSettings: BgMusicSettings;
  isSuperAdmin: boolean;
  isSupabaseMode: boolean;
  onNavigateAppTab: (tab: AppTab) => void;
  onOpenSampleArtisan: () => void;
  onOpenAdminOverview: () => void;
  onJumpToFeatureFlags: () => void;
  onNotify?: (message: string) => void;
}

const FEATURE_ICON_MAP: Record<FeatureIconKey, typeof Home> = {
  home: Home,
  search: Search,
  'ward-grid': MapPin,
  map: MapIcon,
  'artisan-profile': UserCheck,
  news: Newspaper,
  community: Users,
  about: Globe,
  avatar: Sparkles,
  music: Music2,
  admin: ShieldCheck,
  'feature-flags': SlidersHorizontal,
  infrastructure: Server,
};

const GROUP_ORDER: readonly FeatureGroupId[] = [
  'map-search',
  'content-community',
  'interactive-media',
  'admin-infra',
];

export function AdminSystemFeaturesView({
  totalArtisansCount,
  publishedArticlesCount,
  isAvatarEnabled,
  bgMusicSettings,
  isSuperAdmin,
  isSupabaseMode,
  onNavigateAppTab,
  onOpenSampleArtisan,
  onOpenAdminOverview,
  onJumpToFeatureFlags,
  onNotify,
}: AdminSystemFeaturesViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<FeatureCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const hasPlaylistId = Boolean(bgMusicSettings.playlistId?.trim());

  const categoryCounts = useMemo(() => {
    const map: Record<FeatureCategoryId, number> = {
      all: SYSTEM_FEATURES.length,
      'map-search': 0,
      'content-community': 0,
      'interactive-media': 0,
      'admin-infra': 0,
    };
    for (const item of SYSTEM_FEATURES) {
      map[item.category] += 1;
    }
    return map;
  }, []);

  const filteredFeatures = useMemo(() => {
    const normalizedQuery = normalizeVietnamese(searchQuery).trim();
    return SYSTEM_FEATURES.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = normalizeVietnamese(
        [
          item.title,
          item.description,
          item.routeTag,
          item.categoryTitle,
          ...item.highlights,
          ...item.techTags,
        ].join(' ')
      );
      return haystack.includes(normalizedQuery);
    });
  }, [selectedCategory, searchQuery]);

  const groupedFeatures = useMemo(() => {
    return GROUP_ORDER.map((groupId) => ({
      groupId,
      meta: FEATURE_GROUP_META[groupId],
      items: filteredFeatures.filter((item) => item.category === groupId),
    })).filter((group) => group.items.length > 0);
  }, [filteredFeatures]);

  const handleCopySummary = async () => {
    const text = formatSystemFeaturesPlainText({
      totalArtisans: totalArtisansCount,
      publishedArticles: publishedArticlesCount,
      isAvatarEnabled,
      bgMusicSettings,
    });

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      onNotify?.('Đã sao chép danh sách 13 tính năng hệ thống vào bộ nhớ tạm.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Không thể sao chép tự động trên trình duyệt này.');
    }
  };

  const renderStatusBadge = (item: SystemFeatureItem) => {
    if (item.dynamicStatus === 'avatar') {
      return isAvatarEnabled ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4F6B54]/14 text-[#344E39] border border-[#4F6B54]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4F6B54]" />
          <span>Đang mở công khai</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#D46534]/14 text-[#9E3E20] border border-[#D46534]/30">
          <Lock className="w-3 h-3" />
          <span>Đang khóa · Sắp ra mắt</span>
        </span>
      );
    }

    if (item.dynamicStatus === 'music') {
      if (bgMusicSettings.enabled) {
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4F6B54]/14 text-[#344E39] border border-[#4F6B54]/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4F6B54]" />
            <span>
              {hasPlaylistId ? 'Đang bật' : 'Đang bật · Chưa có Playlist'}
            </span>
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#615D57]/12 text-[#5C564E] border border-[#615D57]/25">
          <span className="w-1.5 h-1.5 rounded-full bg-[#8A8177]" />
          <span>Đang tắt</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#4F6B54]/14 text-[#344E39] border border-[#4F6B54]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#4F6B54]" />
        <span>Đang hoạt động</span>
      </span>
    );
  };

  const renderCardAction = (item: SystemFeatureItem) => {
    const action = item.action;

    if (action.type === 'admin-feature-flags') {
      if (!isSuperAdmin) {
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A7267]">
            <Lock className="w-3 h-3" />
            <span>Super Admin điều khiển</span>
          </span>
        );
      }
      return (
        <button
          type="button"
          onClick={onJumpToFeatureFlags}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#D46534] hover:text-[#9E3E20] transition-colors shrink-0"
        >
          <span>{action.label}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      );
    }

    if (action.type === 'music-control') {
      if (isSuperAdmin) {
        return (
          <button
            type="button"
            onClick={onJumpToFeatureFlags}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3B82] hover:text-[#D46534] transition-colors shrink-0"
          >
            <span>Cấu hình nhạc</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        );
      }
      return (
        <button
          type="button"
          onClick={() => onNavigateAppTab('home')}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3B82] hover:text-[#D46534] transition-colors shrink-0"
        >
          <span>Mở trang</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      );
    }

    if (action.type === 'admin-overview') {
      return (
        <button
          type="button"
          onClick={onOpenAdminOverview}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3B82] hover:text-[#D46534] transition-colors shrink-0"
        >
          <span>{action.label}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      );
    }

    if (action.type === 'navigate-artisan-sample') {
      return (
        <button
          type="button"
          onClick={onOpenSampleArtisan}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3B82] hover:text-[#D46534] transition-colors shrink-0"
        >
          <span>{action.label}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onNavigateAppTab(action.tab)}
        className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3B82] hover:text-[#D46534] transition-colors shrink-0"
      >
        <span>{action.label}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 1. KHỐI ĐẦU TRANG GIỚI THIỆU & CHỈ SỐ LIVE */}
      <section
        aria-label="Tổng quan hệ thống Góc Thợ Quanh Ta"
        className="rounded-3xl bg-gradient-to-br from-[#162442] via-[#1B3B82] to-[#13203B] text-[#F7F2E8] p-6 md:p-8 border border-[#1B3B82]/30 shadow-[0_14px_34px_rgba(22,36,66,0.16)]"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="max-w-3xl space-y-2.5">
            <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#F4A27E]">
              SYSTEM CAPABILITIES · GÓC THỢ QUANH TA
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAF6EE] leading-tight">
              Toàn cảnh tính năng &amp; kiến trúc hệ thống
            </h1>
            <p className="font-serif-editorial italic text-sm sm:text-[15px] text-[#E6DFD3]/85 leading-relaxed">
              &ldquo;Bản đồ số hóa các góc nghề thủ công Sài Gòn — tổng hợp đầy
              đủ các phân hệ đang vận hành cho đội ngũ quản trị và cộng tác
              viên.&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
                copied
                  ? 'bg-[#4F6B54] border-[#6F8E75] text-[#FAF6EE]'
                  : 'bg-[#F7F2E8]/10 hover:bg-[#F7F2E8]/18 border-[#F7F2E8]/22 text-[#FAF6EE]'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép danh sách tính năng</span>
                </>
              )}
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={onJumpToFeatureFlags}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#D46534] hover:bg-[#BC5326] text-[#FAF6EE] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Chỉnh Feature Flags</span>
              </button>
            )}
          </div>
        </div>

        {/* Thanh 4 ô trạng thái trực tiếp (Live Status Strip) */}
        <div className="mt-6 pt-5 border-t border-dashed border-[#F7F2E8]/18 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Ô 1: Góc thợ trên bản đồ */}
          <div className="rounded-2xl bg-[#F7F2E8]/8 border border-[#F7F2E8]/14 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E6DFD3]/75">
                Góc thợ trên bản đồ
              </span>
              <MapPin className="w-4 h-4 text-[#F4A27E] shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-extrabold text-[#FAF6EE] tabular-nums">
                {totalArtisansCount}
              </span>
              <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[#F7F2E8]/12 text-[#E6DFD3]">
                168 Phường/Xã/Đặc khu
              </span>
            </div>
          </div>

          {/* Ô 2: Bản tin cộng đồng */}
          <div className="rounded-2xl bg-[#F7F2E8]/8 border border-[#F7F2E8]/14 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E6DFD3]/75">
                Bản tin cộng đồng
              </span>
              <Newspaper className="w-4 h-4 text-[#F4A27E] shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-extrabold text-[#FAF6EE] tabular-nums">
                {publishedArticlesCount}
              </span>
              <span className="text-xs text-[#E6DFD3]/80">
                bài viết đã xuất bản
              </span>
            </div>
          </div>

          {/* Ô 3: Góc Thợ Avatar (/avatar) */}
          <div className="rounded-2xl bg-[#F7F2E8]/8 border border-[#F7F2E8]/14 p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E6DFD3]/75">
                Góc Thợ Avatar (/avatar)
              </span>
              <Sparkles className="w-4 h-4 text-[#F4A27E] shrink-0" />
            </div>
            <div className="flex items-center justify-between gap-2">
              {isAvatarEnabled ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#4F6B54]/35 text-[#D8EFE0] border border-[#74A07C]/45">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8CE0A0]" />
                  <span>Đang mở công khai</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D46534]/30 text-[#FCDCCB] border border-[#F4A27E]/45">
                  <Lock className="w-3 h-3" />
                  <span>Đang khóa · Sắp ra mắt</span>
                </span>
              )}
            </div>
          </div>

          {/* Ô 4: Nhạc nền YouTube */}
          <div className="rounded-2xl bg-[#F7F2E8]/8 border border-[#F7F2E8]/14 p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#E6DFD3]/75">
                Nhạc nền YouTube
              </span>
              <Music2 className="w-4 h-4 text-[#F4A27E] shrink-0" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {bgMusicSettings.enabled ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#4F6B54]/35 text-[#D8EFE0] border border-[#74A07C]/45">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8CE0A0]" />
                  <span>Đang bật</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F7F2E8]/12 text-[#E6DFD3]/80 border border-[#F7F2E8]/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E6DFD3]/50" />
                  <span>Đang tắt</span>
                </span>
              )}
              <span className="font-mono text-[10.5px] text-[#E6DFD3]/75">
                {hasPlaylistId ? 'Đã gắn Playlist ID' : 'Chưa gắn Playlist ID'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THANH LỌC NHÓM & TÌM KIẾM NHANH TÍNH NĂNG */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 my-6">
        <div
          role="tablist"
          aria-label="Lọc nhóm tính năng hệ thống"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
        >
          {FEATURE_CATEGORY_OPTIONS.map((option) => {
            const active = selectedCategory === option.id;
            const count = categoryCounts[option.id];
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(option.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#1B3B82] text-[#F7F2E8] shadow-xs'
                    : 'bg-[#FAF6EE] border border-[#E5DAC8] text-[#5C564E] hover:border-[#1B3B82]/45 hover:text-[#162442]'
                }`}
              >
                <span>
                  {option.id === 'all' ? option.label : option.shortLabel}
                </span>
                {option.id !== 'all' && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                      active
                        ? 'bg-[#F7F2E8]/20 text-[#FAF6EE]'
                        : 'bg-[#EFE7D8] text-[#615D57]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Ô tìm kiếm nhỏ không dấu */}
        <div className="relative sm:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#8A8177] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tính năng, mô tả, URL..."
            aria-label="Tìm kiếm tính năng hệ thống"
            className="w-full h-10 pl-9 pr-9 rounded-full bg-[#FAF6EE] border border-[#E5DAC8] focus:border-[#1B3B82] focus:outline-none text-xs sm:text-sm text-[#25292E] placeholder:text-[#8A8177] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-[#EFE7D8] text-[#615D57] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3. LƯỚI DANH MỤC ĐẦY ĐỦ 13 TÍNH NĂNG (CHIA 4 NHÓM RÕ RÀNG) */}
      {groupedFeatures.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF6EE] border border-dashed border-[#D8CBB8] p-10 text-center space-y-3">
          <p className="font-display text-base font-bold text-[#25292E]">
            Không tìm thấy tính năng phù hợp với &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-xs text-[#615D57]">
            Hãy thử từ khóa khác như &ldquo;ban do&rdquo;, &ldquo;avatar&rdquo;,
            &ldquo;youtube&rdquo; hoặc &ldquo;supabase&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-full bg-[#1B3B82] text-[#F7F2E8] text-xs font-semibold hover:bg-[#142D66] transition-colors"
          >
            Xem lại cả 13 tính năng
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedFeatures.map(({ groupId, meta, items }) => (
            <section key={groupId} className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 pb-2 border-b border-dashed border-[#DFD3C2]">
                <div>
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#D46534]">
                    {meta.code}
                  </span>
                  <h2 className="font-display text-lg font-extrabold text-[#162442] leading-snug">
                    {meta.title}
                  </h2>
                </div>
                <p className="text-xs text-[#615D57] max-w-md sm:text-right">
                  {meta.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => {
                  const IconComponent = FEATURE_ICON_MAP[item.icon];
                  return (
                    <article
                      key={item.id}
                      className="bg-[#FAF6EE] border border-[#E5DAC8] rounded-2xl p-5 hover:border-[#1B3B82]/40 hover:shadow-[0_10px_24px_rgba(22,36,66,0.06)] transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        {/* Hàng đầu: Icon tròn + Badge trạng thái + Tag đường dẫn */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-full bg-[#EFE7D8] border border-[#DFD3C2] text-[#1B3B82] flex items-center justify-center shrink-0">
                              <IconComponent className="w-4 h-4" />
                            </span>
                            {renderStatusBadge(item)}
                          </div>

                          <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#EFE7D8] text-[#162442] border border-[#E2D6C5]">
                            {item.routeTag}
                          </span>
                        </div>

                        {/* Tiêu đề & mô tả ngắn */}
                        <div className="space-y-1.5">
                          <h3 className="font-display font-bold text-base text-[#25292E] leading-snug">
                            <span className="font-mono text-xs text-[#D46534] mr-1.5">
                              {String(item.order).padStart(2, '0')}.
                            </span>
                            {item.title}
                          </h3>
                          <p className="text-xs sm:text-[13px] text-[#5C564E] leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        {/* 2-3 gạch đầu dòng điểm nổi bật kỹ thuật */}
                        <ul className="space-y-1.5 pt-1">
                          {item.highlights.map((bullet) => (
                            <li
                              key={bullet}
                              className="flex items-start gap-2 text-xs text-[#433E38] leading-relaxed"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[#D46534] mt-1.5 shrink-0" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Chân thẻ: Nhãn công nghệ trái + Nút Mở trang phải */}
                      <div className="mt-4 pt-3 border-t border-dashed border-[#E2D6C5] flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          {item.techTags.map((tag) => (
                            <span
                              key={tag}
                              className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-[#F7F2E8] border border-[#E5DAC8] text-[#615D57] whitespace-nowrap"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        {renderCardAction(item)}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 4. KHỐI TÓM TẮT KIẾN TRÚC KỸ THUẬT GỌN Ở CUỐI TRANG */}
      <section
        aria-label="Tóm tắt kiến trúc kỹ thuật"
        className="bg-[#EFE7D8]/70 border border-dashed border-[#D8CBB8] rounded-2xl p-5 mt-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#FAF6EE] border border-[#DFD3C2] text-[#1B3B82] flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[#162442]">
                Tóm tắt 4 trụ cột hạ tầng kỹ thuật
              </h2>
              <p className="text-[11px] text-[#615D57]">
                Tra cứu nhanh công nghệ đang vận hành toàn website Góc Thợ Quanh
                Ta
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#DFD3C2] text-[#4F6B54] font-semibold">
            <Database className="w-3.5 h-3.5" />
            <span>
              {isSupabaseMode
                ? 'Supabase PostgreSQL · Online'
                : 'Chế độ dữ liệu cục bộ'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ARCHITECTURE_PILLARS.map((pillar, idx) => (
            <div
              key={pillar.label}
              className="rounded-xl bg-[#FAF6EE] border border-[#E5DAC8] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#D46534] font-bold">
                  0{idx + 1} · {pillar.label}
                </span>
                <Layers className="w-3.5 h-3.5 text-[#1B3B82]/70 shrink-0" />
              </div>
              <p className="font-display text-xs sm:text-[13px] font-bold text-[#162442]">
                {pillar.stack}
              </p>
              <p className="text-[11.5px] text-[#615D57] leading-relaxed">
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
