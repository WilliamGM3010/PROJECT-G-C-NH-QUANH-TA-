import { useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Filter,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import type { AdminAccount, AppTab } from '../types/artisan';
import { AskQuestionBox } from './AskQuestionBox';
import { DynamicFaqList } from './DynamicFaqList';
import { VintageStamp } from './editorial/CraftDecor';
import { RedThreadDivider, RevealUp } from './editorial/MotionPrimitives';

interface FaqPageViewProps {
  currentUser?: AdminAccount | null;
  onNavigate: (tab: AppTab) => void;
}

type FaqSubTab = 'general' | 'guide';

/**
 * Trang Câu hỏi thường gặp (/cau-hoi-thuong-gap) — Saigon Editorial:
 * - 100% React Hooks đặt ở đầu component.
 * - 2 tab con lọc nhanh: Câu hỏi thường gặp chung (`general` + `both`) & Hỏi đáp hướng dẫn sử dụng (`guide` + `both`).
 * - Ô tìm kiếm từ khóa nhanh + Accordion tự đồng bộ Supabase + Khung đặt câu hỏi trực tiếp.
 */
export function FaqPageView({ currentUser = null, onNavigate }: FaqPageViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<FaqSubTab>('general');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleScrollToAskForm = () => {
    const el = document.getElementById('dat-cau-hoi');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-[#F5EFE6] text-[#1E1C1A] overflow-x-hidden">
      {/* Masthead Saigon Editorial */}
      <header className="relative bg-[#132257] text-[#F5EFE6] border-b border-[#1E1C1A]/20">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] font-semibold uppercase tracking-[0.12em] text-[#EA652B]">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">CÂU HỎI THƯỜNG GẶP</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">GÓC THỢ QUANH TA</span>
                </p>
                <VintageStamp label="FAQ · HỎI ĐÁP" tone="cream" />
              </div>

              <h1
                className="font-editorial-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.2] text-[#F5EFE6] text-balance"
                style={{ textWrap: 'balance' }}
              >
                Giải đáp mọi thắc mắc về{' '}
                <span className="text-[#EA652B]">Góc Thợ Quanh Ta</span>
              </h1>

              <p className="text-sm sm:text-base text-[#F5EFE6]/84 leading-relaxed max-w-2xl">
                Tổng hợp các câu hỏi phổ biến từ cộng đồng về dự án, cách sử
                dụng bản đồ tìm cô chú thợ và quy trình đóng góp dữ liệu minh
                bạch.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleScrollToAskForm}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#EA652B] hover:bg-[#D4551F] text-[#F5EFE6] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Đặt câu hỏi ngay</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#F5EFE6]/35 hover:bg-[#F5EFE6]/10 text-[#F5EFE6] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Xem Hướng dẫn sử dụng</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 md:py-14 space-y-14 md:space-y-16 pb-24 lg:pb-20">
        {/* Bộ lọc 2 tab con + ô tìm kiếm từ khóa nhanh */}
        <RevealUp>
          <section aria-label="Tra cứu câu hỏi thường gặp" className="space-y-6">
            <div className="border border-[#1E1C1A]/18 bg-[#FAF6EF] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* 2 tab con */}
              <div
                role="tablist"
                aria-label="Phân loại câu hỏi thường gặp"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSubTab === 'general'}
                  onClick={() => setActiveSubTab('general')}
                  className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-[13px] font-bold inline-flex items-center gap-2 border transition-colors whitespace-nowrap ${
                    activeSubTab === 'general'
                      ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                      : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/20 hover:border-[#19338A]'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>Câu hỏi thường gặp chung</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSubTab === 'guide'}
                  onClick={() => setActiveSubTab('guide')}
                  className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-[13px] font-bold inline-flex items-center gap-2 border transition-colors whitespace-nowrap ${
                    activeSubTab === 'guide'
                      ? 'bg-[#19338A] text-[#F5EFE6] border-[#19338A]'
                      : 'bg-[#F5EFE6] text-[#1E1C1A] border-[#1E1C1A]/20 hover:border-[#19338A]'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Hỏi đáp hướng dẫn sử dụng</span>
                </button>
              </div>

              {/* Ô tìm kiếm từ khóa nhanh */}
              <div className="relative w-full lg:w-80">
                <Filter className="w-4 h-4 text-[#7A736A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm nhanh theo từ khóa (GPS, giá, đề xuất...)"
                  aria-label="Tìm kiếm câu hỏi thường gặp"
                  className="w-full min-h-[40px] pl-10 pr-3.5 py-2 bg-[#F5EFE6] border border-[#1E1C1A]/22 focus:border-[#19338A] focus:outline-none text-xs sm:text-sm text-[#1E1C1A] placeholder:text-[#7A736A]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-[11px] font-bold uppercase tracking-[0.12em] text-[#AD2E24]">
                  {activeSubTab === 'general'
                    ? 'CHUYÊN MỤC · DỰ ÁN & CỘNG ĐỒNG'
                    : 'CHUYÊN MỤC · HƯỚNG DẪN SỬ DỤNG WEBSITE'}
                </p>
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-semibold text-[#19338A] hover:text-[#EA652B] underline"
                  >
                    Xóa từ khóa lọc
                  </button>
                )}
              </div>

              <DynamicFaqList
                placement={activeSubTab}
                searchQuery={searchQuery}
                onNavigate={onNavigate}
              />
            </div>
          </section>
        </RevealUp>

        <RedThreadDivider />

        {/* Khung đặt câu hỏi trực tiếp ở ngay bên dưới */}
        <RevealUp>
          <AskQuestionBox
            currentUser={currentUser}
            defaultCategory={activeSubTab}
          />
        </RevealUp>
      </div>
    </div>
  );
}
