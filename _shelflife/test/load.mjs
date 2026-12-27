/* loads the logic files (no page, no picture) and hands out what they made:   import { load } from './load.mjs'; const { SL, CAT, LAY } = load() */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import vm from 'node:vm';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
export const load = (upto = ['05_base.js', '12_catalog.js', '15_layout.js', '40_rules.js', '42_sim.js']) => { const code = upto.filter(f => fs.existsSync(path.join(SRC, f))).map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') + '\n;globalThis.OUT = { SL, CAT, CATL, LAY, RND, hash, clamp, lerp };'; const g = vm.createContext({ console, Math }); vm.runInContext(code, g, { filename: 'logic.js' }); return g.OUT; };
