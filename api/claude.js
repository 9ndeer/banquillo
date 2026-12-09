// Claude (API de Anthropic) para leer actas subidas a mano y escribir los informes del rival.
// Solo funciona si ANTHROPIC_API_KEY está configurada en Vercel.
import { userFrom, limited, send } from './_lib.js';

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';                    // leer actas de texto
const MODEL_FILES = process.env.ANTHROPIC_MODEL_FILES || 'claude-sonnet-5-5';      // leer PDF y fotos de actas
const MODEL_REPORT = process.env.ANTHROPIC_MODEL_REPORT || 'claude-sonnet-5-5';    // informe exhaustivo del rival
const PER_DAY = Number(process.env.CLAUDE_DAILY_LIMIT || 60);
const IMG = /^image\/(jpeg|png|webp|gif)$/;

export default async function handler(req, res) {
  if (req.method === 'GET') return send(res, 200, { enabled: !!KEY });
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido.' });
  if (!KEY) return send(res, 503, { error: 'Claude no está activado en este servidor. Falta ANTHROPIC_API_KEY en Vercel.' });
  const user = await userFrom(req);
  if (!user) return send(res, 401, { error: 'Tienes que entrar con tu cuenta.' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(b.prompt || '');
  if (!prompt || prompt.length > 150000) return send(res, 400, { error: 'Consulta vacía o demasiado larga.' });
  const files = Array.isArray(b.files) ? b.files.slice(0, 6) : [];
  const content = [];
  for (const f of files) {
    const data = String(f.data || '');
    if (!data || data.length > 4.2e6) return send(res, 400, { error: 'Archivo vacío o demasiado grande.' });
    if (f.media === 'application/pdf') content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } });
    else if (IMG.test(f.media)) content.push({ type: 'image', source: { type: 'base64', media_type: f.media, data } });
    else return send(res, 400, { error: 'Tipo de archivo no admitido.' });
  }
  content.push({ type: 'text', text: prompt });
  const task = b.task === 'informe' ? 'informe' : 'acta';
  const model = task === 'informe' ? MODEL_REPORT : files.length ? MODEL_FILES : MODEL;
  if (limited('claude:' + user.id, PER_DAY, 24 * 3600e3)) return send(res, 429, { error: 'Has llegado al límite de consultas a Claude de hoy.', code: 'rate_limited' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: task === 'informe' ? 6000 : 4000, messages: [{ role: 'user', content }] }),
      signal: AbortSignal.timeout(170000)
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) return send(res, r.status === 429 ? 429 : 502, { error: (j && j.error && j.error.message) || 'Claude no ha respondido.', code: r.status === 429 ? 'rate_limited' : undefined });
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return send(res, 200, { text });
  } catch {
    return send(res, 504, { error: 'Claude ha tardado demasiado en responder.' });
  }
}
