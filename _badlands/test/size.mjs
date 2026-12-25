/* Plays machines to the rule that makes the eyes' picture smaller on a PC (BL.sizePace in src/17_eyes.js), and checks where it ends.   node _badlands/test/size.mjs
   No page and no headset: the rule is cut out of the source and fed frame times. Each machine says how long its card takes for a picture of size k, and how
   often a beat is missed. Exits non-zero if one ends elsewhere. */
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/17_eyes.js', import.meta.url), 'utf8'), a = src.indexOf('const sized ='), b = src.indexOf('BL.sizePace ='), c = src.indexOf('/* a picture for a headset.');
const { BL, sized } = new Function('const BL = {}; ' + src.slice(a, src.indexOf('\n', a)) + '\n' + src.slice(b, c) + '\nreturn { BL, sized };')(), fresh = { ...sized };
let seed = 7, bad = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, beat = 1000 / 72;
function run(name, secs, card, missed, want, js = 2.2) { Object.assign(sized, fresh, { on: true });
  let t = 0, g = 0, n = 0, lost = 0, sum = 0, next = 0; const line = [];
  while (t < secs * 1000) { const G = card(sized.k, t / 1000); g += (G * (1 + .06 * (rnd() - .5)) - g) * (g ? .15 / 7 : 1); const m = missed(sized.k, G, t / 1000) > rnd(), gap = m ? beat * 2 : beat; t += gap; n++; lost += m; sum += sized.k * gap; BL.sizePace(gap, t, js, g, 72); if (t > next) { line.push(sized.k.toFixed(2)); next += 10000; } }
  const mean = sum / t, ok = sized.k >= want[0] && sized.k <= want[1] && mean >= want[2] && mean <= want[3]; bad += !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}\n     ends ${sized.k.toFixed(2)}, mean ${mean.toFixed(2)}, lowest ${sized.low.toFixed(2)}, missed ${(100 * lost / (n + lost)).toFixed(1)} %, in vain ${sized.vain}\n     every ten seconds: ${line.join(' ')}`); }
const over = (g, js = 2.2) => js * .75 + g > 8.6 ? .5 : .002;
/* name, seconds, card, missed beats, [lowest end, highest end, lowest mean, highest mean] */
run('his PC on December 25: all corners, 15 % missed at any size', 300, k => 4.4 + .4 * k * k, () => .15, [.84, 1, .95, 1]);
run('the same, one bad minute, then good ones', 300, k => 4.4 + .4 * k * k, (k, g, t) => t < 60 ? .2 : .003, [1, 1, .95, 1]);
run('a card that is slow with pixels, 12 ms at full size', 240, k => 3 + 9 * k * k, (k, g) => over(g), [.6, .72, .6, .75]);
run('a card far too slow, 24 ms at full size', 240, k => 6 + 18 * k * k, (k, g) => over(g), [.6, .6, .6, .62]);
run('a strong card, nothing missed', 120, k => 2 + 2 * k * k, () => .002, [1, 1, .95, 1]);
run('no clock on the card, 15 % missed at any size', 300, () => 0, () => .15, [.84, 1, .95, 1]);
run('no clock on the card, slow with pixels', 240, () => 0, k => k > .74 ? .4 : .002, [.6, .78, .62, .8]);
run('slow with pixels from the 60th to the 120th second only', 240, (k, t) => (t > 60 && t < 120 ? 12 : 4) * (.3 + .7 * k * k), (k, g) => over(g), [1, 1, .85, .95]);
console.log(bad ? `FAIL: ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
