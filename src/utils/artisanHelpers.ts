import type { Article, Artisan } from '../types/artisan';
import { normalizeVietnamese } from './geo';

/**
 * Chuẩn hóa số điện thoại để đưa vào href="tel:..."
 * Giữ lại dấu '+' đầu số (nếu có) và toàn bộ chữ số.
 */
export function cleanPhoneForTel(phone?: string): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (!trimmed) return '';
  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D+/g, '');
  if (!digits) return '';
  return hasLeadingPlus ? `+${digits}` : digits;
}

/**
 * Định dạng số điện thoại Việt Nam dễ nhìn kiểu "090x xxx xxx" (hoặc "028 xxxx xxxx")
 * để hiển thị kèm tabular-nums bằng font Be Vietnam Pro.
 */
export function formatVietnamesePhone(phone?: string): string {
  if (!phone) return '';
  const cleaned = cleanPhoneForTel(phone);
  if (!cleaned) return '';

  // Chuyển +84 về 0 để hiển thị thân thiện nội địa
  let local = cleaned;
  if (local.startsWith('+84') && local.length >= 11) {
    local = `0${local.slice(3)}`;
  } else if (local.startsWith('84') && local.length >= 11 && !local.startsWith('0')) {
    local = `0${local.slice(2)}`;
  }

  // Số di động 10 chữ số (090x xxx xxx)
  if (/^0\d{9}$/.test(local)) {
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }

  // Số bàn TP.HCM / 11 chữ số (028 xxxx xxxx hoặc 0xxx xxxx xxx)
  if (/^028\d{8}$/.test(local)) {
    return `${local.slice(0, 3)} ${local.slice(3, 7)} ${local.slice(7)}`;
  }
  if (/^0\d{10}$/.test(local)) {
    return `${local.slice(0, 4)} ${local.slice(4, 8)} ${local.slice(8)}`;
  }

  // Fallback: giữ nguyên chuỗi gọn gàng
  return phone.trim().replace(/\s+/g, ' ');
}

/**
 * Tự động tạo đường dẫn thực tế của hồ sơ tiệm theo tên miền hiện hành
 * (VD: https://gocthoquanhta.io.vn/tho/chu-ba-sua-giay)
 */
export function buildArtisanProfileUrl(artisanId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://gocthoquanhta.io.vn';
  return `${origin}/tho/${encodeURIComponent(artisanId)}`;
}

/**
 * Tạo ảnh mã QR sắc nét màu Xanh Chàm #19338A trên nền giấy kem #F5EFE6
 */
