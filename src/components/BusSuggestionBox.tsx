import { Bus, ExternalLink } from 'lucide-react';
import { getBusSuggestionForArtisan } from '../data/hcmcDistrictMapping';
import type { Artisan, Coordinates } from '../types/artisan';
import { buildGoogleMapsTransitUrl } from '../utils/geo';

interface BusSuggestionBoxProps {
  artisan: Pick<
    Artisan,
    'coordinates' | 'busRoutes' | 'district' | 'legacyDistrict'
  >;
  userOrigin?: Coordinates | null;
  compact?: boolean;
  className?: string;
}

/**
 * Khối Gợi ý tuyến xe buýt cho sinh viên & người đi phương tiện công cộng.
 * Ưu tiên tuyến do Admin nhập trực tiếp; fallback sang tuyến buýt tham khảo theo Quận/Huyện.
 */
export function BusSuggestionBox({
  artisan,
  userOrigin,
  compact = false,
  className = '',
}: BusSuggestionBoxProps) {
  const suggestion = getBusSuggestionForArtisan(artisan);
  const transitUrl = buildGoogleMapsTransitUrl(artisan.coordinates, userOrigin);

  if (compact) {
    return (
      <div
        className={`rounded-xl border border-[#1B3B82]/18 bg-[#EEF2FA]/85 px-3 py-2 flex items-center justify-between gap-2.5 ${className}`}
      >
        <div className="min-w-0 flex items-start gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#1B3B82] text-white flex items-center justify-center shrink-0 mt-0.5">
            <Bus className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#162442] leading-snug truncate">
              {suggestion.routes}
            </p>
            <p className="text-[10px] text-[#5E6570] truncate">
              {suggestion.isExactFromAdmin
                ? 'Tuyến xe buýt đi qua gần góc thợ'
                : 'Tham khảo tuyến buýt khu vực'}
            </p>
          </div>
        </div>

        <a
          href={transitUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#1B3B82] text-[#1B3B82] hover:text-white border border-[#1B3B82]/25 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
        >
          <span>Lộ trình buýt</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-[#1B3B82]/20 bg-[#EEF2FA]/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#1B3B82] text-[#F7F2E8] flex items-center justify-center shrink-0 shadow-xs">
          <Bus className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B3B82]">
              Gợi ý xe buýt cho sinh viên
            </p>
            {!suggestion.isExactFromAdmin && (
              <span className="px-1.5 py-0.5 rounded bg-white/90 border border-[#1B3B82]/15 text-[10px] font-medium text-[#5E6570]">
                Tham khảo khu vực
              </span>
            )}
          </div>
          <p className="mt-1 text-sm font-bold text-[#162442] leading-snug">
            {suggestion.routes}
          </p>
          <p className="mt-0.5 text-xs text-[#5E6570]">{suggestion.areaLabel}</p>
        </div>
      </div>

      <a
        href={transitUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 h-10 px-4 rounded-xl bg-[#1B3B82] hover:bg-[#162442] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
      >
        <Bus className="w-3.5 h-3.5" />
        <span>Xem lộ trình xe buýt</span>
        <ExternalLink className="w-3 h-3 opacity-80" />
      </a>
    </div>
  );
}
