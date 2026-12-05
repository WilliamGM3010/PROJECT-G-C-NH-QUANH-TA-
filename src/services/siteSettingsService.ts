import { isSupabaseConfigured, supabase } from '../supabaseClient';

const AVATAR_FEATURE_KEY = 'avatar_feature';
const BG_MUSIC_KEY = 'bg_music';
const MAP_TILE_STYLE_KEY = 'map_tile_style';
const AVATAR_LOCAL_STORAGE_KEY = 'gtqt_site_setting_avatar_feature_v1';
const BG_MUSIC_LOCAL_STORAGE_KEY = 'gtqt_site_setting_bg_music_v1';
export const MAP_TILE_STYLE_STORAGE_KEY = 'gtqt_map_tile_style';
export const MAP_TILE_STYLE_CHANGE_EVENT = 'gtqt:map-tile-style-change';

export type MapTileStyle = 'esri_street' | 'esri_topo' | 'osm';

export const DEFAULT_MAP_TILE_STYLE: MapTileStyle = 'esri_street';

interface LocalAvatarFeatureCache {
  enabled: boolean;
  updatedAt: string;
}

export interface BgMusicSettings {
  enabled: boolean;
  playlistId: string;
  defaultVolume: number;
}

export const DEFAULT_BG_MUSIC_SETTINGS: BgMusicSettings = {
  enabled: false,
  playlistId: '',
  defaultVolume: 35,
};

/**
 * Trích xuất chuẩn xác YouTube Playlist ID từ link đầy đủ hoặc mã PL... nhập trực tiếp.
 * Hỗ trợ:
 * - https://www.youtube.com/playlist?list=PLxxxx
 * - https://www.youtube.com/watch?v=xxxx&list=PLxxxx
 * - https://music.youtube.com/playlist?list=OLAK5uy_xxxx
 * - Chuỗi mã trực tiếp như PLxxxx, RDCLAK..., OLAK5uy_...
 */
export function extractYoutubePlaylistId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Thử phân tích URL chuẩn trước
  try {
    const normalizedUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes('youtube.com') || trimmed.includes('youtu.be')
        ? `https://${trimmed}`
        : null;
    if (normalizedUrl) {
      const parsed = new URL(normalizedUrl);
      const listParam = parsed.searchParams.get('list');
      if (listParam && /^[A-Za-z0-9_-]{10,}$/.test(listParam.trim())) {
        return listParam.trim();
      }
    }
  } catch {
    // Tiếp tục thử regex nếu chuỗi không phải URL hoàn chỉnh
  }

  // Fallback regex tìm tham số list=...
  const listMatch = trimmed.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
  if (listMatch?.[1]) {
    return listMatch[1];
  }

  // Trường hợp Admin dán trực tiếp mã Playlist ID (VD: PL..., OLAK..., UU..., RD...)
  if (/^[A-Za-z0-9_-]{10,120}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
}

function clampVolume(value: unknown, fallback = 35): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeBgMusicSettings(raw: unknown): BgMusicSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BG_MUSIC_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const playlistId =
    typeof obj.playlistId === 'string'
      ? extractYoutubePlaylistId(obj.playlistId)
      : '';
  return {
    enabled: obj.enabled === true,
    playlistId,
    defaultVolume: clampVolume(obj.defaultVolume, 35),
  };
}

