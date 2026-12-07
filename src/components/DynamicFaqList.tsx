import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import type { AppTab } from '../types/artisan';
import { normalizeVietnamese } from '../utils/geo';
import {
  fetchPublicFaqQuestions,
  USER_QUESTIONS_UPDATED_EVENT,
  type UserQuestionItem,
} from '../services/userQuestionsService';

export interface StaticFaqItem {
  id?: string;
  question: string;
  answer: string;
  actionLabel?: string | null;
  actionTab?: AppTab | null;
}

export const DEFAULT_GUIDE_FAQS: StaticFaqItem[] = [
  {
    id: 'default-guide-gps',
    question: 'Không bật định vị GPS thì có tìm được thợ không?',
    answer:
      'Có. Bạn vẫn tìm kiếm tự do theo lỗi cần sửa, tên đường, nhóm nghề và bộ lọc Phường / Xã trên toàn TP.HCM bình thường mà không cần bật GPS.',
  },
  {
    id: 'default-guide-suggest',
    question: 'Làm sao để giới thiệu cô chú thợ gần nhà tôi lên bản đồ?',
    answer:
      'Bấm mục "Đề xuất góc thợ mới" trong menu tài khoản ở góc trên phải hoặc ở cuối trang, điền thông tin cơ bản cùng mốc địa chỉ / link Google Maps rồi gửi duyệt.',
    actionLabel: 'Đi tới biểu mẫu Đề xuất góc thợ mới',
    actionTab: 'suggest',
  },
  {
    id: 'default-guide-music',
    question: 'Tôi có thể tắt nhạc nền nếu đang ở nơi cần yên tĩnh không?',
    answer:
      'Có. Bạn chỉ cần bấm trực tiếp vào biểu tượng hình nốt nhạc ở góc dưới bên phải màn hình để tạm dừng hoặc bật lại bất kỳ lúc nào.',
  },
];

export const DEFAULT_GENERAL_FAQS: StaticFaqItem[] = [
  {
    id: 'default-general-nonprofit',
    question: 'Góc Thợ Quanh Ta có thu phí cô chú thợ hay người dùng không?',
    answer:
      'Hoàn toàn không. Đây là dự án cộng đồng phi lợi nhuận do nhóm sinh viên Team WHO (FTU2) khởi xướng nhằm kết nối người dân với cô chú thợ sửa đồ bình dân và lan tỏa lối sống xanh bền vững.',
  },
  {
    id: 'default-general-verify',
    question: 'Thông tin địa chỉ và khung giá trên bản đồ được kiểm chứng như thế nào?',
    answer:
      'Mọi góc thợ trước khi hiển thị công khai đều được đội ngũ thực địa hoặc cộng tác viên đối chiếu vị trí thực tế, ghi nhận khung giá tham khảo và xin phép sự đồng thuận rõ ràng từ cô chú thợ.',
  },
  {
    id: 'default-general-privacy',
    question: 'Nếu cô chú thợ không muốn hiện ảnh chân dung hoặc số điện thoại thì sao?',
    answer:
      'Dự án luôn tôn trọng quyền riêng tư của người làm nghề. Cô chú thợ có thể yêu cầu ẩn ảnh chân dung, chỉ hiển thị mốc vị trí gần đúng hoặc tạm ẩn hồ sơ bất cứ lúc nào.',
  },
  {
    id: 'default-general-join',
    question: 'Tôi muốn đóng góp thêm điểm thợ hoặc tham gia cộng tác viên thì làm thế nào?',
    answer:
      'Bạn có thể gửi trực tiếp thông tin góc thợ qua trang Cộng đồng / Đề xuất góc thợ mới, hoặc gửi câu hỏi ngay bên dưới để kết nối với Team WHO.',
    actionLabel: 'Ghé trang Cộng đồng',
    actionTab: 'community',
  },
];

interface DynamicFaqListProps {
  placement: 'guide' | 'general';
  defaultItems?: StaticFaqItem[];
  searchQuery?: string;
  onNavigate?: (tab: AppTab) => void;
  emptyMessage?: string;
}

interface MergedFaqRow {
  key: string;
  question: string;
  answer: string;
  isCommunityAnswered: boolean;
  actionLabel?: string | null;
  actionTab?: AppTab | null;
}

