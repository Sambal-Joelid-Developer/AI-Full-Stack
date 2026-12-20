import { setTimeout as wait } from 'node:timers/promises';

// Satu-satunya tempat yang menghubungi layanan tim AI (model stok dan ringkasan Gemini). Boleh tidak dipakai:
// tanpa AI_SERVICE_API_KEY, halaman Prediksi jalan dengan rata-rata 28 hari dan ringkasan dari AI_API_KEY.
const DEFAULT_URL = 'https://hafourenai-sambal-joelid-ai.hf.space';
// Kalau terlalu lama, halaman memakai rata-rata 28 hari, jadi tidak perlu ditunggu sampai layanannya bangun.
const FORECAST_TIMEOUT = 25_000;
const SUMMARY_TIMEOUT = 25_000;
const RETRY_WAIT = 3_000;
const RETRYABLE = [502, 503, 504];

// Spasi atau baris baru sering ikut tersalin waktu kunci ditempel di Vercel.
const getKey = () => process.env.AI_SERVICE_API_KEY?.trim() ?? '';
export const isStockModelReady = () => Boolean(getKey());

const post = async (path, body, timeout) => {
  const baseUrl = (process.env.AI_SERVICE_URL?.trim() || DEFAULT_URL).replace(/\/+$/, '');
  const request = () => fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': getKey() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });

  let response = await request();
  if (RETRYABLE.includes(response.status)) {
    await wait(RETRY_WAIT);
    response = await request();
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(`Layanan AI menjawab kode ${response.status} (${result?.error?.kode ?? 'tanpa kode'}).`);
  return result;
};

export const requestForecast = (body) => post('/api/v1/forecast', body, FORECAST_TIMEOUT);
export const requestSummary = (body) => post('/api/v1/narasi', body, SUMMARY_TIMEOUT);