function readCachedAvatarFlag(): boolean | null {
  try {
    const raw = window.localStorage.getItem(AVATAR_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAvatarFeatureCache>;
    if (typeof parsed.enabled === 'boolean') {
      return parsed.enabled;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedAvatarFlag(enabled: boolean): void {
  try {
    const payload: LocalAvatarFeatureCache = {
      enabled,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      AVATAR_LOCAL_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function readCachedBgMusicSettings(): BgMusicSettings | null {
  try {
    const raw = window.localStorage.getItem(BG_MUSIC_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeBgMusicSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeCachedBgMusicSettings(settings: BgMusicSettings): void {
  try {
    window.localStorage.setItem(
      BG_MUSIC_LOCAL_STORAGE_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function isMissingTableError(error: {
  code?: string;
  message?: string;
}): boolean {
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

/**
 * Đọc trạng thái bật/tắt tính năng Góc Thợ Avatar từ Supabase `site_settings` (`key = 'avatar_feature'`).
 * Mặc định an toàn là `false` nếu bảng chưa tồn tại hoặc chưa có bản ghi; chỉ fallback localStorage khi mạng chập chờn.
 */
export async function loadAvatarFeatureFlag(): Promise<{
  enabled: boolean;
  source: 'supabase' | 'local' | 'default';
}> {
  if (!isSupabaseConfigured || !supabase) {
    const cached = readCachedAvatarFlag();
    return {
      enabled: cached ?? false,
      source: cached === null ? 'default' : 'local',
    };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', AVATAR_FEATURE_KEY)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return { enabled: false, source: 'default' };
      }
      const cached = readCachedAvatarFlag();
      return {
        enabled: cached ?? false,
        source: cached === null ? 'default' : 'local',
      };
    }

    const rawValue = (data as { value?: { enabled?: unknown } } | null)?.value;
    const enabled = rawValue?.enabled === true;
    writeCachedAvatarFlag(enabled);
    return { enabled, source: 'supabase' };
  } catch {
    const cached = readCachedAvatarFlag();
    return {
      enabled: cached ?? false,
      source: cached === null ? 'default' : 'local',
    };
  }
}

/**
 * Lưu trạng thái bật/tắt tính năng Góc Thợ Avatar lên Supabase `site_settings` và đồng bộ localStorage.
 */
export async function saveAvatarFeatureFlag(enabled: boolean): Promise<{
  ok: boolean;
  savedToDb: boolean;
  error?: string;
}> {
  writeCachedAvatarFlag(enabled);

  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, savedToDb: false };
  }

  try {
    const { error } = await supabase.from('site_settings').upsert(
      {
        key: AVATAR_FEATURE_KEY,
        value: { enabled },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

    if (error) {
      return {
        ok: true,
        savedToDb: false,
        error: error.message,
      };
    }

    return { ok: true, savedToDb: true };
  } catch (err) {
    return {
      ok: true,
      savedToDb: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    };
  }
}

/**
 * Đọc cấu hình nhạc nền YouTube Playlist từ Supabase `site_settings` (`key = 'bg_music'`).
 */
export async function loadBgMusicSettings(): Promise<{
  settings: BgMusicSettings;
  source: 'supabase' | 'local' | 'default';
}> {
  if (!isSupabaseConfigured || !supabase) {
    const cached = readCachedBgMusicSettings();
    return {
      settings: cached ?? { ...DEFAULT_BG_MUSIC_SETTINGS },
      source: cached === null ? 'default' : 'local',
    };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', BG_MUSIC_KEY)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return {
          settings: { ...DEFAULT_BG_MUSIC_SETTINGS },
          source: 'default',
        };
      }
      const cached = readCachedBgMusicSettings();
      return {
        settings: cached ?? { ...DEFAULT_BG_MUSIC_SETTINGS },
        source: cached === null ? 'default' : 'local',
      };
    }

    const rawValue = (data as { value?: unknown } | null)?.value;
    const settings = sanitizeBgMusicSettings(rawValue);
    writeCachedBgMusicSettings(settings);
    return { settings, source: 'supabase' };
  } catch {
    const cached = readCachedBgMusicSettings();
    return {
      settings: cached ?? { ...DEFAULT_BG_MUSIC_SETTINGS },
      source: cached === null ? 'default' : 'local',
    };
  }
}

/**
 * Lưu cấu hình nhạc nền YouTube Playlist lên Supabase `site_settings` (`key = 'bg_music'`).
 */
export async function saveBgMusicSettings(
  input: BgMusicSettings
): Promise<{
  ok: boolean;
  savedToDb: boolean;
  settings: BgMusicSettings;
  error?: string;
}> {
  const sanitized = sanitizeBgMusicSettings(input);
  writeCachedBgMusicSettings(sanitized);

  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, savedToDb: false, settings: sanitized };
  }

  try {
    const { error } = await supabase.from('site_settings').upsert(
      {
        key: BG_MUSIC_KEY,
        value: {
          enabled: sanitized.enabled,
          playlistId: sanitized.playlistId,
          defaultVolume: sanitized.defaultVolume,
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

    if (error) {
      return {
        ok: true,
        savedToDb: false,
        settings: sanitized,
        error: error.message,
      };
    }

    return { ok: true, savedToDb: true, settings: sanitized };
  } catch (err) {
    return {
      ok: true,
      savedToDb: false,
      settings: sanitized,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    };
  }
}

export function sanitizeMapTileStyle(raw: unknown): MapTileStyle {
  if (raw === 'esri_street' || raw === 'esri_topo' || raw === 'osm') {
    return raw;
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const candidate = obj.style ?? obj.map_tile_style ?? obj.value;
    if (
      candidate === 'esri_street' ||
      candidate === 'esri_topo' ||
      candidate === 'osm'
    ) {
      return candidate;
    }
  }
  return DEFAULT_MAP_TILE_STYLE;
}

export function readCachedMapTileStyle(): MapTileStyle {
  if (typeof window === 'undefined') return DEFAULT_MAP_TILE_STYLE;
  try {
    const raw = window.localStorage.getItem(MAP_TILE_STYLE_STORAGE_KEY);
    if (!raw) return DEFAULT_MAP_TILE_STYLE;
    return sanitizeMapTileStyle(raw);
  } catch {
    return DEFAULT_MAP_TILE_STYLE;
  }
}

export function writeCachedMapTileStyle(style: MapTileStyle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MAP_TILE_STYLE_STORAGE_KEY, style);
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
  window.dispatchEvent(
    new CustomEvent<{ style: MapTileStyle }>(MAP_TILE_STYLE_CHANGE_EVENT, {
      detail: { style },
    })
  );
}

/**
 * Đọc cấu hình nền bản đồ mặc định từ Supabase `site_settings` (`key = 'map_tile_style'`),
 * có fallback `localStorage` (`gtqt_map_tile_style`) và mặc định `'esri_street'`.
 */
export async function loadMapTileStyle(): Promise<{
  style: MapTileStyle;
  source: 'supabase' | 'local' | 'default';
}> {
  if (!isSupabaseConfigured || !supabase) {
    const cached =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(MAP_TILE_STYLE_STORAGE_KEY)
        : null;
    return {
      style: cached ? sanitizeMapTileStyle(cached) : DEFAULT_MAP_TILE_STYLE,
      source: cached ? 'local' : 'default',
    };
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', MAP_TILE_STYLE_KEY)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return { style: readCachedMapTileStyle(), source: 'local' };
      }
      return { style: readCachedMapTileStyle(), source: 'local' };
    }

    if (!data) {
      return { style: readCachedMapTileStyle(), source: 'default' };
    }

    const rawValue = (data as { value?: unknown }).value;
    const style = sanitizeMapTileStyle(rawValue);
    try {
      window.localStorage.setItem(MAP_TILE_STYLE_STORAGE_KEY, style);
    } catch {
      // Bỏ qua
    }
    return { style, source: 'supabase' };
  } catch {
    return { style: readCachedMapTileStyle(), source: 'local' };
  }
}

/**
 * Lưu cấu hình nền bản đồ mặc định toàn hệ thống lên Supabase `site_settings` (`key = 'map_tile_style'`),
 * đồng thời cập nhật `localStorage` và phát sự kiện đồng bộ tức thời cho `/ban-do`.
 */
export async function saveMapTileStyle(input: MapTileStyle): Promise<{
  ok: boolean;
  savedToDb: boolean;
  style: MapTileStyle;
  error?: string;
}> {
  const sanitized = sanitizeMapTileStyle(input);
  writeCachedMapTileStyle(sanitized);

  if (!isSupabaseConfigured || !supabase) {
    return { ok: true, savedToDb: false, style: sanitized };
  }

  try {
    const { error } = await supabase.from('site_settings').upsert(
      {
        key: MAP_TILE_STYLE_KEY,
        value: { style: sanitized },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

    if (error) {
      return {
        ok: true,
        savedToDb: false,
        style: sanitized,
        error: error.message,
      };
    }

    return { ok: true, savedToDb: true, style: sanitized };
  } catch (err) {
    return {
      ok: true,
      savedToDb: false,
      style: sanitized,
      error: err instanceof Error ? err.message : 'Lỗi kết nối mạng',
    };
  }
}
