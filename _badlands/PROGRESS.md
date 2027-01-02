# Progress

## January 2, 2027: his fourteen marks, and five helpers at once

Damon ran the tour in his Quest 3, alone, and marked what looked wrong (build 39da0b4e, order 696481): "Shadows are shimmery, sky breaks, background sounds always windy and birds -way less birds in winter, doesn't always have to be windy... amanitas in the badlands? Replace with real mushrooms that grow there if they aren't native. Was that supposed to be a porcupine? Didn't look like it at all." And: "Spin up 3-5 helpers to really dial this in -I think we are close, just make it even more amazing and realistic."

**What his 45 minutes came to** (the store's measure, which asks for 60 rendered over that length): 45:00, 72 scenes, 72 of 72 found, **69.7 of 72 pictures a second on average, 62 seconds in all under 60**. The slowest second had 44 ("The creek runs"); slow scenes were that one, the lights, wading, the herd with its calves, the prairie after rain, the night run, the dust bath, the aurora. After the lights the picture stood at 50 to 63 % of its size for ten scenes, though nothing was late any more.

- **Two scenes never came** (the ring, the night storm): a sound that did not exist while time is rolled on in the dark was asked for its `then`. No test had an awake ear; `test/tour.py` has one now.
- **The sky broke** because a dome of clouds is drawn in 256 squares over seconds, and every square took the hour and the weather of its own moment. After a leap half the sky was still the night before, with a straight edge. Every dome has one moment now; a leap begins it anew, in the dark it is drawn in a dozen pictures, and the dark holds until it is whole (.6 s instead of .3 to .4). The old build was wrong in five of six leaps (`test/sky.py`). `BL.settle()` had hidden it from every picture taken for a test.
- **The clouds themselves**: heaps with level feet and towers, born of the day's heat and gone by dark, no two days alike, and ice clouds with heads and tails. A fair day's dome asks for 17 to 26 looks at a dot where it was 61 to 68. The night is darker, and the Milky Way stands where it stands, with the Great Rift; before it lay half a turn off. Twilight is blue and violet with rose at its foot. Under the northern lights the land stays dark.
- **Shadows lie still.** Their sheets were counted from the middle of the map, so the turning sun pushed their dots by up to half a metre, and what sways was drawn anew 4 to 18 times a second. Now each sheet hangs on a knot of its own net near you, everything in it is drawn as in a calm, and your own shadow has a small sheet to itself with every picture. In a wood with the clock running .5 % of the points jump where it was 3.4 %; standing still .02 % where it was .9 %. A thing no thicker than a finger throws no shadow longer than two metres.
- **The sound.** Two larks sang every few seconds in every month, a bed of garden birds went round every eight seconds, and there was always wind. Now the air stands still 74 % of the time, for minutes, and the grass with it. Single birds sing from places of their own, in their season and at their hour: some ten calls a minute on a May morning, hardly one in four minutes by winter (a magpie, a solitaire). Meadowlark, sparrow, raven, turkey, coyotes, bison, rams, frogs, thunder and wind are recordings of the National Park Service, in place of a thrush, a dog, pigs and bulls. The great walls answer whoever calls from far off. Steps in the snow sound like snow. `test/sound.py` plays four days of the year at four hours each.
- **The ring of mushrooms** is of western giant puffballs (*Calvatia booniana*), which do stand in rings on the plains under juniper and sagebrush. Fly agarics live with birch, pine and spruce. Meadow mushrooms stand in the grass from late July, stalked puffballs on bare sandy ground.
- **The porcupine is one**: long guard hair, quills that rise, a blunt face, a waddle; it sits up, gnaws and sleeps in a juniper. The black lumps of mark 1 were bats; they have fingers in their wings now, fold them and turn sharply. A badger, a coyote, a lion and calves with faces of their own; herds keep to ground they can stand on, and nobody stands in another. In the tour every animal is near enough, in the light, and in front of something that is not its own colour (`test/seen.py` measures what can really be seen of it).
- **Two tests had looked the other way.** The animals' test moved the hare and not the eye, so it judged every herd from a kilometre off, where they are kept apart more coarsely: beside the player bison touched in 60 of 768 looks while they ran. They give way up to four times over in one step now, and touch in none. And it stepped over every kind that was not about that day: the front paws of a hare that sits had hung 4.6 cm over the ground since Christmas.
- **Numbers of the map are too coarse for what lies before one's nose.** The snow on a twig asks how the spot changes from one point of the picture to the next; taken from metres in the thousands, that loses a fifth of a millimetre, and from thirty centimetres away the snow fell apart into dashes. It is taken from the eye now (`vE` in `leafVert`), as the ground does it. The same for the plates of the puffballs.
- **Steep ground** is looked at the way it faces, on a headset alone too: one of seventeen ways of laying a surface on, by the lean of the sheet and of the triangle. Pebbles on a bank were drawn out into ovals, a cut edge into stripes. A bank has level beds, stones are turned onto a slope, snow lies along the beds of a wall, grass frays out over two metres.
- **Junipers** have whole boughs on their sprays instead of one giant twig, and snow along the upper rim of every twig. The near tree and the plain one no longer lie over each other half see-through.
- **The visitors** are cut from agate, lit from the heart, and go over into sparks below. The dark rings and the dark corner on the lit ground (mark 6) are gone: the grass is combed round there.
- **Speed.** The ground has a sort of its own for rain, snow, a creek in flood and a fire instead of one shader that held all of it: looks at pictures for a point of ground 18.4 to 11.2 in the flood, 14.8 to 10.0 wading, 17.2 to 7.7 at a wet creek; steps in Mesa's compiler for that chip 3,865 to 1,500 to 2,100. The beam seen from inside costs next to nothing. All shaders are made and asked while the page loads; before, 65 first looks fell into the tour. The field book's picture comes two pictures after the find, with nothing else drawn for the land. The picture gets its size back in some 20 seconds (`soloPace`).

**Checked, and how**, on build fe38477e (the one on the test address) unless it says otherwise:

- The whole suite in software-drawn Chrome: no point a headset would paint black on either setting; the menu and the store's start in the emulated Quest; storm, sun, water, creek, music, finds, guests, far heights, half an hour's walk. The field book's pictures on build 2f400777.
- Five whole tours without drawing: 45:00 each, 72 of 72 found in every one on this build; then start, mark, pause and stop in the emulated headset.
- New tests: `sky.py` (is the whole sky the new one when the dark lifts?), `sound.py` (four days of the year), `seen.py` (how much of what a scene is about can really be seen: in 43 scenes it stands out, the porcupine by 110 square degrees from two and a half metres, the lion by 4 on its skyline at 21 m, a butterfly by .6).
- Pictures: all fourteen marks from the same place, hour and gaze, before and after; every scene of one order; then whatever was changed after that.
- Weight on a headset alone: .57 million triangles at the heaviest of 39 places (.61 before), .35 in the middle (.36). On the card 515 MB instead of 492: five light sheets of 1,024 and the junipers' boughs. The page's own work for a picture is what it was (.5 to .8 ms here in the middle, `work.py`).

**Not checked:** how it looks, sounds and runs on a real Quest. Nobody has listened to the new recordings in the game; they were measured and looked at as spectrograms.

## January 1, 2027, later: a tour of everything, a marker for what looks wrong, and three finds that nobody could find

"Can you randomize a 45 minute run and I'll start and watch it in the quest? Something to cover everything including all the events and discoveries? And seasons?" And then: "Can you add in a right trigger function for the demo so that as I watch it if something looks off, I can mark it." (Damon)

- **The tour** (`src/68_tour.js`, `?tour=1`). Some 70 scenes in 45:00: every event and all 72 finds, through spring, summer, a few days of fall, and winter, twice round. Which scene comes when, where on the land it is set, at what hour and who of the herd stands in front is thrown anew every time. It is also the store's 45-minute test: each scene's pictures a second, its slowest second, its missed pictures and its load are kept (`bl:tour`) and stand under *My sessions*, the slowest first.
- **The marker.** The right trigger notes the scene, the second, the place, the gaze, what is in view and how the last two seconds ran, and takes a picture the way the field book does. The marks of the last runs lie in this browser (IndexedDB `bl-marks`).
- **Played without being drawn**, in 40 different orders: 45:00 each time, and 72 of 72 found in each of the last 36 runs (the first ones showed what had to be mended). A picture of every scene of one order was looked at, and of the scenes that were changed after that. In an emulated headset the start, the mark with its picture, the sticks, the menu, taking the headset off and going on, and the page were tried. The whole test suite passed on build 39da0b4e. **Nobody has seen it in a headset yet**, and no frame rate is known.
- **What the tour found in the game itself:**
  - *Brought back* could not be found by anyone. The old bull who is taken along with the lights had asked for a wide meadow more than 75 m from their place, and since December 27 the top of the table is the real one, which is smaller. He was nowhere. He lives up there again, and where the rim is near he is set down a little to one side.
  - *Another jackalope* could lead one to the foot of the cliff above Deer Haven and wait at the top, where nobody can follow. Its ways no longer go up over that cliff.
  - *Lion tracks* were there and could not be seen: dark prints among dark pebbles, since the ground got its gravel. Each stands in a patch of fine dust now.

## January 1, 2027: a menu, three seasons, still ice, a softer splash, a cheaper dust devil

Damon played the live build (5218e9f7) on his Quest: "The water noise sucks, and you should make it less gloopy ... in the winter, it still shows the water movement on the frozen ice ... I'm not sure I see the difference between the 3 seasons ... having like a spring, a summer, and a winter would work ... The frame rate looked good, except for during the dust devil. It dropped down into the upper 40s ... I could not access the field guide, so no idea where that is. I think there should be an in-game menu too to switch the season and anything else. And like the halo when you're moving, you should be able to turn that off or on in there."

- **Why he could not open the field book.** It was on the left trigger, but while the numbers stood before him (left stick pressed; he had read the frame rate off them) that trigger recorded a minute instead. And the sign that tells of the book ("The left trigger opens your field book") was covered by the numbers, so he was never told. Nobody had tried the book with the numbers on. Now what is said stands over the numbers.
- **The menu** (`src/67_menu.js`): the left trigger opens one board, whatever else is on. Field book, season, time of day, clock, storm, places, size, halo, music, numbers, a recorded minute. Point with the right hand and pull its trigger, or left stick and A. On the page O, the arrow keys and Enter, and a button on telephones. `test/menu.py` presses every button of it in the emulated headset, with the numbers on.
- **The halo** was never what it was meant to be. The shell that darkens the edge of the view was a ball 16 cm round the head, and the near edge of the picture cut it off everywhere more than 51 degrees from the middle: a grey disc with a hard, cornered rim, light outside it. It reaches the corners now and is soft, and the same shell makes the dark between two places whole. The menu turns the halo off.
- **Seasons.** The prairie's green changed by so little that May, July and October could not be told apart (he was right). Spring, summer and winter now: green and in flower; cured to gold, with thicker air; snow and ice. The colours of the grass are set by the day (`TURF` in `42_grass.js`), which costs a headset nothing. The ring of red mushrooms, a secret that stood only in the fall, stands from mid July on.
- **Ice.** On a headset alone the ripples of the water went on under the ice's colour. The water has a clock of its own, which stops in the cold; the ice has snow blown over it and hairline cracks; a creek that still ran after a storm is ice at once when winter comes; and no foot is heard on ice. `test/wade.py` looks at a creek twice, three seconds apart: under 0.01 % of the picture changes on ice, 3 to 4 % on a calm creek.
- **The splash.** Measured: 62 to 88 % of the strength of three of the four old sounds (slaps of a hand in water) lay under 600 Hz and rang there on one note, which is what a bubble does. The new ones have 0 to 5 % there, take 30 to 44 thousandths of a second to rise where two of the old ones took 6 and 9, and there are six for a walk and six for a run. They are made with ElevenLabs, as Damon offered; the credits say so.
- **The dust devil.** Close by, its puffs lay eleven sheets deep over the whole picture (three metres off; six sheets at six metres), each point with two throws of the dice and the air reckoned anew. On a headset alone it is 3.6 and 1.9 sheets now, with one throw and the light reckoned at the corners. Puffs that cannot be seen any more, and the one you stand in, are not drawn on any machine. **Not measured on a Quest yet.**

## December 31, 2026: a lower creek, feet in the water, a white sun, a fence that stands, and pictures in the field book

Damon played the live build (06fb4730) on his Quest 3 alone. His minutes ran at 68 to 72 pictures a second, with 62 to 100 % of the picture's size, where it had been 40 to 51 the day before: that is solved. He sent four pictures: "What if you had less water in there? Sage creek is usually lower than that -and we should make a different noise when walking through it. The sun is black again, fences were floating". **Nobody has seen this build in a headset yet.**

- **Less water.** Every creek filled its bed from bank to bank. There are two levels now (`bake/12_water.py`): the old one is how high a creek stands when it runs after a storm, and the one of an ordinary day lies at the bottom of the bed. A thread of water some four metres wide and a hand deep in the larger creeks, wider and deeper pools here and there, damp mud beside it; smaller creeks go under their own gravel for a stretch and come out again, and the smallest are dry but for a puddle. 26 hectares of water on the sheet instead of 57. After a storm the creek still rises to where it did.
- **Feet in the creek** sound like feet in water: four single splashes, recorded by Adam_N and given to the public domain, lighter and higher for a hare and in shallow water, fuller for a person and where it is deep. The first is heard with the first foot. On ice and on land it is the old step. `test/wade.py` walks through creeks and compares every sound with the depth at that spot.
- **The black sun** was no moon this time (the moon was nearly full on that day in July). Since December 30 the last step of a picture, the film, is reckoned in short numbers on a headset alone, which end at 65,504, and it squares what it is given. The heart of a low sun is thousands of times as bright as the land: endless divided by endless is no number, and the chip paints that black. It is held at a brightness that is white anyway before the numbers become short. `?flush=1` now makes these numbers short on any machine, and shows his picture with the old code; `test/bright.py` looks at sun and moon that way, through a day in winter and one in summer.
- **The fence** by each old homestead was one piece of 54 metres at the height of the house. Every post has its own ground now, and the wires hang between their two posts. Nothing else that stands on a single spot is longer than four metres.

**A second pair of eyes, the same day** (the whole of that day's work and Duet's of December 30 read again, by another model, before the merge):

- **A telephone's land had pits.** `fine4.webp`, the land at 4 m that only `?q=low` and `?q=mid` load, was changed in place by `12_water.py`: only the spots a run moved were written. The creek was baked three times that morning with other numbers, and what the first two had dug stayed: 2,460 spots off, 1,464 by more than half a metre, the worst 10.7 m too low, as pits and flooded trenches beside the larger pools. A headset and a PC load the 2 m land and never showed it. The file is written whole now, from the 2 m land, and `test/water.py` compares the two (step 4).
- **The first splash of a visit came late.** The four recordings were fetched only once a foot was in the water, on a fair day: `BL.deep` said -1 on every dry bank. It now says how far above the water one stands wherever a creek is within some forty metres, and the splashes are fetched there (`test/wade.py`).
- **Night and dusk with a headset's short numbers.** `?flush=1` now also drops what is smaller than 1 / 16384 in the film and in the haze that the ground's corners hand on. New moon, moonlight, dusk, dawn and a storm by night were drawn with and without: two to four steps of 255 less blue in the farthest land, no edge to be seen, nothing black. So the speed-up of December 30 holds by night as far as can be told here.
- **Looked at and found right:** the sun's fix (the product is held at 40 while the numbers are long, in every shader, since all leave through `out8`); the fence wires' numbering; that the bake of the 2 m land and of `water.png` gives the same bytes every time; samplers that hold heights are read in long numbers everywhere.
- **Not done then, done the same afternoon (below):** the game loaded Three.js from `/krampusnacht/three.min.js`, so it would have broken if that folder ever moved.

**The field book keeps pictures, the same afternoon.** The review's read of the game was that it holds about an hour of finding and gives the hands nothing to do, while Damon keeps reaching for the headset's own screenshot buttons. Asked whether to build it, he wrote "Yes please build". **Nobody has seen any of this in a headset yet.**

- **A picture for every entry** (`src/66_album.js`). When a thing is found, what you were looking at is drawn once more, 512 by 384, and kept with the entry: from where the eyes are, with a level horizon, turned toward the thing where its place is known, and nearer when it is far (it takes in between 14 and 62 degrees from top to bottom; a herd 45 m off fills the picture, an agate at arm's length too; the sky and the lights get 66 to 76). The sign, the book and the blinders are left out. Taken before the eyes are drawn, like the shadows, never between them.
- **Nothing waits for it.** The picture's points are asked back through a buffer of the chip's own and fetched when the chip says it has got that far, a few pictures later; they are packed as JPEG beside the game where the browser can do that. If that way fails twice the points are read at once, and if that fails too, or anything throws, pictures are off for the rest of the visit and the game goes on. What it costs on a Quest is not known: one more walk over the land for one picture, once per find. The rule that draws less does not count that picture.
- **Nothing is missing in it.** Plants are laid out only where the eyes look. So the picture never turns further from the head's line than that, less four degrees, and is taken wider instead. `test/album.py` takes one turned as far as allowed, turns the head that way and takes it again: on a screen and with a headset's wider view 0.00 to 0.01 % of the points at the far edge differ; 40 degrees further round, where plants would be missing, 5 to 12 %.
- **No shader is made twice.** The picture's sheet is set up like a headset's own picture, and 85 programs stay 85. Its soft edges are samples kept in plain buffers and brought together afterwards, the way every chip knows, not the way a Quest's browser offers besides, which cannot be tried here.
- **A hare sees less than the game thought.** The first picture of a herd showed a creek bank: the herd was behind it, and the game has always called that "looked at". The entry is still written then, but the picture waits until the land no longer stands in the way (`BL.clear`, asked again a second and a half later at the earliest), and comes with a line on the sign.
- **Old books.** An entry from an earlier visit has no picture. It gets one the next time the thing is looked at, or the next time what it stands for happens.
- **The lights and a falling star** are gone when their entries are written (the lights' at dawn). Their pictures are taken earlier, while the great stone sings and while the star's trail is longest, and held for the entry.
- **The book** shows the picture beside the entry, pasted in like a print: four to a page, 8 pages when the book is empty and 20 when it is full. A page used to hold nine entries however long, and nine found ones ran out over the bottom of the paper; now a page holds what fits. A stick that is held goes on turning, and the book opens at what was written last. Words beside a picture are set smaller where a headset's wider letters would need a fifth line.
- **The front page** counts the pictures and shows them on a sheet of their own, each with a link that saves it. They are kept in this browser only (IndexedDB `bl-album`, about 50 KB each, at most 72) and go with the book when it is emptied; the privacy page says so.
- **Its own Three.js**: `badlands/three.min.js`, the same bytes as the Christmas games' copy, which stays where it is.
- `test/album.py` tries all of it on the page and in the emulated headset, both ways a headset is drawn for. What it cannot tell: how the picture looks in the book in a real headset, and whether taking one is felt.

## December 30, 2026: a sharp picture on the headset, and everything on the ground

Damon played the live build (9ceb1226) on a Quest 3 alone and sent eleven pictures: "floating rocks, floating plants, dots in the sky (sun?) moon?", "It kind of looked like crap a lot of that run. I absolutely love this project but we need to make it beautiful", and "Changing the time of day tanked the frames per sec too". **Nobody has seen this build in a headset yet.**

- **Why it looked so coarse**: most of the run was drawn at 48 % of its size. The rule that makes the picture smaller took every missed picture for a sign that it was too large, and to come back it wanted ten seconds with hardly a miss. But one picture in sixteen was always late: the widest square of shadows drew every pinnacle within 1,800 m, 73,600 triangles for a square of 420 m. It has a list of its own now, 7,800. The rule is new (README, *How sharp the picture is*): 70 % at the least, 80 to begin with, and size that does not help is given back.
- **The hard line across the ground** was the headset drawing the edges of the view coarsely, at the full amount. A third of it is asked for now.
- **Turning the clock** did everything anew with every picture, some ten times the usual work of the chip beside the picture itself. It does twice the usual now, and the clouds take on the evening's light at once.
- **Floating stones and plants**: they stood on the true land, while the headset draws it in triangles that were 25 cm wide and cut across every crest. They stand on the triangles now, which are half as wide, every stem of a flower has its own height, and stones lean with the slope.
- **The dots in the sky**: the white one was the sun, half a degree wide and with no glow at noon. It has one now, measured by eye against Damon's own photographs from the Badlands. The black one was the moon near new moon, whose dark side was darker than the sky; now one sees the sky there. Grains of dust near the eye, which came out as white dots round a high sun, show in low light only.
- **Clouds** had steps for rims: a dot of their picture was three points wide in the headset. Their picture is half as fine again, and every point is weighed from sixteen dots.
- **Grass and willows** broke into dashes where a stem was thinner than a point. **Cracks in the clay** that ran aslant had hems like a zip.
- *My sessions* tells for how long the clock was turned in each minute, so that the next numbers can be read without guessing.

Not checked, because it needs a headset: the pictures a second, and how the coarser edges look through the lenses. `test/pace.py` has eight cases for a headset alone.

## December 27, 2026, evening: a dark storm on the headset, level water, calmer music, and a sharper picture

Damon merged pull request #12 at 11:38, and it went live. In the afternoon he wrote, with a picture from his Quest alone: "can you make the music more peaceful", "the water looks like it isn't flat in a lot of places, and the storm was very colorful not darker...", and "is there any way to make the visuals more crisp on the standalone headset?" **Nobody has seen this build in a headset yet.**

- **The storm** was dark on every picture drawn here and fell into patches of red, green and blue on his Quest. The sky's light is kept in half floats, and a headset's chip turns every number below .00006 of them into nothing, each colour by itself. It is now stored a thousand times as strong. `?flush=1` makes the software chip here do what the Quest does: with the old storage that shows his picture again, with the new one an even slate grey. `test/storm.py` looks at every storm that way, and at a dusk without a moon, where it is worst.
- **Water lies level.** It had been a colour on the bumpy ground of the laser scan: half of it stood steeper than 4 degrees, a tenth steeper than 18. Every creek now has a height at every spot that only falls downstream, and a bed cut into the ground (`bake/12_water.py`): half of it lies flatter than a quarter of a degree, one spot in ten steeper than half a degree. Grass and stones no longer stand in it, the banks are mirrored in it, and when it runs it rises as one. On a headset alone one had never seen the running creek at all. The third place, "The creek", moved to where one looks down on water.
- **Two things only looked like water on a slope**: white clay in the shade, which was as blue as the sky, and wet clay, which mirrored it. Light in the shade now has the colour of the clay it comes from, and wet clay shines dully.
- **The music** is six calm pieces made with ElevenLabs, one by the hour of the day, with a minute or so of only the land between two of them (README, *Music*). They sound about two thirds as loud as the harp did, and step back further under a storm. The harp stays with the trailer.
- **Sharper in a headset alone.** The game had asked for four fifths of the size Meta recommends (1344 by 1408 dots for each eye instead of 1680 by 1760). It now begins near there and climbs to the full size as long as no picture is missed. The ground at one's feet has surfaces of a thousand dots instead of five hundred. The ground up to 340 m lies on four sheets instead of three, and beyond them the lean of the land is kept for every two metres instead of four: runnels are back on every slope, where from a hundred metres on all had been smooth. The headset is asked to keep the edges when it draws the picture through its lenses.
- **What that costs**: the chip keeps 458 MB instead of 334, the page 80 MB less than with the harp unpacked. The storm's clouds take less than half the work they did, because light is no longer followed through vapour where no sun comes in. If a visit with this build breaks off while loading, the next one begins with the smaller surfaces and picture.

New tests: `water.py`, `music.py`. `keep.py` knows four sheets and measures a runner's.

## December 27, 2026: the real land, Deer Haven, and coyotes that look like coyotes

Damon merged pull request #11 at 05:14, and it went live. Then he wrote, with pictures from Google Earth and his marked topo sheet: the hoodoos are "far too common and regular looking", the pinnacles on some formations are "open underneath and hanging over the edges", dead junipers should not sway, Deer Haven is missing and "getting up through deer haven should require the user to follow game trails", the table is "largely vertical cliff", event animals "shouldn't just disappear", and the jackalope "should lead you somewhere cool". Later the same morning, from playing: the coyotes look derpy and too large beside the tents, their front paws are off the ground when they howl, and the campfire is heard when it is out and burns all night. **Nobody has seen this build in a headset yet.**

- **The ground is the real one now.** It came from elevation data with a height every 10 m. The U.S. Geological Survey has flown the whole area with a laser, a height every metre, and that is what one stands on: every flute, every gully, the slumped blocks of Deer Haven (`bake/00_air`, `02_relief`). At one spot of the table's edge the scan falls 21 m within 12 m; the game now falls the same 21 m within 2, because a grid leans walls outward and `sheer()` draws them back in.
- **Every juniper stands where it stands.** 11,132 of them, read off the government's aerial pictures: thick in Deer Haven, along the table's northeast side and at its southeast end, large and by themselves elsewhere, as Damon had marked. A rule had placed them before. The grass comes from the same pictures.
- **Deer Haven** is a place of its own (the eleventh). Two deer trails lead up through the cliff above the wood, found by asking which way costs an animal least on the measured ground. Off them the cliff cannot be climbed, not even by a jackalope; it says so, with a buzz. Mule deer live there. **The edge of the table** is the twelfth place, with Sage Creek below it.
- **48 hoodoos** in the whole land, in six groups and some loners, eight shapes. There had been one on every other flat below a wall, in three shapes. **2,023 pinnacles** in uneven groups; there had been 7,800, evenly spaced. Whatever lies below a stone's foot goes down to the ground on that side (`seat()` in `48_stones`).
- **Nothing floats far off.** On a headset the land beyond a few hundred metres is drawn with triangles 8 to 32 m wide, and they cut the points off narrow crests, by up to 20 m. Pinnacles and trees stood on the true ground, so they hung in the air above the drawn one. Now they stand on what is drawn, like the animals (`GLSL.drawn`).
- **Nobody appears or vanishes in view.** Whoever comes, comes from behind a rise or from far off, and goes the same way. The badger digs itself out of a burrow and into another. The lion now walks where it can be seen; before, it often stood behind its own crest or a juniper.
- **The wild jackalope** leads whoever runs after it on four legs. The first time it goes to a hollow where seven to nine others ring, box and leap; later to the nearest thing that is not yet in the field book. It finds its way over the real ground, looks back, and waits.
- **The coyote is sculpted anew**, in its true size: 22 inches at the shoulder and three feet long, where it had been a quarter larger. It has a face with eyes, a mouth and cupped ears. It sits like a dog when it howls, on straight forelegs, with the muzzle sixty degrees up; before, it sat like a hare, its paws hung 9 cm in the air and its head lay folded over its back. It lies on its forearms.
- **Animals keep their coat from farther off.** On a headset alone only the bare skin was drawn beyond a few metres: everybody got thin and dark. The skin now stands out by half the hair and has the hair's brightness, on every setting.
- **A foot that is out of reach** no longer stops short: the upper bone turns toward it, just as far as it has to.
- **The campfire** is lit at sunset, burns down after an hour and a half, and its coals glow for another hour. The lamps in the tents go out one after the other. What one hears goes with it. The mistake was that a sound could only be ended by its group, and the fire had none; the dust devil had the same fault.
- **The field book** has 72 things.

New tests: `guests.py` (the cliff, who comes and goes, where the wild jackalope leads). `animals.py` measures how far paws are off the ground in every pose, and fails on the build before. `finds.py` listens to the campfire.

A packaged web app cannot have a price in Meta's store: see `STORE.md`.

## December 27, 2026, night: a storm that gets dark, new prairie dogs and calves, and what is older than the prairie

Damon merged pull request #9 at 21:59 on December 26, 2026, and it went live. Then he wrote that the prairie dog in the trailer "looks derpy… and the calf bison right after too", that the storm "should get darker in the experience and then brighten as it passes", and that out there are "relics", "dinosaur fossils, and rattlesnakes too". **Nobody has seen this build in a headset yet.**

- **The prairie dog and the calf are sculpted anew**, from photographs. A prairie dog on all fours and one that sits up are two bodies now (`pdog`, `pdogup`): bent upright out of the other, it had had no belly, no haunches and a neck like a bottle. Eyes, nose, mouth and claws are shapes of their own with points of their own, and its face can be read from the front, too, which is where it looks at you from. It looks about, barks with its whole body, and eats grass out of its hands. The calf has its hump, a low heavy head and a dark wet nose. In the trailer the prairie dog had also trembled: as near as the camera stood, the town gave the alarm with every picture and the film called it back.
- **No more streaks on a flank in low light.** An animal's shadow is thrown by a plainer body than the one that is seen, and where the sun only grazed a bison's side, the flat sides of that body lay on it as dark bands. The shadow is asked for a little farther off the skin there (`50_beasts`).
- **The storm** is a thing with a front and a back now, which comes up from the west and goes off to the east (`56_weather`, `lid` in `20_sky` and `22_clouds`). It had been dark before, and nobody could see it: the eye that opens in the dark took all of it back, and the pictures stayed between 113 and 135 of 255 from the first cloud to the last. Now 130 before it, 49 to 59 in the middle, then the sun comes in under its hind edge, gold on the land and a double rainbow before the black, and 118 to 131 when it has passed. At dusk and in snow it takes less. Lightning strikes only where the storm stands; before it comes there is a glow and a grumble in the west. In a headset the left grip with Y calls one, T on a keyboard.
- **No dinosaur.** The Park Service says none has been found in the Badlands: the rock of their time was the floor of a sea there. So a **mosasaur**, seven metres of it, lies on the face of a low bank of black shale by the creek at the bottom of the land, with **ammonites** that kept their mother of pearl. It is the tenth place (B, or 0). Higher up, where they belong, the skull of a **brontothere** and that of a **saber-toothed nimravid**.
- **Relics**: **stone points** and **old hearths** come to light where the edge of the sod wears back, as the Park Service describes it. People have camped there for twelve thousand years. They lie there and can be looked at, like everything else.
- **Rattlesnakes**: 79 coiled ones instead of 30, some beside the green trail and in the prairie dog towns, heard from 5.4 m instead of 3, and from where they lie (every later one had rattled from the place of the first). And one that crawls across your way now and then on warm days, and rattles and hurries if you come near (`57_snake`).
- **The field book** has 66 things.
- **The trailer** has a new scene, the sea lizard with a snake before it, and the prairie dog, the calf, the herd and the storm were filmed again.

Asked for, and not done without him: faint songs of the people who lived there. Recordings exist (Standing Rock, 1911), but those who look after them ask for the tribe's consent for anything beyond teaching. An imitation is out of the question. Open, and his to decide: ask them, or ask a Lakota or Dakota flute player for a minute of music.

New tests: `storm.py` lives through a storm and measures the brightness of the pictures. `finds.py` asks whether every find lies on its ground, whether whoever arrives at the tenth place sees the sea lizard with nothing in between, and whether the crawling snake finds its way, rattles from where it is, and is gone afterwards.

## December 26, 2026, night: what Damon saw on the Quest alone

He played this land on a Quest 3 without the PC for the first time, sent five pictures and the numbers, and wrote: odd parallel lines all over the desert, bison stuck inside each other, a skull that looked flashy up close, and far land that looked like a sea. All of it could be made to happen here and is put right. **Nobody has seen the mended build in a headset yet.**

- **The sea.** From half a kilometre on the land is drawn from smaller copies of one picture of heights. That picture was halved for the headset this afternoon, and on his Quest its smaller copies stayed empty: the chip had been told to draw each from the one before. So the land sank to nought, below the hills' shadow, where only blue skylight falls. The software chip here draws such copies without complaint, so no test saw it. Now the page sums them up itself and hands them over like any picture (`press.copies`), and where a height is nought all the same, the full picture is asked (`farH`).
- **The northernmost kilometre had no heights on any machine, since Christmas.** Three.js lays every picture it brings to the chip in the first place, and so pushed out the one that lay there ready while the first of eight strips was drawn. Now all are brought before the first is laid ready (`press.run`).
- **Rows of lines.** Every slope over 22 degrees got its surface from the side, by triangles too wide for that, and the picture was drawn out into stripes with hard seams. Now only what stands steeper than about 45 degrees is seen from the side, with the heights of the sheet. What slopes keeps the cracked crust, dyed like the rock. Both settings. On a headset alone the wall's own surface with its downhill streaks is no longer used, and the ripples in dry silt are half as strong. The country outside the map no longer shows its triangles.
- **The herd.** They all made for one spot and then followed 2.1 m apart, with bodies of 3.2 m. Now whoever is nearest leads, a trail is laid out behind it, and everybody has a place on it in one of up to three files, a body's length and half a metre apart. Nobody walks into whoever is in front; held up, they go round. When they stop, each takes the nearest free place. In 42 simulated minutes of nine herds nobody stands in another any more; before, some did in 83 of 100 looks while they walked. The same for prairie dogs, a strange bull, coyotes that cross a herd, and for the player: a walking herd goes round a person.
- **The skull.** Its hair cracks were thinner than a point of the picture and came and went with every movement of the head, with a light of their own. Now they widen to a point and pale. The bumps no longer come from the difference between two points, which is nonsense at a triangle's edge and made black specks; the same on the stones and in the bison's wool.
- **Found on the way**: the bison's tail hung in the air a hand's breadth behind it, the pronghorn's ears an inch off its head, the hare's a third of an inch. Magpies sit on the backs on the headset's setting too. White dashes in the sky are gone.
- **Lighter for the headset**: near ground asks a quarter less sums of the chip, far ground a third less, skulls and bones a seventh of what they did. Noise is looked up in two small pictures now (`GLSL.dice`).

The first numbers of this land from a headset, build 01bd839d, the eyes' picture 2688 x 1408 points for both: four recorded minutes with 67, 69, 69 and 68 of 72 pictures a second at 1.35 to 1.6 million triangles for both eyes and all shadows; the eyes' picture was at 100, 88, 88 and 56 %. Beside a skull 52, at 56 %. The noon build held 71. Meta asks for 60.

**The store's pictures and the trailer were made again** the same night, on this build: they had shown the striped slopes, bison in one another, and on every cover a jackalope whose ear stood off its head. The herd now walks by in its files.

New tests: `heights.py` reads the picture of heights and its copies back, on a headset, on one that gives nothing back, and on a PC; it fails on his build. `animals.py` also looks whether anybody stands in another and whether every animal is one piece. `nan.py` fails when a shader cannot be built: the stars' could not for an hour this evening, and only the looks at night showed it.

## December 26, 2026, evening: without the internet, nothing before the eyes, and the trailer

- **Without the internet the game says so.** Meta asks that of every app that needs it (VRC.Quest.Functional.7). A small worker (`offline/`, built into `../badlands/sw.js`) shows a page of our own when the page cannot be fetched, and brings the game up by itself when the connection is back. It keeps no copy of anything. If the connection goes while the land is being laid out, the page and the waiting place in the headset say so, and the loading goes on by itself; before, it broke off with an error. Sounds that could not be fetched are asked for again later. `test/offline.py` is new.
- **Nothing flies into your eyes any more.** Filming the trailer showed a grasshopper hanging before the camera. Measured: whoever ran through the July grass had one nearer than 45 cm in some 800 pictures of four minutes, the nearest at 2 cm, and that has been live since Christmas. They leap off to the side now, never nearer than 60 cm, sit where they come down and leap again when you come near; butterflies are blown aside before a runner. `test/near.py` is new.
- **The grasshopper** has a body, long hind legs that trail in the air, feelers and wings with a pale rim. It had been a flat blade with two bent tubes.
- **The trailer**: 53 seconds, eight scenes and the cover, filmed picture by picture from the game itself on the headset's own setting, cut on the half bars of the game's own music, with the game's own sounds. It is with Damon and not in this repository.

## December 26, 2026, afternoon: the headset's own setting

Damon loves the new look and asked to keep as much of it as possible. While the store pictures were being made, the setting for a headset alone was looked at in full size for the first time, beside the PC's. It was behind in several things, and two faults had been live since Christmas:

- **The woods to the south were missing.** Far junipers were taken from north to south until the list was full. On a headset alone that happened at 32 of 39 places, on a PC at 33. Now they are taken from the middle outward, and where there are too many they are thinned out evenly on all sides and the remaining ones drawn a little larger.
- **Whoever ran, ran over coarse land.** On a headset alone the finest of the three sheets of ground always came first and the wider ones starved. At 6 m/s the sheets reached 2, 9 and 372 m on average (full: 17, 96 and 480). Now whichever is worst off comes next, laid out ahead of the runner: 12, 94 and 480 m. The finest still drops out at times in a run.
- **Far land has its relief.** It was measured every 4 m on a headset; now it is every 2 m as on a PC, with ground sheets of 1024 points instead of 512.
- **Clouds without steps**, on a dome of 1024 points, and by night no more leopard spots of small ones.
- **Wet clay** shines dully and shows the clouds; it had looked like poured metal. Storm clouds have no rings any more. Both settings.
- **Nights** are a little darker, the Milky Way a little brighter. Both settings.
- **The ram's skull**: the horns had been put on the wrong way round. They leave the brow, go back and down, and come forward.

And from looking at the store's pictures at full size, on both settings:

- **The bison** are sculpted anew: a short, broad head in dark wool, a beard that hangs from the chin, a cape of light wool down to the shoulder, long wool in locks. The calves have a calf's face and larger ears. Both have round eyes of their own; the old ones were too coarse to be round and glittered like foil (`ball`, `balls` in `bake/08_beasts.py`). All other animals are byte for byte as before.
- **The gathering in the storm**: the blue flames stood beside the antlers whenever a head was raised. Now they stand on the points (`beasts.onHead`).
- Horn, hoof and eye mirrored the sky far too brightly in bad light.
- Lightning has a glow. The halos of the lights fade out instead of ending at an edge. Blades of grass near a headset's eye have one joint more.

What it costs a headset alone, counted: heaviest place .61 million triangles (this noon .53, Christmas .88), middle .38 (.30, .43), lightest .27 (.19, .25). Chip memory at most 340 MB (291), the page while loading 224 to 299 MB (337), unpacked at once 194 MB (170). Loading with a processor four times slower: 31 s, the noon build 33 on the same machine. The PC's setting weighs what it did at noon.

`test/keep.py` is new: do the lists of plants run full, and does the fine ground keep up with a runner? The noon build fails it on both counts.

Passed: `animals`, `nan` on the headset's setting, `soak` (32 minutes), `size`, `pace`, `pair`, `memory`, `weigh` on three settings, `keep` on two, `wait` on the headset's setting, `emu` as a headset alone and as a PC with one. **Not seen in a headset by anyone yet.**

## December 26, 2026: the patchwork

Damon sent 20 more pictures and asked for better looks: the land more random, not evenly grassy but a patchwork, small rocky areas, and real rock banding like in the first picture (a bed of cobbles in a cut bank). And what it takes to get into the Meta store.

### In the build

- **Patchwork**: water run over the ground cuts the sod into banks, pans, islands and strips. 48 % of the land has sod now, 60 % before; 23 % of what was grass is cut. The meadow of the lights and the turf round the great hare are whole.
- **Banding**: in the high banks lies a bed of rounded cobbles between two of clay, with a shoulder of loose ones and an apron at the foot. The creeks have bends now, steep on the outside, and milky water.
- **Stony ground**: fields of dark lag gravel on pale clay, gravel bars in the creek beds, quartz among them. Sizes and colours of the stones are measured from his pictures.
- **Grass**: golden zones, green patches, seams where two kinds meet.
- **New**: red willow along the creeks (leaves by season), junipers hanging off undercut banks with their roots in the air, swallows' nests under ledges of sandstone, a flock of wild turkeys, evening primroses in late May, red fruit on the prickly pears from late July. The field book holds 60 things (turkeys, nests, hanging juniper, cobble bed).
- **Fixed on the way**: junipers were see-through for a moment while they changed from a plain to a full shape. A sheep that had been resting could take two steps before it stood.
- **A headset alone**: the ground has the same colours as on a PC now, cracked pans, and soft edges where two surfaces meet (it looks at two of them there, at one everywhere else).

### Speed

**In the headset over the PC (Link, RTX 3090), the first build was too heavy.** Damon played it for three minutes on December 26, 9:43 to 9:47 (build 6f0d5d44): 51 to 57 of 72 pictures a second, 21 to 30 % missed, page 2.3 to 2.6 ms, card 5.6 to 6.3 ms although the picture had shrunk to 62 %. One recorded minute: 15.9 million triangles. Christmas morning, with 9.9 million: 59 to 72 of 72. Here it had been called "about as fast as before", from the time a picture took on the same card without the headset. That was wrong: over Link the card's time goes with the triangles, and they had not been counted.

So they were counted (`test/weigh.py`, 39 places, what one picture weighs with the shadows drawn in turns), and more than half of them were found to do nothing:

| PC setting, million triangles a picture | Heaviest place | Middle | Lightest |
| --- | --- | --- | --- |
| Live since Christmas (ffd5479d) | 12.5 | 8.8 | 6.4 |
| This morning (e12109a7) | 13.1 | 9.7 | 6.6 |
| Noon (a0afce91) | 5.9 | 4.6 | 3.8 |
| **A headset alone:** live / noon | 0.88 / 0.53 | 0.43 / 0.30 | 0.25 / 0.19 |

- Each of the light's four squares has a list of its own, with only what can throw a shadow into it. Before, every tree within 45 m was drawn, all its leaves, for a square of 12 m. `test/shade.py` draws ten views both ways: not one point differs.
- Cactus, yucca and flowers have a plain shape beyond 7 to 11 m. Before, every spine was drawn at 70 m, and again in the shadow. Cobbles are plain beyond six metres.
- Flowers, sage, pinnacles and the quarters of the ground that lie behind you are left out.
- Before and after look the same side by side at six places on the PC's setting and four on the headset's.
- The page's own work: 0.7 to 1.4 ms a picture on the test machine, 1.2 to 1.4 on the live build. Draws: 118 to 167 instead of 192 to 237.

**On a headset alone** the Christmas build held 71 to 72 of 72 for nearly all of 22 minutes (slowest two: 64 and 66). That passes Meta's rule (at least 60). The new land has not been played there yet.

### On the way into the store

See `STORE.md`. Done on December 26: one can go in while the land is being laid out and waits at a horizon at dusk (`src/85_wait.js`); `?app=1` or an installed package goes in by itself; the headset's menu stops the world, the sound and the buttons; without controllers it says so; the field book is kept and holds the credits; privacy page, app details, icons.

Loading is gentler: long sums run in short helpings, shaders are made beside the page, and a headset alone fetches the ground's surfaces at the size it uses (170 instead of 210 MB unpacked at once). With a processor four times slower than the test machine's: 11.7 s instead of 19.3, longest stretch without an answer 2 s instead of 4.

`src/11_note.js` writes down through to the disk what the page is doing. If a visit breaks off, the next one shows where, under My sessions. Reason: at about 9:50 that morning the headset locked up, and nobody could say in what. (No game was running in it at that moment, as the diary shows.)

### Checked, and how

- Looked at in software-drawn Chrome: the nine places, the banks, the stony flats, the creeks, the willows in May, October and winter, the great hare from high up, the camp, turkeys, nests, pears; the same on the headset's setting; the place to wait in.
- `test/soak.py` (trail, wall, 32 minutes through four seasons), `animals.py`, `nan.py`, `pace.py`, `size.mjs`, `pair.py`, `emu.py`, `memory.py`, `shade.py`, `weigh.py`, and `wait.py` on both settings pass.
- The page was killed twice on purpose, once while loading and once while playing: the notebook named both places.

### Not checked

- The lighter build has not been seen in a headset yet, neither over the PC nor alone.
- The waiting place, the pause and `?app=1` have only been seen in an emulated Quest 3.

## The night of December 24 to 25, 2026

Damon ran through the first build on his PC, partly with the headset: "a really good start", about 3 of 10 for looks, no encounters seen, nothing at the top of the table. He asked for 9 or 10 of 10, the encounters, live animals, scattered prairie dog towns, less regular clusters of plants, climbing anywhere but slowly, and a log of what was found. This is what has been built since.

### In the build

- **Land**: the measured ground worn down to gullies, ledges and knife ridges; about 7,800 pinnacles on the crests; toadstools and fallen blocks; crumbled, cracked, silted and gravelled ground.
- **Sky**: air, clouds on three floors, stars and Milky Way in their places, storms with lightning and a rainbow after.
- **Plants**: junipers with real twigs, dead ones in silver, sagebrush, three kinds of grass, five kinds of flowers, prickly pear and yucca, in clusters of every size.
- **The year**: late May, July, October, Christmas. Snow, frozen pools, falling flakes, your own track in it.
- **Animals**: bison with calves, coyotes, a mountain lion, porcupines, badgers, prairie dogs in towns, bighorn sheep, pronghorn, other jackalopes, a black-footed ferret, eagle, vultures, meadowlarks, bluebirds, magpies, swallows, burrowing owls, bats, butterflies, grasshoppers, flies on the herd, a rattlesnake. Eyes shine in the dark.
- **Encounters**: the lights on the table with their visitors (about four minutes, at any hour). They come to anyone who has been up on the table for half a minute, so the green trail leads to them; once seen, they come again only to the middle of it. Then a camp with a fire and someone singing; bulls fighting in late July; a coyote that has never seen a hare with antlers; the gathering on the table in a night storm; a dust devil; the creek when it runs after a storm; falling stars; northern lights; something on Christmas Eve; a badger digging while a coyote waits; bison rolling in the dust; a lion's tracks in soft ground; stones on clay stems after rain, one of them an agate. That is all 22 of the plan.
- **You**: a shadow with ears and antlers. You can climb anything, slowly where it is steep. Trunks, toadstools and the larger animals are walked round, and blocks of stone are hopped onto. The field book holds 56 things. In the headset a few hints are given in the first two minutes.
- **What nobody points out** (Christmas morning): the studio's jackalope, 150 m tall, trodden into the grass of the table and only to be read from high up; a foil hat on a post where the green trail tops out (Doomscroller's); twelve red mushrooms in a ring beside the green trail in the fall (Fliegenpilz; real puffballs since January 2, 2027), which call something if you stand among them at night; and the old bull of the table, who is taken up after you and set down again at sunrise.
- **From Damon's first look on Christmas morning**: the magpies floated over the bison; now they stand in the wool, hop along the back, and fly up when it runs or rolls. The coyote's jump is a pounce: a crouch, an arc, nose first.
- **On the front page**: a stop called "In a headset", with a bison who already wears one. Its buttons send the page to a Meta Quest, or open the games when a headset is there. The same button is on this page and on `/vr/`.
- **Sound**: wind, rain, thunder, crickets, birds, flies, bison, coyotes, fire, your own steps. All recorded.
- **Speed**: see below.

### Speed on Damon's PC (RTX 3090)

- What was wrong: his own recorded minute in the headset (build 8887470b) says 33 pictures a second and 56 % missed, though the page needed 3 ms and the card 5 to 7. Link gives every second beat only, once a picture comes late.
- What was done: both eyes in one walk, a picture that gets smaller before one is missed, shadow sheets drawn by turns, lists made anew only when you move.
- What it costs now, both eyes at full size, without the headset (build 5c454791, July, places 1, 2, 4 and 9): page 1.3 to 1.9 ms, from start to finished picture 6.7 to 8.2 ms. The juniper draw is the dearest, 8.2 in July and in snow. In the headset the card needs about 1.4 times as long, so there the picture will shrink a little: to about four fifths at most places, further in the junipers.

- What his next visit said (Christmas morning, 5:04 to 5:20, build 48c0a9db, 16 minutes): 59 to 72 pictures a second, 0.2 to 20 % missed by place, page 2 ms, card 4 to 5 ms. The picture had gone down to 60 % of its size and stayed there, though the card's time did not come down with it: it goes into corners, not pixels. Now a smaller picture is kept only if it helps (`BL.sizePace`, `test/size.mjs`); otherwise the whole size comes back within seconds. Where the remaining misses come from is not known.

### After his first visit without the PC

- The page reached the Quest by Meta's link and ran there.
- "A bighorn sheep that had tiny legs running around": the one that leads a herd was never told to get up. If it was resting when the herd left, it ran all the way lying down. True for bison and pronghorn too. Nobody goes anywhere lying down now.
- Animals on steep walls keep their legs more upright, and stand on the ground as it is drawn, not as it is reckoned: with the headset's few triangles that was up to half a metre apart at forty metres, more farther off. Measured against the chip's own sheets: 1 cm off on average now.
- The bighorn has sturdier legs, a heavier neck, a white rump and the white line down the back of every leg.
- Black dots, seen the same morning in the Christmas games: the Quest's own chip paints a point black when a sum has no answer, where a PC's card gives some number. `test/nan.py` watches all 138 shaders in 23 scenes and finds no such point here. In case the chip rounds differently, every shader on a headset alone gets such sums with an answer (`BL.sums` in `15_press.js`); the picture is the same.

### Checked, and how

- Software-drawn Chrome: nine places, all four seasons, many hours; the animals, the events and the visitors were looked at.
- Emulated Quest 3 (IWER): the session starts, walks, turns the clock and the days, opens the book. On the PC's way, one walk for both eyes gives the same picture as two (mean difference below 0.3 of 255).
- `test/soak.py`: the green trail is walked from its foot to the mark in under four minutes, the wall beside it is climbed at about 0.6 m a second at its steepest, and 96 simulated minutes of wandering through all four seasons bring no error.
- `test/pace.py` passes.
- Damon's own PC, in Chrome without the headset (opened through Claude in Chrome, without sound): no shader errors, costs as above, and the winter, the northern lights and the bighorn sheep were looked at there.

### Not checked

- Damon has seen the lights and the Christmas mode, and liked both. He has tried the "Send to my Meta Quest" link: it works. The numbers of his visit without the PC are still in the headset.
- Speed in a Quest's own browser: not measured. On Christmas morning Damon tried it there; a setting of its own was built for it the same hour (0.7 million triangles for both eyes, the page's own work about 2 ms a picture on the test machine). It was looked at in all seasons, at night and at all three sizes, and walked through the year without errors, all in software-drawn Chrome and the emulated Quest 3.
- Nobody has listened to the sounds in the game.

### Not in yet

- Game trails other than the green one. They need aerial pictures, which this workspace could not fetch.
- As a jackalope you can still run under a standing bison.
- Foxes, frogs. A real recording of running water: the creek borrows the rain's, slowed down.

## December 24, 2026: first walkable build

Damon's go-ahead that day: build it and push the branch. His pictures are inspiration for how the place looks and are not shown; the finds are scenery, with nothing to do but see them; the light goes round the whole 24 hours with long shadows at low sun, and the clock can be turned by hand; the music is light, in the background, without words; the build is limited to the area of his topo sheet.

### In the build

- The real ground of the map area from public elevation data, with the country round it out to 12.8 km.
- The green trail and the mark, read off his marked map: the trail is 1,709 m long and climbs from 2,749 ft to 3,036 ft; the mark is at 3,028 ft.
- The full day: sun, moon with its phase, stars, clouds, terrain shadow, and shadows of plants, things and yourself that grow long at low sun. Default start: the foot of the green trail, May 20, 6:54 pm.
- Turning the clock: right stick up and down, or `[` and `]`; X or P stops it.
- Junipers, sagebrush and grass, placed by what would grow where.
- Scenery: bison skulls, bighorn skulls, a bison's backbone, old artillery shells, horseshoes, Fairburn agates on their clay feet, fossil turtle shells, fossil jaws, and bison in herds. Bison stand still for now.
- Three sizes (Y or G): jackalope with eyes 0.30 m up, a person, and high over the land. A or Space stands the jackalope tall.
- Eight places to jump to (B, or 1 to 8).
- The numbers (left stick pressed, or N) and a one-minute recording (left trigger there, or R), which also lands on the front page.
- Background music from recorded instruments. M or the right stick pressed turns it off and on.
- Where you were, the hour and your size are kept in the browser for the next visit.
- A machine that misses frames gets a smaller picture, then fewer plants, and gets them back when it keeps pace; the numbers plate says so. A desk machine whose graphics chip has time to spare keeps the full picture: there the misses come from the link to the headset.

### Checked, and how

- Flat screen, software-drawn Chrome: the page loads and draws at eight places, at noon, dusk, dawn and night, at all three sizes; every kind of scenery was looked at up close. No page errors.
- Emulated Quest 3 (IWER), software-drawn: the session starts by the classic way; both eyes are drawn 0.0117 m apart and 0.30 m over the ground; the left stick walks 6 m a second where the head looks; the right stick turns 30 degrees and turns the clock; A stands 0.62 m tall. No errors.
- The green trail is the only way up (`test/reach.py`): on a 1.5 m lattice a walker that follows the rules reaches the mark and all of the plateau's top by the trail, and none of it (0 of 269,071 points) once the trail's own gap in the rim is walled off. The player's own feet walk the trail and the top to the mark without being stopped.
- The music: every note is within 7 cents of pitch, the loudest moment is below full scale, and the page fetches and loops it. Nobody has listened to it yet.
- The rules that draw less (`test/pace.py`): eleven frame patterns played to them end where they should. A link at half pace takes nothing away on a desk machine whose chip clock shows time to spare, and without that clock the full picture is back after 42 seconds and left alone; a headset on its own chip gets a smaller picture when pixels are late and fewer plants when plants are late.
- On Damon's own PC, in Chrome on its flat screen (opened through Claude in Chrome, December 24): the card is an NVIDIA GeForce RTX 3090. The page loads without a shader error and runs at 60 of 60 frames a second with the graphics chip busy 0.6 ms a frame. Drawn at 4128 by 2208, the pixel count of both Quest 3 eyes, one view takes about 3 ms a frame.
