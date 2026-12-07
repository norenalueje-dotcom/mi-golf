// Función de Supabase "migolf-rfeg" para Mi golf.
// Lee páginas públicas de rfegolf.es (sin IA) y devuelve datos limpios:
//   { action: 'search', q }       → clubes cuyo nombre contiene q (o todos los de una provincia)
//   { action: 'club', slug }      → recorridos del club: par, hándicap, metros y valoración de cada barra
//   { action: 'handicap', lic }   → hándicap exacto de una licencia
// Solo responde a cuentas aprobadas de Mi golf.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const RFEG = 'https://rfegolf.es';
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; MiGolf/1.0)', Accept: 'text/html,application/json' };

async function approved(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return false;
  const url = Deno.env.get('SUPABASE_URL');
  const key = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
  const r = await fetch(`${url}/rest/v1/rpc/migolf_is_approved`, {
    method: 'POST',
    headers: { apikey: key, Authorization: auth, 'Content-Type': 'application/json' },
    body: '{}',
  });
  return r.ok && (await r.json()) === true;
}

// ---------- utilidades de texto ----------
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ntilde: 'ñ', Ntilde: 'Ñ',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', uuml: 'ü', ccedil: 'ç' };
export const decode = (s: string) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);
export const text = (s: string) => decode(s.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
export const nice = (s: string) => s.toLowerCase().replace(/(^|[\s(\-/])([a-záéíóúñü])/g, (m, p, c) => p + c.toUpperCase())
  .replace(/\b(De|Del|La|Las|El|Los|Y|En)\b(?=\s+\S)/g, (w, _x, i) => i === 0 ? w : w.toLowerCase())
  .replace(/\b(Ii|Iii|Iv|Vi)\b/g, w => w.toUpperCase())
  .replace(/^./, c => c.toUpperCase()).replace(/\s+/g, ' ').trim();
const numOf = (s: string) => { const t = String(s).replace(/\./g, '').replace(',', '.').trim(); const n = Number(t); return t !== '' && Number.isFinite(n) ? n : null; };
const decOf = (s: string) => { const n = Number(String(s).replace(',', '.')); return Number.isFinite(n) ? n : null; };

// ---------- buscador de clubes ----------
export function parseSearch(html: string) {
  const out: { slug: string; name: string; town: string; prov: string; holes: string }[] = [];
  const seen = new Set<string>();
  const re = /href="(?:https?:\/\/(?:www\.)?rfegolf\.es)?\/club\/([a-z0-9][a-z0-9-]*)\/?"/gi;
  let m: RegExpExecArray | null, last = 0;
  // Cada tarjeta termina en su enlace «Ver Club»: lo de antes del enlace (desde la tarjeta anterior) es la tarjeta.
  while ((m = re.exec(html))) {
    const slug = m[1].toLowerCase();
    const chunk = html.slice(last, m.index);
    last = re.lastIndex;
    if (seen.has(slug)) continue;
    const hs = [...chunk.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)];
    if (!hs.length) continue;
    const h = hs[hs.length - 1];
    const name = text(h[1]);
    if (!name || name.length > 120) continue;
    const before = text(chunk.slice(0, h.index));
    const after = chunk.slice((h.index || 0) + h[0].length);
    const lis = [...after.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map(x => text(x[1])).filter(Boolean);
    const hm = /(\d+\s*h(?:oyos)?(?:\s+cortos)?|pitch\s*&\s*putt|sin campo)\s*$/i.exec(before);
    seen.add(slug);
    out.push({ slug, name, town: lis[0] || '', prov: lis[1] || '', holes: hm ? hm[1] : '' });
  }
  return out;
}

const PROVS = ['A Coruña', 'Alava', 'Albacete', 'Alicante', 'Almeria', 'Andorra', 'Asturias', 'Avila', 'Badajoz', 'Barcelona', 'Burgos', 'Caceres', 'Cadiz', 'Cantabria', 'Castellon', 'Ciudad Real', 'Cordoba', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Guipuzcoa', 'Huelva', 'Huesca', 'Illes Balears', 'Jaen', 'La Rioja', 'Las Palmas', 'Leon', 'Lleida', 'Lugo', 'Madrid', 'Malaga', 'Melilla', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Vizcaya', 'Zamora', 'Zaragoza'];
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

async function search(q: string) {
  const prov = PROVS.find(p => fold(p) === fold(q));
  const all: ReturnType<typeof parseSearch> = [];
  for (let page = 1; page <= 4; page++) {
    const qs = new URLSearchParams(prov ? { licencia: '', fed: '', prov, serv: '' } : { licencia: q, fed: '', prov: '', serv: '' });
    if (page > 1) qs.set('e-page-2f94730', String(page));
    const r = await fetch(`${RFEG}/jugar-golf/clubes-golf-espana?${qs}`, { headers: UA });
    if (!r.ok) throw new Error(`la RFEG respondió ${r.status}`);
    const html = await r.text();
    const got = parseSearch(html).filter(c => !all.some(x => x.slug === c.slug));
    all.push(...got);
    const hasNext = new RegExp(`e-page-2f94730=${page + 1}\\b`).test(html);
    if (!got.length || !hasNext) break;
  }
  return all;
}

// ---------- ficha de un club ----------
type Tee = { name: string; m: (number | null)[]; rating: Record<string, { vc: number; vs: number }> };
export function parseClub(html: string) {
  const title = text((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html) || [, ''])[1] || '');
  // Opciones del desplegable de recorridos: «RASA DE BERBES - AMARILLAS (F) 🟡»
  const opts: { course: string; tee: string; sex: string }[] = [];
  for (const m of html.matchAll(/<option[^>]*>([\s\S]*?)<\/option>/gi)) {
    const t = text(m[1]);
    const x = /^(.*\S)\s+-\s+(.+?)\s*\(\s*([FM])\s*\)/i.exec(t);
    if (x) opts.push({ course: x[1].trim(), tee: x[2].trim(), sex: x[3].toUpperCase() });
  }
  // Tablas de hoyos, cada una con su «Vc: … Vs: …» detrás
  const tables: { start: number; end: number; holes: number[]; par: (number | null)[]; hcp: (number | null)[]; m: (number | null)[]; vc: number | null; vs: number | null }[] = [];
  for (const m of html.matchAll(/<table[\s\S]*?<\/table>/gi)) {
    const rows = [...m[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(r => [...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => text(c[1])));
    const head = rows.find(r => /^hoyo/i.test(r[0] || ''));
    const row = (re: RegExp) => rows.find(r => re.test(r[0] || ''));
    const par = row(/^par/i), hcp = row(/^(hdcp|hcp|h[aá]ndicap|handicap)/i), mt = row(/^(metros|m\.?$|distancia)/i);
    if (!head || !par) continue;
    const idx: number[] = [], holes: number[] = [];
    head.forEach((h, i) => { if (/^\d{1,2}$/.test(h)) { idx.push(i); holes.push(+h); } });
    if (!idx.length) continue;
    tables.push({ start: m.index || 0, end: (m.index || 0) + m[0].length, holes,
      par: idx.map(i => numOf(par[i] ?? '')), hcp: idx.map(i => hcp ? numOf(hcp[i] ?? '') : null), m: idx.map(i => mt ? numOf(mt[i] ?? '') : null), vc: null, vs: null });
  }
  tables.forEach((t, k) => {
    const tail = html.slice(t.end, k + 1 < tables.length ? tables[k + 1].start : t.end + 4000);
    const vc = /Vc\s*:?\s*([\d.,]+)/i.exec(text(tail)), vs = /Vs\s*:?\s*([\d.,]+)/i.exec(text(tail));
    t.vc = vc ? decOf(vc[1]) : null; t.vs = vs ? decOf(vs[1]) : null;
  });
  // Junta opción y tabla por orden; agrupa por recorrido
  const courses: Record<string, { name: string; n: number; holes: { par: number | null; hcp: number | null }[]; tees: Tee[]; _hcpSex?: string }> = {};
  const n = Math.min(opts.length, tables.length);
  for (let i = 0; i < n; i++) {
    const o = opts[i], t = tables[i];
    const key = o.course.toUpperCase();
    const N = t.holes.length;
    const c = courses[key] ||= { name: nice(o.course), n: N, holes: t.holes.map((_, j) => ({ par: t.par[j], hcp: t.hcp[j] })), tees: [] };
    // El hándicap de cada hoyo: preferimos el de caballeros si existe (suele ser el que trae la tarjeta)
    if (o.sex === 'M' && c._hcpSex !== 'M') { c.holes = t.holes.map((_, j) => ({ par: t.par[j] ?? c.holes[j]?.par ?? null, hcp: t.hcp[j] ?? c.holes[j]?.hcp ?? null })); c._hcpSex = 'M'; }
    const teeName = nice(o.tee);
    let tee = c.tees.find(x => x.name === teeName);
    if (!tee) { tee = { name: teeName, m: t.m, rating: {} }; c.tees.push(tee); }
    else if (!tee.m.some(v => v != null)) tee.m = t.m;
    if (t.vc != null && t.vs != null) tee.rating[o.sex] = { vc: t.vc, vs: Math.round(t.vs) };
  }
  const list = Object.values(courses).map(({ _hcpSex, ...c }) => c);
  return { title, courses: list, counts: { options: opts.length, tables: tables.length } };
}

async function club(slug: string) {
  const r = await fetch(`${RFEG}/club/${slug}`, { headers: UA });
  if (!r.ok) throw new Error(r.status === 404 ? 'Ese club no está en la RFEG' : `la RFEG respondió ${r.status}`);
  return parseClub(await r.text());
}

async function handicap(lic: string) {
  const r = await fetch(`${RFEG}/wp-json/handicap-search/v1/search?q=${encodeURIComponent(lic)}&size=5`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`la RFEG respondió ${r.status}`);
  const j = await r.json();
  const doc = (j?.data?.hits || []).map((h: any) => h.document).find((d: any) => String(d?.guid_licence || '').toUpperCase() === lic);
  if (!doc) return { error: 'No encuentro esa licencia en la RFEG' };
  const s = String(doc.handicap ?? '').trim().replace(',', '.');
  const hi = s.startsWith('+') ? -Number(s.slice(1)) : Number(s);
  return { hi: Number.isFinite(hi) && s !== '' ? hi : null, fecha: doc.date_hdc_updated_at || null, nombre: doc.full_name || null };
}

if (typeof Deno !== 'undefined') Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'Usa POST' }, 405);
  try {
    if (!(await approved(req))) return json({ ok: false, error: 'Necesitas una cuenta aprobada de Mi golf' }, 401);
    const b = await req.json();
    if (b.action === 'search') {
      const q = String(b.q || '').trim().slice(0, 60);
      if (q.length < 3) return json({ ok: false, error: 'Escribe al menos 3 letras' }, 400);
      return json({ ok: true, clubs: await search(q) });
    }
    if (b.action === 'club') {
      const slug = String(b.slug || '').toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,120}$/.test(slug)) return json({ ok: false, error: 'Club no válido' }, 400);
      return json({ ok: true, slug, ...(await club(slug)) });
    }
    if (b.action === 'handicap') {
      const lic = String(b.lic || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{4,20}$/.test(lic)) return json({ ok: false, error: 'Licencia no válida' }, 400);
      return json({ ok: true, ...(await handicap(lic)) });
    }
    return json({ ok: false, error: 'Acción desconocida' }, 400);
  } catch (e) {
    return json({ ok: false, error: String((e as Error)?.message || e) }, 502);
  }
});
