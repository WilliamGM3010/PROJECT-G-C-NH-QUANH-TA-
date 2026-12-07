import { useEffect, useState, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import type { AdminAccount } from '../types/artisan';
import {
  submitUserQuestion,
  type UserQuestionCategory,
} from '../services/userQuestionsService';

interface AskQuestionBoxProps {
  currentUser?: AdminAccount | null;
  defaultCategory?: UserQuestionCategory;
  heading?: string;
  subtitle?: string;
  onSubmitted?: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function extractInitialEmail(user?: AdminAccount | null): string {
  if (!user) return '';
  if (user.email && EMAIL_PATTERN.test(user.email.trim())) {
    return user.email.trim();
  }
  if (user.username && EMAIL_PATTERN.test(user.username.trim())) {
    return user.username.trim();
  }
  return '';
}

/**
 * Form "Đặt câu hỏi cho Góc Thợ Quanh Ta" — Saigon Editorial:
 * - 100% React Hooks được khai báo ở đầu component, trước mọi câu lệnh điều kiện.
 * - Lưu lên Supabase `public.user_questions` với fallback `localStorage`.
 */
export function AskQuestionBox({
  currentUser = null,
  defaultCategory = 'guide',
  heading = 'Đặt câu hỏi cho Góc Thợ Quanh Ta',
  subtitle = 'Chưa tìm thấy điều bạn cần? Hãy để lại câu hỏi — đội ngũ tụi mình sẽ trả lời và gửi thông báo trực tiếp về email của bạn.',
  onSubmitted,
}: AskQuestionBoxProps) {
  const [askerName, setAskerName] = useState<string>(
    () => currentUser?.displayName || currentUser?.name || ''
  );
  const [askerEmail, setAskerEmail] = useState<string>(() =>
    extractInitialEmail(currentUser)
  );
  const [category, setCategory] =
    useState<UserQuestionCategory>(defaultCategory);
  const [question, setQuestion] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  useEffect(() => {
    if (!currentUser) return;
    const autoName = (currentUser.displayName || currentUser.name || '').trim();
    const autoEmail = extractInitialEmail(currentUser);
    setAskerName((prev) => (prev.trim() ? prev : autoName));
    setAskerEmail((prev) => (prev.trim() ? prev : autoEmail));
  }, [currentUser]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = askerName.trim();
    const trimmedEmail = askerEmail.trim();
    const trimmedQuestion = question.trim();

    if (!trimmedName) {
      setErrorMessage('Vui lòng nhập họ tên của bạn để đội ngũ tiện xưng hô.');
      return;
    }

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage(
        'Vui lòng nhập địa chỉ email hợp lệ để nhận thông báo khi có câu trả lời.'
      );
      return;
    }

    if (trimmedQuestion.length < 10) {
      setErrorMessage(
        'Nội dung câu hỏi cần tối thiểu 10 ký tự để tụi mình hiểu rõ và hỗ trợ chính xác hơn.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await submitUserQuestion({
        askerName: trimmedName,
        askerEmail: trimmedEmail,
        category,
        question: trimmedQuestion,
      });
      setSubmittedEmail(trimmedEmail);
      setQuestion('');
      onSubmitted?.();
    } catch {
      setErrorMessage(
        'Không thể gửi câu hỏi ngay lúc này. Bạn vui lòng thử lại sau ít phút nhé.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="dat-cau-hoi"
      aria-labelledby="ask-question-heading"
      className="scroll-mt-24 border border-[#1E1C1A]/18 bg-[#FAF6EF] p-6 sm:p-8 lg:p-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cột giới thiệu bên trái */}
        <div className="lg:col-span-5 space-y-4">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24] inline-flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>HỎI ĐÁP CÙNG TEAM WHO</span>
          </p>

          <h2
            id="ask-question-heading"
            className="font-editorial-display text-2xl sm:text-3xl font-bold text-[#1E1C1A] tracking-tight leading-[1.24]"
          >
            {heading}
          </h2>

          <p className="text-sm text-[#5A544C] leading-relaxed">{subtitle}</p>

          <div className="pt-3 border-t border-dashed border-[#1E1C1A]/18 space-y-2.5 text-xs text-[#5A544C]">
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#19338A] shrink-0 mt-0.5" />
              <span>
                Phản hồi sẽ được gửi trực tiếp về email bạn đăng ký ngay khi
                đội ngũ biên tập trả lời.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <HelpCircle className="w-4 h-4 text-[#EA652B] shrink-0 mt-0.5" />
              <span>
                Những câu hỏi hữu ích cho cộng đồng sẽ được tổng hợp vào mục{' '}
                <strong className="text-[#1E1C1A]">Câu hỏi thường gặp</strong>{' '}
                (ẩn thông tin email cá nhân).
              </span>
            </div>
          </div>
        </div>

        {/* Cột biểu mẫu bên phải */}
        <div className="lg:col-span-7">
          {submittedEmail ? (
            <div
              role="status"
              className="border border-[#3C5641]/35 bg-[#F5EFE6] p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-full bg-[#3C5641] text-[#F5EFE6] flex items-center justify-center shrink-0">
                  <CheckCircle className="w-5 h-5" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-editorial-display text-xl font-bold text-[#1E1C1A]">
                    Cảm ơn bạn đã gửi câu hỏi!
                  </h3>
                  <p className="text-sm text-[#1E1C1A]/85 leading-relaxed">
                    Đã tiếp nhận câu hỏi! Đội ngũ Góc Thợ Quanh Ta sẽ trả lời và
                    gửi thông báo về email{' '}
                    <strong className="font-mono text-[#19338A] break-all">
                      {submittedEmail}
                    </strong>{' '}
                    của bạn.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-[#1E1C1A]/16">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedEmail(null);
                    setErrorMessage(null);
                  }}
                  className="min-h-[40px] px-4 py-2 rounded-full border border-[#19338A]/35 bg-[#FAF6EF] hover:bg-[#19338A] text-[#19338A] hover:text-[#F5EFE6] text-xs font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Đặt thêm câu hỏi khác</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="ask-question-name"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]"
                  >
                    Họ tên của bạn <span className="text-[#AD2E24]">*</span>
                  </label>
                  <input
                    id="ask-question-name"
                    type="text"
                    required
                    value={askerName}
                    onChange={(e) => setAskerName(e.target.value)}
                    placeholder="Ví dụ: Nguyễn Minh Anh"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5EFE6] border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-sm text-[#1E1C1A] placeholder:text-[#7A736A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="ask-question-email"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]"
                  >
                    Email nhận phản hồi{' '}
                    <span className="text-[#AD2E24]">*</span>
                  </label>
                  <input
                    id="ask-question-email"
                    type="email"
                    required
                    value={askerEmail}
                    onChange={(e) => setAskerEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5EFE6] border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-sm text-[#1E1C1A] placeholder:text-[#7A736A]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]">
                  Nhóm câu hỏi
                </span>
                <div
                  role="radiogroup"
                  aria-label="Chọn nhóm câu hỏi"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={category === 'guide'}
                    onClick={() => setCategory('guide')}
                    className={`min-h-[42px] px-4 py-2 border text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2 transition-colors ${
                      category === 'guide'
                        ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                        : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/22 hover:border-[#19338A]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>Cách sử dụng website</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={category === 'general'}
                    onClick={() => setCategory('general')}
                    className={`min-h-[42px] px-4 py-2 border text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2 transition-colors ${
                      category === 'general'
                        ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                        : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/22 hover:border-[#19338A]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>Dự án &amp; Cộng đồng</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ask-question-content"
                    className="block text-xs font-bold uppercase tracking-[0.06em] text-[#1E1C1A]"
                  >
                    Nội dung câu hỏi <span className="text-[#AD2E24]">*</span>
                  </label>
                  <span className="font-mono text-[11px] text-[#7A736A]">
                    {question.trim().length}/10+ ký tự
                  </span>
                </div>
                <textarea
                  id="ask-question-content"
                  rows={4}
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Bạn đang thắc mắc về cách tìm thợ, cách đề xuất tiệm mới, hay muốn tìm hiểu thêm về dự án Góc Thợ Quanh Ta?"
                  className="w-full px-3.5 py-2.5 bg-[#F5EFE6] border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-sm text-[#1E1C1A] placeholder:text-[#7A736A] leading-relaxed resize-y"
                />
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="px-3.5 py-2.5 bg-[#AD2E24]/8 border border-[#AD2E24]/30 text-xs font-semibold text-[#AD2E24]"
                >
                  {errorMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-[#7A736A]">
                  Email của bạn được bảo mật, chỉ dùng để gửi phản hồi câu hỏi.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] disabled:opacity-60 text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{isSubmitting ? 'Đang gửi câu hỏi...' : 'Gửi câu hỏi'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
