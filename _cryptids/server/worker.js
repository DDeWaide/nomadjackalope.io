/* The rooms of the museum: two visitors who set the same four letters stand in the same hall.
   One Durable Object is one room. It passes on what one visitor does to the other and keeps nothing: no names, no addresses, no record of who was there.
   GET /                 says that the server is up
   GET /room/BCDF        a WebSocket into that room of the museum
   GET /street/BCDF      the same for two who play on a street: another room with the same letters, with more talk in it
   From a visitor: bytes (where the head and hands are, at most 64 of them) and short JSON: {t:'as', as:'mothman'}, {t:'zip', zip:'53150'}, {t:'hey'} (a wave, a roar), {t:'street', place, zip} (I am going out to that street)
   To a visitor: the same with who sent it, and {t:'you', n, others:[{n, as}], zip}, {t:'in', n}, {t:'out', n}, {t:'full'}
   And the counter of the photo library (Mapillary), for the museum's own pages:
   GET /mly/14/X/Y       one map tile (zoom 11 to 14) of where street photos were taken
   GET /mly/photos/ID,ID   where photos were taken (up to 50), how the camera stood, and where small copies of them lie
   The key to that library is a secret of this Worker, MAPILLARY_TOKEN. It never leaves the Worker, and neither do the library's own error texts. */
