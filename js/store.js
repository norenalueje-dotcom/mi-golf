// Conexión con Supabase para las apps de golf.
// Da a la app un almacén con la misma forma que usaba dentro de Claude:
// db.doc('col/id').set(datos) / .delete() / .onSnapshot(fn)
// db.collection('col').onSnapshot(fn)  (fn recibe docs y docChanges())
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SB_URL = 'https://sowwqbnvxnrhxppfyfpi.supabase.co';
const SB_KEY = 'sb_publishable_xRmc6P8pQwjhr453Tzlb-w_ot0CT3v6';
// Enlace de «he olvidado la contraseña»: se mira antes de que Supabase lea y limpie la dirección
const RECOVERY_LINK = /type=recovery/.test(location.hash);
const LINK_ERROR = /error_code=otp_expired|error=access_denied/.test(location.hash + location.search);
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'golf-auth' } });

const split = path => { const p = String(path).split('/'); return { col: p.slice(0, -1).join('/'), id: p[p.length - 1] }; };
const snapDoc = (id, data) => ({ id, exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Errores que no se arreglan reintentando (permisos, PIN, datos no válidos)
const definitive = e => !!(e && e.code && /^(2|4|PGRST)/.test(String(e.code)));
const mapErr = e => ({ code: definitive(e) ? 'invalid_argument' : 'unavailable', message: (e && e.message) || String(e) });

const listeners = new Set();
let wakeT = 0;
function resyncAll() { clearTimeout(wakeT); wakeT = setTimeout(() => listeners.forEach(l => l.load().catch(() => {})), 300); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') resyncAll(); });
window.addEventListener('online', resyncAll);

function makeStore({ table, userId, write, remove }) {
  // Escucha una colección: carga inicial + cambios en directo + recarga al volver la conexión
  function listen(col, onChange, onError) {
    const known = new Map();
    let first = true, alive = true, retryT = 0;
    const L = {
      async load() {
        if (!alive) return;
        let q = sb.from(table).select('id,data').eq('col', col);
        if (userId) q = q.eq('user_id', userId);
        const { data, error } = await q;
        if (error) throw error;
        const seen = new Set(), changes = [];
        for (const row of data) {
          seen.add(row.id);
          const prev = known.get(row.id), s = JSON.stringify(row.data);
          if (!prev) { known.set(row.id, { data: row.data, s }); changes.push({ type: 'added', id: row.id }); }
          else if (prev.s !== s) { known.set(row.id, { data: row.data, s }); changes.push({ type: 'modified', id: row.id }); }
        }
        for (const [id, prev] of known) if (!seen.has(id)) { known.delete(id); changes.push({ type: 'removed', id, data: prev.data }); }
        if (changes.length || first) { first = false; emit(changes); }
      }
    };
    function emit(changes) {
      if (!alive) return;
      const docs = [...known].map(([id, v]) => snapDoc(id, v.data));
      onChange({
        docs, size: docs.length, empty: !docs.length,
        metadata: { fromCache: false, hasPendingWrites: false },
        docChanges: () => changes.map(c => ({ type: c.type, doc: snapDoc(c.id, c.type === 'removed' ? c.data : known.get(c.id).data) }))
      });
    }
    function tryLoad() {
      L.load().catch(e => { if (onError && first) onError(mapErr(e)); clearTimeout(retryT); retryT = setTimeout(tryLoad, 8000); });
    }
    const filter = userId ? `user_id=eq.${userId}` : `col=eq.${col}`;
    const ch = sb.channel(`${table}:${col}:${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter }, p => {
        const row = p.eventType === 'DELETE' ? p.old : p.new;
        if (!row || row.col !== col) { if (p.eventType === 'DELETE' && row && row.col == null) resyncAll(); return; }
        if (p.eventType === 'DELETE') {
          const prev = known.get(row.id); if (!prev) return;
          known.delete(row.id); emit([{ type: 'removed', id: row.id, data: prev.data }]);
        } else {
          const s = JSON.stringify(row.data), prev = known.get(row.id);
          if (prev && prev.s === s) return;
          known.set(row.id, { data: row.data, s }); emit([{ type: prev ? 'modified' : 'added', id: row.id }]);
        }
      })
      .subscribe(st => { if (st === 'SUBSCRIBED') tryLoad(); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(retryT); retryT = setTimeout(tryLoad, 5000); } });
    listeners.add(L);
    tryLoad();
    return () => { alive = false; listeners.delete(L); clearTimeout(retryT); sb.removeChannel(ch); };
  }
  // Escribe y reintenta mientras falle la conexión; si el servidor lo rechaza, avisa
  async function persist(fn) {
    let wait = 1500;
    for (;;) {
      let error;
      try { ({ error } = await fn()); } catch (e) { error = e; }
      if (!error) return;
      if (definitive(error)) throw mapErr(error);
      await sleep(wait); wait = Math.min(wait * 2, 30000);
    }
  }
  return {
    doc(path) {
      const { col, id } = split(path);
      return {
        id, path,
        set: data => persist(() => write(col, id, data)),
        delete: () => persist(() => remove(col, id)),
        onSnapshot(next, err) {
          return listen(col, snap => { const d = snap.docs.find(x => x.id === id); const ch = snap.docChanges().some(c => c.doc.id === id);
            if (ch || snap.docChanges().length === 0) next(d || snapDoc(id, undefined)); }, err);
        },
        collection: sub => this.collection(path + '/' + sub)
      };
    },
    collection(col) {
      return { path: col, onSnapshot: (next, err) => listen(col, next, err), doc: id => this.doc(col + '/' + id) };
    }
  };
}

const GolfStore = {
  sb,
  auth: {
    async session() { const { data } = await sb.auth.getSession(); return data.session || null; },
    async signIn(email, password) { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; return data.session; },
    async signOut() { await sb.auth.signOut(); },
    async signUp(email, password, name) { const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } }); if (error) throw error; return data; },
    // Recuperar la contraseña: manda el correo con un enlace que vuelve a esta misma página
    async reset(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; },
    async setPassword(password) { const { error } = await sb.auth.updateUser({ password }); if (error) throw error; },
    recovery: RECOVERY_LINK, linkError: LINK_ERROR, doneRecovery() { this.recovery = false; }
  },
  // Mi golf con varias cuentas: perfil (pendiente / aprobada / bloqueada), administración y catálogo común de campos
  async profile() {
    const s = await this.auth.session(); if (!s) return null;
    const { data, error } = await sb.from('migolf_profiles').select('*').eq('user_id', s.user.id).maybeSingle();
    if (error) { if (/PGRST205|42P01/.test(String(error.code)) || /does not exist|schema cache/i.test(error.message || '')) return { legacy: true, status: 'approved', user_id: s.user.id }; throw mapErr(error); }
    return data || { missing: true, status: 'pending', user_id: s.user.id };
  },
  admin: {
    async list() { const { data, error } = await sb.from('migolf_profiles').select('*').order('created_at', { ascending: true }); if (error) throw mapErr(error); return data || []; },
    async setStatus(uid, status) { const { error } = await sb.rpc('migolf_set_status', { p_user: uid, p_status: status }); if (error) throw mapErr(error); },
    async docs(uid) { const { data, error } = await sb.from('migolf_docs').select('col,id,data').eq('user_id', uid); if (error) throw mapErr(error); return data || []; }
  },
  catalog: {
    async list() {
      let { data, error } = await sb.from('migolf_catalog').select('id,data,owner');
      if (error && /owner/.test(error.message || '')) ({ data, error } = await sb.from('migolf_catalog').select('id,data'));
      if (error) throw mapErr(error); return data || [];
    },
    async put(id, data) { const { error } = await sb.from('migolf_catalog').upsert({ id, data, updated_at: new Date().toISOString() }, { onConflict: 'id' }); if (error) throw mapErr(error); },
    async del(id) { const { error } = await sb.from('migolf_catalog').delete().eq('id', id); if (error) throw mapErr(error); }
  },
  // Propuestas de cambio y avisos sobre los campos comunes
  requests: {
    async list() {
      const { data, error } = await sb.from('migolf_requests').select('*').order('created_at', { ascending: false }).limit(100);
      if (error) { if (/PGRST205|42P01/.test(String(error.code)) || /does not exist|schema cache/i.test(error.message || '')) return null; throw mapErr(error); }
      return data || [];
    },
    async add(row) { const { error } = await sb.from('migolf_requests').insert(row); if (error) throw mapErr(error); },
    async resolve(id, status) { const s = await GolfStore.auth.session(); const { error } = await sb.from('migolf_requests').update({ status, resolved_at: new Date().toISOString(), resolved_by: s && s.user.id }).eq('id', id); if (error) throw mapErr(error); },
    async remove(id) { const { error } = await sb.from('migolf_requests').delete().eq('id', id); if (error) throw mapErr(error); }
  },
  // Libros de campo: datos en migolf_books y fotos en el almacén «guias» (carpeta b-…)
  books: {
    async list() {
      const { data, error } = await sb.from('migolf_books').select('*').order('created_at', { ascending: true });
      if (error) { if (/PGRST205|42P01/.test(String(error.code)) || /does not exist|schema cache/i.test(error.message || '')) return null; throw mapErr(error); }
      return data || [];
    },
    async add(row) { const { error } = await sb.from('migolf_books').insert(row); if (error) throw mapErr(error); },
    async update(id, patch) { const { error } = await sb.from('migolf_books').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', id); if (error) throw mapErr(error); },
    async remove(id) { const { error } = await sb.from('migolf_books').delete().eq('id', id); if (error) throw mapErr(error); },
    async upload(path, blob) { const { error } = await sb.storage.from('guias').upload(path, blob, { contentType: 'image/jpeg', upsert: false }); if (error) throw { code: 'unavailable', message: error.message }; },
    async removeFiles(paths) { if (!paths.length) return; const { error } = await sb.storage.from('guias').remove(paths); if (error) throw { code: 'unavailable', message: error.message }; }
  },
  // Licencias que ya están en el grupo de los sábados (lectura pública), para no tener que escribirla otra vez
  async sabadosPlayers() { const { data, error } = await sb.from('sabados_docs').select('data').eq('col', 'jugadores'); if (error) return []; return (data || []).map(r => r.data).filter(Boolean); },
  // Datos públicos de la RFEG (función migolf-rfeg de Supabase): buscar clubes, leer un club, hándicap de una licencia
  async rfeg(action, body) {
    const { data, error } = await sb.functions.invoke('migolf-rfeg', { body: Object.assign({ action }, body || {}) });
    if (error) {
      let msg = error.message, status = error.context && error.context.status;
      try { const b = await error.context.json(); if (b && b.error) msg = b.error; } catch (e) {}
      if (status === 404 || /not found|failed to send|fetch/i.test(msg || '')) throw { code: 'missing', message: 'La conexión con la RFEG aún no está activada en Supabase.' };
      throw { code: 'unavailable', message: msg };
    }
    if (!data || !data.ok) throw { code: 'invalid_argument', message: (data && data.error) || 'Error' };
    return data;
  },
  // Mi golf: datos privados de la usuaria que ha entrado
  async migolf() {
    const s = await this.auth.session(); if (!s) return null;
    const uid = s.user.id;
    return makeStore({
      table: 'migolf_docs', userId: uid,
      write: (col, id, data) => sb.from('migolf_docs').upsert({ user_id: uid, col, id, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id,col,id' }),
      remove: (col, id) => sb.from('migolf_docs').delete().match({ user_id: uid, col, id })
    });
  },
  // Golf de los sábados: lectura pública, escritura con el PIN del grupo
  pin: { get: () => localStorage.getItem('sabados:pin') || '', set: p => localStorage.setItem('sabados:pin', p), clear: () => localStorage.removeItem('sabados:pin') },
  async checkPin(pin) { const { data, error } = await sb.rpc('sabados_check', { p_pin: pin }); if (error) throw mapErr(error); return data === true; },
  sabados() {
    return makeStore({
      table: 'sabados_docs',
      write: (col, id, data) => sb.rpc('sabados_put', { p_pin: GolfStore.pin.get(), p_col: col, p_id: id, p_data: data }),
      remove: (col, id) => sb.rpc('sabados_del', { p_pin: GolfStore.pin.get(), p_col: col, p_id: id })
    });
  },
  // Hándicap desde el buscador público de la RFEG (función rfeg-handicap de Supabase)
  async rfegHandicaps(licencias) {
    const { data, error } = await sb.functions.invoke('rfeg-handicap', { body: { pin: GolfStore.pin.get(), licencias } });
    if (error) { let msg = error.message; try { const b = await error.context.json(); if (b && b.error) msg = b.error; } catch (e) {} throw { code: 'unavailable', message: msg }; }
    if (!data || !data.ok) throw { code: 'invalid_argument', message: (data && data.error) || 'Error' };
    return data.res;
  },
  // Mi golf en directo: tu vuelta visible para quien tenga el enlace (código secreto)
  live: {
    async put(code, data) {
      const s = await GolfStore.auth.session(); if (!s) throw { code: 'invalid_argument', message: 'Sin sesión' };
      const { error } = await sb.from('migolf_live').upsert({ code, user_id: s.user.id, data, updated_at: new Date().toISOString() }, { onConflict: 'code' });
      if (error) throw mapErr(error);
    },
    async del(code) { const { error } = await sb.from('migolf_live').delete().eq('code', code); if (error) throw mapErr(error); },
    async get(code) { const { data, error } = await sb.rpc('migolf_live_get', { p_code: code }); if (error) throw mapErr(error); return data; }
  },
  // Fotos privadas (guías de campo): enlaces temporales de 7 días
  async signedUrls(bucket, paths) {
    const { data, error } = await sb.storage.from(bucket).createSignedUrls(paths, 7 * 24 * 3600);
    if (error) throw mapErr(error);
    const out = {}; (data || []).forEach(d => { if (d.signedUrl) out[d.path] = d.signedUrl; }); return out;
  }
};
window.GolfStore = GolfStore;
if (window.__storeResolve) window.__storeResolve(GolfStore);
