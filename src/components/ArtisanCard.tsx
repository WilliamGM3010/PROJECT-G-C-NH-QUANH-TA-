import { memo } from 'react';
import {
  BadgeCheck,
  Clock,
  Heart,
  MapPin,
  Navigation,
  Sparkles,
  Store,
} from 'lucide-react';
import type { Artisan } from '../types/artisan';
import { formatDistanceWithPrefix } from '../utils/geo';
import { ArtisanIllustration } from './ArtisanIllustration';

interface ArtisanCardProps {
  artisan: Artisan;
  isSelected: boolean;
  isHovered: boolean;
  isFavorite?: boolean;
  distanceKm?: number | null;
  onSelect: (artisan: Artisan) => void;
  onHoverChange: (artisanId: string | null) => void;
  onToggleFavorite?: (artisanId: string) => void;
}

export function getStatusDisplay(status: Artisan['status']) {
  switch (status) {
    case 'working':
      return {
        label: 'Đang làm việc',
        textClass: 'text-[#4F6B54]',
        bgClass: 'bg-[#EDF3EE]',
      };
    case 'off_today':
      return {
        label: 'Hôm nay nghỉ',
        textClass: 'text-[#A86214]',
        bgClass: 'bg-[#C47A24]/12',
      };
    case 'relocated':
      return {
        label: 'Cần kiểm tra lại',
        textClass: 'text-[#AD2E24]',
        bgClass: 'bg-[#AD2E24]/12',
      };
  }
}

