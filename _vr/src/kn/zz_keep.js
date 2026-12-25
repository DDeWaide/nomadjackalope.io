/* ---------- A night that was broken off ----------
   Fliegenpilz keeps the forest by itself. Krampusnacht forgot the night as soon as the chest was shut or the page was closed. The flat
   game can go on with a night that somebody hands to it (begin0 and hud.saved: the hour, his strength, how many children are left in
   which house), but nobody ever did. So the night is written down here every few seconds, as vr:krampusnacht-night, and thrown away
   when it is over. The host asks vkFirst.keep (45_flow.js): has() and tell(), and says before start() whether he wants it back: want. */
{
  const NAME = 'krampusnacht-night', HOURS = ['at midnight', 'at one o’clock', 'at two o’clock', 'at three o’clock', 'at four o’clock', 'at five o’clock'], NUM = 'no,one,two,three,four,five,six,seven,eight,nine,ten,eleven,twelve,thirteen,fourteen,fifteen,sixteen'.split(','); let since = 0;
  const read = () => { try { const s = JSON.parse(localStorage.getItem(NAME) || 'null'), whole = n => Number.isInteger(n) && n >= 0; if (s && s.t > 3 && s.t < NIGHT - 5 && s.hp > 0 && whole(s.kills) && Array.isArray(s.kids) && s.kids.length === rooms.length && s.kids.every(whole) && s.kids.some(n => n)) return s; } catch (e) { } return null; };
  const drop = () => { try { localStorage.removeItem(NAME); } catch (e) { } };
  const left = () => rooms.map(r => { let n = 0; for (const k of r.kids) if (k.st !== 'gone') n++; return n; });
  const write = () => { if (G.mode !== 'play' && G.mode !== 'pause' || G.hp <= 0 || !(G.t > 8 || G.kids)) return; since = 0; try { localStorage.setItem(NAME, JSON.stringify({ t: Math.round(G.t * 10) / 10, hp: Math.max(1, Math.round(G.hp)), kills: G.kills, kids: left() })); } catch (e) { } };
  const keep = vkFirst.keep = { want: 0, fresh: 0, has: () => !!read(), tell() { const s = read(); if (!s) return ''; const n = KIDS_TOTAL - s.kids.reduce((a, b) => a + b, 0); return `You left ${HOURS[Math.min(5, Math.floor(s.t / NIGHT * 6))]}, with ${NUM[n] || n} ${n === 1 ? 'child' : 'children'} in the sack`; } };
  { const f0 = begin0; begin0 = () => { if (G.mode !== 'title') return; const s = keep.want ? read() : null; keep.want = 0; if (!s) drop(); hud.saved = s; f0(); if (s) say('The night goes on', `${KIDS_TOTAL - G.kids} still out there`); }; }
  { const f0 = finish; finish = kind => { drop(); f0(kind); }; }
  { const f0 = pause; pause = () => { f0(); write(); }; }
  { const f0 = quit; quit = () => { write(); f0(); }; }
  { const f0 = step; step = dt => { f0(dt); if ((since += dt) > 4) { since = 0; write(); } }; }
}
