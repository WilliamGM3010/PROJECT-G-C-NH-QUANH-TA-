import { isSupabaseConfigured, supabase } from '../supabaseClient';

const AVATAR_FEATURE_KEY = 'avatar_feature';
const LOCAL_STORAGE_KEY = 'gtqt_site_setting_avatar_feature_v1';

interface LocalAvatarFeatureCache {
  enabled: boolean;
  updatedAt: string;
}

function readCachedAvatarFlag(): boolean | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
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
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function isMissingTableError(error: { code?: string; message?: string }): boolean {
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