export const ArtisanCard = memo(function ArtisanCard({
  artisan,
  isSelected,
  isHovered,
  isFavorite = false,
  distanceKm,
  onSelect,
  onHoverChange,
  onToggleFavorite,
}: ArtisanCardProps) {
  const statusInfo = getStatusDisplay(artisan.status);
  const totalKudos = Object.values(artisan.kudos).reduce(
    (sum, n) => sum + n,
    0
  );
  const hasRealPhoto = Boolean(artisan.customImageUrl && !artisan.hidePortrait);
  const isVerified = artisan.isVerified !== false && !artisan.isCommunitySuggested;
  const scaleLabel =
    artisan.shopScale === 'tiem-lon' ? 'Tiệm lớn / Xưởng' : 'Góc vỉa hè';

  return (
    <article
      onMouseEnter={() => onHoverChange(artisan.id)}
      onMouseLeave={() => onHoverChange(null)}
      className={`group relative rounded-xl bg-[#F5EFE6] transition-colors duration-200 overflow-hidden ${
        isSelected
          ? 'border-[1.5px] border-[#EA652B] bg-white'
          : isHovered
            ? 'border border-[#19338A] bg-white'
            : 'border border-[#1E1C1A]/16 hover:border-[#19338A]/70 hover:bg-white'
      }`}
    >
      {onToggleFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(artisan.id);
          }}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? `Bỏ lưu ${artisan.name}`
              : `Lưu góc thợ ${artisan.name}`
          }
          title={isFavorite ? 'Đã lưu góc thợ' : 'Lưu góc thợ yêu thích'}
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
            isFavorite
              ? 'bg-[#EA652B] text-white border-[#EA652B]'
              : 'bg-[#F5EFE6]/95 text-[#5E5A54] border-[#1E1C1A]/18 hover:text-[#EA652B] hover:border-[#EA652B]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      )}

      <button
        type="button"
        data-demo-target="map-artisan-card-btn"
        onClick={() => onSelect(artisan)}
        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#19338A]"
      >
        {/* Nếu có ảnh thật cô chú: hiển thị full-bleed cover 16:9 sắc nét */}
        {hasRealPhoto ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EAE1D3] border-b border-[#1E1C1A]/12">
            <ArtisanIllustration
              variant={artisan.illustrationVariant}
              customImageUrl={artisan.customImageUrl}
              alt={`Ảnh thực tế ${artisan.name}`}
              className="editorial-film-photo group-hover:scale-[1.03]"
            />
            <div className="absolute bottom-2 left-2.5 bg-[#1E1C1A]/88 text-[#F5EFE6] font-mono text-[10px] font-bold px-2 py-0.5 rounded-sm tabular-nums">
              {artisan.minPriceLabel}
            </div>
          </div>
        ) : null}

        <div className="p-3.5 flex gap-3 items-start">
          {/* Nếu chưa có ảnh thật: giữ thumbnail minh họa đồ nghề gọn bên trái */}
          {!hasRealPhoto && (
            <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#EAE1D3] border border-[#1E1C1A]/14">
              <ArtisanIllustration
                variant={artisan.illustrationVariant}
                alt={`Góc nghề của ${artisan.name}`}
              />
              <div className="absolute bottom-1 left-1 right-1 bg-[#1E1C1A]/88 text-[#F5EFE6] font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-xs text-center tabular-nums truncate">
                {artisan.minPriceLabel}
              </div>
            </div>
          )}

          {/* Nội dung chính */}
          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Dãy tag viền mảnh kiểu danh bạ */}
            <div className={`flex flex-wrap items-center gap-1 ${!hasRealPhoto ? 'pr-8' : ''}`}>
              {artisan.categories.slice(0, 2).map((cat) => (
                <span
                  key={cat}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                    cat === 'Sửa xe'
                      ? 'border-[#C2410C]/45 text-[#C2410C] bg-[#C2410C]/5'
                      : 'border-[#1E1C1A]/24 text-[#1E1C1A]/80'
                  }`}
                >
                  {cat}
                </span>
              ))}
              <span className="px-2 py-0.5 rounded-full border border-[#1E1C1A]/20 text-[10px] font-medium text-[#5E5A54] inline-flex items-center gap-1">
                <Store className="w-2.5 h-2.5" />
                {scaleLabel}
              </span>
            </div>

            <h3 className="font-editorial-display text-[15.5px] font-semibold text-[#1E1C1A] leading-snug group-hover:text-[#19338A] transition-colors line-clamp-2">
              {artisan.name}
            </h3>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <span className={`font-semibold ${statusInfo.textClass}`}>
                {statusInfo.label}
              </span>
              <span className="text-[#1E1C1A]/25" aria-hidden="true">
                ·
              </span>
              <span className="text-[#5E5A54] font-medium">
                {artisan.legacyDistrict
                  ? `${artisan.district} (${artisan.legacyDistrict})`
                  : artisan.district}
              </span>
              {typeof distanceKm === 'number' && (
                <>
                  <span className="text-[#1E1C1A]/25" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[#EA652B] font-bold tabular-nums">
                    <Navigation className="w-3 h-3" />
                    {formatDistanceWithPrefix(distanceKm)}
                  </span>
                </>
              )}
            </div>

            <p className="text-xs text-[#5E5A54] flex items-start gap-1.5 leading-relaxed line-clamp-2">
              <MapPin className="w-3.5 h-3.5 text-[#AD2E24] shrink-0 mt-0.5" />
              <span>{artisan.addressLandmark}</span>
            </p>

            <div className="pt-1.5 border-t border-[#1E1C1A]/12 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#5E5A54]">
              <span className="inline-flex items-center gap-1 truncate font-mono">
                <Clock className="w-3 h-3 shrink-0 text-[#5E5A54]" />
                <span className="truncate">{artisan.hours}</span>
              </span>

              <div className="flex items-center gap-2 shrink-0">
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#4F6B54]">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Đã xác thực vị trí
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#EA652B]">
                    <Sparkles className="w-3 h-3" />
                    Mới đề xuất
                  </span>
                )}
                {totalKudos > 0 && (
                  <span className="font-mono text-[#5E5A54] tabular-nums font-medium">
                    · {totalKudos} khen
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </button>
    </article>
  );
});
