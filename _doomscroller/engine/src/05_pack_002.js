// ---------------------------------------------------------------------------
// EPISODE 002: THE CONTROLLED, MITIGATED DETONATION (news of Nov 19-24, 2026).
// Real: about five tons of unstable lead azide at the Iowa Army Ammunition
// Plant, set off on Nov 25 in bunkers whose blast doors had been taken away, the
// court and the EPA. Real families left home that week: the joke is the bathrobe.
// Invented: his theory that the corn is listening, the suits, the pheasants,
// the popping kernels and whoever stands in the bunker.
// ---------------------------------------------------------------------------
const EP002 = {
  number: 2,
  iso: '2026-11-24',
  date: 'NOV 24, 2026',
  title: 'THE CONTROLLED, MITIGATED DETONATION',
  board: 'About five tons of old explosive in Iowa',
  link: { name: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/11/24/us-army-says-detonation-of-lead-explosives-in-iowa-will-proceed' },
  sources: [
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/11/24/us-army-says-detonation-of-lead-explosives-in-iowa-will-proceed' },
    { name: 'Iowa Public Radio', url: 'https://www.iowapublicradio.org/ipr-news/2026-11-22/army-detonation-toxic-explosives-iowa-tuesday-epa-permit' },
    { name: 'KCRG', url: 'https://www.kcrg.com/2026/11/24/government-agencies-give-update-detonation-iowa/' },
    { name: 'U.S. Army', url: 'https://www.army.mil/article/297039/public_safety_advisory_controlled_mitigated_detonation_of_unstable_lead_azide_at_iowa_army_ammunition_plant' },
    { name: 'WOWT (Nov 25)', url: 'https://www.wowt.com/2026/11/25/army-detonate-us-stockpile-lead-azide-iowa-heres-why/?outputType=amp' },
    { name: 'EPA (Nov 25)', url: 'https://www.epa.gov/newsreleases/initial-air-monitoring-shows-zero-detection-airborne-lead-following-controlled' },
    { name: 'EPA (Dec 5)', url: 'https://www.wateronline.com/doc/epa-scientists-conclude-controlled-detonation-at-iowa-army-ammunition-plant-was-not-a-lead-deposition-event-agency-continues-to-release-new-data-0001' },
  ],

  facts: [
    { text: 'About 10,000 pounds of old lead azide at the Iowa Army Ammunition Plant had turned unstable.', src: [0, 3] },
    { text: 'Lead azide is used to set off other explosives. In storage, some of it had crystallized.', src: [4, 3] },
    { text: 'People near Middletown were urged to leave for a few days. Others in the area were told to stay indoors.', src: [3] },
    { text: 'The Army set it off in earth-covered bunkers at about 9 a.m. on Nov 25, 2026, and called it a success.', src: [4, 3] },
    { text: 'The blast was set off behind sand barriers, a water wall, gel and foam.', src: [3] },
    { text: "The Army had replaced the bunkers' blast doors with wooden ones made to blow open.", src: [2, 1] },
    { text: 'A federal appeals court paused the EPA permit for the blast on Nov 19 and lifted the pause on Nov 23.', src: [0] },
    { text: 'The EPA expected low but elevated airborne lead for a few hours. After the blast its monitors found none.', src: [1, 5] },
    { text: 'A retired EPA official disputed the rush. The Army said moving or treating it was more dangerous.', src: [1, 3] },
  ],

  cold: [
    { head: 'Army: about five tons of old explosive in Iowa is unstable', ring: 'about five', note: '"ABOUT"? WEIGH IT.' },
    { head: 'Inspectors found it had crystallized in storage', ring: 'crystallized', note: 'IT GREW. IN THE DARK.' },
    { head: 'Officials: airborne lead will be low but elevated', ring: 'low but elevated', note: 'PICK ONE.' },
    { head: "Army has removed the bunkers' blast doors", ring: 'removed', note: 'WHAT DID NOT FIT?' },
  ],
  snap: 'WHERE ARE THE DOORS?',

  crawl: [
    'It is a period of calm adjectives. The Army will set off about five tons of old explosive in Iowa. The word for this is "mitigated."',
    'A court paused the permit, then unpaused it. The bunkers have lost their blast doors.',
    'One man in a bathrobe studies a map of Iowa. It is mostly corn. Corn, he recalls, has ears....',
  ],

  select: 'WHO GOES IN QUIETLY?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'WHISPERS AROUND VEGETABLES.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'agronomist', name: 'CORN COUNTRY', tag: 'NEVER BEEN TO IOWA. OWNS THE HAT.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'hazmat', name: 'HOME HAZMAT', tag: 'ONE PONCHO. TWO ROLLS OF DUCT TAPE.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'MIDDLETOWN', theme: 'farm', music: 'ep2', amb: 'field',
      line: 'MIDDLE OF WHAT?',
      facts: [0, 1, 2],
      chunks: ['start', 'flat_a', 'box_row', 'gap1', 'staircase', 'checkpoint', 'hopper_field', 'double_gap', 'tower', 'spring_chain',
        'checkpoint', 'gauntlet', 'yarn_room', 'pits_plat', 'steps', 'exit'],
      slots: { a: 'pheasant', b: 'dust', c: 'pheasant', d: 'dust', h: 'kernel' },
      thoughts: [
        { on: 'start', text: 'ROWS OF EARS. WALK NORMAL. SAY NOTHING.', face: 'suspicious' },
        { on: 'flat_a', text: 'STATE BIRD: GOLDFINCH. THIS IS NOT A GOLDFINCH.', face: 'suspicious' },
        { on: 'hopper_field', text: 'THE CORN IS POPPING. NOBODY LIT ANYTHING.', face: 'alarmed' },
        { on: 'tower', text: 'RED LIGHTS. ALL BLINKING TOGETHER. THAT TAKES A MEETING.', face: 'suspicious' },
        { on: 'yarn_room', text: 'RED YARN. TIED TO NOTHING. YET.', face: 'smug' },
        { on: 'exit', text: 'A LIGHT UPSTAIRS. THE CORN CALLED AHEAD.', face: 'alarmed' },
      ],
    },
    {
      mode: 'platform', name: 'THE PLANT', theme: 'plant', vent: 'blast', music: 'ep2', amb: 'field',
      line: 'TWO CALM WORDS IN A ROW. THAT IS A SCREAM.',
      facts: [3, 4, 5],
      chunks: ['start', 'suit_hall', 'vent_row', 'steps', 'checkpoint', 'drone_alley', 'goo_pools', 'lift_up', 'vent_gap',
        'checkpoint', 'ledges', 'cocoa_stop', 'vent_row', 'zigzag', 'exit'],
      slots: { a: 'pheasant', b: 'dust', c: 'suit', d: 'drone', h: 'kernel' },
      thoughts: [
        { on: 'start', text: 'GRASS ON THE ROOF. IT IS HIDING FROM THE SKY.', face: 'suspicious' },
        { on: 'suit_hall', text: 'CLEAN SHOES. HE DID NOT WALK HERE.', face: 'smug' },
        { on: 'vent_row', text: '"CONTROLLED." SO IT KEEPS TIME. SO DO I.', face: 'neutral' },
        { on: 'goo_pools', text: 'SAND. WATER. GEL. FOAM. THEY ARE BURYING A SOUND.', face: 'eureka' },
        { on: 'ledges', text: 'LEAVE A THING IN THE DARK LONG ENOUGH. IT CHANGES.', face: 'tired' },
        { on: 'vent_row#2', text: 'THEY SAID NINE A.M. IT IS 3:07.', face: 'alarmed' },
        { on: 'exit', text: 'NOT LOCKED. NOT OPEN. NO DOOR.', face: 'suspicious' },
      ],
    },
  ],

  boss: {
    name: 'THE BUNKER',
    line: 'SOMEONE TALL IN THERE. IT RUSTLES.',
    theme: 'bunker', music: 'boss', hp: 9, look: 'corn', bar: 'THE NARRATIVE', summon: 'dust', reveal: 'corn',
    facts: [6, 7, 8],
    taunts: ['FULLY MITIGATED', 'LOW BUT ELEVATED', 'WE ARE LISTENING'],
    thought: 'IT RUNS OUT OF CALM WORDS. THEN I THROW.',
  },

  ending: [
    { who: 'HIM', text: 'CORN. IN A FIELD JACKET. IT HEARD EVERYTHING.', face: 'eureka' },
    { who: 'HIM', text: 'THEY PRINTED THE TONS. THE DAY. THE HOUR.', face: 'neutral' },
    { who: 'HIM', text: '...WHO KEEPS A SECRET LIKE THAT?', face: 'tired' },
    { who: 'MOM', text: 'HONEY? WHERE IS MY PANTRY DOOR?', face: 'mom_firm' },
    { who: 'HIM', text: 'IT HAS BEEN MITIGATED, MOM.', face: 'smug' },
  ],

  reality: {
    real: [
      'About 10,000 pounds of old lead azide in Iowa had turned unstable.',
      'The Army set it off in covered bunkers around 9 a.m. on Nov 25, 2026.',
      'A federal appeals court paused the EPA permit, then lifted the pause.',
      'The EPA says its tests found no rise in lead outside the plant.',
    ],
    fake: [
      'The listening corn. Especially the corn in the jacket.',
      'The suits, the pheasants, the turbines holding a meeting.',
      'That the doors came off to let something out.',
    ],
    open: 'Whether it was that urgent. An engineer says some byproducts were never evaluated.',
  },

  notes: {
    text: 'As of November 24, 2026: the Army planned to detonate about 10,000 pounds of degraded lead azide at the Iowa Army Ammunition Plant the next morning, in earth-covered bunkers behind sand, water, gel and foam. A federal appeals court had paused the EPA permit, then lifted the pause. A retired EPA official questioned the urgency. Update, December 24: the Army set it off on November 25. The EPA says tests found no rise in lead outside the plant. Real families left home. The suits, pheasants and corn are invented.',
  },

  ranks: [
    { max: 20, name: 'LOW' },
    { max: 45, name: 'ELEVATED' },
    { max: 70, name: 'UNSTABLE' },
    { max: 90, name: 'CRYSTALLIZED' },
    { max: 101, name: 'NO DOORS LEFT' },
  ],
};
PACKS.push(EP002);
