// Informes con Claude (API de Anthropic). Solo funciona si ANTHROPIC_API_KEY está configurada en Vercel.
import { userFrom, limited, send } from './_lib.js';

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const PER_DAY = Number(process.env.CLAUDE_DAILY_LIMIT || 40);

export default async function handler(req, res) {
  if (req.method === 'GET') return send(res, 200, { enabled: !!KEY });
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido.' });
  if (!KEY) return send(res, 503, { error: 'Los informes con Claude no están activados en este servidor.' });
  const user = await userFrom(req);
  if (!user) return send(res, 401, { error: 'Tienes que entrar con tu cuenta.' });
  const prompt = String((req.body || {}).prompt || '');
  if (!prompt || prompt.length > 40000) return send(res, 400, { error: 'Consulta vacía o demasiado larga.' });
  if (limited('claude:' + user.id, PER_DAY, 24 * 3600e3)) return send(res, 429, { error: 'Has llegado al límite de informes de hoy.', code: 'rate_limited' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(55000)
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) return send(res, r.status === 429 ? 429 : 502, { error: (j && j.error && j.error.message) || 'Claude no ha respondido.', code: r.status === 429 ? 'rate_limited' : undefined });
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return send(res, 200, { text });
  } catch {
    return send(res, 504, { error: 'Claude ha tardado demasiado en responder.' });
  }
}
