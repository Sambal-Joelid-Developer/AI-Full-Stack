// Satu-satunya tempat yang menghubungi layanan AI. Bawaannya Groq, tapi bisa layanan lain
// yang format API-nya sama dengan OpenAI dan mendukung json_schema.
const TIMEOUT = 15_000;
const DEFAULT_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'openai/gpt-oss-20b';

const ANSWER_FORMAT = {
  type: 'json_schema',
  json_schema: {
    name: 'jawaban',
    strict: true,
    schema: {
      type: 'object',
      properties: { balasan: { type: 'string' }, butuh_admin: { type: 'boolean' } },
      required: ['balasan', 'butuh_admin'],
      additionalProperties: false,
    },
  },
};

export const isAiReady = () => Boolean(process.env.AI_API_KEY);

export const askAi = async (messages) => {
  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_URL).replace(/\/+$/, '');
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.AI_MODEL || DEFAULT_MODEL,
      messages,
      temperature: 0.2,
      max_completion_tokens: 800,
      response_format: ANSWER_FORMAT,
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`Layanan AI menjawab kode ${response.status}.`);

  const content = (await response.json())?.choices?.[0]?.message?.content;
  const { balasan, butuh_admin } = JSON.parse(content ?? 'null') ?? {};
  if (typeof balasan !== 'string') throw new Error('Jawaban layanan AI tidak bisa dibaca.');
  return { text: balasan.trim(), needsAdmin: Boolean(butuh_admin) };
};
