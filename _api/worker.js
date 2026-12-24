// The studio's little server: leaderboards for the browser games and Doomscroller's star ratings.
// Runs as a Cloudflare Worker at https://api.nomadjackalope.io with one D1 database, bound as DB. See README.md.
//
//   GET  /scores/GAME          -> { top: [{ id, who, t }], of }           the ten fastest, and how many times there are
//   POST /scores/GAME/night    -> { run }                                 a stamped ticket, handed out when a game starts
//   POST /scores/GAME          { who, t, run, dev } -> { id, t, rank, of, top }
//   GET  /doomscroller/ratings -> { "3": { sum, n }, ... }
//   POST /doomscroller/rate    { ep, stars } -> { sum, n }
//
// Times are whole hundredths of a second. Each browser keeps one row per set of initials: its best time.

// min: faster than anyone can really be. max: the length of a night.
const GAMES = { krampusnacht: { min: 4500, max: 24000 } };
const TOP = 10, SLACK = 15000, DAY = 86400000;
const ALLOWED = /^https:\/\/((www\.)?nomadjackalope\.io|[a-z0-9-]+\.claudeusercontent\.com)$/;
// Three letters that say something nasty. The player is asked for three others.
const RUDE = new Set('ASS AZZ CNT COC COK COX CUM CUN DCK DIK DYK FAG FAP FCK FGT FKU FUC FUK FUQ GOK HOE HOR JAP JIZ KIK KKK KUM KYS NGA NGR NIG PIS POR PUS RAP SEX SHT SLT SPC SUK TIT TWT VAG WOP WTF XXX'.split(' '));

