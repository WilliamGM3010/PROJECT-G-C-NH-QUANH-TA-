import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Footprints,
  Heart,
  Images,
  Link2,
  Loader2,
  MapPin,
  Maximize2,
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
  X,
  ZoomIn,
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
  buildArtisanProfileUrl,
  buildArtisanQrImageUrl,
  cleanPhoneForTel,
  downloadArtisanQrCard,
  formatVietnamesePhone,
} from '../utils/artisanHelpers';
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
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedShopLink, setCopiedShopLink] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);
  const [isDownloadingQr, setIsDownloadingQr] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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

  const galleryPhotos = useMemo(() => {
    const raw = Array.isArray(artisan.galleryImages) ? artisan.galleryImages : [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of raw) {
      const cleaned = typeof item === 'string' ? item.trim() : '';
      if (!cleaned || seen.has(cleaned)) continue;
      seen.add(cleaned);
      result.push(cleaned);
    }
    return result;
  }, [artisan.galleryImages]);

  const lightboxPhotos = useMemo(() => {
    const list: Array<{ src: string; caption: string }> = [];
    const seen = new Set<string>();
    if (hasRealCover && artisan.customImageUrl) {
      const coverUrl = artisan.customImageUrl.trim();
      if (coverUrl) {
        seen.add(coverUrl);
        list.push({
          src: coverUrl,
          caption: `Ảnh chân dung / góc làm việc — ${artisan.name}`,
        });
      }
    }
    galleryPhotos.forEach((url, idx) => {
      if (seen.has(url)) return;
      seen.add(url);
      list.push({
        src: url,
        caption: `Góc tiệm & khoảnh khắc nhỏ (${idx + 1}) — ${artisan.name}`,
      });
    });
    return list;
  }, [hasRealCover, artisan.customImageUrl, artisan.name, galleryPhotos]);

  const openLightboxByUrl = (targetUrl: string) => {
    const idx = lightboxPhotos.findIndex((item) => item.src === targetUrl);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  };

  const cleanPhone = cleanPhoneForTel(artisan.phone);
  const formattedPhone = formatVietnamesePhone(artisan.phone);
  const shopUrl = buildArtisanProfileUrl(artisan.id);
  const qrThumbUrl = buildArtisanQrImageUrl(shopUrl, 240);
  const qrZoomUrl = buildArtisanQrImageUrl(shopUrl, 360);

  useEffect(() => {
    setHasConfirmedHere(false);
    setIsSpeaking(false);
    setCopiedPhone(false);
    setCopiedShopLink(false);
    setQrZoomOpen(false);
    setLightboxIndex(null);
    stopVietnameseSpeech();
    return () => {
      stopVietnameseSpeech();
    };
  }, [artisan.id]);

  // Lắng nghe lệnh điều khiển từ Chế độ Thuyết trình Demo Trực tiếp
  useEffect(() => {
    const handleDemoAction = (event: Event) => {
      const customEvent = event as CustomEvent<{ type?: string }>;
      const actionType = customEvent.detail?.type;
      if (actionType === 'open-price-modal') {
        setQrZoomOpen(false);
        setLightboxIndex(null);
        setPriceModalOpen(true);
      } else if (actionType === 'close-price-modal') {
        setPriceModalOpen(false);
      } else if (actionType === 'close-modals') {
        setPriceModalOpen(false);
        setQrZoomOpen(false);
        setLightboxIndex(null);
      }
    };
    window.addEventListener('gtqt:demo-action', handleDemoAction);
    return () => {
      window.removeEventListener('gtqt:demo-action', handleDemoAction);
    };
  }, []);

  // Điều hướng ảnh bằng bàn phím khi đang mở Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const total = lightboxPhotos.length;
    if (total === 0) {
      setLightboxIndex(null);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setLightboxIndex(null);
      } else if (event.key === 'ArrowRight' && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % total));
      } else if (event.key === 'ArrowLeft' && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        setLightboxIndex((prev) =>
          prev === null ? 0 : (prev - 1 + total) % total
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [lightboxIndex, lightboxPhotos.length]);

  const handleCopyPhone = async () => {
    if (!formattedPhone) return;
    try {
      await navigator.clipboard.writeText(cleanPhone || formattedPhone);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = cleanPhone || formattedPhone;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedPhone(true);
    window.setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleCopyShopLink = async () => {
    try {
      await navigator.clipboard.writeText(shopUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shopUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedShopLink(true);
    window.setTimeout(() => setCopiedShopLink(false), 2000);
  };

  const handleDownloadQr = async () => {
    if (isDownloadingQr) return;
    setIsDownloadingQr(true);
    try {
      await downloadArtisanQrCard(artisan);
    } catch {
      // Nếu trình duyệt chặn fetch CORS thì mở modal phóng to để lưu/quét trực tiếp
      setQrZoomOpen(true);
    } finally {
      setIsDownloadingQr(false);
    }
  };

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

              {/* Thông tin số điện thoại liên hệ */}
              <div className="border-t border-dashed border-[#1E1C1A]/18 pt-3.5">
                {cleanPhone ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Phone className="w-4 h-4 text-[#AD2E24] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.09em] text-[#5A544C]">
                          Số điện thoại liên hệ
                        </p>
                        <a
                          href={`tel:${cleanPhone}`}
                          className="font-sans text-[15px] font-bold text-[#1E1C1A] hover:text-[#AD2E24] tabular-nums tracking-wide transition-colors"
                        >
                          {formattedPhone}
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyPhone()}
                      className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        copiedPhone
                          ? 'bg-[#4F6B54] border-[#4F6B54] text-[#F5EFE6]'
                          : 'bg-[#F5EFE6] border-[#1E1C1A]/20 text-[#1E1C1A] hover:border-[#19338A] hover:text-[#19338A]'
                      }`}
                    >
                      {copiedPhone ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Đã chép ✓</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép SĐT</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="font-serif-editorial italic text-xs sm:text-[13px] text-[#5A544C] leading-relaxed flex items-start gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#5A544C]/60 shrink-0 mt-0.5" />
                    <span>
                      Cô chú không dùng số điện thoại — bạn ghé trực tiếp góc
                      tiệm theo giờ mở cửa nhé.
                    </span>
                  </p>
                )}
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

              {cleanPhone ? (
                <a
                  href={`tel:${cleanPhone}`}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#AD2E24] hover:bg-[#8E231B] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Gọi ngay</span>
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

              <button
                type="button"
                onClick={() => onOpenQr(artisan)}
                className="hidden sm:inline-flex min-h-[44px] px-4 py-2.5 rounded-full border border-[#1E1C1A]/20 bg-transparent hover:border-[#1E1C1A] text-[#1E1C1A] text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <QrCode className="w-4 h-4" />
                <span>QR Chỉ đường</span>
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

          {/* Cột phải (5 cột): Ảnh góc nghề Documentary + Thẻ Mã QR Góc Thợ */}
          <div className="lg:col-span-5 space-y-5">
            <figure className="space-y-2.5">
              <div className="border border-[#1E1C1A]/20 bg-[#FAF6EF] p-2">
                {hasRealCover && artisan.customImageUrl ? (
                  <button
                    type="button"
                    onClick={() => openLightboxByUrl(artisan.customImageUrl!)}
                    aria-label={`Phóng to ảnh của ${artisan.name}`}
                    className="group relative block w-full text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A]"
                  >
                    <RevealImage className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] w-full overflow-hidden bg-[#EAE1D3]">
                      <ArtisanIllustration
                        variant={artisan.illustrationVariant}
                        customImageUrl={artisan.customImageUrl}
                        alt={`Góc làm việc của ${artisan.name}`}
                        className="editorial-film-photo transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </RevealImage>
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 bg-[#132257]/80 text-[#F5EFE6] text-[10.5px] font-sans font-semibold inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Xem ảnh lớn</span>
                    </span>
                  </button>
                ) : (
                  <RevealImage className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] w-full overflow-hidden bg-[#EAE1D3]">
                    <ArtisanIllustration
                      variant={artisan.illustrationVariant}
                      customImageUrl={undefined}
                      alt={`Góc làm việc của ${artisan.name}`}
                    />
                  </RevealImage>
                )}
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

            {/* THẺ MÃ QR RIÊNG CỦA TIỆM SỬA — Ấn phẩm vintage hairline 1px */}
            <aside
              aria-label="Thẻ mã QR góc thợ"
              className="border border-[#1E1C1A]/20 bg-[#F5EFE6] p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[#1E1C1A]/20">
                <span className="inline-flex items-center gap-1.5 font-sans text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#19338A]">
                  <QrCode className="w-3.5 h-3.5 text-[#AD2E24]" />
                  <span>Thẻ mã QR góc thợ</span>
                </span>
                <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5A544C]">
                  SÀI GÒN
                </span>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(true)}
                  aria-label="Phóng to mã QR của tiệm"
                  className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 border border-[#19338A]/25 bg-[#F5EFE6] p-1.5 hover:border-[#EA652B] transition-colors cursor-zoom-in"
                >
                  <img
                    src={qrThumbUrl}
                    alt={`Mã QR mở hồ sơ ${artisan.name}`}
                    width={240}
                    height={240}
                    loading="lazy"
                    className="w-full h-full object-contain block"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="font-editorial-display text-base font-bold text-[#1E1C1A] leading-snug line-clamp-2">
                    {artisan.name}
                  </h2>
                  <p className="font-serif-editorial italic text-xs text-[#5A544C] leading-relaxed">
                    Quét mã để mở nhanh hồ sơ &amp; chỉ đường tới tiệm
                  </p>
                  {formattedPhone && (
                    <p className="font-sans text-xs font-bold text-[#AD2E24] tabular-nums">
                      {formattedPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#1E1C1A]/14 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(true)}
                  className="min-h-[38px] px-3 py-1.5 rounded-full border border-[#19338A]/35 bg-[#FAF6EF] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Phóng to QR</span>
                </button>

                <button
                  type="button"
                  disabled={isDownloadingQr}
                  onClick={() => void handleDownloadQr()}
                  className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#19338A] hover:bg-[#132257] disabled:opacity-60 text-[#F5EFE6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {isDownloadingQr ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isDownloadingQr ? 'Đang tạo...' : 'Tải ảnh QR'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyShopLink()}
                  className={`col-span-2 min-h-[36px] px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    copiedShopLink
                      ? 'bg-[#4F6B54] border-[#4F6B54] text-[#F5EFE6]'
                      : 'border-[#1E1C1A]/20 bg-transparent hover:border-[#AD2E24] text-[#5A544C] hover:text-[#AD2E24]'
                  }`}
                >
                  {copiedShopLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Đã chép link tiệm ✓</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Chép link tiệm</span>
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        </section>

        {/* ============================================================
            ALBUM ẢNH GÓC TIỆM & KHOẢNH KHẮC NHỎ (Chỉ hiện khi có ảnh)
           ============================================================ */}
        {galleryPhotos.length > 0 && (
          <section
            aria-label="Album ảnh góc tiệm và khoảnh khắc nhỏ"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-2 pb-2.5 border-b border-[#1E1C1A]/14">
              <div className="space-y-1">
                <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] inline-flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5" />
                  <span>ALBUM THỰC ĐỊA</span>
                </p>
                <h2 className="font-editorial-display text-2xl sm:text-[26px] font-bold text-[#1E1C1A] leading-tight">
                  Góc tiệm &amp; Khoảnh khắc nhỏ
                </h2>
              </div>
              <span className="font-sans text-xs text-[#5A544C] tabular-nums">
                {galleryPhotos.length} bức ảnh · Bấm để phóng to
              </span>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-1 px-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:overflow-visible">
              {galleryPhotos.map((photoUrl, idx) => (
                <button
                  key={`${photoUrl}-${idx}`}
                  type="button"
                  onClick={() => openLightboxByUrl(photoUrl)}
                  aria-label={`Xem ảnh góc tiệm số ${idx + 1} của ${artisan.name}`}
                  className="group snap-start shrink-0 w-[76vw] sm:w-[270px] md:w-auto text-left border border-[#1E1C1A]/20 bg-[#FAF6EF] p-2 pb-3 rounded-[2px] hover:border-[#19338A] transition-colors cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#19338A]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE1D3] border border-[#1E1C1A]/12">
                    <img
                      src={photoUrl}
                      alt={`Góc tiệm & khoảnh khắc số ${idx + 1} của ${artisan.name}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover editorial-film-photo transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2 right-2 w-7 h-7 bg-[#132257]/78 text-[#F5EFE6] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-2.5 px-1 flex items-center justify-between gap-2 text-[11px] text-[#5A544C]">
                    <span className="font-serif-editorial italic truncate">
                      Góc tiệm #{idx + 1}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#19338A] tabular-nums shrink-0">
                      0{idx + 1} / 0{galleryPhotos.length}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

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

          {cleanPhone ? (
            <a
              href={`tel:${cleanPhone}`}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#AD2E24] text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Gọi ngay</span>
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

      {/* Modal Phóng to Mã QR Góc Thợ */}
      {qrZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Mã QR của ${artisan.name}`}
          onClick={() => setQrZoomOpen(false)}
          className="fixed inset-0 z-[1200] bg-[#132257]/68 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#F5EFE6] text-[#1E1C1A] border border-[#1E1C1A]/25 shadow-2xl p-6 sm:p-7 space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setQrZoomOpen(false)}
              aria-label="Đóng cửa sổ mã QR"
              className="absolute top-4 right-4 w-9 h-9 rounded-full border border-[#1E1C1A]/18 bg-[#FAF6EF] hover:bg-[#19338A] text-[#1E1C1A] hover:text-[#F5EFE6] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pr-6">
              <p className="font-sans text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#AD2E24]">
                GÓC THỢ QUANH TA · MÃ QR HỒ SƠ
              </p>
              <h3 className="font-editorial-display text-xl sm:text-2xl font-bold text-[#1E1C1A] leading-snug">
                {artisan.name}
              </h3>
              <p className="font-sans text-xs font-semibold text-[#19338A]">
                {artisan.categories.join(' · ')}
              </p>
            </div>

            <div className="mx-auto w-60 h-60 sm:w-64 sm:h-64 border border-[#19338A]/30 bg-[#FAF6EF] p-3 flex items-center justify-center">
              <img
                src={qrZoomUrl}
                alt={`Mã QR phóng to của ${artisan.name}`}
                width={360}
                height={360}
                className="w-full h-full object-contain block"
              />
            </div>

            <div className="border-y border-dashed border-[#1E1C1A]/20 py-3 space-y-1.5 text-center">
              <p className="text-xs sm:text-[13px] font-medium text-[#1E1C1A] leading-relaxed">
                {artisan.addressLandmark} ({artisan.district})
              </p>
              <p className="font-sans text-xs text-[#5A544C] tabular-nums">
                Giờ mở cửa: {artisan.hours}
              </p>
              {formattedPhone && (
                <p className="font-sans text-sm font-bold text-[#AD2E24] tabular-nums">
                  SĐT: {formattedPhone}
                </p>
              )}
              <p className="font-serif-editorial italic text-[11px] text-[#5A544C] pt-0.5">
                Quét mã để mở nhanh hồ sơ &amp; chỉ đường tới tiệm
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isDownloadingQr}
                onClick={() => void handleDownloadQr()}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-[#19338A] hover:bg-[#132257] disabled:opacity-60 text-[#F5EFE6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {isDownloadingQr ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isDownloadingQr ? 'Đang tải...' : 'Tải ảnh QR'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyShopLink()}
                className={`flex-1 min-h-[42px] px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  copiedShopLink
                    ? 'bg-[#4F6B54] border-[#4F6B54] text-[#F5EFE6]'
                    : 'border-[#1E1C1A]/24 bg-[#FAF6EF] hover:border-[#AD2E24] text-[#1E1C1A] hover:text-[#AD2E24]'
                }`}
              >
                {copiedShopLink ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Đã chép ✓</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4" />
                    <span>Chép link tiệm</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox xem ảnh phóng to */}
      {lightboxIndex !== null && lightboxPhotos[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh phóng to — ${artisan.name}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[1300] bg-[#132257]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
        >
          {/* Thanh trên Lightbox */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex items-center justify-between gap-4 pb-3 text-[#F5EFE6]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono text-xs font-bold tracking-wider tabular-nums text-[#F5EFE6]/85 shrink-0">
                {lightboxIndex + 1} / {lightboxPhotos.length}
              </span>
              <span aria-hidden="true" className="text-[#F5EFE6]/35">
                ·
              </span>
              <p className="font-serif-editorial italic text-xs sm:text-sm text-[#F5EFE6]/90 truncate">
                {lightboxPhotos[lightboxIndex].caption}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Đóng trình xem ảnh"
              className="w-10 h-10 rounded-full border border-[#F5EFE6]/30 bg-[#132257]/60 hover:bg-[#EA652B] hover:border-[#EA652B] text-[#F5EFE6] flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Khung ảnh trung tâm + Nút Trái / Phải */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl flex items-center justify-center"
          >
            {lightboxPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + lightboxPhotos.length) %
                        lightboxPhotos.length
                  )
                }
                aria-label="Ảnh trước"
                className="absolute left-2 sm:-left-14 z-10 w-11 h-11 rounded-full border border-[#F5EFE6]/35 bg-[#132257]/75 hover:bg-[#EA652B] hover:border-[#EA652B] text-[#F5EFE6] flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div className="bg-[#FAF6EF] p-2 sm:p-2.5 border border-[#F5EFE6]/30 shadow-2xl max-h-[78vh] flex items-center justify-center">
              <img
                src={lightboxPhotos[lightboxIndex].src}
                alt={lightboxPhotos[lightboxIndex].caption}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] max-w-[85vw] sm:max-w-[78vw] object-contain block"
              />
            </div>

            {lightboxPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % lightboxPhotos.length
                  )
                }
                aria-label="Ảnh tiếp theo"
                className="absolute right-2 sm:-right-14 z-10 w-11 h-11 rounded-full border border-[#F5EFE6]/35 bg-[#132257]/75 hover:bg-[#EA652B] hover:border-[#EA652B] text-[#F5EFE6] flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      <PriceComparisonModal
        isOpen={priceModalOpen}
        onClose={() => setPriceModalOpen(false)}
      />
    </div>
  );
}