function normalizeQuestionKey(text: string): string {
  return normalizeVietnamese(text)
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Accordion FAQ dùng chung tự động đồng bộ từ bảng `user_questions` trên Supabase:
 * - placement='guide'   -> tải status='answered' & faq_placement in ('guide','both')
 * - placement='general' -> tải status='answered' & faq_placement in ('general','both')
 * - Nối mượt với danh sách câu hỏi mặc định và tự khử trùng theo tiêu đề câu hỏi.
 */
export function DynamicFaqList({
  placement,
  defaultItems,
  searchQuery = '',
  onNavigate,
  emptyMessage = 'Chưa có câu hỏi phù hợp với từ khóa tìm kiếm của bạn. Hãy thử từ khóa khác hoặc đặt câu hỏi trực tiếp ở khung bên dưới nhé.',
}: DynamicFaqListProps) {
  const [dynamicRows, setDynamicRows] = useState<UserQuestionItem[]>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadFaqData = useCallback(async () => {
    setIsLoading(true);
    try {
      const { items } = await fetchPublicFaqQuestions(placement);
      setDynamicRows(items);
    } catch {
      setDynamicRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [placement]);

  useEffect(() => {
    void loadFaqData();
  }, [loadFaqData]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleRefresh = () => {
      void loadFaqData();
    };
    window.addEventListener(USER_QUESTIONS_UPDATED_EVENT, handleRefresh);
    return () =>
      window.removeEventListener(USER_QUESTIONS_UPDATED_EVENT, handleRefresh);
  }, [loadFaqData]);

  const mergedItems = useMemo<MergedFaqRow[]>(() => {
    const baseList =
      defaultItems ??
      (placement === 'guide' ? DEFAULT_GUIDE_FAQS : DEFAULT_GENERAL_FAQS);

    const seenKeys = new Set<string>();
    const result: MergedFaqRow[] = [];

    for (const item of baseList) {
      const norm = normalizeQuestionKey(item.question);
      if (!norm || seenKeys.has(norm)) continue;
      seenKeys.add(norm);
      result.push({
        key: item.id || `static_${norm}`,
        question: item.question,
        answer: item.answer,
        isCommunityAnswered: false,
        actionLabel: item.actionLabel ?? null,
        actionTab: item.actionTab ?? null,
      });
    }

    for (const row of dynamicRows) {
      const displayQuestion = (row.faqQuestionPublic || row.question).trim();
      const displayAnswer = (row.answer || '').trim();
      if (!displayQuestion || !displayAnswer) continue;
      const norm = normalizeQuestionKey(displayQuestion);
      if (!norm || seenKeys.has(norm)) continue;
      seenKeys.add(norm);
      result.push({
        key: `db_${row.id}`,
        question: displayQuestion,
        answer: displayAnswer,
        isCommunityAnswered: true,
      });
    }

    return result;
  }, [defaultItems, dynamicRows, placement]);

  const filteredItems = useMemo(() => {
    const cleanQuery = normalizeVietnamese(searchQuery).trim();
    if (!cleanQuery) return mergedItems;
    return mergedItems.filter((item) => {
      const haystack = normalizeVietnamese(`${item.question} ${item.answer}`);
      return haystack.includes(cleanQuery);
    });
  }, [mergedItems, searchQuery]);

  useEffect(() => {
    if (filteredItems.length === 0) {
      setOpenKey(null);
      return;
    }
    setOpenKey((prev) =>
      prev && filteredItems.some((item) => item.key === prev)
        ? prev
        : filteredItems[0].key
    );
  }, [filteredItems]);

  if (filteredItems.length === 0 && !isLoading) {
    return (
      <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 text-center space-y-2.5">
        <span className="w-10 h-10 rounded-full bg-[#F5EFE6] border border-[#1E1C1A]/18 text-[#AD2E24] flex items-center justify-center mx-auto">
          <HelpCircle className="w-5 h-5" />
        </span>
        <p className="text-sm text-[#5A544C] leading-relaxed max-w-md mx-auto">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] divide-y divide-dashed divide-[#1E1C1A]/18 overflow-hidden">
      {filteredItems.map((item) => {
        const isOpen = openKey === item.key;
        return (
          <div key={item.key}>
            <button
              type="button"
              onClick={() => setOpenKey(isOpen ? null : item.key)}
              aria-expanded={isOpen}
              className="w-full text-left px-5 sm:px-6 py-5 flex items-start sm:items-center justify-between gap-4 hover:bg-[#EAE1D3]/45 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                {item.isCommunityAnswered && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EA652B]/12 border border-[#EA652B]/30 text-[#AD2E24] font-mono text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Hỏi đáp từ cộng đồng</span>
                  </span>
                )}
                <span className="block font-editorial-display text-base sm:text-lg font-bold text-[#1E1C1A] leading-snug">
                  {item.question}
                </span>
              </div>

              <ChevronDown
                className={`w-4.5 h-4.5 text-[#AD2E24] shrink-0 mt-1 sm:mt-0 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-5 sm:px-6 pb-5 space-y-3 text-sm text-[#5A544C] leading-relaxed">
                <p className="whitespace-pre-line">{item.answer}</p>
                {item.actionLabel && item.actionTab && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(item.actionTab!)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#19338A] hover:text-[#EA652B] transition-colors"
                  >
                    <span>{item.actionLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
