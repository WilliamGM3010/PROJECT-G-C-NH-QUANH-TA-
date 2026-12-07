import { isSupabaseConfigured, supabase } from '../supabaseClient';

export type UserQuestionCategory = 'guide' | 'general';
export type UserQuestionStatus = 'pending' | 'answered';
export type FaqPlacement = 'none' | 'guide' | 'general' | 'both';

export interface UserQuestionItem {
  id: string;
  askerName: string;
  askerEmail: string;
  category: UserQuestionCategory;
  question: string;
  status: UserQuestionStatus;
  answer: string | null;
  answeredAt: string | null;
  answeredBy: string | null;
  faqPlacement: FaqPlacement;
  faqQuestionPublic: string | null;
  faqOrder: number;
  emailSent: boolean;
  emailSentAt: string | null;
  createdAt: string;
}

export const USER_QUESTIONS_STORAGE_KEY = 'gtqt_user_questions';
export const USER_QUESTIONS_UPDATED_EVENT = 'gtqt:user-questions-updated';

function emitQuestionsUpdated(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(USER_QUESTIONS_UPDATED_EVENT));
  } catch {
    // Ignore custom event dispatch failures
  }
}

function generateLocalQuestionId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `uq_${Date.now()}_${rand}`;
}

function normalizeCategory(raw: unknown): UserQuestionCategory {
  return raw === 'guide' ? 'guide' : 'general';
}

function normalizeStatus(raw: unknown): UserQuestionStatus {
  return raw === 'answered' ? 'answered' : 'pending';
}

function normalizePlacement(raw: unknown): FaqPlacement {
  if (raw === 'guide' || raw === 'general' || raw === 'both') return raw;
  return 'none';
}

function mapRowToQuestion(row: Record<string, unknown>): UserQuestionItem {
  const rawOrder = Number(row.faq_order ?? row.faqOrder ?? 100);
  return {
    id: String(row.id ?? generateLocalQuestionId()),
    askerName: String(
      row.asker_name ?? row.askerName ?? row.name ?? 'Bạn đọc ẩn danh'
    ).trim(),
    askerEmail: String(row.asker_email ?? row.askerEmail ?? row.email ?? '').trim(),
    category: normalizeCategory(row.category),
    question: String(row.question ?? '').trim(),
    status: normalizeStatus(row.status),
    answer:
      typeof row.answer === 'string' && row.answer.trim()
        ? row.answer.trim()
        : null,
    answeredAt:
      typeof row.answered_at === 'string'
        ? row.answered_at
        : typeof row.answeredAt === 'string'
          ? row.answeredAt
          : null,
    answeredBy:
      typeof row.answered_by === 'string'
        ? row.answered_by
        : typeof row.answeredBy === 'string'
          ? row.answeredBy
          : null,
    faqPlacement: normalizePlacement(row.faq_placement ?? row.faqPlacement),
    faqQuestionPublic:
      typeof row.faq_question_public === 'string' &&
      row.faq_question_public.trim()
        ? row.faq_question_public.trim()
        : typeof row.faqQuestionPublic === 'string' &&
            row.faqQuestionPublic.trim()
          ? row.faqQuestionPublic.trim()
          : null,
    faqOrder: Number.isFinite(rawOrder) ? rawOrder : 100,
    emailSent: Boolean(row.email_sent ?? row.emailSent ?? false),
    emailSentAt:
      typeof row.email_sent_at === 'string'
        ? row.email_sent_at
        : typeof row.emailSentAt === 'string'
          ? row.emailSentAt
          : null,
    createdAt:
      typeof row.created_at === 'string'
        ? row.created_at
        : typeof row.createdAt === 'string'
          ? row.createdAt
          : new Date().toISOString(),
  };
}

export function loadLocalUserQuestions(): UserQuestionItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USER_QUESTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object')
      )
      .map(mapRowToQuestion);
  } catch {
    return [];
  }
}

export function saveLocalUserQuestions(items: UserQuestionItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      USER_QUESTIONS_STORAGE_KEY,
      JSON.stringify(items)
    );
  } catch {
    // Ignore quota/storage errors
  }
}

