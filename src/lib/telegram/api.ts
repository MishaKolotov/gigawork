import { env } from '@/lib/env';

function api(method: string) {
  return `https://api.telegram.org/bot${env().TELEGRAM_BOT_TOKEN}/${method}`;
}

async function call<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(api(method), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) throw new Error(`telegram ${method}: ${json.description}`);
  return json.result;
}

export async function sendMessage(
  text: string,
  opts: { replyMarkup?: unknown; replyTo?: number } = {},
): Promise<number> {
  const result = await call<{ message_id: number }>('sendMessage', {
    chat_id: env().TELEGRAM_CHAT_ID,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(opts.replyMarkup ? { reply_markup: opts.replyMarkup } : {}),
    ...(opts.replyTo ? { reply_parameters: { message_id: opts.replyTo } } : {}),
  });
  return result.message_id;
}

export async function answerCallbackQuery(id: string, text?: string): Promise<void> {
  await call('answerCallbackQuery', { callback_query_id: id, ...(text ? { text } : {}) });
}

export async function sendDocument(
  doc: Uint8Array,
  filename: string,
  opts: { caption?: string; replyTo?: number } = {},
): Promise<void> {
  const form = new FormData();
  form.append('chat_id', env().TELEGRAM_CHAT_ID);
  const blob = new Blob([doc as BlobPart], { type: 'application/pdf' });
  form.append('document', blob, filename);
  if (opts.caption) form.append('caption', opts.caption);
  if (opts.replyTo) {
    form.append('reply_parameters', JSON.stringify({ message_id: opts.replyTo }));
  }
  const res = await fetch(api('sendDocument'), { method: 'POST', body: form });
  const json = (await res.json()) as { ok: boolean; description?: string };
  if (!json.ok) throw new Error(`telegram sendDocument: ${json.description}`);
}
