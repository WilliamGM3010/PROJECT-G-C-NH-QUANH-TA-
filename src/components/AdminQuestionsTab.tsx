import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  Clock,
  Edit,
  ExternalLink,
  Filter,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type { AdminAccount } from '../types/artisan';
import {
  deleteUserQuestion,
  markQuestionEmailSent,
  saveUserQuestionAnswer,
  type FaqPlacement,
  type UserQuestionItem,
} from '../services/userQuestionsService';
import {
  buildReplyMailtoUrl,
  sendQuestionReplyEmail,
} from '../utils/sendReplyEmail';
import { formatVietnamTimestamp } from '../utils/storage';

interface AdminQuestionsTabProps {
  currentAdmin: AdminAccount;
  questions: UserQuestionItem[];
  dataSource: 'supabase' | 'local';
  isLoading: boolean;
  onRefresh: () => Promise<void> | void;
  onNotify: (message: string) => void;
}

type QuestionFilterId =
  | 'all'
  | 'pending'
  | 'answered'
  | 'faq_guide'
  | 'faq_general';

const FAQ_PLACEMENT_OPTIONS: Array<{
  value: FaqPlacement;
  title: string;
  description: string;
}> = [
  {
    value: 'none',
    title: 'Không công khai (chỉ gửi email)',
    description: 'Chỉ trả lời riêng qua email cho người hỏi, không hiện trên FAQ.',
  },
  {
    value: 'guide',
    title: 'FAQ phần Hướng dẫn (/huong-dan)',
    description: 'Hiển thị tại mục Giải đáp nhanh ở trang Hướng dẫn sử dụng.',
  },
  {
    value: 'general',
    title: 'FAQ phần Câu hỏi thường gặp',
    description:
      'Hiển thị ở trang /cau-hoi-thuong-gap và khối FAQ cuối trang Về dự án.',
  },
  {
    value: 'both',
    title: 'Hiển thị ở cả 2 mục FAQ',
    description:
      'Đồng thời xuất hiện ở cả FAQ Hướng dẫn và FAQ Câu hỏi thường gặp.',
  },
];

function getPlacementBadge(placement: FaqPlacement): {
  label: string;
  className: string;
} {
  switch (placement) {
    case 'guide':
      return {
        label: 'FAQ Hướng dẫn',
        className: 'bg-[#19338A]/10 text-[#19338A] border-[#19338A]/30',
      };
    case 'general':
      return {
        label: 'FAQ Thường gặp',
        className: 'bg-[#EA652B]/12 text-[#AD2E24] border-[#EA652B]/35',
      };
    case 'both':
      return {
        label: 'Cả 2 mục FAQ',
        className: 'bg-[#3C5641]/12 text-[#3C5641] border-[#3C5641]/35',
      };
    default:
      return {
        label: 'Không công khai',
        className: 'bg-[#EAE1D3]/70 text-[#5A544C] border-[#1E1C1A]/18',
      };
  }
}

function formatIsoTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return formatVietnamTimestamp(parsed);
}

/**
 * Tab Quản lý "Hỏi đáp & FAQ" trong Khu Quản trị (/quan-tri):
 * - 100% React Hooks đặt ở ĐẦU component, TRƯỚC mọi câu lệnh điều kiện.
 * - Chỉ sử dụng các icon cơ bản được cho phép từ lucide-react.
 */
