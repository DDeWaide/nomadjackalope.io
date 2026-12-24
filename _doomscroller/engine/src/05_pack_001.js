// ---------------------------------------------------------------------------
// EPISODE 001: THE PARTICULARLY DANGEROUS INFECTION (news of Oct 1-4, 2026).
// Real: a lab worker's death at the Irkutsk anti-plague institute, the dispute
// about its cause and the warning that came down again. She is not named, and
// nothing here jokes about her death: the joke is the bathrobe.
// Invented: his theory that the animals are only pretending to be asleep, the
// awake marmots, the walking suits, the drones, the tanks and the top floor.
// ---------------------------------------------------------------------------
const EP001 = {
  number: 1,
  iso: '2026-10-04',
  date: 'OCT 4, 2026',
  title: 'THE PARTICULARLY DANGEROUS INFECTION',
  board: 'Anti-plague lab worker dies in Siberia',
  link: { name: 'The Moscow Times', url: 'https://www.themoscowtimes.com/2026/10/05/officials-seek-to-reassure-public-after-irkutsk-anti-plague-institute-workers-death-a93872' },
  sources: [
    { name: 'Moscow Times (Oct 2)', url: 'https://www.themoscowtimes.com/2026/10/02/nearly-200-people-under-observation-after-irkutsk-lab-worker-dies-from-plague-a93857' },
    { name: 'Euronews', url: 'https://www.euronews.com/2026/10/04/has-plague-returned-to-siberia-panic-in-russia-after-death-of-lab-worker' },
    { name: 'Moscow Times (Oct 5)', url: 'https://www.themoscowtimes.com/2026/10/05/officials-seek-to-reassure-public-after-irkutsk-anti-plague-institute-workers-death-a93872' },
    { name: 'WHO (Oct 10)', url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON620' },
  ],

  facts: [
    { text: 'A lab worker at the Irkutsk anti-plague institute in Siberia died in early October 2026.', src: [0, 1] },
    { text: 'About 200 people were put under medical observation.', src: [0, 1] },
    { text: 'A town posted a plague warning, then deleted it hours later.', src: [1] },
    { text: 'Officials called it "a particularly dangerous infection."', src: [0, 1] },
    { text: 'The head of nearby Buryatia said plague, then "maybe." The federal watchdog says pneumonia, cause unknown.', src: [1, 2] },
    { text: 'Local media reported a lab accident. Officials say there was none. The WHO says it cannot be fully excluded.', src: [1, 3] },
    { text: 'Plague lives in wild rodents in parts of Siberia.', src: [2, 1] },
    { text: 'An expert said the rodents and fleas that carry it usually go dormant by early October.', src: [1] },
    { text: 'No other linked cases were found, the World Health Organization said on October 10, 2026.', src: [3] },
  ],

  cold: [
    { head: 'Siberian lab worker dies of "particularly dangerous infection"', ring: 'dangerous infection', note: 'THAT IS NOT A NAME.' },
    { head: 'Health watchdog: pneumonia, cause unknown', ring: 'cause unknown', note: 'UNKNOWN TO WHO?' },
    { head: 'Town posts plague warning, deletes it hours later', ring: 'deletes it', note: 'TOO LATE. I PRINTED IT.' },
    { head: 'Expert: plague carriers usually hibernate by early October', ring: 'usually hibernate', note: 'ALL OF THEM? WHO CHECKED?' },
  ],
  snap: 'NOBODY SLEEPS THAT LONG.',

  crawl: [
    'It is a period of careful wording. In Siberia a lab worker has died, and officials do not agree on why.',
    'One said plague, then "maybe." One says unknown. The animals that carry it, an expert says, are usually asleep by now.',
    'One man in a bathrobe has been awake for 31 hours. He has questions for the animals....',
  ],

  select: 'WHO IS STILL AWAKE?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'ELEVEN MINUTES OF RESEARCH. ENOUGH.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'cover', name: 'DEEP COVER', tag: 'WEARS A MUSTACHE OVER HIS MUSTACHE.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'prepper', name: 'THE PREPPER', tag: '400 CANS OF BEANS. ONE CAN OPENER.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'IRKUTSK, PROBABLY', theme: 'street', music: 'ep1', amb: 'wind',
      line: 'I HAVE SEEN TWO PHOTOS. PLENTY.',
      facts: [0, 1, 2],
      chunks: ['start', 'flat_a', 'gap1', 'box_row', 'steps', 'checkpoint', 'hazard_run', 'spring_up', 'germ_cloud', 'pits_plat',
        'checkpoint', 'pillars', 'hopper_field', 'yarn_room', 'tower', 'exit'],
      slots: { a: 'marmot', b: 'germ', c: 'marmot', d: 'germ', h: 'flea' },
      thoughts: [
        { on: 'start', text: 'WHOLE CITY ASLEEP. THAT MAKES TWO SPECIES.', face: 'suspicious' },
        { on: 'flat_a', text: 'A MARMOT. AWAKE. THERE GOES THE ALIBI.', face: 'eureka' },
        { on: 'box_row', text: 'QUESTIONS IN THE AIR. I HIT THEM FROM BELOW.', face: 'smug' },
        { on: 'checkpoint', text: 'ANOTHER CORKBOARD. THEY CANNOT SLEEP EITHER. HELLO.', face: 'tired' },
        { on: 'hopper_field', text: 'FLEAS. ALSO UP. IS ANYTHING HERE HIBERNATING?', face: 'suspicious' },
        { on: 'exit', text: 'THE INSTITUTE. NO TRACKS IN THE SNOW. THEY IRON IT.', face: 'suspicious' },
      ],
    },
    {
      mode: 'platform', name: 'THE INSTITUTE', theme: 'lab', vent: 'steam', music: 'ep1', amb: 'lab',
      line: '"ANTI-PLAGUE." THEY FELT THEY HAD TO SAY SO.',
      facts: [3, 4, 5],
      chunks: ['start', 'suit_hall', 'goo_pools', 'vent_row', 'checkpoint', 'drone_alley', 'lift_gap', 'zigzag', 'vent_gap',
        'checkpoint', 'high_road', 'cocoa_stop', 'suit_hall', 'vanish_bridge', 'exit'],
      slots: { a: 'marmot', b: 'germ', c: 'hazmat', d: 'drone', h: 'flea' },
      thoughts: [
        { on: 'start', text: 'SOMETHING IN EVERY TANK. ASLEEP. SURE.', face: 'suspicious' },
        { on: 'suit_hall', text: 'FULL SUIT. TAPED GLOVES. FOR "PNEUMONIA."', face: 'suspicious' },
        { on: 'vent_row', text: 'THE PIPES BREATHE. I GO ON THE IN.', face: 'neutral' },
        { on: 'drone_alley', text: 'BLACK BARS. SO THIS IS WHERE THE WORD WENT.', face: 'eureka' },
        { on: 'high_road', text: 'SOMEBODY WALKS IN HERE EVERY DAY SO I NEVER HAVE TO.', face: 'tired' },
        { on: 'suit_hall#2', text: 'SAME HALL. THEY MOVED THE CLUES.', face: 'alarmed' },
        { on: 'vanish_bridge', text: 'GLASS FLOOR. SOMETHING IN IT JUST WOKE UP.', face: 'alarmed' },
      ],
    },
  ],

  boss: {
    name: 'THE TOP FLOOR',
    line: 'SOMEONE TALL. LONG COAT. THREE HEARTBEATS.',
    theme: 'office', music: 'boss', hp: 9, look: 'coat', bar: 'THE NARRATIVE', summon: 'germ', reveal: 'marmots',
    facts: [6, 7, 8],
    taunts: ['NO COMMENT', 'CAUSE UNKNOWN', 'GO TO SLEEP'],
    thought: 'WHEN HE YAWNS, THE BAR SLIPS. THEN I THROW.',
  },

  ending: [
    { who: 'HIM', text: 'THREE MARMOTS. ONE COAT.', face: 'eureka' },
    { who: 'HIM', text: 'YOU WERE SUPPOSED TO BE ASLEEP.', face: 'suspicious' },
    { who: 'MOM', text: 'SO WERE YOU, HONEY.', face: 'mom' },
    { who: 'HIM', text: '...32 HOURS NOW.', face: 'tired' },
    { who: 'HIM', text: 'AND YET YOU ARE UP, MOM. INTERESTING.', face: 'suspicious' },
  ],

  reality: {
    real: [
      'A lab worker at the Irkutsk anti-plague institute died in early October.',
      'About 200 people were put under medical observation.',
      'A regional leader said plague, then "maybe." The watchdog: cause unknown.',
      'A town posted a plague warning, then deleted it hours later.',
    ],
    fake: [
      'The marmots. The coat. The marmots in the coat.',
      'The walking suits, the drones, the glowing tanks.',
      'That anybody was only pretending to hibernate.',
    ],
    open: 'What she died of. On October 10 the WHO said no diagnosis had been confirmed.',
  },

  notes: {
    text: 'As of October 4, 2026: a lab worker at the Irkutsk anti-plague institute died in early October, and about 200 people were put under medical observation. A regional leader said plague, then "maybe." The federal health watchdog said pneumonia of unknown cause. Update, October 10: the WHO said the cause is still unknown. Russia reported negative plague tests and no lab accident; the WHO does not rule out a lab exposure. A real person died. The joke is the bathrobe, not her. The marmots, suits, drones and tanks are invented.',
  },

  ranks: [
    { max: 20, name: 'FAST ASLEEP' },
    { max: 45, name: 'LIGHT SLEEPER' },
    { max: 70, name: 'ONE EYE OPEN' },
    { max: 90, name: 'UP SINCE TUESDAY' },
    { max: 101, name: 'HAS NOT BLINKED' },
  ],
};
PACKS.push(EP001);
