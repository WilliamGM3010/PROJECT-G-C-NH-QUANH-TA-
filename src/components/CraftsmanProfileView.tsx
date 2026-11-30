import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  EyeOff,
  Flag,
  Footprints,
  Heart,
  MapPin,
  Navigation,
  ParkingCircle,
  Phone,
  QrCode,
  Recycle,
  Share2,
  Sparkles,
  Store,
  Tag,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { getLegacyDistrictForUnit } from '../data/hcmcDistrictMapping';
import type {
  Artisan,
  KudosKey,
  ThankYouNote,
  TravelMode,
  UserLocation,
} from '../types/artisan';
import {
  buildGoogleMapsDirectionsUrl,
  formatDistanceWithPrefix,
} from '../utils/geo';
import {
  buildVoiceGuidanceScript,
  isVoiceGuidanceSupported,
  speakVietnamese,
  stopVietnameseSpeech,
} from '../utils/voiceGuidance';
import { getStatusDisplay } from './ArtisanCard';
import { ArtisanIllustration } from './ArtisanIllustration';
import { BusSuggestionBox } from './BusSuggestionBox';
import { CraftToolLineIcon, VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealImage, RevealUp } from './editorial/MotionPrimitives';
import { PraiseCorner } from './PraiseCorner';
import { PriceComparisonModal } from './PriceComparisonModal';
import { WallOfThanksSection } from './WallOfThanksSection';

interface CraftsmanProfileViewProps {
  artisan: Artisan;
  distanceKm?: number | null;
  userLocation: UserLocation | null;
  travelMode: TravelMode;
  userKudosKeys: KudosKey[];
  approvedThankYouNotes: ThankYouNote[];
  isFavorite?: boolean;
  currentUserDisplayName: string;
  onBackToMap: () => void;
  onOpenOnMap: (artisan: Artisan) => void;
  onShare: (artisan: Artisan) => void;
  onToggleFavorite: (artisanId: string) => void;
  onMarkRevived: (artisan: Artisan) => void;
  onConfirmAccurate?: (artisan: Artisan) => void;
  onSubmitThankYou: (
    artisan: Artisan,
    payload: { author: string; message: string }
  ) => boolean | void;
  onOpenQr: (artisan: Artisan) => void;
  onOpenStatusReport: (artisan: Artisan) => void;
  onToggleKudos: (artisanId: string, kudosKey: KudosKey) => void;
  onAddPraise: (
    artisanId: string,
    payload: {
      author: string;
      kudosKey: KudosKey;
      comment: string;
    }
  ) => boolean | Promise<boolean | void> | void;
}

/**
 * Trang Hồ sơ Chi tiết Người thợ (/tho/<id>) theo định hướng Saigon Editorial – Contemporary Vintage:
 * - Bố cục bài phóng sự tạp chí thu nhỏ trên nền Vintage Cream (#F5EFE6)
 * - Ảnh thật tràn khung documentary (tôn trọng quyền riêng tư hidePortrait)
 * - Câu chuyện nghề chữ Lora có chữ cái đầu lớn (Drop Cap) màu Đỏ Đất + Đường chỉ đỏ phân tách
 * - Tích hợp đầy đủ: Gợi ý xe buýt, Đọc chỉ đường tiếng Việt, Xác nhận thông tin đúng, Bảng giá & So sánh, Góc khen ngợi & Sổ lưu bút
 */
