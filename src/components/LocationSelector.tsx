import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  MapPin,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import {
  getActiveLegacyDistrictCounts,
  HCMC_LEGACY_DISTRICTS,
} from '../data/hcmcDistrictMapping';
import {
  HCMC_ADMINISTRATIVE_UNITS,
  HCMC_DAC_KHU,
  HCMC_PHUONG,
  HCMC_XA,
  matchesAdminUnitQuery,
} from '../data/hcmcLocations';
import type { Artisan } from '../types/artisan';

const ACTIVE_ONLY_FOOTNOTE =
  'Đang hiển thị các khu vực đã có góc thợ · Các quận/phường khác sẽ tự mở khi có thêm dữ liệu.';

export interface LocationSelectorProps {
  mode: 'filter' | 'input';
  value: string;
  onChange: (nextValue: string) => void;
  /** Chỉ hiển thị các Phường/Xã đang có ít nhất 1 góc thợ (dùng cho người dùng tìm kiếm) */
  onlyActive?: boolean;
  /** Danh sách góc thợ công khai để thống kê nhóm "Đang có góc thợ" trong mode="filter" */
  artisans?: Artisan[];
  /** Callback chuyển sang mục Gợi ý góc thợ cho khu vực chưa có thợ */
  onSuggestArtisan?: () => void;
  /** Giới hạn danh sách Phường/Xã theo Quận/Huyện đã chọn (nếu có) */
  allowedUnits?: string[];
  /** Kiểu nút hiển thị: pill (Floating Map), inline (Thanh tìm kiếm Trang chủ), form (Form nhập liệu) */
  variant?: 'pill' | 'inline' | 'form';
  /** Căn lề menu thả xuống */
  align?: 'left' | 'right';
  id?: string;
  placeholder?: string;
  className?: string;
}

const ALL_LOCATIONS_VALUE = 'Tất cả khu vực';

