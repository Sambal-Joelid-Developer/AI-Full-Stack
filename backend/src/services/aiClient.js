import { setTimeout as wait } from 'node:timers/promises';

// Satu-satunya tempat yang menghubungi layanan AI. Bawaannya Groq, tapi bisa layanan lain
// yang format API-nya sama dengan OpenAI dan mendukung json_schema.
const TIMEOUT = 15_000;
const MAX_RETRY_WAIT = 30;
const DEFAULT_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'openai/gpt-oss-20b';

const ANSWER_FORMAT = {
  name: 'jawaban',
  properties: { balasan: { type: 'string' }, butuh_admin: { type: 'boolean' } },
};

export const isAiReady = () => Boolean(process.env.AI_API_KEY);

const request = (messages, { name, properties }) => {
  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_URL).replace(/\/+$/, '');
  return fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.AI_MODEL || DEFAULT_MODEL,
      messages,
      temperature: 0.2,
      max_completion_tokens: 800,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name,
          strict: true,
          schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
        },
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
};

// Dua gangguan yang biasanya hilang sendiri: jatah per menit habis, dan AI gagal menyusun JSON.
// Mengembalikan jeda dalam detik, atau null kalau percuma dicoba lagi (misalnya jatah harian habis).
const getRetryWait = async (response) => {
  if (response.status === 429) {
    const seconds = Number(response.headers.get('retry-after') ?? NaN);
    return seconds <= MAX_RETRY_WAIT ? seconds : null;
  }
  if (response.status !== 400) return null;
  const { error } = await response.json().catch(() => ({}));
  return error?.code === 'json_validate_failed' ? 0 : null;
};

// Menjawab dengan objek yang isinya sesuai format: { name, properties }.
export const askJson = async (messages, format) => {
  let response = await request(messages, format);
  const retryWait = response.ok ? null : await getRetryWait(response);
  if (retryWait !== null) {
    await wait(retryWait * 1000);
    response = await request(messages, format);
  }
  if (!response.ok) throw new Error(`Layanan AI menjawab kode ${response.status}.`);

  const content = (await response.json())?.choices?.[0]?.message?.content;
  return JSON.parse(content ?? 'null') ?? {};
};

export const askAi = async (messages) => {
  const { balasan, butuh_admin } = await askJson(messages, ANSWER_FORMAT);
  if (typeof balasan !== 'string') throw new Error('Jawaban layanan AI tidak bisa dibaca.');
  return { text: balasan.trim(), needsAdmin: Boolean(butuh_admin) };
};
