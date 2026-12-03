// Descarga páginas de la web de la FVF para la app, con caché compartida entre usuarios y un ritmo común para todo Banquillo.
// Solo acepta páginas públicas de resultados, calendario, clasificación y actas de www.fvf-bff.eus.
import { admin, userFrom, limited, sleep, send } from './_lib.js';
import { getState, saveState, hitsIn } from './_fvfstate.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const ALLOWED = /^\/pnfg\/NPcd\/NFG_(CmpJornada|VisCalendario_Vis|VisClasificacion|CmpPartido|CMP_Goleadores)$/;
const GAP = 8000;              // separación mínima entre dos peticiones a la FVF, para todo Banquillo
const MAX_WAIT = 12000;        // lo que una petición espera su turno; si hay más cola, se le dice al cliente que vuelva luego
const PER_HOUR = 60;           // tope global de peticiones a la FVF por hora (para todos los entrenadores juntos)
const USER_PER_HOUR = 45;      // tope por entrenador

function ttlFor(path) {
  if (/CmpPartido/.test(path)) return 7 * 24 * 3600e3;   // actas: casi no cambian
  if (/CmpJornada/.test(path)) return 25 * 60e3;         // jornada: los días de partido se mira cada 30 min
  return 30 * 60e3;                                       // calendario y clasificación
}

function decode(buf, ct) {
  let cs = (/charset=([\w-]+)/i.exec(ct || '') || [])[1];
  if (!cs) { const head = new TextDecoder('latin1').decode(buf.slice(0, 4096)); cs = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(head) || [])[1]; }
  cs = (cs || 'utf-8').toLowerCase();
  for (const c of [cs, 'iso-8859-15', 'latin1']) { try { return new TextDecoder(c).decode(buf); } catch { /* siguiente */ } }
  return Buffer.from(buf).toString('latin1');
}

// Guarda las cookies que manda la FVF para reenviarlas, como haría un navegador.
function mergeCookies(old, res) {
  const jar = {};
  for (const p of String(old || '').split(/;\s*/)) { const i = p.indexOf('='); if (i > 0) jar[p.slice(0, i)] = p.slice(i + 1); }
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
  for (const c of list) { const kv = String(c).split(';')[0]; const i = kv.indexOf('='); if (i > 0) jar[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); }
  return Object.entries(jar).slice(0, 20).map(([k, v]) => k + '=' + v).join('; ');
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
  const now = Date.now();

  // 1) caché compartida
  let cached = null;
  if (admin) {
    const { data } = await admin.from('fvf_cache').select('html,code,fetched_at').eq('url', url).maybeSingle();
    if (data) {
      cached = data;
      if (now - new Date(data.fetched_at).getTime() < ttlFor(u.pathname)) return send(res, 200, { html: data.html, code: data.code, cached: true });
    }
  }
  const stale = (why, extra) => cached
    ? send(res, 200, { html: cached.html, code: cached.code, cached: true, stale: true, why })
    : send(res, 429, { block: true, ...extra });

  const st = admin ? await getState() : { next: 0, until: 0, hits: [], blocks: [] };

  // 2) si la FVF nos ha frenado, nadie vuelve a llamarla hasta que pase la pausa
  if (st.until > now) return stale('fvf', { reason: 'fvf', retry: st.until, error: 'La FVF ha frenado las descargas. Sigue sola cuando pase la pausa.' });

  // 3) topes propios: por entrenador y para todo Banquillo
  if (limited('fvf:' + user.id, USER_PER_HOUR, 3600e3)) return stale('limit', { reason: 'limit', retry: now + 15 * 60e3, error: 'Has pedido muchas páginas esta hora. Banquillo frena para que la FVF no bloquee.' });
  if (hitsIn(st, 3600e3) >= PER_HOUR) { const oldest = st.hits.filter(t => now - t < 3600e3).sort((a, b) => a - b)[0] || now; return stale('limit', { reason: 'limit', retry: oldest + 3600e3, error: 'Banquillo ya ha hecho muchas peticiones a la FVF esta hora. Sigue sola en un rato.' }); }

  // 4) turno común: una petición cada GAP para todo Banquillo
  const slot = Math.max(now, st.next || 0);
  if (slot - now > MAX_WAIT) return stale('busy', { reason: 'busy', retry: slot, error: 'Hay otras descargas en cola. Sigue sola en unos segundos.' });
  st.next = slot + GAP;
  if (admin) await saveState(st);
  if (slot > now) await sleep(slot - now);

  // 5) descarga
  let r;
  try {
    const ref = String((req.body || {}).ref || '');
    r = await fetch(url, {
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9,eu;q=0.8',
        'Cache-Control': 'no-cache',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Site': /^https:\/\/www\.fvf-bff\.eus\//.test(ref) ? 'same-origin' : 'none', 'Sec-Fetch-User': '?1',
        ...(/^https:\/\/www\.fvf-bff\.eus\//.test(ref) ? { Referer: ref } : {}),
        ...(st.cookie ? { Cookie: st.cookie } : {})
      },
      signal: AbortSignal.timeout(25000), redirect: 'follow'
    });
  } catch (e) {
    return stale('timeout', { reason: 'timeout', retry: Date.now() + 5 * 60e3, error: 'La FVF no ha respondido. Se vuelve a probar en unos minutos.' });
  }

  const t = Date.now();
  st.hits = [...(st.hits || []).filter(x => t - x < 24 * 3600e3), t].slice(-400);
  st.cookie = mergeCookies(st.cookie, r);
  const buf = new Uint8Array(await r.arrayBuffer().catch(() => new ArrayBuffer(0)));

  if ([403, 429, 503].includes(r.status) || (r.ok && !buf.length)) {
    // pausa global: 20 min la primera vez; si vuelve a pasar en menos de 6 h, el doble (hasta 2 h)
    const prev = (st.blocks || []).filter(b => t - b.at < 6 * 3600e3);
    const mins = Math.min(120, 20 * Math.pow(2, prev.length));
    st.until = t + mins * 60e3;
    st.blocks = [...(st.blocks || []), { at: t, code: r.status, h1: hitsIn(st, 3600e3), m10: hitsIn(st, 600e3), mins, url: u.pathname.replace('/pnfg/NPcd/', '') }].slice(-15);
    if (admin) await saveState(st);
    return stale('fvf', { reason: 'fvf', retry: st.until, error: `La FVF ha frenado las descargas. Banquillo para ${mins} minutos y sigue sola.` });
  }
  if (admin) await saveState(st);
  if (!r.ok) return send(res, 502, { error: 'La web de la FVF respondió ' + r.status + '.' });
  const html = decode(buf, r.headers.get('content-type'));
  if (admin) await admin.from('fvf_cache').upsert({ url, html, code: r.status, fetched_at: new Date().toISOString() });
  return send(res, 200, { html, code: r.status, cached: false });
}
