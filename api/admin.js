// Administración de cuentas. Solo para usuarios que estén en la tabla public.admins.
import { admin, userFrom, send } from './_lib.js';
import { getState, saveState, hitsIn } from './_fvfstate.js';

const SUF = '@usuarios.banquillo.app';
const toEmail = u => u.includes('@') ? u.trim().toLowerCase()
  : u.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9._-]+/g, '.').replace(/^\.+|\.+$/g, '') + SUF;
const nameOf = u => (u.user_metadata && u.user_metadata.usuario) || String(u.email || '').replace(SUF, '');

async function isAdmin(id) {
  const { data, error } = await admin.from('admins').select('user_id').eq('user_id', id).maybeSingle();
  return !error && !!data;
}

async function allUsers() {
  const out = [];
  for (let page = 1; page < 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    out.push(...data.users);
    if (data.users.length < 200) break;
  }
  return out;
}

async function stats() {
  const per = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from('docs').select('user_id,id').range(from, from + 999);
    if (error) throw error;
    for (const r of data) {
      const s = per[r.user_id] || (per[r.user_id] = { p: 0, m: 0, t: 0, a: 0, league: false });
      const k = r.id[0];
      if (r.id === 'league') s.league = true; else if (k === 'p' || k === 'm' || k === 't' || k === 'a') s[k]++;
    }
    if (data.length < 1000) break;
  }
  const { data: cfgs } = await admin.from('docs').select('user_id,data').eq('id', 'cfg');
  for (const c of cfgs || []) (per[c.user_id] || (per[c.user_id] = { p: 0, m: 0, t: 0, a: 0 })).team = (c.data && c.data.team) || '';
  return per;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!admin) return send(res, 500, { error: 'Falta SUPABASE_SECRET_KEY en Vercel.' });
  const me = await userFrom(req);
  if (!me) return send(res, 401, { error: 'Tienes que entrar en tu cuenta.' });
  if (!(await isAdmin(me.id))) return send(res, 403, { error: 'Tu cuenta no es de administrador.' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  try {
    if (b.action === 'list') {
      const [users, per] = await Promise.all([allUsers(), stats()]);
      const { data: adm } = await admin.from('admins').select('user_id');
      const admins = new Set((adm || []).map(r => r.user_id));
      return send(res, 200, {
        me: me.id,
        users: users.map(u => ({ id: u.id, name: nameOf(u), email: u.email.endsWith(SUF) ? '' : u.email, created: u.created_at, last: u.last_sign_in_at || null, admin: admins.has(u.id), ...(per[u.id] || { p: 0, m: 0, t: 0, a: 0 }) }))
          .sort((x, y) => (y.admin - x.admin) || x.name.localeCompare(y.name, 'es'))
      });
    }
    if (b.action === 'fvf') {
      const st = await getState();
      return send(res, 200, { now: Date.now(), until: st.until || 0, h1: hitsIn(st, 3600e3), h24: hitsIn(st, 24 * 3600e3), blocks: (st.blocks || []).slice(-8).reverse(), cookie: !!st.cookie });
    }
    if (b.action === 'fvfResume') {
      const st = await getState(); st.until = 0; await saveState(st);
      return send(res, 200, { ok: true });
    }
    if (b.action === 'create') {
      const u = String(b.user || '').trim(), pw = String(b.password || '');
      if (!u) return send(res, 400, { error: 'Escribe un nombre de usuario o un correo.' });
      if (pw.length < 6) return send(res, 400, { error: 'La contraseña tiene que tener al menos 6 caracteres.' });
      const { data, error } = await admin.auth.admin.createUser({ email: toEmail(u), password: pw, email_confirm: true, user_metadata: { usuario: u.includes('@') ? u.split('@')[0] : u } });
      if (error) return send(res, 400, { error: /already/i.test(error.message) ? 'Ya existe una cuenta con ese usuario.' : error.message });
      return send(res, 200, { id: data.user.id });
    }
    const id = String(b.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return send(res, 400, { error: 'Cuenta no válida.' });
    if (b.action === 'password') {
      const pw = String(b.password || '');
      if (pw.length < 6) return send(res, 400, { error: 'La contraseña tiene que tener al menos 6 caracteres.' });
      const { error } = await admin.auth.admin.updateUserById(id, { password: pw });
      if (error) return send(res, 400, { error: error.message });
      return send(res, 200, { ok: true });
    }
    if (b.action === 'admin') {
      if (id === me.id) return send(res, 400, { error: 'No puedes quitarte a ti mismo de administrador.' });
      const { error } = b.on ? await admin.from('admins').upsert({ user_id: id }) : await admin.from('admins').delete().eq('user_id', id);
      if (error) return send(res, 400, { error: error.message });
      return send(res, 200, { ok: true });
    }
    if (b.action === 'delete') {
      if (id === me.id) return send(res, 400, { error: 'No puedes borrar tu propia cuenta desde aquí.' });
      await admin.from('docs').delete().eq('user_id', id);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) return send(res, 400, { error: error.message });
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: 'Acción desconocida.' });
  } catch (e) {
    return send(res, 500, { error: e.message || 'Error del servidor' });
  }
}
