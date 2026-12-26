/* From the laser survey of the United States (USGS 3DEP, public domain) to the things a street is made of. The tools themselves live in world/src/12_place_*.js, so that the page, its worker
   and these tests run the very same text; this file only hands them to node. W has all of them; the names below are the ones older tests use. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'world', 'src'), files = fs.readdirSync(SRC).filter(f => /^12_place_.*\.js$/.test(f)).sort();
export const text = files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
export const load = (more = {}) => { const c = vm.createContext(Object.assign({ console, performance, MessageChannel, setTimeout, clearTimeout, URL, URLSearchParams, AbortController, fetch, Blob, navigator: { hardwareConcurrency: 2 }, location: { href: 'http://localhost/' }, WD: { notes: {}, dir: '' } }, more)); vm.runInContext(text + '\n;globalThis.PLACE = PLACE;', c); const W = { alone: true, notes: [] }; for (const f of c.PLACE) f(W); return { W, WD: c.WD, PLACE: c.PLACE }; };
export const { W } = load(), { raster, wings, roof, inside, homes, trees } = W;