export function AdminQuestionsTab({
  currentAdmin,
  questions,
  dataSource,
  isLoading,
  onRefresh,
  onNotify,
}: AdminQuestionsTabProps) {
  const [activeFilter, setActiveFilter] = useState<QuestionFilterId>('all');
  const [editingItem, setEditingItem] = useState<UserQuestionItem | null>(null);
  const [answerDraft, setAnswerDraft] = useState<string>('');
  const [placementDraft, setPlacementDraft] = useState<FaqPlacement>('none');
  const [publicQuestionDraft, setPublicQuestionDraft] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [emailFallbackInfo, setEmailFallbackInfo] = useState<{
    questionId: string;
    mailtoUrl: string;
    reason: 'missing_config' | 'error';
    detail?: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmModalDelete, setConfirmModalDelete] = useState<boolean>(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingItem) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        setEditingItem(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [editingItem, isSaving]);

  const counts = useMemo(() => {
    let pending = 0;
    let answered = 0;
    let faqGuide = 0;
    let faqGeneral = 0;

    for (const q of questions) {
      if (q.status === 'pending') pending += 1;
      if (q.status === 'answered') answered += 1;
      if (
        q.status === 'answered' &&
        (q.faqPlacement === 'guide' || q.faqPlacement === 'both')
      ) {
        faqGuide += 1;
      }
      if (
        q.status === 'answered' &&
        (q.faqPlacement === 'general' || q.faqPlacement === 'both')
      ) {
        faqGeneral += 1;
      }
    }

    return {
      all: questions.length,
      pending,
      answered,
      faqGuide,
      faqGeneral,
    };
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    switch (activeFilter) {
      case 'pending':
        return questions.filter((q) => q.status === 'pending');
      case 'answered':
        return questions.filter((q) => q.status === 'answered');
      case 'faq_guide':
        return questions.filter(
          (q) =>
            q.status === 'answered' &&
            (q.faqPlacement === 'guide' || q.faqPlacement === 'both')
        );
      case 'faq_general':
        return questions.filter(
          (q) =>
            q.status === 'answered' &&
            (q.faqPlacement === 'general' || q.faqPlacement === 'both')
        );
      default:
        return questions;
    }
  }, [activeFilter, questions]);

  const openEditor = (item: UserQuestionItem) => {
    setEditingItem(item);
    setAnswerDraft(item.answer ?? '');
    setPlacementDraft(item.faqPlacement);
    setPublicQuestionDraft(item.faqQuestionPublic || item.question);
    setModalError(null);
    setEmailFallbackInfo(null);
    setConfirmModalDelete(false);
  };

  const handleSaveAndOptionallyEmail = async (shouldSendEmail: boolean) => {
    if (!editingItem) return;
    setModalError(null);
    setEmailFallbackInfo(null);

    const trimmedAnswer = answerDraft.trim();
    if (!trimmedAnswer) {
      setModalError('Vui lòng nhập nội dung câu trả lời trước khi lưu.');
      return;
    }

    setIsSaving(true);
    try {
      const answeredBy =
        currentAdmin.displayName || currentAdmin.name || currentAdmin.username;
      const publicTitle =
        placementDraft === 'none'
          ? null
          : publicQuestionDraft.trim() || editingItem.question;

      const { item: savedItem } = await saveUserQuestionAnswer(editingItem.id, {
        answer: trimmedAnswer,
        faqPlacement: placementDraft,
        faqQuestionPublic: publicTitle,
        answeredBy,
      });

      if (savedItem) {
        setEditingItem(savedItem);
      }

      if (!shouldSendEmail) {
        await onRefresh();
        onNotify(
          'Đã lưu câu trả lời và cập nhật vị trí FAQ (không gửi lại email).'
        );
        setEditingItem(null);
        return;
      }

      const emailResult = await sendQuestionReplyEmail({
        toEmail: editingItem.askerEmail,
        toName: editingItem.askerName,
        question: editingItem.question,
        answer: trimmedAnswer,
      });

      if (emailResult.sent) {
        await markQuestionEmailSent(editingItem.id);
        await onRefresh();
        onNotify(
          `Đã lưu câu trả lời và gửi email thông báo thành công tới ${editingItem.askerEmail}.`
        );
        setEditingItem(null);
      } else {
        await onRefresh();
        setEmailFallbackInfo({
          questionId: editingItem.id,
          mailtoUrl: emailResult.mailtoUrl,
          reason: emailResult.reason,
          detail: emailResult.errorMessage,
        });
        onNotify(
          'Đã lưu câu trả lời thành công! Chưa thể gửi tự động qua EmailJS — bạn có thể bấm nút mở ứng dụng Mail bên dưới.'
        );
      }
    } catch {
      setModalError('Có lỗi xảy ra khi lưu câu trả lời. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsDeletingId(id);
    try {
      await deleteUserQuestion(id);
      if (editingItem?.id === id) {
        setEditingItem(null);
      }
      setConfirmDeleteId(null);
      await onRefresh();
      onNotify('Đã xóa câu hỏi khỏi danh sách Hỏi đáp & FAQ.');
    } catch {
      onNotify('Không thể xóa câu hỏi lúc này. Vui lòng thử lại.');
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleMarkSentManually = async (id: string) => {
    await markQuestionEmailSent(id);
    await onRefresh();
    onNotify('Đã đánh dấu câu hỏi là đã gửi email phản hồi.');
  };

  const filterChips: Array<{
    id: QuestionFilterId;
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'Tất cả', count: counts.all },
    { id: 'pending', label: 'Chờ trả lời', count: counts.pending },
    { id: 'answered', label: 'Đã trả lời', count: counts.answered },
    { id: 'faq_guide', label: 'Đang lên FAQ Hướng dẫn', count: counts.faqGuide },
    {
      id: 'faq_general',
      label: 'Đang lên FAQ Thường gặp',
      count: counts.faqGeneral,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header tổng quan mục Hỏi đáp & FAQ */}
      <section className="rounded-2xl bg-white border border-[#E6D5C3] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-dashed border-[#E6D5C3]">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#19338A] text-[#F5EFE6] flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-editorial-display text-lg sm:text-xl font-bold text-[#1E1C1A]">
                Hỏi đáp người dùng &amp; Phân luồng FAQ
              </h2>
              <p className="text-xs text-[#5A544C] leading-relaxed">
                Trả lời thắc mắc, gửi email thông báo tự động và chọn đưa câu
                hỏi hay lên FAQ Hướng dẫn hoặc Câu hỏi thường gặp.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                dataSource === 'supabase'
                  ? 'bg-[#3C5641]/10 text-[#3C5641] border-[#3C5641]/30'
                  : 'bg-[#FAF6EF] text-[#5A544C] border-[#1E1C1A]/20'
              }`}
            >
              {dataSource === 'supabase'
                ? 'Đồng bộ Supabase'
                : 'Lưu cục bộ (Fallback)'}
            </span>
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={isLoading}
              className="min-h-[36px] px-3.5 py-1.5 rounded-full border border-[#19338A]/30 bg-[#FAF6EF] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-xs font-bold transition-colors disabled:opacity-60"
            >
              {isLoading ? 'Đang tải...' : 'Làm mới danh sách'}
            </button>
          </div>
        </div>

        {/* Bộ lọc nhanh */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#5A544C] mr-1">
            <Filter className="w-3.5 h-3.5 text-[#AD2E24]" />
            <span>Lọc:</span>
          </span>
          {filterChips.map((chip) => {
            const isActive = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                    : 'bg-[#FAF6EF] text-[#1E1C1A] border-[#1E1C1A]/18 hover:border-[#19338A]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-[#F5EFE6]/20 text-[#F5EFE6]'
                      : chip.id === 'pending' && chip.count > 0
                        ? 'bg-[#EA652B] text-white'
                        : 'bg-[#EAE1D3] text-[#5A544C]'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Danh sách câu hỏi */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF6EF] border border-dashed border-[#1E1C1A]/22 p-10 text-center space-y-2.5">
          <span className="w-11 h-11 rounded-full bg-white border border-[#1E1C1A]/15 text-[#19338A] flex items-center justify-center mx-auto">
            <HelpCircle className="w-5 h-5" />
          </span>
          <p className="font-editorial-display text-base font-bold text-[#1E1C1A]">
            Chưa có câu hỏi nào trong bộ lọc này
          </p>
          <p className="text-xs text-[#5A544C] max-w-md mx-auto leading-relaxed">
            Khi người dùng gửi câu hỏi ở trang Hướng dẫn sử dụng hoặc trang Câu
            hỏi thường gặp, câu hỏi sẽ xuất hiện ngay tại đây để bạn trả lời và
            đưa lên FAQ.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((item) => {
            const placementMeta = getPlacementBadge(item.faqPlacement);
            const isPending = item.status === 'pending';
            const isConfirmingDelete = confirmDeleteId === item.id;
            const quickMailto =
              item.answer && item.askerEmail
                ? buildReplyMailtoUrl({
                    toEmail: item.askerEmail,
                    toName: item.askerName,
                    question: item.question,
                    answer: item.answer,
                  })
                : null;

            return (
              <article
                key={item.id}
                className={`rounded-2xl bg-white border p-5 shadow-2xs space-y-4 transition-colors ${
                  isPending
                    ? 'border-[#EA652B]/45 bg-[#FFFDF9]'
                    : 'border-[#E6D5C3]'
                }`}
              >
                {/* Hàng meta đầu thẻ */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-editorial-display text-base font-bold text-[#1E1C1A]">
                        {item.askerName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-[#19338A] break-all">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.askerEmail}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5A544C]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>
                          Gửi lúc {formatIsoTimestamp(item.createdAt)}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1E1C1A]">
                        {item.category === 'guide' ? (
                          <BookOpen className="w-3 h-3 text-[#19338A]" />
                        ) : (
                          <HelpCircle className="w-3 h-3 text-[#EA652B]" />
                        )}
                        <span>
                          {item.category === 'guide'
                            ? 'Cách sử dụng website'
                            : 'Dự án & Cộng đồng'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Huy hiệu trạng thái & vị trí FAQ */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${
                        isPending
                          ? 'bg-[#EA652B]/14 text-[#AD2E24] border-[#EA652B]/40'
                          : 'bg-[#3C5641]/12 text-[#3C5641] border-[#3C5641]/35'
                      }`}
                    >
                      {isPending ? (
                        <Clock className="w-3 h-3" />
                      ) : (
                        <CheckCircle className="w-3 h-3" />
                      )}
                      <span>{isPending ? 'Chờ trả lời' : 'Đã trả lời'}</span>
                    </span>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 ${placementMeta.className}`}
                    >
                      <Star className="w-3 h-3" />
                      <span>{placementMeta.label}</span>
                    </span>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 ${
                        item.emailSent
                          ? 'bg-[#19338A]/8 text-[#19338A] border-[#19338A]/25'
                          : 'bg-[#FAF6EF] text-[#7A736A] border-[#1E1C1A]/18'
                      }`}
                    >
                      <Mail className="w-3 h-3" />
                      <span>
                        {item.emailSent && item.emailSentAt
                          ? `Đã gửi mail lúc ${formatIsoTimestamp(item.emailSentAt)}`
                          : item.emailSent
                            ? 'Đã gửi mail'
                            : 'Chưa gửi mail'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Nội dung câu hỏi gốc */}
                <div className="rounded-xl bg-[#FAF6EF] border border-[#1E1C1A]/12 p-4 space-y-1.5">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#AD2E24]">
                    Câu hỏi của bạn đọc
                  </p>
                  <p className="text-sm text-[#1E1C1A] font-medium leading-relaxed whitespace-pre-line">
                    {item.question}
                  </p>
                </div>

                {/* Phần câu trả lời đã lưu (nếu có) */}
                {item.answer && (
                  <div className="rounded-xl bg-[#F5EFE6] border border-[#19338A]/18 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#19338A] inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#EA652B]" />
                        <span>Phản hồi của Góc Thợ Quanh Ta</span>
                      </p>
                      {item.answeredAt && (
                        <span className="text-[11px] text-[#5A544C]">
                          Cập nhật lúc {formatIsoTimestamp(item.answeredAt)}
                        </span>
                      )}
                    </div>

                    {item.faqPlacement !== 'none' &&
                      item.faqQuestionPublic &&
                      item.faqQuestionPublic !== item.question && (
                        <p className="text-xs text-[#5A544C]">
                          <strong className="text-[#1E1C1A]">
                            Tiêu đề công khai trên FAQ:
                          </strong>{' '}
                          {item.faqQuestionPublic}
                        </p>
                      )}

                    <p className="text-sm text-[#1E1C1A]/90 leading-relaxed whitespace-pre-line">
                      {item.answer}
                    </p>
                  </div>
                )}

                {/* Thanh nút hành động */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-[#E6D5C3]">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#19338A] hover:bg-[#132257] text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>
                        {isPending
                          ? 'Trả lời & Phân loại FAQ'
                          : 'Chỉnh sửa trả lời / FAQ'}
                      </span>
                    </button>

                    {quickMailto && !item.emailSent && (
                      <a
                        href={quickMailto}
                        onClick={() => void handleMarkSentManually(item.id)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-[#EA652B]/40 bg-[#FAF6EF] hover:bg-[#EA652B] text-[#AD2E24] hover:text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Mở Mail gửi ngay</span>
                      </a>
                    )}
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#AD2E24]">
                        Xác nhận xóa?
                      </span>
                      <button
                        type="button"
                        disabled={isDeletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="min-h-[34px] px-3 py-1 rounded-full bg-[#AD2E24] hover:bg-[#8E221A] text-white text-xs font-bold"
                      >
                        {isDeletingId === item.id ? 'Đang xóa...' : 'Xóa luôn'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-3 py-1 rounded-full border border-[#1E1C1A]/20 text-xs font-semibold text-[#5A544C] hover:bg-[#EAE1D3]/60"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="min-h-[36px] px-3 py-1.5 rounded-full border border-[#AD2E24]/25 text-[#AD2E24] hover:bg-[#AD2E24]/8 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Trả lời & Phân loại FAQ */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="answer-modal-title"
          className="fixed inset-0 z-[90] bg-[#1E1C1A]/55 flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSaving) {
              setEditingItem(null);
            }
          }}
        >
          <div className="w-full max-w-2xl bg-[#FAF6EF] border border-[#1E1C1A]/22 shadow-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden">
            {/* Đầu Modal */}
            <div className="px-6 py-4 bg-[#132257] text-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#EA652B]">
                  TRẢ LỜI &amp; PHÂN LOẠI FAQ
                </p>
                <h3
                  id="answer-modal-title"
                  className="font-editorial-display text-lg font-bold truncate"
                >
                  Phản hồi cho {editingItem.askerName}
                </h3>
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => setEditingItem(null)}
                className="px-3 py-1.5 rounded-full border border-[#F5EFE6]/30 text-xs font-semibold text-[#F5EFE6] hover:bg-[#F5EFE6]/10"
              >
                Đóng
              </button>
            </div>

            {/* Thân Modal */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Tóm tắt câu hỏi gốc */}
              <div className="bg-[#F5EFE6] border border-[#1E1C1A]/16 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A544C]">
                  <span className="font-semibold text-[#1E1C1A]">
                    {editingItem.askerName} ·{' '}
                    <span className="font-mono text-[#19338A]">
                      {editingItem.askerEmail}
                    </span>
                  </span>
                  <span>{formatIsoTimestamp(editingItem.createdAt)}</span>
                </div>
                <p className="text-sm text-[#1E1C1A] font-medium leading-relaxed whitespace-pre-line">
                  {editingItem.question}
                </p>
              </div>

              {/* 1. Ô nhập Nội dung câu trả lời */}
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-answer-textarea"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]"
                >
                  1. Nội dung câu trả lời{' '}
                  <span className="text-[#AD2E24]">*</span>
                </label>
                <textarea
                  id="admin-answer-textarea"
                  rows={5}
                  value={answerDraft}
                  onChange={(e) => setAnswerDraft(e.target.value)}
                  placeholder="Nhập câu trả lời chi tiết, thân thiện để gửi tới người dùng..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-sm text-[#1E1C1A] leading-relaxed resize-y"
                />
              </div>

              {/* 2. Bộ chọn 4 vị trí FAQ công khai */}
              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]">
                  2. Đưa vào mục FAQ công khai
                </span>
                <div
                  role="radiogroup"
                  aria-label="Chọn vị trí hiển thị FAQ"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {FAQ_PLACEMENT_OPTIONS.map((opt) => {
                    const selected = placementDraft === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setPlacementDraft(opt.value)}
                        className={`p-3.5 text-left border transition-colors space-y-1 ${
                          selected
                            ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                            : 'bg-white text-[#1E1C1A] border-[#1E1C1A]/18 hover:border-[#19338A]'
                        }`}
                      >
                        <p className="text-xs font-bold leading-snug">
                          {opt.title}
                        </p>
                        <p
                          className={`text-[11px] leading-relaxed ${
                            selected ? 'text-[#F5EFE6]/82' : 'text-[#5A544C]'
                          }`}
                        >
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Ô tùy chọn tiêu đề rút gọn hiển thị trên FAQ */}
              {placementDraft !== 'none' && (
                <div className="space-y-1.5 bg-[#F5EFE6] border border-dashed border-[#19338A]/35 p-4">
                  <label
                    htmlFor="admin-faq-public-title"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-[#19338A]"
                  >
                    3. Tiêu đề câu hỏi rút gọn hiển thị trên FAQ (tùy chọn)
                  </label>
                  <input
                    id="admin-faq-public-title"
                    type="text"
                    value={publicQuestionDraft}
                    onChange={(e) => setPublicQuestionDraft(e.target.value)}
                    placeholder="Mặc định lấy nguyên câu hỏi gốc..."
                    className="w-full min-h-[40px] px-3.5 py-2 bg-white border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-sm text-[#1E1C1A]"
                  />
                  <p className="text-[11px] text-[#5A544C]">
                    Cho phép biên tập lại câu hỏi cho ngắn gọn, chuẩn chính tả
                    trước khi hiển thị công khai (thông tin người hỏi luôn được
                    ẩn).
                  </p>
                </div>
              )}

              {modalError && (
                <p
                  role="alert"
                  className="px-3.5 py-2.5 bg-[#AD2E24]/8 border border-[#AD2E24]/30 text-xs font-semibold text-[#AD2E24]"
                >
                  {modalError}
                </p>
              )}

              {/* Khung dự phòng mở ứng dụng Mail 1 chạm nếu chưa cấu hình EmailJS */}
              {emailFallbackInfo && (
                <div className="bg-[#FFF8F2] border border-[#EA652B]/45 p-4 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#AD2E24] inline-flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-[#3C5641]" />
                      <span>
                        Câu trả lời đã được lưu thành công!{' '}
                        {emailFallbackInfo.reason === 'missing_config'
                          ? '(Chưa gắn khóa EmailJS trên môi trường này)'
                          : '(EmailJS tạm thời không gửi được)'}
                      </span>
                    </p>
                    <p className="text-xs text-[#5A544C] leading-relaxed">
                      Bạn có thể bấm nút bên dưới để mở ứng dụng Mail với nội
                      dung đã điền sẵn và gửi thông báo tới{' '}
                      <strong className="font-mono text-[#19338A]">
                        {editingItem.askerEmail}
                      </strong>{' '}
                      chỉ với 1 chạm.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={emailFallbackInfo.mailtoUrl}
                      onClick={() =>
                        void handleMarkSentManually(emailFallbackInfo.questionId)
                      }
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mở ứng dụng Mail để gửi ngay</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setEditingItem(null)}
                      className="min-h-[40px] px-4 py-2 rounded-full border border-[#1E1C1A]/20 text-xs font-semibold text-[#5A544C] hover:bg-[#EAE1D3]/60"
                    >
                      Đóng cửa sổ
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Chân Modal — 3 nút hành động */}
            <div className="px-6 py-4 bg-[#F5EFE6] border-t border-[#1E1C1A]/16 flex flex-wrap items-center justify-between gap-3 shrink-0">
              {confirmModalDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#AD2E24]">
                    Xác nhận xóa câu hỏi?
                  </span>
                  <button
                    type="button"
                    disabled={isSaving || isDeletingId === editingItem.id}
                    onClick={() => void handleDelete(editingItem.id)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#AD2E24] hover:bg-[#8E221A] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {isDeletingId === editingItem.id
                      ? 'Đang xóa...'
                      : 'Xóa luôn'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmModalDelete(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-full border border-[#1E1C1A]/20 text-xs font-semibold text-[#5A544C] hover:bg-[#EAE1D3]/60"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setConfirmModalDelete(true)}
                  className="min-h-[40px] px-3.5 py-2 rounded-full border border-[#AD2E24]/30 text-[#AD2E24] hover:bg-[#AD2E24]/8 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa câu hỏi</span>
                </button>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveAndOptionallyEmail(false)}
                  className="min-h-[42px] px-4 py-2 rounded-full border border-[#19338A]/35 bg-white hover:bg-[#19338A]/8 text-[#19338A] text-xs font-bold transition-colors disabled:opacity-60"
                >
                  Chỉ lưu (không gửi lại mail)
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveAndOptionallyEmail(true)}
                  className="min-h-[42px] px-5 py-2 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSaving
                      ? 'Đang xử lý...'
                      : 'Lưu & Gửi Email thông báo'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
