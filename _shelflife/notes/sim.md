# Sim (42_sim.js)

All numbers worth balancing: `SIM.K`, the table at the top. `W` is plain JSON; anything cached for speed lives outside it, so a saved and reloaded `W` just goes on.

## Calls
- `SIM.fresh({ seed, plenty, season })` season: autumn (default, starts Nov 5), winter, spring, summer.
- `SIM.tick(W, dh, env)` any step; over .13 h it cuts it up itself. `env.lux` / `env.lampLux` missing: it uses its own `SIM.lux`. `env.lying` = asleep.
- `SIM.verbs(W, I, ctx)` sorted, first = trigger. `again: 1` = goes on while held. `SIM.act` says its line itself as `{ k: 'say' }` in `W.ev` (do not show the returned text a second time), returns `{ ok, text, made, gone }`.
- `SIM.verbsAt(W, spot, ctx)`, `SIM.actAt`. Extra fixtures in `SIM.spots` (tap, gutter, dock doors, fire exit, grille, baler, pharmacy, doorways, rotten shelves, every roof window by its LAY id). `SIM.spotName(W, id)`.
- `SIM.stateOf(I, W)` short state. `SIM.feel(W)` sentences on how you are, worst first, `[{ bad 0..1, text, id }]`. `SIM.weatherLine(W)`, `SIM.forecast(W)`, `SIM.sky(W)` = { hour, day, doy, cloud, rain, snow (mm/h), cover (snow on the roof 0..1), wind m/s, out, sun (sine of height), rise, set, lux } for light and sound.
- `SIM.dim(W, I)` 0..1 of the lamp's lumens, `SIM.lumens`, `SIM.kw`, `SIM.fireSize` metres.
- `SIM.take(W, pid, x, z)` = make one from the shelf with the right age and warmth. Or keep `SIM.make(W, pid, { rot, x, z })` and `SL.tell('taken', I)`: then the shelf count follows by itself.
- `SIM.plant(W, planter, seed)` for rules. `SIM.pour(W, A, B, ml)`. `SIM.light(W, I, by)`, `SIM.douse`. `SIM.wakeThing(W, I)` after changing `lit`, `on` or tags by hand (it is noticed within seconds anyway).

## State worth drawing
- `I.grow` = { seed, size 0..1, hp 0..1, stage: seed | sprout | leaf | flower | fruit | ripe | dead, fruit 0..1, pest 0..1, poll }. `I.d.soil` = { l, fert, hold, moist }. `I.d.cover` = film over the bed.
- `I.d.ice` 0..1 frozen share. `I.d.gas` MJ in a stove, `I.d.fuel` MJ in a grill or fire bowl. `I.d.op` = was opened once. `I.d.hung`, `I.d.set`, `I.d.caught` traps, `I.d.waste`.
- `W.body.fx` = { blur, shake, smoke } 0..1, `W.body.able` 0.25..1 (walking and working speed), `felt`, `air`, `need` 0..100 (restroom), `asleep`.
- `W.air.rooms[id]` = { T, co ppm, smoke mg/m3, smell 0..2, flies 0..1 }. `W.fires` = [{ bay, x, z, kw }] burning shelves. `W.cat.here`. `W.rats.n`.
- `W.fix`: `sky..`/`stk..` { open, broken, patched }, roofladder.open = hatch, dock1/2.open, gutter.open, doorbreak/dooroffice.shut, leak0..2.on, toilets, waterheater.ml.

## Extra events
`changed` { u } a thing looks different, `worn` { u, slot }, `sleep` { hours, u }, `wake` { why }, `roof` { id, open }, `dock` { id, open }, `door` { id, shut, p }, `burn` { bay } shelf on fire, `unshelve` { p, n, room } rotten stock bagged, `blink` { secs } the power comes back for three seconds. fx ids: smoke, steam, spark, splash, dust, flies.

