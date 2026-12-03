// Descarga páginas de la web de la FVF para la app, con caché compartida entre usuarios y pausas.
// Solo acepta páginas públicas de resultados, calendario, clasificación y actas de www.fvf-bff.eus.
import { admin, userFrom, limited, sleep, send } from './_lib.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const ALLOWED = /^\/pnfg\/NPcd\/NFG_(CmpJornada|VisCalendario_Vis|VisClasificacion|CmpPartido|CMP_Goleadores)$/;
const GAP = 4000;            // separación mínima entre dos peticiones a la FVF desde esta instancia
let last = 0;

function ttlFor(path) {
  if (/CmpPartido/.test(path)) return 7 * 24 * 3600e3;   // actas: casi no cambian
  if (/CmpJornada/.test(path)) return 3 * 60e3;          // jornada: corta, para seguir los partidos en directo
  return 15 * 60e3;                                       // calendario y clasificación
}

function decode(buf, ct) {
  let cs = (/charset=([\w-]+)/i.exec(ct || '') || [])[1];
  if (!cs) { const head = new TextDecoder('latin1').decode(buf.slice(0, 4096)); cs = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(head) || [])[1]; }
  cs = (cs || 'utf-8').toLowerCase();
  for (const c of [cs, 'iso-8859-15', 'latin1']) { try { return new TextDecoder(c).decode(buf); } catch { /* siguiente */ } }
  return Buffer.from(buf).toString('latin1');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido.' });
  const user = await userFrom(req);
  if (!user) return send(res, 401, { error: 'Tienes que entrar con tu cuenta.' });

  let u;
  try { u = new URL(String((req.body || {}).url || '')); } catch { return send(res, 400, { error: 'Enlace no válido.' }); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return send(res, 400, { error: 'Enlace no válido.' });
  if (!/^(www\.)?fvf-bff\.eus$/i.test(u.hostname) || !ALLOWED.test(u.pathname)) return send(res, 400, { error: 'Solo se pueden leer páginas de resultados, calendario, clasificación y actas de la FVF.' });
  u.protocol = 'https:'; u.hostname = 'www.fvf-bff.eus'; u.hash = '';
  const url = u.toString();

  // 1) caché compartida
  if (admin) {
    const { data } = await admin.from('fvf_cache').select('html,code,fetched_at').eq('url', url).maybeSingle();
    if (data && Date.now() - new Date(data.fetched_at).getTime() < ttlFor(u.pathname)) return send(res, 200, { html: data.html, code: data.code, cached: true });
  }

  // 2) límites para no saturar la web de la federación
  if (limited('fvf:' + user.id, 40, 3600e3)) return send(res, 429, { error: 'Has pedido muchas páginas en poco tiempo. Espera un rato.', block: true });
  const wait = last + GAP - Date.now(); if (wait > 0) await sleep(wait); last = Date.now();

  // 3) descarga
  let r;
  try {
    const ref = String((req.body || {}).ref || '');
    r = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'es-ES,es;q=0.9,eu;q=0.8', ...(/^https:\/\/www\.fvf-bff\.eus\//.test(ref) ? { Referer: ref } : {}) },
      signal: AbortSignal.timeout(25000), redirect: 'follow'
    });
  } catch {
    return send(res, 503, { error: 'La FVF no ha respondido.', block: true });
  }
  if ([403, 429, 503].includes(r.status)) return send(res, 429, { error: 'La FVF ha frenado las descargas.', block: true });
  if (!r.ok) return send(res, 502, { error: 'La web de la FVF respondió ' + r.status + '.' });
  const buf = new Uint8Array(await r.arrayBuffer());
  if (!buf.length) return send(res, 429, { error: 'La FVF no ha devuelto nada.', block: true });
  const html = decode(buf, r.headers.get('content-type'));

  if (admin) await admin.from('fvf_cache').upsert({ url, html, code: r.status, fetched_at: new Date().toISOString() });
  return send(res, 200, { html, code: r.status, cached: false });
}
