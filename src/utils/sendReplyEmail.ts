export interface SendReplyEmailParams {
  toEmail: string;
  toName: string;
  question: string;
  answer: string;
}

export type SendReplyEmailResult =
  | {
      sent: true;
      mailtoUrl: string;
    }
  | {
      sent: false;
      reason: 'missing_config' | 'error';
      mailtoUrl: string;
      errorMessage?: string;
    };

export function buildReplyMailtoUrl({
  toEmail,
  toName,
  question,
  answer,
}: SendReplyEmailParams): string {
  const safeName = toName.trim() || 'bạn';
  const subject = '[Góc Thợ Quanh Ta] Phản hồi câu hỏi của bạn';
  const bodyLines = [
    `Chào ${safeName},`,
    '',
    'Cảm ơn bạn đã gửi câu hỏi đến Góc Thợ Quanh Ta.',
    '',
    '--- Câu hỏi của bạn ---',
    question.trim(),
    '',
    '--- Phản hồi từ đội ngũ Góc Thợ Quanh Ta ---',
    answer.trim(),
    '',
    'Thân mến,',
    'Đội ngũ Góc Thợ Quanh Ta (Team WHO · FTU2)',
  ];

  const params = new URLSearchParams({
    subject,
    body: bodyLines.join('\n'),
  });

  return `mailto:${encodeURIComponent(toEmail.trim())}?${params
    .toString()
    .replace(/\+/g, '%20')}`;
}

export async function sendQuestionReplyEmail(
  params: SendReplyEmailParams
): Promise<SendReplyEmailResult> {
  const mailtoUrl = buildReplyMailtoUrl(params);

  const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID ?? '').trim();
  const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? '').trim();
  const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? '').trim();

  if (!serviceId || !templateId || !publicKey) {
    return {
      sent: false,
      reason: 'missing_config',
      mailtoUrl,
    };
  }

  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: params.toEmail.trim(),
          to_name: params.toName.trim() || 'Bạn đọc',
          question: params.question.trim(),
          answer: params.answer.trim(),
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      return {
        sent: false,
        reason: 'error',
        mailtoUrl,
        errorMessage: errorText || `HTTP ${response.status}`,
      };
    }

    return {
      sent: true,
      mailtoUrl,
    };
  } catch (err) {
    return {
      sent: false,
      reason: 'error',
      mailtoUrl,
      errorMessage:
        err instanceof Error ? err.message : 'Không thể kết nối EmailJS API.',
    };
  }
}
