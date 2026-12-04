import { isSupabaseConfigured, supabase } from '../supabaseClient';

const ARTISAN_PHOTOS_BUCKET = 'artisan-photos';

export interface UploadedArtisanImageResult {
  url: string;
  storage: 'supabase' | 'data-url';
}

/**
 * Kiểm tra đường dẫn ảnh an toàn (chặn javascript: và các scheme không hợp lệ)
 */
export function isValidArtisanImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function loadImageElementFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp hình ảnh này.'));
    };
    img.src = objectUrl;
  });
}

function renderCompressedCanvas(
  img: HTMLImageElement,
  maxWidth: number
): HTMLCanvasElement {
  const naturalW = img.naturalWidth || img.width || maxWidth;
  const naturalH = img.naturalHeight || img.height || maxWidth;

  let targetW = naturalW;
  let targetH = naturalH;

  if (naturalW > maxWidth) {
    const ratio = maxWidth / naturalW;
    targetW = Math.round(naturalW * ratio);
    targetH = Math.max(1, Math.round(naturalH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ nén ảnh Canvas.');
  }

  // Lót nền kem sáng trước khi xuất JPEG để ảnh PNG trong suốt không bị đen nền
  ctx.fillStyle = '#F5EFE6';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return canvas;
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Không thể nén ảnh sang định dạng JPEG.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

function generateUniquePhotoFilename(): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Math.random().toString(36).slice(2, 10)}${Math.random()
          .toString(36)
          .slice(2, 6)}`;
  return `artisan-${Date.now()}-${randomPart}.jpg`;
}

/**
 * Nén ảnh trên trình duyệt bằng HTML5 Canvas:
 * - Tải lên Supabase Storage bucket `artisan-photos` (maxWidth 1200px, JPEG quality 0.8) và trả Public URL.
 * - Fallback an toàn: nếu bucket chưa tạo hoặc gặp lỗi tải lên, tự nén nhỏ hơn (800px, quality 0.72)
 *   và trả về chuỗi Data URL để quá trình nhập liệu không bao giờ bị gián đoạn.
 */
export async function uploadArtisanImage(
  file: File
): Promise<UploadedArtisanImageResult> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
  }

  const img = await loadImageElementFromFile(file);

  // Thử nén chuẩn (1200px, quality 0.8) và upload lên Supabase Storage bucket artisan-photos
  if (isSupabaseConfigured && supabase) {
    try {
      const primaryCanvas = renderCompressedCanvas(img, 1200);
      const blob = await canvasToJpegBlob(primaryCanvas, 0.8);
      const filePath = generateUniquePhotoFilename();

      const { error: uploadError } = await supabase.storage
        .from(ARTISAN_PHOTOS_BUCKET)
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          cacheControl: '31536000',
          upsert: false,
        });

      if (!uploadError) {
        const { data } = supabase.storage
          .from(ARTISAN_PHOTOS_BUCKET)
          .getPublicUrl(filePath);
        if (data?.publicUrl) {
          return {
            url: data.publicUrl,
            storage: 'supabase',
          };
        }
      }
    } catch {
      // Rơi xuống fallback Data URL bên dưới một cách êm ái
    }
  }

  // Fallback an toàn: nén gọn hơn (800px, quality 0.72) -> Data URL
  const fallbackCanvas = renderCompressedCanvas(img, 800);
  const dataUrl = fallbackCanvas.toDataURL('image/jpeg', 0.72);
  return {
    url: dataUrl,
    storage: 'data-url',
  };
}