export function buildArtisanQrImageUrl(shopUrl: string, size = 240): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&color=19338A&bgcolor=F5EFE6&data=${encodeURIComponent(shopUrl)}`;
}

/**
 * Tải ảnh thẻ Mã QR vintage của tiệm (kèm tên tiệm, địa chỉ & SĐT trên canvas
 * để nhóm có thể in ra tặng cô chú dán tại tiệm). Tự fallback tải thẳng ảnh QR nếu canvas bị giới hạn.
 */
export async function downloadArtisanQrCard(artisan: Artisan): Promise<void> {
  const shopUrl = buildArtisanProfileUrl(artisan.id);
  const qrUrl = buildArtisanQrImageUrl(shopUrl, 420);
  const safeFileSlug =
    normalizeVietnamese(artisan.name)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || artisan.id;
  const filename = `ma-qr-${safeFileSlug}.png`;

  const response = await fetch(qrUrl, { mode: 'cors' });
  if (!response.ok) {
    throw new Error('Không thể tải ảnh mã QR từ máy chủ.');
  }
  const qrBlob = await response.blob();

  try {
    const objectUrl = URL.createObjectURL(qrBlob);
    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Không đọc được ảnh mã QR.'));
      img.src = objectUrl;
    });

    const width = 760;
    const height = 980;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      URL.revokeObjectURL(objectUrl);
      throw new Error('Trình duyệt không hỗ trợ tạo ảnh.');
    }

    // Nền giấy kem vintage
    ctx.fillStyle = '#F5EFE6';
    ctx.fillRect(0, 0, width, height);

    // Khung viền hairline vintage đôi
    ctx.strokeStyle = 'rgba(30, 28, 26, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, width - 56, height - 56);
    ctx.strokeStyle = 'rgba(173, 46, 36, 0.45)';
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(42, 42, width - 84, height - 84);
    ctx.setLineDash([]);

    // Nhãn thương hiệu đầu thẻ
    ctx.textAlign = 'center';
    ctx.fillStyle = '#AD2E24';
    ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText('GÓC THỢ QUANH TA · TP. HỒ CHÍ MINH', width / 2, 98);

    // Tên tiệm (tự xuống dòng nếu dài)
    ctx.fillStyle = '#1E1C1A';
    ctx.font = '700 32px "Playfair Display", Georgia, serif';
    const nameLines = wrapCanvasText(ctx, artisan.name, width - 140, 2);
    let cursorY = 148;
    nameLines.forEach((line) => {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += 42;
    });

    // Ngành nghề
    ctx.fillStyle = '#19338A';
    ctx.font = '600 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText(artisan.categories.join(' · '), width / 2, cursorY + 4);

    // Khung QR trung tâm
    const qrBoxSize = 440;
    const qrX = (width - qrBoxSize) / 2;
    const qrY = cursorY + 36;
    ctx.fillStyle = '#FAF6EF';
    ctx.fillRect(qrX - 16, qrY - 16, qrBoxSize + 32, qrBoxSize + 32);
    ctx.strokeStyle = 'rgba(25, 51, 138, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX - 16, qrY - 16, qrBoxSize + 32, qrBoxSize + 32);
    ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);

    URL.revokeObjectURL(objectUrl);

    // Chú thích & thông tin liên hệ phía dưới
    let footerY = qrY + qrBoxSize + 62;
    ctx.fillStyle = '#1E1C1A';
    ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Quét mã để mở nhanh hồ sơ & chỉ đường tới tiệm', width / 2, footerY);

    footerY += 38;
    ctx.fillStyle = '#5A544C';
    ctx.font = '500 18px "Be Vietnam Pro", sans-serif';
    const addrLines = wrapCanvasText(
      ctx,
      `${artisan.addressLandmark} (${artisan.district})`,
      width - 140,
      2
    );
    addrLines.forEach((line) => {
      ctx.fillText(line, width / 2, footerY);
      footerY += 28;
    });

    const formattedPhone = formatVietnamesePhone(artisan.phone);
    if (formattedPhone) {
      footerY += 8;
      ctx.fillStyle = '#AD2E24';
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText(`SĐT liên hệ: ${formattedPhone}`, width / 2, footerY);
      footerY += 32;
    }

    ctx.fillStyle = '#19338A';
    ctx.font = '500 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText(shopUrl.replace(/^https?:\/\//, ''), width / 2, height - 62);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    );

    if (pngBlob) {
      triggerBlobDownload(pngBlob, filename);
      return;
    }
  } catch {
    // Fallback tải thẳng file QR gốc nếu canvas gặp lỗi
  }

  triggerBlobDownload(qrBlob, filename);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // Nối phần còn lại vào dòng cuối và cắt gọn nếu quá dài
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsWholePhrase(haystack: string, phrase: string): boolean {
  if (!phrase || phrase.length < 4) return false;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return regex.test(haystack);
}

/**
 * Liên kết 2 chiều thông minh giữa Bài viết (/ban-tin) <-> Cô chú thợ (/tho/:id):
 * 1. Ưu tiên tuyệt đối `article.relatedArtisanId` nếu khớp trong danh sách `artisans`.
 * 2. Nhận diện thông minh cho bài viết cũ chưa gắn ID (hoặc ID cũ không còn trùng khớp):
 *    Tự động đối chiếu tên tiệm / tên cô chú xuất hiện trong tiêu đề, sa-pô hoặc nội dung bài viết.
 */
export function resolveArticleRelatedArtisan(
  article: Article,
  artisans: Artisan[]
): { artisan: Artisan | null; isAutoMatched: boolean } {
  if (artisans.length === 0) {
    return { artisan: null, isAutoMatched: false };
  }

  // 1. Khớp trực tiếp theo relatedArtisanId
  const explicitId = article.relatedArtisanId?.trim();
  if (explicitId) {
    const directMatch = artisans.find((a) => a.id === explicitId);
    if (directMatch) {
      return { artisan: directMatch, isAutoMatched: false };
    }
  }

  // 2. Nhận diện thông minh theo tên tiệm / tên cô chú trong tiêu đề, sa-pô và nội dung
  const normTitle = normalizeVietnamese(article.title || '');
  const normSubtitle = normalizeVietnamese(article.subtitle || '');
  const normContent = normalizeVietnamese(stripHtmlTags(article.content || ''));
  const normHeader = `${normTitle} ${normSubtitle}`.trim();
  const normAll = `${normHeader} ${normContent}`.trim();

  if (!normAll) {
    return { artisan: null, isAutoMatched: false };
  }

  let bestArtisan: Artisan | null = null;
  let bestScore = 0;

  for (const artisan of artisans) {
    const fullNameNorm = normalizeVietnamese(artisan.name);
    const firstSegmentRaw = artisan.name.split(/[–-]/)[0]?.trim() || '';
    const firstSegmentNorm = normalizeVietnamese(firstSegmentRaw);
    const shortTitleNorm = normalizeVietnamese(artisan.shortTitle || '');

    let score = 0;

    // Khớp toàn bộ tên tiệm (rất chắc chắn)
    if (fullNameNorm.length >= 6 && containsWholePhrase(normAll, fullNameNorm)) {
      score += 120;
    }

    // Khớp phần tên cô chú / tên tiệm chính trước dấu gạch (VD: "chu ba", "co tu", "tiem chu nam")
    const firstWordCount = firstSegmentNorm.split(/\s+/).filter(Boolean).length;
    if (firstSegmentNorm.length >= 5 && firstWordCount >= 2) {
      if (containsWholePhrase(normHeader, firstSegmentNorm)) {
        score += 75;
      } else if (containsWholePhrase(normContent, firstSegmentNorm)) {
        score += 55;
      }
    }

    // Khớp shortTitle
    if (
      shortTitleNorm.length >= 6 &&
      shortTitleNorm !== fullNameNorm &&
      containsWholePhrase(normAll, shortTitleNorm)
    ) {
      score += 45;
    }

    // Chỉ cộng điểm ngữ cảnh (ngành nghề / quận) khi đã có ít nhất 1 dấu hiệu khớp tên
    // hoặc khi bài viết có explicitId cũ (như seed data) gợi ý tên slug gần đúng
    if (score > 0) {
      const legacyDistNorm = normalizeVietnamese(artisan.legacyDistrict || '');
      const distNorm = normalizeVietnamese(artisan.district || '');
      if (
        (legacyDistNorm.length >= 4 && normAll.includes(legacyDistNorm)) ||
        (distNorm.length >= 4 && normAll.includes(distNorm))
      ) {
        score += 15;
      }
      const hasCategoryMention = artisan.categories.some((cat) => {
        const catNorm = normalizeVietnamese(cat);
        return catNorm.length >= 4 && normAll.includes(catNorm);
      });
      if (hasCategoryMention) {
        score += 12;
      }
    } else if (explicitId) {
      // Nếu bài viết có gắn relatedArtisanId cũ nhưng ID trong Supabase bị đổi (VD 'chu-ba-sua-giay' vs 'tho-173...'),
      // tách từ khóa từ explicitId để so khớp với tên cô chú
      const slugWords = normalizeVietnamese(explicitId.replace(/[-_]+/g, ' '))
        .split(/\s+/)
        .filter((w) => w.length >= 2 && w !== 'tho' && w !== 'sua');
      if (slugWords.length >= 2) {
        const matchedWords = slugWords.filter((w) =>
          containsWholePhrase(fullNameNorm, w)
        );
        if (matchedWords.length >= 2) {
          score += 50 + matchedWords.length * 10;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestArtisan = artisan;
    }
  }

  // Ngưỡng tối thiểu để tránh ghép nhầm bài viết chung chung không nhắc tới cô chú cụ thể
  if (bestArtisan && bestScore >= 55) {
    return { artisan: bestArtisan, isAutoMatched: true };
  }

  return { artisan: null, isAutoMatched: false };
}