export function LocationSelector({
  mode,
  value,
  onChange,
  onlyActive = false,
  artisans = [],
  onSuggestArtisan,
  allowedUnits,
  variant = mode === 'input' ? 'form' : 'pill',
  align = 'left',
  id,
  placeholder,
  className = '',
}: LocationSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isFilterActive =
    mode === 'filter' && value !== '' && value !== ALL_LOCATIONS_VALUE;

  const allowedSet = useMemo(
    () => (allowedUnits && allowedUnits.length > 0 ? new Set(allowedUnits) : null),
    [allowedUnits]
  );

  // Tổng hợp các khu vực đang có góc thợ trên Supabase (mode="filter")
  const activeDistrictEntries = useMemo(() => {
    if (mode !== 'filter') return [];
    const counts = new Map<string, number>();
    for (const artisan of artisans) {
      const loc = (artisan.district || '').trim();
      if (!loc) continue;
      if (allowedSet && !allowedSet.has(loc)) continue;
      counts.set(loc, (counts.get(loc) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name, 'vi');
      });
  }, [artisans, mode, allowedSet]);

  const activeDistrictNameSet = useMemo(
    () => new Set(activeDistrictEntries.map((e) => e.name)),
    [activeDistrictEntries]
  );

  // Lọc nhóm 1 (Đang có góc thợ) và nhóm 2 (Các phường, xã, đặc khu khác) cho mode="filter"
  const filteredActiveEntries = useMemo(
    () =>
      activeDistrictEntries.filter((entry) =>
        matchesAdminUnitQuery(entry.name, query)
      ),
    [activeDistrictEntries, query]
  );

  const filteredOtherUnits = useMemo(() => {
    if (mode !== 'filter' || onlyActive) return [];
    const pool = allowedUnits && allowedUnits.length > 0 ? allowedUnits : HCMC_ADMINISTRATIVE_UNITS;
    return pool.filter(
      (unit) =>
        !activeDistrictNameSet.has(unit) && matchesAdminUnitQuery(unit, query)
    );
  }, [mode, onlyActive, activeDistrictNameSet, query, allowedUnits]);

  const scopedTotalArtisans = useMemo(() => {
    if (!allowedSet) return artisans.length;
    return activeDistrictEntries.reduce((sum, item) => sum + item.count, 0);
  }, [allowedSet, artisans.length, activeDistrictEntries]);

  // Lọc 3 nhóm hành chính (Phường / Xã / Đặc khu) cho mode="input"
  const filteredPhuong = useMemo(
    () =>
      HCMC_PHUONG.filter(
        (u) => (!allowedSet || allowedSet.has(u)) && matchesAdminUnitQuery(u, query)
      ),
    [query, allowedSet]
  );
  const filteredXa = useMemo(
    () =>
      HCMC_XA.filter(
        (u) => (!allowedSet || allowedSet.has(u)) && matchesAdminUnitQuery(u, query)
      ),
    [query, allowedSet]
  );
  const filteredDacKhu = useMemo(
    () =>
      HCMC_DAC_KHU.filter(
        (u) => (!allowedSet || allowedSet.has(u)) && matchesAdminUnitQuery(u, query)
      ),
    [query, allowedSet]
  );

  // Tính tọa độ dropdown neo theo nút bấm (dùng Portal để không bị cắt bởi overflow-x-auto hay modal)
  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const desiredWidth = Math.min(
      Math.max(rect.width, mode === 'input' ? 310 : 320),
      viewportW - 24
    );

    let left = align === 'right' ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > viewportW - 12) {
      left = viewportW - desiredWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    const estimatedMenuHeight = 360;
    const spaceBelow = viewportH - rect.bottom - 12;
    const top =
      spaceBelow >= 220 || spaceBelow >= rect.top
        ? rect.bottom + 6
        : Math.max(12, rect.top - Math.min(estimatedMenuHeight, rect.top - 12) - 6);

    setMenuPos({ top, left, width: desiredWidth });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSelect = (nextVal: string) => {
    onChange(nextVal);
    setOpen(false);
    setQuery('');
  };

  const handleClearFilter = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(ALL_LOCATIONS_VALUE);
    setQuery('');
  };

  const displayLabel =
    mode === 'filter'
      ? isFilterActive
        ? value
        : (placeholder ?? 'Tất cả khu vực')
      : value || (placeholder ?? 'Chọn Phường / Xã / Đặc khu');

  const triggerClasses =
    variant === 'pill'
      ? `h-9 rounded-full px-3.5 text-xs md:text-[13px] font-medium inline-flex items-center gap-1.5 transition-all shrink-0 max-w-[230px] ${
          isFilterActive
            ? 'bg-[#1B3B82] border border-[#1B3B82] text-white shadow-sm'
            : 'bg-white border border-[#25292E]/20 text-[#25292E] hover:border-[#25292E]/55 shadow-xs'
        }`
      : variant === 'inline'
        ? `h-9 rounded-xl px-2.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors max-w-[185px] ${
            isFilterActive
              ? 'bg-[#EEF2FA] text-[#1B3B82] border border-[#1B3B82]/30 font-semibold'
              : 'bg-[#F7F2E8] hover:bg-[#EFE7D8] text-[#25292E] border border-transparent'
          }`
        : `w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm flex items-center justify-between gap-2 text-left transition-colors ${
            open
              ? 'bg-white border-[#1B3B82] ring-2 ring-[#1B3B82]/12'
              : 'bg-[#F7F2E8] border-[#E8DFD1] hover:border-[#1B3B82]/45 text-[#25292E]'
          }`;

  const dropdownContent =
    open && menuPos
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
            }}
            className="z-[1200] rounded-2xl bg-white border border-[#E8DFD1] shadow-[0_14px_38px_rgba(37,41,46,0.18)] overflow-hidden flex flex-col max-h-[min(390px,calc(100vh-100px))]"
          >
            {/* Ô gõ lọc nhanh không dấu tiếng Việt */}
            <div className="p-2.5 border-b border-[#E8DFD1] bg-[#FAF6EE]/80 shrink-0">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#8E877E] absolute left-3 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    mode === 'filter' && onlyActive
                      ? 'Tìm phường/xã đang có góc thợ...'
                      : 'Gõ tên phường, xã, đặc khu (VD: thanh my, con dao)...'
                  }
                  aria-label="Tìm Phường, Xã, Đặc khu"
                  className="w-full h-9 pl-8 pr-8 rounded-xl bg-white border border-[#E8DFD1] text-xs text-[#25292E] placeholder:text-[#8E877E] focus:outline-none focus:border-[#1B3B82]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Xóa từ khóa lọc khu vực"
                    className="absolute right-2 w-5 h-5 rounded-full text-[#8E877E] hover:text-[#25292E] hover:bg-[#F7F2E8] flex items-center justify-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Danh sách lựa chọn cuộn dọc */}
            <div className="flex-1 overflow-y-auto thin-scrollbar p-1.5 space-y-1">
              {mode === 'filter' ? (
                <>
                  {/* Tùy chọn Tất cả khu vực / Tất cả Phường/Xã */}
                  {!query.trim() && (
                    <button
                      type="button"
                      onClick={() => handleSelect(ALL_LOCATIONS_VALUE)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                        !isFilterActive
                          ? 'bg-[#EEF2FA] text-[#1B3B82]'
                          : 'text-[#25292E] hover:bg-[#F7F2E8]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#D46534] shrink-0" />
                        <span>
                          {allowedSet ? 'Tất cả Phường/Xã' : 'Tất cả khu vực'}
                        </span>
                      </span>
                      <span className="font-sans text-[11px] font-semibold text-[#615D57] tabular-nums">
                        ({scopedTotalArtisans})
                      </span>
                    </button>
                  )}

                  {/* Nhóm 1: Đang có góc thợ */}
                  {filteredActiveEntries.length > 0 && (
                    <div className="pt-1">
                      <p className="px-3 py-1 font-sans text-[10px] font-bold uppercase tracking-[0.09em] text-[#4F6B54]">
                        Đang có góc thợ ({filteredActiveEntries.length})
                      </p>
                      <div className="space-y-0.5">
                        {filteredActiveEntries.map((entry) => {
                          const selected = value === entry.name;
                          return (
                            <button
                              key={entry.name}
                              type="button"
                              onClick={() => handleSelect(entry.name)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#1B3B82] text-white font-semibold'
                                  : 'text-[#25292E] hover:bg-[#F7F2E8] font-medium'
                              }`}
                            >
                              <span className="truncate">{entry.name}</span>
                              <span
                                className={`font-sans text-[11px] font-semibold tabular-nums shrink-0 ${
                                  selected
                                    ? 'text-white/90'
                                    : 'text-[#615D57]'
                                }`}
                              >
                                ({entry.count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Nhóm 2: Các phường, xã, đặc khu khác trong 168 đơn vị */}
                  {filteredOtherUnits.length > 0 && (
                    <div className="pt-1.5 border-t border-dashed border-[#E8DFD1] mt-1">
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#8E877E]">
                        Các phường, xã, đặc khu khác ({filteredOtherUnits.length})
                      </p>
                      <div className="space-y-0.5">
                        {(query.trim()
                          ? filteredOtherUnits
                          : filteredOtherUnits.slice(0, 40)
                        ).map((unit) => {
                          const selected = value === unit;
                          return (
                            <div
                              key={unit}
                              className={`px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#EEF2FA]'
                                  : 'hover:bg-[#FAF6EE]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelect(unit)}
                                className="flex-1 min-w-0 text-left flex items-center gap-2"
                              >
                                <span
                                  className={`text-xs truncate ${
                                    selected
                                      ? 'font-semibold text-[#1B3B82]'
                                      : 'text-[#615D57]'
                                  }`}
                                >
                                  {unit}
                                </span>
                                <span className="text-[10px] text-[#9A9287] shrink-0">
                                  Chưa có thợ
                                </span>
                              </button>
                              {onSuggestArtisan && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpen(false);
                                    setQuery('');
                                    onSuggestArtisan();
                                  }}
                                  className="px-2 py-1 rounded-lg bg-[#FDF0E9] hover:bg-[#D46534] text-[#D46534] hover:text-white text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                                >
                                  <PlusCircle className="w-3 h-3" />
                                  <span>Gợi ý</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                        {!query.trim() && filteredOtherUnits.length > 40 && (
                          <p className="px-3 py-1.5 text-[11px] text-[#8E877E] text-center">
                            Gõ tên vào ô phía trên để tìm nhanh trong toàn bộ 168 đơn vị.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {filteredActiveEntries.length === 0 &&
                    filteredOtherUnits.length === 0 && (
                      <div className="px-3 py-5 text-center space-y-2">
                        <p className="text-xs text-[#615D57]">
                          {query.trim()
                            ? `Chưa có góc thợ nào khớp với “${query.trim()}”.`
                            : 'Chưa có góc thợ nào trong khu vực này.'}
                        </p>
                        {onSuggestArtisan && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              setQuery('');
                              onSuggestArtisan();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#FDF0E9] hover:bg-[#D46534] text-[#D46534] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Gợi ý góc thợ tại đây</span>
                          </button>
                        )}
                      </div>
                    )}
                </>
              ) : (
                <>
                  {/* Chế độ mode="input": đủ 168 đơn vị chia 3 nhóm PHƯỜNG / XÃ / ĐẶC KHU */}
                  {value &&
                    !HCMC_ADMINISTRATIVE_UNITS.includes(value) &&
                    matchesAdminUnitQuery(value, query) && (
                      <div className="pb-1 border-b border-dashed border-[#E8DFD1] mb-1">
                        <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#8E877E]">
                          Giá trị hiện tại
                        </p>
                        <button
                          type="button"
                          onClick={() => handleSelect(value)}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold bg-[#EEF2FA] text-[#1B3B82] flex items-center justify-between gap-2"
                        >
                          <span className="truncate">{value}</span>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    )}

                  {filteredPhuong.length > 0 && (
                    <div>
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B3B82] bg-[#FAF6EE]/95 sticky top-0">
                        PHƯỜNG ({filteredPhuong.length})
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        {filteredPhuong.map((unit) => {
                          const selected = value === unit;
                          return (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => handleSelect(unit)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#1B3B82] text-white font-semibold'
                                  : 'text-[#25292E] hover:bg-[#F7F2E8]'
                              }`}
                            >
                              <span className="truncate">{unit}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {filteredXa.length > 0 && (
                    <div className="pt-1">
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#4F6B54] bg-[#FAF6EE]/95 sticky top-0">
                        XÃ ({filteredXa.length})
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        {filteredXa.map((unit) => {
                          const selected = value === unit;
                          return (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => handleSelect(unit)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#1B3B82] text-white font-semibold'
                                  : 'text-[#25292E] hover:bg-[#F7F2E8]'
                              }`}
                            >
                              <span className="truncate">{unit}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {filteredDacKhu.length > 0 && (
                    <div className="pt-1">
                      <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#D46534] bg-[#FAF6EE]/95 sticky top-0">
                        ĐẶC KHU ({filteredDacKhu.length})
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        {filteredDacKhu.map((unit) => {
                          const selected = value === unit;
                          return (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => handleSelect(unit)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                selected
                                  ? 'bg-[#1B3B82] text-white font-semibold'
                                  : 'text-[#25292E] hover:bg-[#F7F2E8]'
                              }`}
                            >
                              <span className="truncate">{unit}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {filteredPhuong.length === 0 &&
                    filteredXa.length === 0 &&
                    filteredDacKhu.length === 0 && (
                      <p className="px-3 py-6 text-center text-xs text-[#615D57]">
                        Không tìm thấy đơn vị hành chính khớp với “{query}”.
                      </p>
                    )}
                </>
              )}
            </div>

            {mode === 'filter' && onlyActive && (
              <div className="shrink-0 border-t border-[#E8DFD1] bg-[#FAF6EE]/90 px-3 py-2">
                <p className="font-sans text-[11px] text-[#6B655E] leading-snug">
                  {ACTIVE_ONLY_FOOTNOTE}
                </p>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={triggerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={triggerClasses}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          {variant !== 'inline' && (
            <MapPin
              className={`w-3.5 h-3.5 shrink-0 ${
                isFilterActive && variant === 'pill'
                  ? 'text-white/90'
                  : 'text-[#D46534]'
              }`}
            />
          )}
          <span className="truncate">{displayLabel}</span>
        </span>

        {isFilterActive ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Xóa lọc khu vực"
            onClick={handleClearFilter}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onChange(ALL_LOCATIONS_VALUE);
                setQuery('');
              }
            }}
            className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
              variant === 'pill'
                ? 'bg-white/20 hover:bg-white/35 text-white'
                : 'bg-[#1B3B82]/12 hover:bg-[#1B3B82]/22 text-[#1B3B82]'
            }`}
          >
            <X className="w-2.5 h-2.5" />
          </span>
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            } ${variant === 'pill' ? 'text-[#615D57]' : 'text-[#615D57]'}`}
          />
        )}
      </button>

      {dropdownContent}
    </div>
  );
}

export interface LegacyDistrictSelectorProps {
  value: string;
  onChange: (nextLegacyDistrict: string) => void;
  /** Danh sách góc thợ đang hoạt động để tính số lượng thợ theo từng Quận/Huyện */
  artisans?: Artisan[];
  /** Chỉ hiển thị các Quận/Huyện hiện đã có góc thợ (mặc định false: đủ 22+ Quận/Huyện) */
  onlyActive?: boolean;
  /** Kiểu hiển thị: pill (Bản đồ /ban-do) hoặc inline (Trang chủ /) */
  variant?: 'pill' | 'inline';
  align?: 'left' | 'right';
  placeholder?: string;
  className?: string;
}

export function LegacyDistrictSelector({
  value,
  onChange,
  artisans = [],
  onlyActive = false,
  variant = 'pill',
  align = 'left',
  placeholder = 'Tất cả khu vực',
  className = '',
}: LegacyDistrictSelectorProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isSelected = value !== '' && value !== 'Tất cả';

  const activeDistrictItems = useMemo(
    () => getActiveLegacyDistrictCounts(artisans),
    [artisans]
  );

  const activeCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of activeDistrictItems) {
      map.set(item.name, item.count);
    }
    return map;
  }, [activeDistrictItems]);

  const districtOptions = useMemo(() => {
    if (onlyActive) {
      return activeDistrictItems.map((item) => ({
        name: item.name,
        count: item.count,
      }));
    }
    return HCMC_LEGACY_DISTRICTS.map((meta) => ({
      name: meta.name,
      count: activeCountMap.get(meta.name) ?? 0,
    }));
  }, [onlyActive, activeDistrictItems, activeCountMap]);

  const selectedCount = isSelected ? activeCountMap.get(value) : undefined;

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const desiredWidth = Math.min(Math.max(rect.width, 280), viewportW - 24);

    let left = align === 'right' ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > viewportW - 12) {
      left = viewportW - desiredWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }

    const estimatedMenuHeight = 320;
    const spaceBelow = viewportH - rect.bottom - 12;
    const top =
      spaceBelow >= 200 || spaceBelow >= rect.top
        ? rect.bottom + 6
        : Math.max(12, rect.top - Math.min(estimatedMenuHeight, rect.top - 12) - 6);

    setMenuPos({ top, left, width: desiredWidth });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSelect = (nextVal: string) => {
    onChange(nextVal);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('Tất cả');
  };

  const displayLabel = isSelected
    ? typeof selectedCount === 'number' && selectedCount > 0
      ? `${value} (${selectedCount})`
      : value
    : placeholder;

  const triggerClasses =
    variant === 'pill'
      ? `h-9 rounded-full px-3.5 text-xs md:text-[13px] font-medium inline-flex items-center gap-1.5 transition-all shrink-0 max-w-[220px] ${
          isSelected
            ? 'bg-[#19338A] border border-[#19338A] text-white shadow-xs'
            : 'bg-[#FAF6EF] border border-[#1E1C1A]/20 text-[#1E1C1A] hover:border-[#1E1C1A]/60 shadow-xs'
        }`
      : `h-9 px-2.5 rounded-none border text-xs font-medium inline-flex items-center gap-1.5 transition-colors max-w-[190px] ${
          isSelected
            ? 'bg-[#EEF2FA] text-[#19338A] border-[#19338A]/45 font-semibold'
            : 'bg-[#F5EFE6] hover:bg-[#EAE1D3] text-[#1E1C1A] border-[#1E1C1A]/18'
        }`;

  const dropdownContent =
    open && menuPos
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
            }}
            className="z-[1200] rounded-2xl bg-white border border-[#E8DFD1] shadow-[0_14px_38px_rgba(37,41,46,0.18)] overflow-hidden flex flex-col max-h-[min(360px,calc(100vh-100px))]"
          >
            <div className="flex-1 overflow-y-auto thin-scrollbar p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => handleSelect('Tất cả')}
                className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                  !isSelected
                    ? 'bg-[#EEF2FA] text-[#19338A]'
                    : 'text-[#25292E] hover:bg-[#F7F2E8]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D46534] shrink-0" />
                  <span>Tất cả khu vực</span>
                </span>
                <span className="font-sans text-[11px] font-semibold text-[#615D57] tabular-nums">
                  ({artisans.length})
                </span>
              </button>

              {districtOptions.length > 0 && (
                <div className="pt-1 border-t border-dashed border-[#E8DFD1] mt-1 space-y-0.5">
                  {onlyActive && (
                    <p className="px-3 py-1 font-sans text-[10px] font-bold uppercase tracking-[0.09em] text-[#4F6B54]">
                      Quận / Huyện đang có thợ ({districtOptions.length})
                    </p>
                  )}
                  {districtOptions.map((item) => {
                    const selected = value === item.name;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => handleSelect(item.name)}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                          selected
                            ? 'bg-[#19338A] text-white font-semibold'
                            : 'text-[#25292E] hover:bg-[#F7F2E8] font-medium'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        {item.count > 0 && (
                          <span
                            className={`font-sans text-[11px] font-semibold tabular-nums shrink-0 ${
                              selected ? 'text-white/90' : 'text-[#615D57]'
                            }`}
                          >
                            ({item.count})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {onlyActive && (
              <div className="shrink-0 border-t border-[#E8DFD1] bg-[#FAF6EE]/90 px-3 py-2">
                <p className="font-sans text-[11px] text-[#6B655E] leading-snug">
                  {ACTIVE_ONLY_FOOTNOTE}
                </p>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={triggerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Lọc theo Quận hoặc Huyện TP.HCM"
        className={triggerClasses}
      >
        <span className="truncate tabular-nums">{displayLabel}</span>

        {isSelected ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Xóa lọc Quận/Huyện"
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onChange('Tất cả');
              }
            }}
            className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
              variant === 'pill'
                ? 'bg-white/20 hover:bg-white/35 text-white'
                : 'bg-[#19338A]/12 hover:bg-[#19338A]/22 text-[#19338A]'
            }`}
          >
            <X className="w-2.5 h-2.5" />
          </span>
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            } text-[#5C564F]`}
          />
        )}
      </button>

      {dropdownContent}
    </div>
  );
}