import { DurableObject } from 'cloudflare:workers';
const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/, SEATS = 2, HOME = /^https:\/\/(www\.)?nomadjackalope\.io$|^https:\/\/([a-z0-9-]+-)?nj-site\.ddewaide\.workers\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const FIELDS = 'id,captured_at,computed_geometry,geometry,computed_compass_angle,compass_angle,computed_rotation,computed_altitude,altitude,atomic_scale,camera_type,camera_parameters,is_pano,width,height,quality_score,sequence,merge_cc,sfm_cluster,thumb_256_url,thumb_1024_url,thumb_2048_url';
async function library(u, request, env) {
  const from = request.headers.get('origin') || '', home = HOME.test(from), H = { 'access-control-allow-origin': home ? from : 'https://nomadjackalope.io', vary: 'origin' }, no = (status, text) => new Response(text, { status, headers: { ...H, 'content-type': 'text/plain', 'cache-control': 'no-store' } });
  if (!home) return no(403, 'Come in through the museum.');
  if (request.method !== 'GET') return no(405, 'Only reading here.');
  const t = /^\/mly\/(1[1-4])\/(\d{1,5})\/(\d{1,5})$/.exec(u.pathname), p = /^\/mly\/photos\/(\d{5,20}(?:,\d{5,20}){0,49})$/.exec(u.pathname);
  if (t ? +t[2] >= 2 ** t[1] || +t[3] >= 2 ** t[1] : !p) return no(404, 'No such shelf.');
  if (!env.MAPILLARY_TOKEN) return no(503, 'The key to the photo library is not in yet.');
  if (env.PACE && !(await env.PACE.limit({ key: request.headers.get('cf-connecting-ip') || 'x' })).success) return no(429, 'Too many questions at once. Wait a minute.');
  const key = encodeURIComponent(env.MAPILLARY_TOKEN.trim()), at = t ? `https://tiles.mapillary.com/maps/vtp/mly1_public/2/${t[1]}/${+t[2]}/${+t[3]}?v=2&access_token=${key}` : `https://graph.mapillary.com/images?image_ids=${p[1]}&fields=${FIELDS}&v=2&access_token=${key}`;
  /* the library wants to know which browser is asking. To one it does not know it sends a web page with a friendly 200, so only what is a tile or a list of photos goes any further */
  const ask = how => fetch(at, { headers: { 'user-agent': request.headers.get('user-agent') || 'Mozilla/5.0 (compatible; cryptids; +https://nomadjackalope.io)', accept: '*/*' }, signal: AbortSignal.timeout(15000), ...how }), right = r => !r.ok || r.status === 204 || r.headers.get('content-length') === '0' || (t ? /protobuf|octet-stream|vector-tile/ : /json/).test(r.headers.get('content-type') || '');
  let r, body; try {
    r = await ask({ cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': t ? 604800 : 86400, '300-599': -1 } } });
    if (!right(r)) { await r.body?.cancel(); r = await ask({ cache: 'no-store' }); }
    if (!r.ok) { await r.body?.cancel(); return no(r.status === 404 ? 404 : 502, 'The photo library said no (' + r.status + ').'); }
    if (!right(r)) { await r.body?.cancel(); return no(502, 'The photo library sent something else.'); }
    if (t) { body = await r.arrayBuffer(); if (body.byteLength && new Uint8Array(body)[0] !== 26) return no(502, 'The photo library sent something else.'); }
    else { const j = await r.json(), pick = o => Object.fromEntries(FIELDS.split(',').filter(k => o[k] !== undefined).map(k => [k, o[k]])); body = JSON.stringify((Array.isArray(j.data) ? j.data : []).map(pick)); }
  } catch (e) { return no(504, 'The photo library did not answer.'); }
  return new Response(body, { headers: { ...H, 'content-type': t ? 'application/x-protobuf' : 'application/json', 'cache-control': 'public, max-age=' + (t ? 604800 : 43200) } });
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url), m = /^\/(room|street)\/([A-Za-z]{4})$/.exec(u.pathname);
    if (u.pathname.startsWith('/mly/')) return library(u, request, env);
    if (u.pathname === '/') return new Response('The rooms are open.', { headers: { 'content-type': 'text/plain', 'access-control-allow-origin': '*' } });
    if (!m || !CODE.test(m[2].toUpperCase())) return new Response('No such room.', { status: 404 });
    if ((request.headers.get('upgrade') || '').toLowerCase() !== 'websocket') return new Response('This is a door for WebSockets.', { status: 426 });
    if (!HOME.test(request.headers.get('origin') || '')) return new Response('Come in through the museum.', { status: 403 });
    return env.ROOMS.getByName((m[1] === 'street' ? 'street ' : '') + m[2].toUpperCase()).fetch(request);
  }
};
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.pace = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  /* who is here; what each of them is lives with the socket, so the room can sleep between two messages */
  all() { return this.ctx.getWebSockets().map(ws => ({ ws, who: ws.deserializeAttachment() })).filter(a => a.who); }
  async fetch(request) {
    const street = new URL(request.url).pathname.startsWith('/street/'), [out, ws] = Object.values(new WebSocketPair()), here = this.all();
    this.ctx.acceptWebSocket(ws);
    if (here.length >= SEATS) { ws.send(JSON.stringify({ t: 'full' })); ws.close(4001, 'full'); return new Response(null, { status: 101, webSocket: out }); }
    const n = [0, 1].find(i => !here.some(a => a.who.n === i)), zip = (here.find(a => a.who.zip) || { who: {} }).who.zip || '';
    ws.serializeAttachment({ n, as: '', zip, street }); ws.send(JSON.stringify({ t: 'you', n, others: here.map(a => ({ n: a.who.n, as: a.who.as })), zip }));
    this.tell(ws, JSON.stringify({ t: 'in', n }));
    return new Response(null, { status: 101, webSocket: out });
  }
  tell(from, data) { for (const { ws } of this.all()) if (ws !== from) try { ws.send(data); } catch (e) { /* it is on its way out */ } }
  /* sixty messages a second and no more in the museum, twice as many on the street: no fire hose */
  fast(n, most) { const now = Date.now(), p = this.pace.get(n) || { t: now, k: 0 }; if (now - p.t > 1000) { p.t = now; p.k = 0; } p.k++; this.pace.set(n, p); return p.k > most; }
  webSocketMessage(ws, m) {
    const who = ws.deserializeAttachment(); if (!who || this.fast(who.n, who.street ? 120 : 60)) return;
    if (typeof m !== 'string') { if (m.byteLength > 64) return; const b = new Uint8Array(m.byteLength + 1); b[0] = who.n; b.set(new Uint8Array(m), 1); this.tell(ws, b); return; }
    if (m.length > 200) return; let j; try { j = JSON.parse(m); } catch (e) { return; }
    if (j.t === 'as' && /^[a-z]{0,12}$/.test(j.as || '')) { who.as = j.as || ''; ws.serializeAttachment(who); this.tell(ws, JSON.stringify({ t: 'as', n: who.n, as: who.as })); }
    else if (j.t === 'zip' && /^\d{5}$/.test(j.zip || '')) { for (const a of this.all()) { a.who.zip = j.zip; a.ws.serializeAttachment(a.who); } this.tell(ws, JSON.stringify({ t: 'zip', n: who.n, zip: j.zip })); }
    else if (j.t === 'hey') this.tell(ws, JSON.stringify({ t: 'hey', n: who.n }));
    else if (j.t === 'street' && /^[0-9.,-]{0,40}$/.test(j.place || '') && /^(\d{5})?$/.test(j.zip || '')) this.tell(ws, JSON.stringify({ t: 'street', n: who.n, place: j.place || '', zip: j.zip || '' }));
  }
  gone(ws) { const who = ws.deserializeAttachment(); if (!who) return; ws.serializeAttachment(null); this.pace.delete(who.n); this.tell(ws, JSON.stringify({ t: 'out', n: who.n })); }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1006 || code === 1005 ? 1000 : code); } catch (e) { /* already shut */ } }
  webSocketError(ws) { this.gone(ws); }
}
