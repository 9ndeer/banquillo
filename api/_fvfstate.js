// Estado común de las descargas de la FVF (ritmo, pausa, registro), guardado en una fila especial de fvf_cache.
import { admin } from './_lib.js';

const KEY = '__estado_fvf__';

export async function getState() {
  const { data } = await admin.from('fvf_cache').select('html').eq('url', KEY).maybeSingle();
  let s = {};
  try { s = JSON.parse((data && data.html) || '{}'); } catch { s = {}; }
  return { next: 0, until: 0, hits: [], blocks: [], cookie: '', ...s };
}

export async function saveState(s) {
  await admin.from('fvf_cache').upsert({ url: KEY, html: JSON.stringify(s), code: 0, fetched_at: new Date().toISOString() });
}

export function hitsIn(s, ms) {
  const now = Date.now();
  return (s.hits || []).filter(t => now - t < ms).length;
}
