# How a creature gets powers of its own

Mothman's are in `76_powers.js`. The Beast of Bray Road, Medusa and the Minotaur have a file each, `src/76_kit_NAME.js`. Read those and the head of `75_move.js` first: they are the standard. A new one is done when it is as good as they are.

## What each creature gets
1. A way to move of its own (go: { ... }), so that one feels who one is before any power is used. The winged ones fly like Mothman but not the same.
2. Its three powers, as the museum's card promises them (_cryptids/src/38_cards.js, list a): first = left trigger, second = right trigger, last = both triggers, charged by smashing and by being seen. On a PC: R, F, B. The first two are used all the time: they must be quick, readable, and break or move something. The last one changes the whole street for some seconds and costs the charge.
3. The street answers: houses, cars, trees, wires, neighbors, dust, sparks, light, through the calls that exist (WD.hit, WD.fear.*, WD.bits.*, WD.ruins.*, WD.stuff, WD.grabs, WD.lampOff, WD.sunDirty, WD.pour and so on; PLAY.md, the heads of the files). New things of your own only where nothing fits.
4. Lines for the card (KEYS in 77_show.js): title, vr: at most eight short lines, the three most needed first, pc: six lines. Keep the form of the others.
5. Sound: names it wants, with a fallback that exists. Recorded sounds only.
6. Two players: what the other one must see goes over WD.net.cast(name, x, y, z) and WD.net.heard[name] (a power that stands somewhere), blows go by themselves (WD.hit with by: 'me'). Whom a stare, a song or a spell should reach among players: `78_rival.js`.

## How it must run
- No step of its own above 4 ms on a slow PC while it works, under .3 ms in the middle; nothing endless: every loop has an end, every list a limit. No new object in every step.
- At most 6 draws more for both eyes while a power works, 2 when nothing works; at most 60,000 triangles more. low=1 (Quest 2) gets half.
- A picture must not come late when a power is used for the first time: whatever appears later goes through WD.warm, with numbers of the very same kinds (Float32, Uint8 normalized and so on) and the same settings of the material as the real thing. What stands in the scene unseen or with a count of 0 is covered by itself.
- Works in every street (place=...), also where nothing of Brookside is.
- Nothing that would make somebody sick in a headset: the eye is never shaken, turned or tilted by force.

## How we look at it
- Pictures: _cryptids/world/try_play.py, from behind and from inside, evening first, dusk and afternoon once. A power looks right when a stranger can say from one picture what happens. Aim for an 8 of 10 beside good Quest games; no plain shapes, no flat colors, no glowing rings that explain things.
- Emulated headsets: -v and -v2 once for all three powers.
- `try_hang.py REPO SCRIPT.js "as=NAME&sky=evening" 90`: plays blindly without pictures, and when a step does not come back it says where it runs in circles. Once more with low=1.

## Files
- One file for each creature: `src/76_kit_NAME.js`.
- Rules as always: no emoji in page or code, comments /* */ only, no children, dogs always get away, blood only by WD.blood, nothing from Google, recorded sounds only.