const TABLES = [
  'CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY, game TEXT NOT NULL, who TEXT NOT NULL, dev TEXT NOT NULL, t INTEGER NOT NULL, made INTEGER NOT NULL, run TEXT NOT NULL UNIQUE, UNIQUE (game, who, dev))',
  'CREATE INDEX IF NOT EXISTS fastest ON scores (game, t, id)',
  'CREATE TABLE IF NOT EXISTS ratings (ep INTEGER PRIMARY KEY, sum INTEGER NOT NULL, n INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS keep (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
];
let ready = null;           // the tables, and the key that stamps tickets. The Worker makes its own key, so nobody has to handle one
const open = db => ready || (ready = (async () => {
  await db.batch([...TABLES.map(q => db.prepare(q)), db.prepare("INSERT OR IGNORE INTO keep (k, v) VALUES ('stamp', ?1)").bind(hex(crypto.getRandomValues(new Uint8Array(32))))]);
  const { v } = await db.prepare("SELECT v FROM keep WHERE k = 'stamp'").first();
  return crypto.subtle.importKey('raw', new TextEncoder().encode(v), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
})().catch(e => { ready = null; throw e; }));

const hex = a => [...new Uint8Array(a)].map(b => b.toString(16).padStart(2, '0')).join('');
const bytes = s => new Uint8Array((s.match(/../g) || []).map(b => parseInt(b, 16)));
const words = s => new TextEncoder().encode(s);

async function ticket(key, game) {
  const body = `${Date.now()}.${hex(crypto.getRandomValues(new Uint8Array(8)))}`;
  return `${body}.${hex(await crypto.subtle.sign('HMAC', key, words(game + ' ' + body)))}`;
}
/* How long ago the ticket was handed out, in milliseconds, or null if we did not stamp it. */
async function age(key, game, run) {
  const m = /^(\d{13})\.([0-9a-f]{16})\.([0-9a-f]{64})$/.exec(run || '');
  if (!m || !await crypto.subtle.verify('HMAC', key, bytes(m[3]), words(`${game} ${m[1]}.${m[2]}`))) return null;
  return Date.now() - m[1];
}
const board = async (db, game) => {
  const [top, of] = await db.batch([
    db.prepare('SELECT id, who, t FROM scores WHERE game = ?1 ORDER BY t, id LIMIT ?2').bind(game, TOP),
    db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ?1').bind(game)]);
  return { top: top.results, of: of.results[0].n };
};

async function submit(db, key, game, b) {
  const rule = GAMES[game], who = String(b.who || '').toUpperCase(), dev = String(b.dev || ''), t = b.t, run = String(b.run || '');
  if (!/^[A-Z]{3}$/.test(who)) return [400, { error: 'initials' }];
  if (RUDE.has(who)) return [400, { error: 'rude' }];
  if (!/^[a-z0-9]{8,24}$/.test(dev) || !Number.isInteger(t) || t < rule.min || t > rule.max) return [400, { error: 'time' }];
  const old = await age(key, game, run);
  if (old === null || old > DAY || t * 10 > old + SLACK) return [400, { error: 'ticket' }];       // a night cannot be longer than the time since it began
  const used = await db.prepare('SELECT who, dev FROM scores WHERE run = ?1').bind(run).first();
  if (used && (used.who !== who || used.dev !== dev)) return [409, { error: 'used' }];            // one night, one entry
  if (!used) await db.prepare('INSERT INTO scores (game, who, dev, t, made, run) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (game, who, dev) DO UPDATE SET t = excluded.t, made = excluded.made, run = excluded.run WHERE excluded.t < t')
    .bind(game, who, dev, t, Date.now(), run).run();
  const me = await db.prepare('SELECT id, t FROM scores WHERE game = ?1 AND who = ?2 AND dev = ?3').bind(game, who, dev).first();
  const { n } = await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game = ?1 AND (t < ?2 OR (t = ?2 AND id < ?3))').bind(game, me.t, me.id).first();
  return [200, { id: me.id, t: me.t, rank: n + 1, ...await board(db, game) }];
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', post = req.method === 'POST';
    const cors = { 'Access-Control-Allow-Origin': ALLOWED.test(origin) ? origin : 'https://nomadjackalope.io', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const reply = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      let body = null;
      if (post) {
        // the address is only held in memory to count requests. It is never stored
        if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || 'none' })).success) return reply({ error: 'slow down' }, 429);
        const text = await req.text(); if (text.length > 400) return reply({ error: 'too long' }, 413);
        try { body = JSON.parse(text || '{}'); } catch (e) { body = null; }
        if (!body || typeof body !== 'object') return reply({ error: 'not json' }, 400);
      } else if (req.method !== 'GET') return reply({ error: 'not found' }, 404);

      const m = /^\/scores\/([a-z]+)(\/night)?$/.exec(url.pathname);
      if (m && Object.hasOwn(GAMES, m[1])) {
        const key = await open(env.DB), game = m[1];
        if (m[2]) return post ? reply({ run: await ticket(key, game) }) : reply({ error: 'not found' }, 404);
        if (!post) return reply(await board(env.DB, game), 200, { 'Cache-Control': 'public, max-age=10' });
        const [status, out] = await submit(env.DB, key, game, body); return reply(out, status);
      }
      if (url.pathname === '/doomscroller/ratings' && !post) {
        await open(env.DB); const out = {};
        for (const r of (await env.DB.prepare('SELECT ep, sum, n FROM ratings').all()).results) out[r.ep] = { sum: r.sum, n: r.n };
        return reply(out, 200, { 'Cache-Control': 'public, max-age=60' });
      }
      if (url.pathname === '/doomscroller/rate' && post) {
        const { ep, stars } = body;
        if (!Number.isInteger(ep) || ep < 1 || ep > 9999 || !Number.isInteger(stars) || stars < 1 || stars > 5) return reply({ error: 'bad rating' }, 400);
        await open(env.DB);
        return reply(await env.DB.prepare('INSERT INTO ratings (ep, sum, n) VALUES (?1, ?2, 1) ON CONFLICT (ep) DO UPDATE SET sum = sum + ?2, n = n + 1 RETURNING sum, n').bind(ep, stars).first());
      }
      return reply({ error: 'not found' }, 404);
    } catch (e) { console.error(e); return reply({ error: 'server' }, 500); }
  },
};
