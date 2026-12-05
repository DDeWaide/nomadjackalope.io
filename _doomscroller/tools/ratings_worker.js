// Doomscroller star ratings for nomadjackalope.io/doomscroller.
// One row per episode: a total and a count. Nothing about who rated is kept.
//
//   GET  /doomscroller/ratings           -> {"3": {"sum": 140, "n": 33}, ...}
//   POST /doomscroller/rate {ep, stars}  -> {"sum": 144, "n": 34}
//
// The game (engine/src/05_registry.js, RATINGS_URL) calls https://api.nomadjackalope.io/doomscroller.
// Until this Worker answers there, the board and list show each player's own rating instead.
//
// Setup on the Cloudflare free plan (about 5 minutes, all in the dashboard):
//   1. Storage & Databases > D1 > Create database, name it "doomscroller". In its Console, run:
//        CREATE TABLE IF NOT EXISTS ratings (ep INTEGER PRIMARY KEY, sum INTEGER NOT NULL, n INTEGER NOT NULL);
//   2. Workers & Pages > Create > Worker, name it "doomscroller-ratings", Deploy, then Edit code:
//      replace everything with this file and Deploy again.
//   3. The Worker's Settings > Bindings > Add > D1 database: variable name DB, database "doomscroller".
//   4. Settings > Domains & Routes > Add > Custom domain: api.nomadjackalope.io
//      (Cloudflare creates the DNS record for it.)
//   5. Optional: Security > WAF > Rate limiting rule for api.nomadjackalope.io/doomscroller/rate,
//      for example 10 requests per 10 seconds per IP, to slow down anyone stuffing the box.
// Check: https://api.nomadjackalope.io/doomscroller/ratings should answer {}.

const ALLOWED = /^https:\/\/((www\.)?nomadjackalope\.io|[a-z0-9-]+\.claudeusercontent\.com)$/;

function corsHeaders(req) {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.test(origin) ? origin : 'https://nomadjackalope.io',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), cors = corsHeaders(req);
    const reply = (body, status = 200, extra = {}) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', ...extra } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/doomscroller/ratings' && req.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT ep, sum, n FROM ratings').all();
      const out = {};
      for (const r of results) out[String(r.ep)] = { sum: r.sum, n: r.n };
      return reply(out, 200, { 'Cache-Control': 'public, max-age=60' });
    }

    if (url.pathname === '/doomscroller/rate' && req.method === 'POST') {
      const text = await req.text();
      if (text.length > 200) return reply({ error: 'too long' }, 413);
      let body = null;
      try { body = JSON.parse(text); } catch (err) { body = null; }
      const ep = body && Number.isInteger(body.ep) ? body.ep : 0;
      const stars = body && Number.isInteger(body.stars) ? body.stars : 0;
      if (ep < 1 || ep > 9999 || stars < 1 || stars > 5) return reply({ error: 'bad rating' }, 400);
      const row = await env.DB.prepare(
        'INSERT INTO ratings (ep, sum, n) VALUES (?1, ?2, 1) ' +
        'ON CONFLICT(ep) DO UPDATE SET sum = sum + ?2, n = n + 1 RETURNING sum, n'
      ).bind(ep, stars).first();
      return reply({ sum: row.sum, n: row.n });
    }

    return reply({ error: 'not found' }, 404);
  },
};
