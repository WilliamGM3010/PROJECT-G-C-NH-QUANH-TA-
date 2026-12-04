import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Newspaper,
  RefreshCw,
  Search,
  WifiOff,
} from 'lucide-react';
import { DEFAULT_ARTICLE_CATEGORIES } from '../data/articles';
import type { Article, Artisan } from '../types/artisan';
import {
  formatVietnamesePhone,
  resolveArticleRelatedArtisan,
} from '../utils/artisanHelpers';
import {
  getRichTextStats,
  RichTextRenderer,
  sanitizeExternalUrl,
  sanitizeImageSrc,
} from '../utils/richText';
import { matchArticleByRouteKey } from '../utils/routing';
import { ArtisanIllustration } from './ArtisanIllustration';
import { EditorialEmptyState, VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealImage, RevealUp } from './editorial/MotionPrimitives';

function ArticleCoverImage({
  src,
  alt,
  className = '',
  compact = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageSrc(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`w-full h-full bg-[#EAE1D3] flex flex-col items-center justify-center gap-2 text-[#19338A]/70 px-4 text-center ${className}`}
      >
        <Newspaper
          className={compact ? 'w-6 h-6 opacity-70' : 'w-10 h-10 opacity-65'}
          strokeWidth={1.5}
        />
        {!compact && (
          <span className="text-xs font-medium text-[#5A544C] max-w-[220px] line-clamp-2">
            {alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover editorial-film-photo ${className}`}
    />
  );
}

interface ArticleDetailViewProps {
  article: Article;
  relatedArtisan?: Artisan | null;
  onBack?: () => void;
  onOpenArtisanOnMap?: (artisanId: string) => void;
  onOpenArtisanProfile?: (artisanId: string) => void;
  isPreview?: boolean;
}

export function ArticleDetailView({
  article,
  relatedArtisan,
  onBack,
  onOpenArtisanOnMap,
  onOpenArtisanProfile,
  isPreview = false,
}: ArticleDetailViewProps) {
  const stats = useMemo(
    () => getRichTextStats(article.content),
    [article.content]
  );
  const safeExternalUrl = sanitizeExternalUrl(article.externalUrl);
  const displaySource =
    article.sourceType === 'external_link'
      ? article.sourceName || 'Nguồn báo chí'
      : article.authorName || 'Ban biên tập Góc Thợ';

  return (
    <article className="max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-24 lg:pb-16">
      {onBack && !isPreview && (
        <button
          type="button"
          onClick={onBack}
          className="mb-7 min-h-[40px] inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#5A544C] hover:text-[#AD2E24] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Bản tin</span>
        </button>
      )}

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#5A544C]">
          <span className="px-2.5 py-0.5 rounded-full border border-[#AD2E24]/40 font-sans text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#AD2E24]">
            {article.category}
          </span>
          <span aria-hidden="true">·</span>
          <time className="font-sans text-[11px] font-medium tabular-nums">
            {article.publishedAt}
          </time>
          <span aria-hidden="true">·</span>
          <span>
            {article.sourceType === 'external_link' ? 'Nguồn: ' : 'Tác giả: '}
            <strong className="font-semibold text-[#1E1C1A]">
              {displaySource}
            </strong>
          </span>
          {stats.words > 20 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-sans text-[11px] font-medium tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#19338A]" />
                {stats.readMinutes} phút đọc
              </span>
            </>
          )}
        </div>

        <h1 className="font-editorial-display text-3xl sm:text-[42px] font-bold text-[#1E1C1A] tracking-tight leading-[1.24] text-balance">
          {article.title || 'Bài viết chưa có tiêu đề'}
        </h1>

        {article.subtitle && (
          <p className="font-serif-editorial italic text-base sm:text-[19px] text-[#5A544C] leading-relaxed">
            {article.subtitle}
          </p>
        )}

        <RedThreadDivider className="pt-2" />
      </header>

      {article.imageUrl && (
        <figure className="my-8 space-y-2.5">
          <div className="aspect-[16/9] w-full overflow-hidden border border-[#1E1C1A]/16 bg-[#EAE1D3]">
            <ArticleCoverImage src={article.imageUrl} alt={article.title} />
          </div>
          {article.imageCaption && (
            <figcaption className="font-serif-editorial text-xs sm:text-[13px] text-[#5A544C] italic text-center px-3 leading-relaxed">
              {article.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      <div className="max-w-[68ch] mx-auto">
        {article.content.trim() ? (
          <RichTextRenderer html={article.content} />
        ) : article.subtitle ? (
          <p className="my-4 font-serif-editorial text-base sm:text-[17px] leading-[1.85] text-[#1E1C1A]/90">
            {article.subtitle}
          </p>
        ) : null}

        {article.sourceType === 'external_link' && safeExternalUrl && (
          <div className="mt-9 border border-[#1E1C1A]/18 bg-[#FAF6EF] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#5A544C]">
                Bài viết tổng hợp từ báo chí
              </p>
              <p className="font-editorial-display text-lg font-bold text-[#1E1C1A] truncate">
                {article.sourceName || 'Trang báo gốc'}
              </p>
              <p className="text-xs text-[#5A544C] leading-relaxed">
                Nhấn nút bên cạnh để đọc toàn văn bài viết trên trang xuất bản
                gốc.
              </p>
            </div>
            <a
              href={safeExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                Đọc bài gốc tại {article.sourceName || 'trang nguồn'}
              </span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        )}

        {relatedArtisan && (
          <section
            aria-label="Góc thợ trong bài viết"
            className="mt-10 pt-8 border-t border-dashed border-[#1E1C1A]/20"
          >
            <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] mb-3.5">
              Góc thợ trong bài viết
            </p>
            <div className="border border-[#1E1C1A]/20 bg-[#EAE1D3]/60 p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 overflow-hidden border border-[#1E1C1A]/18 bg-[#F5EFE6] shrink-0">
                <ArtisanIllustration
                  variant={relatedArtisan.illustrationVariant}
                  customImageUrl={
                    relatedArtisan.hidePortrait
                      ? undefined
                      : relatedArtisan.customImageUrl
                  }
                  alt={relatedArtisan.name}
                  className={
                    relatedArtisan.customImageUrl && !relatedArtisan.hidePortrait
                      ? 'editorial-film-photo'
                      : ''
                  }
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {relatedArtisan.categories.slice(0, 2).map((cat) => (
                    <span
                      key={cat}
                      className="px-2.5 py-0.5 rounded-full border border-[#19338A]/30 bg-[#F5EFE6] font-sans text-[10px] font-semibold text-[#19338A]"
                    >
                      {cat}
                    </span>
                  ))}
                  <span className="font-sans text-[11px] font-semibold text-[#5A544C]">
                    {relatedArtisan.legacyDistrict
                      ? `${relatedArtisan.district} (${relatedArtisan.legacyDistrict})`
                      : relatedArtisan.district}
                  </span>
                </div>

                <h2 className="font-editorial-display text-xl font-bold text-[#1E1C1A] leading-snug">
                  {relatedArtisan.name}
                </h2>

                <p className="text-xs sm:text-[13px] text-[#5A544C] leading-relaxed line-clamp-2">
                  {relatedArtisan.addressLandmark} ·{' '}
                  <span className="tabular-nums">{relatedArtisan.hours}</span>
                </p>

                {formatVietnamesePhone(relatedArtisan.phone) && (
                  <p className="font-sans text-xs font-bold text-[#AD2E24] tabular-nums">
                    SĐT: {formatVietnamesePhone(relatedArtisan.phone)}
                  </p>
                )}
              </div>

              <div className="w-full sm:w-auto flex flex-col gap-2 shrink-0">
                {onOpenArtisanProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenArtisanProfile(relatedArtisan.id)}
                    className="min-h-[42px] px-4 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>Xem hồ sơ cô chú ↳</span>
                  </button>
                )}
                {onOpenArtisanOnMap && (
                  <button
                    type="button"
                    onClick={() => onOpenArtisanOnMap(relatedArtisan.id)}
                    className="min-h-[42px] px-4 py-2 rounded-full border border-[#19338A] bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Xem vị trí trên bản đồ</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}

interface NewsViewProps {
  articles: Article[];
  artisans: Artisan[];
  selectedArticleKey?: string | null;
  onSelectArticle?: (articleId: string | null) => void;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onOpenArtisanOnMap: (artisanId: string) => void;
  onOpenArtisanProfile?: (artisanId: string) => void;
}

export function NewsView({
  articles,
  artisans,
  selectedArticleKey,
  onSelectArticle,
  isLoading = false,
  error = null,
  onRefresh,
  onOpenArtisanOnMap,
  onOpenArtisanProfile,
}: NewsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [internalArticleKey, setInternalArticleKey] = useState<string | null>(
    null
  );

  const isControlled = selectedArticleKey !== undefined;
  const readingArticleKey = isControlled
    ? selectedArticleKey
    : internalArticleKey;

  const handleSetReadingArticle = (articleId: string | null) => {
    if (onSelectArticle) {
      onSelectArticle(articleId);
    } else {
      setInternalArticleKey(articleId);
    }
  };

  const publishedArticles = useMemo(() => {
    return articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (a.isSpotlight !== b.isSpotlight) return a.isSpotlight ? -1 : 1;
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      });
  }, [articles]);

  const categories = useMemo(() => {
    const extra = new Set<string>();
    publishedArticles.forEach((a) => {
      if (a.category && !DEFAULT_ARTICLE_CATEGORIES.includes(a.category)) {
        extra.add(a.category);
      }
    });
    return ['Tất cả', ...DEFAULT_ARTICLE_CATEGORIES, ...Array.from(extra)];
  }, [publishedArticles]);

  const activeArticle = useMemo(
    () => matchArticleByRouteKey(publishedArticles, readingArticleKey),
    [publishedArticles, readingArticleKey]
  );

  const spotlightArticle = useMemo(() => {
    if (selectedCategory !== 'Tất cả' || searchQuery.trim()) return null;
    return (
      publishedArticles.find((a) => a.isSpotlight || a.isPinned) ??
      publishedArticles[0] ??
      null
    );
  }, [publishedArticles, selectedCategory, searchQuery]);

  const filteredGridArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedArticles.filter((article) => {
      if (spotlightArticle && article.id === spotlightArticle.id) {
        return false;
      }
      if (
        selectedCategory !== 'Tất cả' &&
        article.category !== selectedCategory
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${article.title} ${article.subtitle} ${article.category} ${article.sourceName ?? ''} ${article.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publishedArticles, spotlightArticle, selectedCategory, searchQuery]);

  const resolvedArtisanByArticleId = useMemo(() => {
    const map = new Map<string, Artisan>();
    publishedArticles.forEach((article) => {
      const { artisan } = resolveArticleRelatedArtisan(article, artisans);
      if (artisan) {
        map.set(article.id, artisan);
      }
    });
    return map;
  }, [publishedArticles, artisans]);

  // Lắng nghe lệnh từ Chế độ Thuyết trình / Xuất Video Demo (mở bài tiêu điểm hoặc quay lại trang chủ Bản tin)
  useEffect(() => {
    const handleDemoAction = (event: Event) => {
      const customEvent = event as CustomEvent<{ type?: string }>;
      const actionType = customEvent.detail?.type;
      if (actionType === 'open-first-article') {
        const firstArticle = spotlightArticle ?? publishedArticles[0];
        if (firstArticle) {
          handleSetReadingArticle(firstArticle.id);
        }
      } else if (actionType === 'close-article') {
        handleSetReadingArticle(null);
      }
    };
    window.addEventListener('gtqt:demo-action', handleDemoAction);
    return () => {
      window.removeEventListener('gtqt:demo-action', handleDemoAction);
    };
  }, [spotlightArticle, publishedArticles, handleSetReadingArticle]);

  if (readingArticleKey && isLoading && !activeArticle) {
    return (
      <div className="min-h-full bg-[#F5EFE6] flex items-center justify-center px-4 py-20">
        <div className="border border-[#1E1C1A]/16 bg-[#FAF6EF] px-8 py-10 text-center space-y-3 max-w-md w-full">
          <Loader2 className="w-7 h-7 text-[#19338A] animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#1E1C1A]">
            Đang tải bài viết...
          </p>
        </div>
      </div>
    );
  }

  if (readingArticleKey && !isLoading && !activeArticle) {
    return (
      <div className="min-h-full bg-[#F5EFE6] flex items-center justify-center px-4 py-20">
        <div className="border border-[#1E1C1A]/16 bg-[#FAF6EF] px-8 py-10 text-center space-y-4 max-w-md w-full">
          <BookOpen className="w-9 h-9 text-[#AD2E24]/75 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="font-editorial-display text-lg font-bold text-[#1E1C1A]">
              Không tìm thấy bài viết này
            </h2>
            <p className="text-xs sm:text-sm text-[#5A544C] leading-relaxed">
              Bài viết có thể đã được chuyển về bản nháp hoặc đường dẫn không
              còn tồn tại.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSetReadingArticle(null)}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Bản tin</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeArticle) {
    const linkedArtisan =
      resolvedArtisanByArticleId.get(activeArticle.id) ??
      resolveArticleRelatedArtisan(activeArticle, artisans).artisan;
    return (
      <div className="min-h-full bg-[#F5EFE6]">
        <ArticleDetailView
          article={activeArticle}
          relatedArtisan={linkedArtisan}
          onBack={() => handleSetReadingArticle(null)}
          onOpenArtisanOnMap={(artisanId) => onOpenArtisanOnMap(artisanId)}
          onOpenArtisanProfile={onOpenArtisanProfile}
        />
      </div>
    );
  }

  const spotlightLinkedArtisan = spotlightArticle
    ? resolvedArtisanByArticleId.get(spotlightArticle.id) ?? null
    : null;

  return (
    <div className="min-h-full bg-[#F5EFE6] text-[#1E1C1A] overflow-x-hidden">
      {/* Masthead Indigo Blue × Workshop Orange (Ấn phẩm in ấn / Zine đương đại) */}
      <header className="relative bg-[#19338A] text-[#F5EFE6] border-b border-[#1E1C1A]/20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F5EFE6]/78">
                  <span className="whitespace-nowrap">SAIGON EDITORIAL JOURNAL</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">BẢN TIN GÓC THỢ</span>
                </p>
                <VintageStamp label="SMALL CORNERS" tone="cream" className="hidden sm:inline-flex" />
              </div>

              <h1 className="font-editorial-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.22] text-balance">
                <span className="block text-[#EA652B]">
                  Chuyện nghề vỉa hè
                </span>
                <span className="block italic font-normal text-[#F5EFE6] mt-1">
                  &amp; nhịp sống bền vững
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-[#F5EFE6]/82 leading-relaxed max-w-xl">
                Ghi chép những câu chuyện ấm áp bên góc đường, mẹo giữ đồ bền
                lâu và tin tức cộng đồng quanh bản đồ thợ thủ công{' '}
                <span className="whitespace-nowrap">Sài Gòn</span>.
              </p>
            </div>

            <div className="w-full lg:w-80 relative shrink-0">
              <Search className="w-4 h-4 text-[#F5EFE6]/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm bài viết, chuyên mục..."
                className="w-full h-11 pl-11 pr-4 rounded-full bg-[#132257]/75 border border-[#F5EFE6]/25 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/55 focus:outline-none focus:border-[#EA652B] transition-colors"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-9 sm:py-12 pb-24 lg:pb-20 space-y-12">
        {/* Hairline filter strip */}
        <div
          role="tablist"
          aria-label="Lọc chuyên mục bản tin"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 border-b border-[#1E1C1A]/14"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A] ${
                  active
                    ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                    : 'bg-transparent border-[#1E1C1A]/20 text-[#5A544C] hover:border-[#1E1C1A] hover:text-[#1E1C1A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="border border-[#1E1C1A]/16 bg-[#FAF6EF] p-12 text-center space-y-3">
            <Loader2 className="w-7 h-7 text-[#19338A] animate-spin mx-auto" />
            <p className="text-sm font-semibold text-[#1E1C1A]">
              Đang tải Bản tin cộng đồng...
            </p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="border border-[#AD2E24]/30 bg-[#AD2E24]/6 p-8 text-center space-y-3"
          >
            <WifiOff className="w-7 h-7 text-[#AD2E24] mx-auto" />
            <p className="text-sm font-bold text-[#AD2E24]">
              Chưa thể tải danh sách bài viết
            </p>
            <p className="text-xs text-[#5A544C] max-w-md mx-auto leading-relaxed">
              {error}
            </p>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#AD2E24] hover:bg-[#8E231B] text-[#F5EFE6] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử tải lại</span>
              </button>
            )}
          </div>
        ) : publishedArticles.length === 0 ? (
          <EditorialEmptyState
            title="Chưa có bài viết nào được xuất bản"
            description="Quản trị viên hoặc Cộng tác viên có thể vào mục Quản lý Bản tin trong Trang Quản trị để đăng bài viết đầu tiên."
          />
        ) : (
          <>
            {/* ASYMMETRIC SPOTLIGHT (Số 01 Terracotta Red đè nhẹ mép ảnh) */}
            {spotlightArticle && (
              <RevealUp>
                <section aria-label="Tin tiêu điểm">
                  <div
                    onClick={() => handleSetReadingArticle(spotlightArticle.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSetReadingArticle(spotlightArticle.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className="group relative grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#1E1C1A]/18 bg-[#FAF6EF] hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A]"
                  >
                    {/* Giant Terracotta Index 01 */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none select-none font-editorial-display font-bold text-[68px] sm:text-[96px] leading-none text-[#AD2E24] absolute -top-7 left-4 sm:left-6 z-20 tracking-tighter"
                    >
                      01
                    </span>

                    <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[380px] bg-[#EAE1D3] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#1E1C1A]/16">
                      <RevealImage className="w-full h-full">
                        <ArticleCoverImage
                          src={spotlightArticle.imageUrl}
                          alt={spotlightArticle.title}
                          className="lg:h-full transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      </RevealImage>
                    </div>

                    <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A544C]">
                          <span className="px-2.5 py-0.5 rounded-full border border-[#AD2E24]/45 font-sans text-[10px] font-bold uppercase tracking-[0.09em] text-[#AD2E24]">
                            Tiêu điểm
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full border border-[#1E1C1A]/18 font-sans text-[10px] font-semibold text-[#19338A]">
                            {spotlightArticle.category}
                          </span>
                          <time className="font-sans text-[11px] font-medium tabular-nums ml-auto">
                            {spotlightArticle.publishedAt}
                          </time>
                        </div>

                        <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24] group-hover:text-[#19338A] transition-colors text-balance">
                          {spotlightArticle.title}
                        </h2>

                        {spotlightArticle.subtitle && (
                          <p className="font-serif-editorial text-sm sm:text-[15.5px] text-[#5A544C] leading-[1.75] line-clamp-4">
                            {spotlightArticle.subtitle}
                          </p>
                        )}
                        {spotlightLinkedArtisan && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onOpenArtisanProfile) {
                                  onOpenArtisanProfile(spotlightLinkedArtisan.id);
                                } else {
                                  onOpenArtisanOnMap(spotlightLinkedArtisan.id);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#19338A]/30 bg-[#EAE1D3]/65 hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-xs font-semibold transition-colors max-w-full"
                            >
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                Liên kết: {spotlightLinkedArtisan.name}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#1E1C1A]/14 flex items-center justify-between gap-3">
                        <span className="font-sans text-[11px] font-medium text-[#5A544C] truncate">
                          {spotlightArticle.sourceType === 'external_link'
                            ? `Nguồn: ${spotlightArticle.sourceName || 'Báo chí'}`
                            : spotlightArticle.authorName || 'Góc Thợ Quanh Ta'}
                        </span>

                        <span className="editorial-underline inline-flex items-center gap-1.5 text-xs font-sans font-bold uppercase tracking-[0.08em] text-[#AD2E24] whitespace-nowrap shrink-0">
                          <span>↳ Đọc câu chuyện</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </RevealUp>
            )}

            <RedThreadDivider />

            {/* HAIRLINE DIRECTORY GRID BÀI VIẾT */}
            <section aria-label="Danh sách bài viết" className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                    <span className="whitespace-nowrap">LƯU TRỮ BÀI VIẾT</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">ARCHIVE</span>
                  </p>
                  <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24]">
                    Chuyện nhỏ quanh từng góc phố
                  </h2>
                </div>
                <span className="font-sans font-medium text-xs text-[#5A544C] tabular-nums whitespace-nowrap">
                  {String(filteredGridArticles.length).padStart(2, '0')} bài viết
                </span>
              </div>

              {filteredGridArticles.length === 0 ? (
                <EditorialEmptyState
                  title="Chưa có bài viết nào trong mục này"
                  description="Hãy thử chọn chuyên mục khác hoặc xóa từ khóa tìm kiếm nhé."
                  resetLabel={
                    selectedCategory !== 'Tất cả' || searchQuery.trim()
                      ? 'Xem tất cả bài viết'
                      : undefined
                  }
                  onReset={
                    selectedCategory !== 'Tất cả' || searchQuery.trim()
                      ? () => {
                          setSelectedCategory('Tất cả');
                          setSearchQuery('');
                        }
                      : undefined
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#1E1C1A]/16">
                  {filteredGridArticles.map((article, idx) => {
                    const linkedArtisan =
                      resolvedArtisanByArticleId.get(article.id) ?? null;
                    const displayIdx = String(
                      idx + (spotlightArticle ? 2 : 1)
                    ).padStart(2, '0');

                    return (
                      <article
                        key={article.id}
                        onClick={() => handleSetReadingArticle(article.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSetReadingArticle(article.id);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className="group flex flex-col border-r border-b border-[#1E1C1A]/16 bg-[#F5EFE6] hover:bg-[#FAF6EF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#19338A]"
                      >
                        <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-2 text-[11px] font-mono text-[#5A544C]">
                          <span className="font-bold text-[#AD2E24] tabular-nums">
                            {displayIdx}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full border border-[#1E1C1A]/18 text-[10px] font-semibold text-[#19338A] truncate">
                            {article.category}
                          </span>
                          <time className="tabular-nums shrink-0">
                            {article.publishedAt}
                          </time>
                        </div>

                        <div className="px-5">
                          <div className="aspect-[4/3] w-full bg-[#EAE1D3] overflow-hidden border border-[#1E1C1A]/14">
                            <ArticleCoverImage
                              src={article.imageUrl}
                              alt={article.title}
                              className="transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          </div>
                        </div>

                        <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                          <div className="space-y-2">
                            {article.sourceType === 'external_link' &&
                              article.sourceName && (
                                <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA652B]">
                                  {article.sourceName}
                                </span>
                              )}

                            <h3 className="font-editorial-display text-lg font-bold text-[#1E1C1A] leading-snug line-clamp-2 group-hover:text-[#19338A] transition-colors">
                              {article.title}
                            </h3>

                            {article.subtitle && (
                              <p className="text-xs sm:text-[13px] text-[#5A544C] leading-relaxed line-clamp-3">
                                {article.subtitle}
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-[#1E1C1A]/14 flex items-center justify-between gap-2 text-xs">
                            <span className="min-w-0 flex-1 text-[#5A544C] truncate">
                              {linkedArtisan ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onOpenArtisanProfile) {
                                      onOpenArtisanProfile(linkedArtisan.id);
                                    } else {
                                      onOpenArtisanOnMap(linkedArtisan.id);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 text-[#19338A] hover:text-[#AD2E24] font-semibold max-w-full transition-colors"
                                  title={`Mở hồ sơ ${linkedArtisan.name}`}
                                >
                                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#AD2E24]" />
                                  <span className="truncate">
                                    Liên kết: {linkedArtisan.name}
                                  </span>
                                </button>
                              ) : article.sourceType === 'external_link' ? (
                                <span className="inline-flex items-center gap-1 text-[#5A544C]">
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                  <span>Tin báo chí</span>
                                </span>
                              ) : (
                                article.authorName || 'Góc Thợ Quanh Ta'
                              )}
                            </span>

                            <span className="font-mono text-[11px] font-bold text-[#AD2E24] whitespace-nowrap shrink-0">
                              ↳ Đọc tiếp
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