function sortAllQuestions(items: UserQuestionItem[]): UserQuestionItem[] {
  return [...items].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'pending' ? -1 : 1;
    }
    return (
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });
}

function sortPublicFaqItems(items: UserQuestionItem[]): UserQuestionItem[] {
  return [...items].sort((a, b) => {
    if (a.faqOrder !== b.faqOrder) return a.faqOrder - b.faqOrder;
    const aTime = a.answeredAt ? new Date(a.answeredAt).getTime() : 0;
    const bTime = b.answeredAt ? new Date(b.answeredAt).getTime() : 0;
    return bTime - aTime;
  });
}

export async function submitUserQuestion(payload: {
  askerName: string;
  askerEmail: string;
  category: UserQuestionCategory;
  question: string;
}): Promise<{ item: UserQuestionItem; source: 'supabase' | 'local' }> {
  const nowIso = new Date().toISOString();
  const cleanName = payload.askerName.trim();
  const cleanEmail = payload.askerEmail.trim();
  const cleanQuestion = payload.question.trim();

  const localFallbackItem: UserQuestionItem = {
    id: generateLocalQuestionId(),
    askerName: cleanName,
    askerEmail: cleanEmail,
    category: payload.category,
    question: cleanQuestion,
    status: 'pending',
    answer: null,
    answeredAt: null,
    answeredBy: null,
    faqPlacement: 'none',
    faqQuestionPublic: null,
    faqOrder: 100,
    emailSent: false,
    emailSentAt: null,
    createdAt: nowIso,
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('user_questions')
        .insert({
          asker_name: cleanName,
          asker_email: cleanEmail,
          category: payload.category,
          question: cleanQuestion,
          status: 'pending',
          faq_placement: 'none',
          faq_order: 100,
          email_sent: false,
        })
        .select('*')
        .single();

      if (!error && data) {
        const mapped = mapRowToQuestion(data as Record<string, unknown>);
        const currentLocal = loadLocalUserQuestions().filter(
          (q) => q.id !== mapped.id
        );
        saveLocalUserQuestions([mapped, ...currentLocal]);
        emitQuestionsUpdated();
        return { item: mapped, source: 'supabase' };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  const existing = loadLocalUserQuestions();
  saveLocalUserQuestions([localFallbackItem, ...existing]);
  emitQuestionsUpdated();
  return { item: localFallbackItem, source: 'local' };
}

export async function fetchAllUserQuestions(): Promise<{
  items: UserQuestionItem[];
  source: 'supabase' | 'local';
}> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('user_questions')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = sortAllQuestions(
          data.map((row) => mapRowToQuestion(row as Record<string, unknown>))
        );
        saveLocalUserQuestions(mapped);
        return { items: mapped, source: 'supabase' };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  return {
    items: sortAllQuestions(loadLocalUserQuestions()),
    source: 'local',
  };
}

export async function fetchPublicFaqQuestions(
  placement: 'guide' | 'general'
): Promise<{ items: UserQuestionItem[]; source: 'supabase' | 'local' }> {
  const allowedPlacements: FaqPlacement[] = [placement, 'both'];

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('user_questions')
        .select('*')
        .eq('status', 'answered')
        .in('faq_placement', allowedPlacements)
        .order('faq_order', { ascending: true })
        .order('answered_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = sortPublicFaqItems(
          data
            .map((row) => mapRowToQuestion(row as Record<string, unknown>))
            .filter((item) => Boolean(item.answer))
        );
        return { items: mapped, source: 'supabase' };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  const localItems = loadLocalUserQuestions().filter(
    (item) =>
      item.status === 'answered' &&
      Boolean(item.answer) &&
      allowedPlacements.includes(item.faqPlacement)
  );
  return {
    items: sortPublicFaqItems(localItems),
    source: 'local',
  };
}

export async function saveUserQuestionAnswer(
  id: string,
  payload: {
    answer: string;
    faqPlacement: FaqPlacement;
    faqQuestionPublic?: string | null;
    faqOrder?: number;
    answeredBy?: string | null;
    emailSent?: boolean;
    emailSentAt?: string | null;
  }
): Promise<{ item: UserQuestionItem | null; source: 'supabase' | 'local' }> {
  const nowIso = new Date().toISOString();
  const cleanAnswer = payload.answer.trim();
  const cleanPublicQuestion =
    payload.faqPlacement === 'none'
      ? null
      : payload.faqQuestionPublic?.trim() || null;

  const updateFields: Record<string, unknown> = {
    answer: cleanAnswer,
    status: 'answered',
    answered_at: nowIso,
    faq_placement: payload.faqPlacement,
    faq_question_public: cleanPublicQuestion,
  };

  if (typeof payload.faqOrder === 'number' && Number.isFinite(payload.faqOrder)) {
    updateFields.faq_order = payload.faqOrder;
  }
  if (payload.answeredBy !== undefined) {
    updateFields.answered_by = payload.answeredBy;
  }
  if (payload.emailSent !== undefined) {
    updateFields.email_sent = payload.emailSent;
  }
  if (payload.emailSentAt !== undefined) {
    updateFields.email_sent_at = payload.emailSentAt;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('user_questions')
        .update(updateFields)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        const mapped = mapRowToQuestion(data as Record<string, unknown>);
        const local = loadLocalUserQuestions();
        const exists = local.some((q) => q.id === id);
        const nextLocal = exists
          ? local.map((q) => (q.id === id ? mapped : q))
          : [mapped, ...local];
        saveLocalUserQuestions(nextLocal);
        emitQuestionsUpdated();
        return { item: mapped, source: 'supabase' };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  const local = loadLocalUserQuestions();
  let updatedItem: UserQuestionItem | null = null;
  const nextLocal = local.map((q) => {
    if (q.id !== id) return q;
    updatedItem = {
      ...q,
      answer: cleanAnswer,
      status: 'answered',
      answeredAt: q.answeredAt || nowIso,
      answeredBy:
        payload.answeredBy !== undefined ? payload.answeredBy : q.answeredBy,
      faqPlacement: payload.faqPlacement,
      faqQuestionPublic: cleanPublicQuestion,
      faqOrder:
        typeof payload.faqOrder === 'number' && Number.isFinite(payload.faqOrder)
          ? payload.faqOrder
          : q.faqOrder,
      emailSent:
        payload.emailSent !== undefined ? payload.emailSent : q.emailSent,
      emailSentAt:
        payload.emailSentAt !== undefined ? payload.emailSentAt : q.emailSentAt,
    };
    return updatedItem;
  });
  saveLocalUserQuestions(nextLocal);
  emitQuestionsUpdated();
  return { item: updatedItem, source: 'local' };
}

export async function markQuestionEmailSent(
  id: string,
  sentAtIso = new Date().toISOString()
): Promise<{ item: UserQuestionItem | null; source: 'supabase' | 'local' }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('user_questions')
        .update({
          email_sent: true,
          email_sent_at: sentAtIso,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        const mapped = mapRowToQuestion(data as Record<string, unknown>);
        const local = loadLocalUserQuestions();
        const nextLocal = local.map((q) => (q.id === id ? mapped : q));
        saveLocalUserQuestions(nextLocal);
        emitQuestionsUpdated();
        return { item: mapped, source: 'supabase' };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  const local = loadLocalUserQuestions();
  let updatedItem: UserQuestionItem | null = null;
  const nextLocal = local.map((q) => {
    if (q.id !== id) return q;
    updatedItem = {
      ...q,
      emailSent: true,
      emailSentAt: sentAtIso,
    };
    return updatedItem;
  });
  saveLocalUserQuestions(nextLocal);
  emitQuestionsUpdated();
  return { item: updatedItem, source: 'local' };
}

export async function deleteUserQuestion(
  id: string
): Promise<{ source: 'supabase' | 'local' }> {
  let source: 'supabase' | 'local' = 'local';

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('user_questions')
        .delete()
        .eq('id', id);

      if (!error) {
        source = 'supabase';
      }
    } catch {
      source = 'local';
    }
  }

  const nextLocal = loadLocalUserQuestions().filter((q) => q.id !== id);
  saveLocalUserQuestions(nextLocal);
  emitQuestionsUpdated();
  return { source };
}
