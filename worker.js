// Mi golf · Pequeño programa en Cloudflare para usar GolfKit (datos de campos) sin enseñar la clave.
// La clave está en el secreto GOLFKIT_KEY de Cloudflare. Solo la administradora de Mi golf puede usarlo,
// para que nadie más gaste el saldo. Todo lo demás de la web se sirve tal cual.
const SB_URL = 'https://sowwqbnvxnrhxppfyfpi.supabase.co';
const SB_KEY = 'sb_publishable_xRmc6P8pQwjhr453Tzlb-w_ot0CT3v6';
const GK = 'https://api.golfkit.dev/v1/tools/';
// Solo herramientas de datos de campos (ninguna de pago caro ni de reservas)
const TOOLS = new Set(['search_courses', 'get_course', 'list_tees', 'get_tee', 'get_tee_rating', 'get_tee_scorecard', 'list_holes', 'get_hole', 'get_green', 'get_green_shape', 'get_tee_boxes', 'get_fairway', 'get_bunkers', 'get_water']);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

async function isAdmin(req) {
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return false;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/migolf_is_admin`, { method: 'POST', headers: { apikey: SB_KEY, authorization: auth, 'content-type': 'application/json' }, body: '{}' });
  if (!r.ok) return false;
  return (await r.json()) === true;
}

async function golfkit(req, env, tool) {
  if (!env.GOLFKIT_KEY) return json({ error: 'Falta la clave de GolfKit (secreto GOLFKIT_KEY en Cloudflare).' }, 503);
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  if (!TOOLS.has(tool)) return json({ error: 'Herramienta no permitida' }, 400);
  if (!(await isAdmin(req))) return json({ error: 'Solo la administradora de Mi golf puede usar GolfKit.' }, 403);
  let body; try { body = await req.json(); } catch (e) { return json({ error: 'Petición no válida' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || JSON.stringify(body).length > 2000) return json({ error: 'Petición no válida' }, 400);
  const r = await fetch(GK + tool, { method: 'POST', headers: { authorization: 'Bearer ' + env.GOLFKIT_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const t = await r.text();
  return new Response(t, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path === '/api/golfkit-status') return json({ key: !!env.GOLFKIT_KEY });
    if (path.startsWith('/api/golfkit/')) {
      try { return await golfkit(req, env, path.slice('/api/golfkit/'.length)); } catch (e) { return json({ error: 'No se ha podido conectar con GolfKit.' }, 502); }
    }
    return env.ASSETS.fetch(req);
  }
};
