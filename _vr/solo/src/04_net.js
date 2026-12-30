/* ---------- No internet while the game is being packed ----------
   Every file of the game comes through here. When the connection is gone the page and the title picture in the headset say so (VR.cut), and the
   packing goes on by itself as soon as it is back. A file that the site does not have is an error at once. */
let netCut = 0; const netCuts = f => { netCut += f; if (window.VR) window.VR.cut = netCut; };
{ const own = window.fetch.bind(window); window.fetch = async (u, o) => {
  if (o && o.method && o.method !== 'GET' || typeof u !== 'string' || /^(blob|data):/.test(u)) return own(u, o); let told = 0;
  try { for (let n = 0; ; n++) {
    let r = null; try { r = await own(u, o); if (r.ok) { const b = await r.arrayBuffer(); return new Response(b, { status: r.status, headers: r.headers }); } } catch (e) { if (!(e instanceof TypeError)) throw e; r = null; }
    if (r && r.status < 500 && r.status !== 408 && r.status !== 429) return r; if (!told) { told = 1; netCuts(1); }
    await new Promise(ok => { const go = () => { clearTimeout(t); removeEventListener('online', go); ok(); }, t = setTimeout(go, Math.min(6000, 700 * 2 ** n)); addEventListener('online', go); });
  } } finally { if (told) netCuts(-1); }
}; }