## Also
- `W.wx.doy` day of the year of day 0 (for the light), `W.air.smell` where the player stands, `W.body.lx` lux on the page of a book.
- Shelf stock ages by `SIM.stockRot(W, pid, room)`, room = `cooler`, `freezer` or a room id. Fruit in heaps goes faster than one picked out (`shelfLife`).
- Rain falls to things that stand under an open roof window (by position), under `leak0..2`, at the opened gutter. A tarp hands its water to the nearest open vessel within 2.3 m.
- A pot heats when it stands within .5 m of a flame's middle; on the camp stove it has to stand higher than the stove. A made fire (`I.d.fuel`) wants `I.d.tinder` or a burning thing beside it.
- `I.d.cap` = watt hours a self-made pack can hold. `liq.ors` = rehydration drink.

## Tests (node)
`test/sim_verbs.mjs [-v] [own | all]` every base product (own: the independent variants), every verb, every fixture, cost. `test/sim_mix.mjs [seed] [n]` things made by the rules. `test/sim_facts.mjs` the physics. `test/sim_stock.mjs` litres, calories, filled fronts. `test/sim_robots.mjs [seeds] [plain|careless|skilled] [max=] [season=] [-v]` how long the store lasts.

## Round two: breaking, tearing, pouring (test/sim_break.mjs)
- `brk`, `brkAt` at the end of 12_catalog.js, before the variants, so flavours inherit them. `SIM.breaks(I, v)` asks, `SIM.smash(W, I, { v, x, y, z })` does it: null if it holds, else `{ kind, spill: { k, ml }, bits, kept, sound, text, made }`. `kept`: the thing stays (some eggs, some jars of a pack, a split jug). It says and plays nothing itself. Without `v` it always breaks.
- `SIM.blow(W, { kg, v, x, y, z, u? })` -> `[{ u, name, r }]`: loose things near the blow that broke (u = the thing thrown, left out).
- `W.mess` = `[{ id, k: glass | ceramic | liquid | soil | grain | mush, x, y, z, r, c, n, f, ml? }]`, `f` 1..0 fades while it dries. `SIM.addMess`, `SIM.messAt(W, x, z, r)`, `SIM.cleanUp(W, x, z, 'sweep' | 'soak' | 'hands')`. Glass cuts who sleeps in it or kneels (`env.kneel`), seldom through a sole; it plays `glass:step`.
- `W.broken[name] = 1 | 2` or `SIM.broke(W, name, level)`: sky / stk 2 = open roof window, freezer and cooler thaw sooner, front / glass / shop / vest / swing / doorA / doorB / win cool the front, office.
- `SIM.canTear(I)`, `SIM.tear(W, I, 'hands' | 'cut')` -> `{ ok, text, k, sound }`. `SIM.tip(W, I, J, dt)` dt in real seconds -> `{ k, rate, l, over }` or null. `SIM.bulk(I)` -> `{ k, l, p }` what is in it in litres. Kinds: soil sand gravel litter coal grain powder bricks nails seeds, or the liquid's name.
- Levels: soil in `I.d.soil.l`, other grains in `I.d.bulk = { k, l, p }`, a load on a trowel or shovel in `I.d.load = { k, l, p }`, liquids in `I.liq`. An emptied sack stays as an empty sack (`I.n` 0, tag `empty`).
- Stoves: `SIM.attachGas(W, S, G)` (takes the cylinder out of the world, sets `S.d.gas` MJ and `S.d.cyl`), `SIM.detachGas(W, S)`. Works for `stove` and `burner`.
- `SIM.base(id)`: like SL.base, but a variant marked `own` counts as itself.

## Balance now (autumn, plenty 1, stock of 16_stock.js)
Drink is the clock: 70 to 79 l on the shelves + 61 l in heater, tanks, pipes. Food would last for years; tins give little water (`K.body.tinWater`), salty food costs some (`saltThirst`), the same meal again and again costs mood (`sameness`), open food draws rats.
| robot | dies on day | of |
| --- | --- | --- |
| plain (3 seeds) | 30, 33, 35 | thirst |
| careless (2) | 13, 13 | carbon monoxide, bad water |
| skilled (2) | 218, 222 | bad water |
Turn first: `K.fix.heater`, the drinks in `LEFT` (15_layout.js), `K.body.waterIdle`, `K.climate.slab` (winter indoors), `K.body.sameness`.

## Animals
With `W.life` there, SIM leaves the cat to 66_life.js (the verb only puts the can down) and with `SL.LIFE.rats` the nibbling too. `SL.LIFE.beside` warms, soothes and helps sleep.
