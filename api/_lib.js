// Utilidades compartidas de las funciones del servidor (Vercel ignora los ficheros que empiezan por "_").
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.SUPABASE_URL;
const PUB = process.env.SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;

export const admin = URL_ && SECRET ? createClient(URL_, SECRET, { auth: { persistSession: false } }) : null;
const pub = URL_ && PUB ? createClient(URL_, PUB, { auth: { persistSession: false } }) : null;

// Devuelve el usuario de la sesión (token de Supabase en Authorization) o null.
export async function userFrom(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token || !pub) return null;
  const { data, error } = await pub.auth.getUser(token);
  return error ? null : data.user;
}

// Límite sencillo por usuario y ventana de tiempo (en memoria de cada instancia).
const hits = new Map();
export function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr); return false;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function send(res, status, body) { res.status(status).setHeader('Cache-Control', 'no-store'); res.json(body); }