export function CraftsmanProfileView({
  artisan,
  distanceKm,
  userLocation,
  travelMode,
  userKudosKeys,
  approvedThankYouNotes,
  isFavorite = false,
  currentUserDisplayName,
  onBackToMap,
  onOpenOnMap,
  onShare,
  onToggleFavorite,
  onMarkRevived,
  onConfirmAccurate,
  onSubmitThankYou,
  onOpenQr,
  onOpenStatusReport,
  onToggleKudos,
  onAddPraise,
}: CraftsmanProfileViewProps) {
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasConfirmedHere, setHasConfirmedHere] = useState(false);

  const statusInfo = getStatusDisplay(artisan.status);
  const gmapsMotorbikeUrl = buildGoogleMapsDirectionsUrl(
    artisan.coordinates,
    userLocation?.coords,
    travelMode
  );
  const gmapsWalkUrl = buildGoogleMapsDirectionsUrl(
    artisan.coordinates,
    userLocation?.coords,
    'walking'
  );

  const legacyDistrict =
    artisan.legacyDistrict || getLegacyDistrictForUnit(artisan.district);
  const isVerified = artisan.isVerified ?? !artisan.isCommunitySuggested;
  const verifiedLabel = artisan.verifiedAt || artisan.verifiedDate;
  const shopScale = artisan.shopScale ?? 'via-he';
  const voiceSupported = isVoiceGuidanceSupported();
  const hasRealCover = Boolean(artisan.customImageUrl && !artisan.hidePortrait);
  const primaryCategory = artisan.categories[0] ?? 'Sửa giày dép';

  useEffect(() => {
    setHasConfirmedHere(false);
    setIsSpeaking(false);
    stopVietnameseSpeech();
    return () => {
      stopVietnameseSpeech();
    };
  }, [artisan.id]);

  const handleToggleVoice = () => {
    if (isSpeaking) {
      stopVietnameseSpeech();
      setIsSpeaking(false);
      return;
    }
    const script = buildVoiceGuidanceScript({
      artisan,
      distanceKm,
      busRoutesText: artisan.busRoutes,
    });
    const started = speakVietnamese(script, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
    setIsSpeaking(started);
  };

  const handleConfirmAccurateClick = () => {
    if (hasConfirmedHere) return;
    setHasConfirmedHere(true);
    onConfirmAccurate?.(artisan);
  };

  const storyText =
    artisan.story?.trim() ||
    'Cô chú làm nghề tỉ mỉ ngay bên góc đường quen, luôn báo giá trước và giữ uy tín với bà con, sinh viên quanh khu vực.';

  return (
    <div className="bg-[#F5EFE6] text-[#1E1C1A] pb-28 lg:pb-16 overflow-x-hidden">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-6 sm:pt-10 space-y-12">
        {/* Thanh điều hướng bài phóng sự */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E1C1A]/14">
          <button
            type="button"
            onClick={onBackToMap}
            className="min-h-[38px] inline-flex items-center gap-2 font-sans font-semibold text-xs uppercase tracking-[0.09em] text-[#5A544C] hover:text-[#AD2E24] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại bản đồ</span>
          </button>

          <div className="flex items-center gap-4">
            <VintageStamp
              label={legacyDistrict || 'SÀI GÒN'}
              tone="indigo"
              className="hidden sm:inline-flex"
            />
            <button
              type="button"
              onClick={() => onOpenOnMap(artisan)}
              className="editorial-underline inline-flex items-center gap-1.5 font-sans text-xs font-bold uppercase tracking-[0.09em] text-[#19338A] hover:text-[#AD2E24] transition-colors whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Xem ghim trên bản đồ</span>
            </button>
          </div>
        </div>

        {/* ============================================================
            HERO PHÓNG SỰ TẠP CHÍ (2 CỘT BẤT ĐỐI XỨNG)
           ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 items-start">
          {/* Cột trái (7 cột): Đầu đề Editorial & Hành động */}
          <div className="lg:col-span-7 space-y-6">
            <RevealUp className="space-y-3.5">
              {/* Tags viền mảnh */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-[10.5px] font-bold uppercase tracking-wider ${statusInfo.bgClass} ${statusInfo.textClass}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {statusInfo.label}
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-[10.5px] font-semibold ${
                    artisan.categories.includes('Sửa xe')
                      ? 'border-[#C2410C]/45 text-[#C2410C] bg-[#C2410C]/6'
                      : 'border-[#1E1C1A]/20 text-[#19338A]'
                  }`}
                >
                  <CraftToolLineIcon
                    groupId={
                      primaryCategory === 'Sửa giày dép'
                        ? 'shoes'
                        : primaryCategory === 'May vá'
                          ? 'tailor'
                          : primaryCategory === 'Sửa khóa'
                            ? 'lock'
                            : primaryCategory === 'Sửa đồng hồ'
                              ? 'watch'
                              : primaryCategory === 'Sửa balo/túi'
                                ? 'bag'
                                : 'vehicle'
                    }
                    className="w-3.5 h-3.5"
                  />
                  <span>{artisan.categories.join(' · ')}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-mono text-[10px] font-semibold ${
                    shopScale === 'tiem-lon'
                      ? 'border-[#19338A]/30 text-[#19338A] bg-[#19338A]/5'
                      : 'border-[#1E1C1A]/20 text-[#5A544C]'
                  }`}
                >
                  {shopScale === 'tiem-lon' ? (
                    <Building2 className="w-3 h-3" />
                  ) : (
                    <Store className="w-3 h-3" />
                  )}
                  <span>
                    {shopScale === 'tiem-lon'
                      ? 'Tiệm quy mô lớn'
                      : 'Góc thợ vỉa hè'}
                  </span>
                </span>

                {typeof distanceKm === 'number' && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#EA652B] tabular-nums ml-auto">
                    <Navigation className="w-3.5 h-3.5" />
                    {formatDistanceWithPrefix(distanceKm)}
                  </span>
                )}
              </div>

              <h1
                className="font-editorial-display text-3xl sm:text-[42px] font-bold text-[#1E1C1A] tracking-tight leading-[1.24] text-balance"
                style={{ textWrap: 'balance' }}
              >
                {artisan.name}
              </h1>

              {artisan.shortTitle && (
                <p className="font-serif-editorial italic text-base sm:text-lg text-[#5A544C]">
                  {artisan.shortTitle}
                </p>
              )}

              {/* Dòng xác thực thực địa */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs pt-1">
                {isVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4F6B54]/12 border border-[#4F6B54]/30 font-semibold text-[#3C5641]">
                    <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Đã xác thực vị trí
                      {verifiedLabel ? ` · ${verifiedLabel}` : ''}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#EA652B]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Mới đề xuất bởi cộng đồng
                  </span>
                )}

                <span className="text-[#5A544C] font-medium">
                  {artisan.district}
                  {legacyDistrict ? ` (${legacyDistrict})` : ''},{' '}
                  <span className="whitespace-nowrap">TP.HCM</span>
                </span>
              </div>
            </RevealUp>

            {/* Khối thông tin địa chỉ, giờ làm & thanh toán (Hairline architectural box) */}
            <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-5 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-4.5 h-4.5 text-[#AD2E24] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#5A544C]">
                    Mốc nhận diện góc phố
                  </p>
                  <p className="text-sm sm:text-[15px] font-medium text-[#1E1C1A] leading-relaxed">
                    {artisan.addressLandmark}
                  </p>
                </div>
              </div>

              <div className="border-t border-dashed border-[#1E1C1A]/18 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#19338A] shrink-0" />
                  <span className="font-mono text-sm font-bold text-[#1E1C1A] tabular-nums">
                    {artisan.hours}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      artisan.paymentMethod === 'Có chuyển khoản'
                        ? 'bg-[#19338A]/8 border-[#19338A]/25 text-[#19338A]'
                        : 'bg-[#F5EFE6] border-[#1E1C1A]/18 text-[#5A544C]'
                    }`}
                  >
                    {artisan.paymentMethod === 'Có chuyển khoản' ? (
                      <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Banknote className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{artisan.paymentMethod}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      artisan.parkingInfo === 'Dễ đậu xe'
                        ? 'bg-[#4F6B54]/10 border-[#4F6B54]/25 text-[#3C5641]'
                        : 'bg-[#EA652B]/10 border-[#EA652B]/30 text-[#AD2E24]'
                    }`}
                  >
                    <ParkingCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{artisan.parkingInfo}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Cụm nút hành động chỉ đường, gọi điện & đọc giọng nói */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={gmapsMotorbikeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Chỉ đường Google Maps</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>

              <a
                href={gmapsWalkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#1E1C1A]/24 bg-[#FAF6EF] hover:border-[#19338A] text-[#1E1C1A] hover:text-[#19338A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>Đi bộ</span>
              </a>

              {voiceSupported && (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-pressed={isSpeaking}
                  className={`min-h-[44px] px-4 py-2.5 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    isSpeaking
                      ? 'bg-[#AD2E24] border-[#AD2E24] text-[#F5EFE6]'
                      : 'border-[#19338A]/35 bg-[#19338A]/6 hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6]'
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-4 h-4" />
                      <span>Dừng đọc</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      <span>Đọc chỉ đường</span>
                    </>
                  )}
                </button>
              )}

              {artisan.phone ? (
                <a
                  href={`tel:${artisan.phone.replace(/\s+/g, '')}`}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Gọi điện</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenOnMap(artisan)}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Mở bản đồ</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenQr(artisan)}
                className="hidden sm:inline-flex min-h-[44px] px-4 py-2.5 rounded-full border border-[#1E1C1A]/20 bg-transparent hover:border-[#1E1C1A] text-[#1E1C1A] text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" />
                <span>Mã QR</span>
              </button>
            </div>

            {/* Gợi ý xe buýt cho sinh viên */}
            <BusSuggestionBox
              artisan={artisan}
              userOrigin={userLocation?.coords}
            />

            {/* Dải tương tác cộng đồng & Xác nhận thông tin đúng */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(artisan.id)}
                aria-pressed={isFavorite}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isFavorite
                    ? 'bg-[#AD2E24]/10 border-[#AD2E24]/40 text-[#AD2E24]'
                    : 'bg-transparent border-[#1E1C1A]/22 text-[#1E1C1A] hover:border-[#AD2E24] hover:text-[#AD2E24]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`}
                />
                <span>{isFavorite ? 'Đã lưu góc thợ' : 'Lưu thợ'}</span>
              </button>

              <button
                type="button"
                onClick={() => onMarkRevived(artisan)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#4F6B54]/12 hover:bg-[#4F6B54] text-[#3C5641] hover:text-[#F5EFE6] border border-[#4F6B54]/35 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Recycle className="w-3.5 h-3.5" />
                <span>Tôi đã sửa xong</span>
                {typeof artisan.revivedCount === 'number' &&
                  artisan.revivedCount > 0 && (
                    <span className="font-mono text-[11px] tabular-nums opacity-90">
                      ({artisan.revivedCount})
                    </span>
                  )}
              </button>

              <button
                type="button"
                onClick={handleConfirmAccurateClick}
                disabled={hasConfirmedHere}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  hasConfirmedHere
                    ? 'bg-[#19338A] border-[#19338A] text-[#F5EFE6]'
                    : 'bg-transparent border-[#19338A]/35 text-[#19338A] hover:bg-[#19338A] hover:text-[#F5EFE6]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {hasConfirmedHere
                    ? 'Đã xác nhận thông tin đúng'
                    : 'Xác nhận thông tin đúng'}
                </span>
                {typeof artisan.communityConfirmCount === 'number' &&
                  artisan.communityConfirmCount > 0 && (
                    <span className="font-mono text-[11px] tabular-nums">
                      ({artisan.communityConfirmCount})
                    </span>
                  )}
              </button>

              <button
                type="button"
                onClick={() => onOpenStatusReport(artisan)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-transparent hover:bg-[#AD2E24]/8 border border-[#1E1C1A]/20 hover:border-[#AD2E24]/40 text-[#5A544C] hover:text-[#AD2E24] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Báo cáo tình trạng</span>
              </button>

              <button
                type="button"
                onClick={() => onShare(artisan)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-transparent hover:bg-[#19338A]/8 border border-[#1E1C1A]/20 hover:border-[#19338A]/40 text-[#5A544C] hover:text-[#19338A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Chia sẻ</span>
              </button>
            </div>
          </div>

          {/* Cột phải (5 cột): Ảnh góc nghề Documentary (tràn khung) */}
          <div className="lg:col-span-5">
            <figure className="space-y-2.5">
              <div className="border border-[#1E1C1A]/20 bg-[#FAF6EF] p-2">
                <RevealImage className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] w-full overflow-hidden bg-[#EAE1D3]">
                  <ArtisanIllustration
                    variant={artisan.illustrationVariant}
                    customImageUrl={
                      artisan.hidePortrait ? undefined : artisan.customImageUrl
                    }
                    alt={`Góc làm việc của ${artisan.name}`}
                    className={hasRealCover ? 'editorial-film-photo' : ''}
                  />
                </RevealImage>
              </div>

              {artisan.hidePortrait ? (
                <figcaption className="flex items-center justify-center gap-1.5 font-serif-editorial italic text-xs text-[#5A544C] px-2">
                  <EyeOff className="w-3.5 h-3.5 text-[#4F6B54] shrink-0" />
                  <span>Ẩn chân dung theo nguyện vọng của cô/chú</span>
                </figcaption>
              ) : (
                <figcaption className="flex flex-wrap items-center justify-between gap-2 font-sans font-semibold text-[10.5px] uppercase tracking-[0.09em] text-[#5A544C] px-1">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <span className="whitespace-nowrap">HỒ SƠ THỰC ĐỊA</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                      {legacyDistrict || 'TP.HCM'}
                    </span>
                  </span>
                  <span className="tabular-nums whitespace-nowrap">{verifiedLabel}</span>
                </figcaption>
              )}
            </figure>
          </div>
        </section>

        <RedThreadDivider />

        {/* ============================================================
            PHẦN SÂU 2 CỘT: CÂU CHUYỆN NGHỀ (DROP CAP LORA) + BẢNG GIÁ THỦ CÔNG
           ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cột trái (7 cột): Câu chuyện góc nghề với Drop Cap đỏ đất */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#AD2E24]">
                  <span className="whitespace-nowrap">GÓC NGHỀ &amp; CÂU CHUYỆN</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">FIELD NOTES</span>
                </p>
                <h2 className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] leading-[1.24] text-balance">
                  Chuyện người giữ nghề bên góc phố
                </h2>
              </div>

              <div className="border-y border-dashed border-[#AD2E24]/30 py-5">
                <p className="editorial-drop-cap font-serif-editorial text-base sm:text-[17.5px] leading-[1.88] text-[#1E1C1A]">
                  {storyText}
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#5A544C]">
                  Các lỗi thường nhận sửa
                </p>
                <div className="flex flex-wrap gap-2">
                  {artisan.problems.map((prob) => (
                    <span
                      key={prob}
                      className="px-3 py-1 rounded-full border border-[#1E1C1A]/18 bg-[#F5EFE6] text-xs font-medium text-[#1E1C1A]"
                    >
                      {prob}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải (5 cột): Bảng giá thủ công dạng sổ ghi chép */}
          <div className="lg:col-span-5 space-y-5">
            <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1E1C1A]/14">
                <h2 className="font-sans text-xs font-bold uppercase tracking-[0.09em] text-[#1E1C1A] flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#AD2E24]" />
                  <span>Bảng giá tham khảo</span>
                </h2>
                <span className="font-sans text-xs font-bold text-[#EA652B] tabular-nums whitespace-nowrap">
                  {artisan.minPriceLabel}
                </span>
              </div>

              <div className="border border-dashed border-[#1E1C1A]/22 overflow-hidden bg-[#F5EFE6]/55">
                <table className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-dashed divide-[#1E1C1A]/16">
                    {artisan.prices.map((row, idx) => (
                      <tr
                        key={`${row.service}-${idx}`}
                        className={
                          idx % 2 === 0 ? 'bg-[#FAF6EF]' : 'bg-[#F5EFE6]/80'
                        }
                      >
                        <td className="py-3 px-3.5 text-xs sm:text-[13px] font-medium text-[#1E1C1A]">
                          {row.service}
                        </td>
                        <td className="py-3 px-3.5 font-mono text-xs sm:text-[13px] font-bold text-[#AD2E24] text-right whitespace-nowrap tabular-nums">
                          {row.priceRange}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={() => setPriceModalOpen(true)}
                className="w-full min-h-[42px] px-4 py-2 rounded-full border border-[#EA652B]/45 bg-[#EA652B]/8 hover:bg-[#EA652B] text-[#AD2E24] hover:text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>So sánh với mua mới</span>
              </button>

              <p className="text-xs text-[#5A544C] flex items-start gap-1.5 leading-relaxed">
                <AlertCircle className="w-3.5 h-3.5 text-[#AD2E24] shrink-0 mt-0.5" />
                <span>
                  Giá thực tế có thể thay đổi tùy tình trạng món đồ. Nhớ hỏi xác
                  nhận giá với cô chú trước khi sửa nhé!
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            CỘNG ĐỒNG KHEN NGỢI & SỔ LƯU BÚT CẢM ƠN
           ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">
          <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-5 sm:p-6">
            <PraiseCorner
              artisan={artisan}
              userKudosKeys={userKudosKeys}
              currentUserDisplayName={currentUserDisplayName}
              onToggleKudos={onToggleKudos}
              onAddPraise={onAddPraise}
            />
          </div>

          <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-5 sm:p-6">
            <WallOfThanksSection
              artisan={artisan}
              approvedNotes={approvedThankYouNotes}
              currentUserDisplayName={currentUserDisplayName}
              onSubmitThankYou={onSubmitThankYou}
            />
          </div>
        </section>
      </div>

      {/* Thanh hành động cố định gọn trên Mobile (nằm trên MobileBottomNav) */}
      <div className="lg:hidden fixed left-3 right-3 bottom-[72px] z-30">
        <div className="bg-[#FAF6EF] border border-[#1E1C1A]/22 shadow-[0_8px_24px_rgba(30,28,26,0.16)] p-2 flex items-center gap-2">
          <a
            href={gmapsMotorbikeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-[#EA652B] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Chỉ đường</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {voiceSupported && (
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={isSpeaking ? 'Dừng đọc chỉ đường' : 'Đọc chỉ đường'}
              className={`min-h-[42px] px-3.5 py-2 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                isSpeaking
                  ? 'bg-[#AD2E24] border-[#AD2E24] text-[#F5EFE6]'
                  : 'bg-[#F5EFE6] border-[#19338A]/35 text-[#19338A]'
              }`}
            >
              {isSpeaking ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          )}

          {artisan.phone ? (
            <a
              href={`tel:${artisan.phone.replace(/\s+/g, '')}`}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#19338A] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Gọi</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onOpenOnMap(artisan)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#19338A] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Bản đồ</span>
            </button>
          )}
        </div>
      </div>

      <PriceComparisonModal
        isOpen={priceModalOpen}
        onClose={() => setPriceModalOpen(false)}
      />
    </div>
  );
}
