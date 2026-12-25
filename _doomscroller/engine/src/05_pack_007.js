// ---------------------------------------------------------------------------
// EPISODE 007, a lost tape: DEFROST (news of Oct 11-17, 2026, and what came out
// about it later).
// Real: the night hackers turned up the defrost in about 700 French shops, the
// fires, the plasma stores in November, France's accusation and Iran's denial.
// Nothing here jokes about the fires or the blood, and his "they" is never a country.
// Invented: his theory that something was in one of the freezers, aisle nine,
// the carts, the peas, the freezer with a temper and Mom's lasagna.
// What holds it together: cold keeps things, and somebody is ending the keeping.
// Everybody says later. So did he, in 2019. That year is real: it closes the list of
// what is real, plain and without a wink.
// ---------------------------------------------------------------------------
const EP007 = {
  number: 7,
  iso: '2026-10-17',
  date: 'OCT 17, 2026',
  title: 'DEFROST',
  lost: true,
  board: 'Hackers heat freezers across France',
  link: { name: 'Al Jazeera', url: 'https://www.aljazeera.com/economy/2026/10/13/french-fridge-fright-why-supermarkets-have-become-target-for-hackers' },
  sources: [
    { name: 'ANSSI (Nov 9)', url: 'https://cyber.gouv.fr/actualites/campagnes-de-d%C3%A9stabilisation-et-sabotage-men%C3%A9es-%C3%A0-lencontre-des-int%C3%A9r%C3%AAts-fran%C3%A7ais-par-la-r%C3%A9publique-islamique-diran/' },
    { name: 'The Record', url: 'https://therecord.media/france-blames-iran-for-fridge-cyberattacks' },
    { name: 'Al Jazeera (Oct 13)', url: 'https://www.aljazeera.com/economy/2026/10/13/french-fridge-fright-why-supermarkets-have-become-target-for-hackers' },
    { name: 'OCCRP', url: 'https://www.occrp.org/en/news/hackers-turn-french-supermarket-refrigerators-into-furnaces' },      // also cold open
    { name: 'IBTimes UK', url: 'https://www.ibtimes.co.uk/french-supermarket-cyberattack-delayed-refrigeration-alarms-1825372' },      // also cold open
    { name: 'BleepingComputer (Nov 9)', url: 'https://www.bleepingcomputer.com/news/security/france-blames-iranian-hackers-for-supermarket-attacks-that-sparked-fires/' },
    { name: 'NPR (Nov 9)', url: 'https://www.npr.org/2026/11/09/g-s1-152724/france-iran-cyber-sabotage-fridge-attacks' },
    { name: 'AP (Nov 4)', url: 'https://www.news4jax.com/news/world/2026/11/04/cyberattack-hits-french-blood-bank-site-but-no-blood-products-are-compromised/' },
    { name: 'BleepingComputer (Oct 12)', url: 'https://www.bleepingcomputer.com/news/security/cyberattack-shuts-down-refrigerators-at-french-supermarkets/' },      // cold open
    { name: 'TechCrunch (2019)', url: 'https://techcrunch.com/2019/02/08/industrial-refrigerators-defrost-flaw/' },      // the last line of what is real
  ],

  facts: [
    { text: 'On the night of Oct 11 to 12, 2026, hackers hit fridges at about 700 French retail sites, officials say.', src: [0, 1] },
    { text: 'Some fridges and freezers climbed as high as 50 C, which is 122 F.', src: [2, 3] },
    { text: "At about 4 a.m. a driver found a shop's storeroom near Bordeaux flooded, its owner said.", src: [4] },
    { text: "The heat came from inside: hackers had turned up the fridges' own defrost settings.", src: [0, 3] },
    { text: 'Some one-hour defrosts were stretched to as many as eight, so alarms came late, Le Monde reported.', src: [4] },
    { text: 'The attack started at least 15 fires, by the official French count.', src: [0, 1] },
    { text: "France blames a cyber unit of Iran's Revolutionary Guards for the October attack. Iran denies it.", src: [1, 6] },
    { text: "On November 2, someone turned up the defrost at three plasma cold stores of France's blood service.", src: [7, 5] },
    { text: 'Alarms caught it, staff moved or secured the plasma, and nothing was lost, the blood service said.', src: [7] },
  ],

  // Real headlines from the week of the tape. The first two are whole, the other two an exact piece of a longer one.
  cold: [
    { head: 'Hackers turn French supermarket refrigerators into furnaces', ring: 'furnaces', note: 'WHO DOES THAT TO A PEA?' },
    { head: 'Cyberattack shuts down refrigerators at French supermarkets', ring: 'refrigerators', note: 'COLD IS A LOCK. THEY PICKED IT.' },
    { head: 'Some freezer defrost cycles extended to eight hours', ring: 'eight hours', note: 'I TIMED A PEA. NINE MINUTES.' },
    { head: 'Why supermarkets have become target for hackers', ring: 'Why supermarkets', note: 'THEY DO NOT KNOW WHICH ONE.' },
  ],
  snap: 'CHECK YOUR FREEZER.',

  crawl: [
    'It is a period of soft peas. Hackers have warmed the freezers of about 700 French shops, some to 122 degrees.',
    'Cold keeps things. Nothing else does. Somebody is making it let go.',
    'One man in a bathrobe is not buying it. Nobody thaws 700 shops for the peas. Something was in one of them....',
  ],

  select: 'WHO TOUCHED THE DIAL?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'TIMED A SECOND PEA. TO BE SURE.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'canner', name: 'THE CANNER', tag: 'NEVER TRUSTED FOOD WITH A PLUG.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
    { id: 'prepper', name: 'THE PREPPER', tag: 'BURIED ICE IN JULY. STILL LOOKING.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
  ],

  stages: [
    {
      mode: 'platform', name: 'AISLE NINE', theme: 'market', rules: ['thaw'], music: 'muzak', amb: 'market',
      line: 'THE SIGNS STOP AT EIGHT. KEEP WALKING.',
      facts: [0, 1, 2],
      chunks: ['start', 'flat_a', 'puddles', 'steps', 'checkpoint', 'ice_bridge', 'cart_lane', 'shelf_climb', 'puddles_b', 'checkpoint',
        'ice_bridge_b', 'yarn_room', 'meltdown', 'tower', 'exit'],
      slots: { a: 'cart', b: 'germ', c: 'guard', d: 'drone', h: 'peas' },
      thoughts: [
        { on: 'start', text: 'THEY LEAVE THE MUSIC ON FOR THE PEAS.', face: 'neutral' },
        { on: 'flat_a', text: 'WET FLOOR. THEY HAD THE SIGN READY.', face: 'eureka' },
        { on: 'puddles', text: 'THE DIAL SAYS 50. HIT IT UNTIL IT IS SORRY.', face: 'alarmed' },
        { on: 'ice_bridge', text: 'WINTER LASTS SIX SECONDS NOW.', face: 'alarmed' },
        { on: 'cart_lane', text: 'CARTS. NOBODY PUSHING. STILL SHOPPING.', face: 'suspicious' },
        { on: 'shelf_climb', text: '"KEEP FROZEN." THAT IS ALL THEY EVER ASKED.', face: 'neutral' },
        { on: 'checkpoint#2', text: 'YOU NEVER HEAR THE HUM. YOU HEAR IT STOP.', face: 'tired' },      // the true one: nothing is said for a while before and after it
        { on: 'meltdown', text: 'HOLD ON, FISH STICKS. YOU HAVE BEEN THROUGH ENOUGH.', face: 'alarmed' },
        { on: 'exit', text: 'EVERY EXIT IS A CHECKOUT.', face: 'suspicious' },
      ],
    },
    {
      mode: 'stamp', name: 'THE COLD CHAIN', music: 'desk', amb: 'market',
      line: 'I PULLED ON IT. SOMETHING PULLED BACK.',
      facts: [3, 4, 5],
      stamp: {
        look: 'checkout', title: 'COLD CHAIN', yes: 'SCAN', no: 'VOID',
        docs: [                                              // goods: what the label should stick on, where the joke needs it
          { text: "The hackers used the freezers' own defrost function.", real: true, fact: 3 },
          { text: 'Le Monde: some one-hour defrosts were stretched to eight.', real: true, fact: 4 },
          { text: 'The attack started at least 15 fires.', real: true, fact: 5 },
          { text: 'A slaughterhouse was among the victims.', real: true },
          { text: 'One owner says his cold room set off the sprinkler.', real: true },
          { text: 'Official advice: get shop freezers off the open internet.', real: true },
          { text: 'One maker says most of its hacked units were outdated.', real: true },
          { text: 'Ask who profits. Canned food profits.', real: false, goods: 'fish', why: 'Nobody has accused canned food.' },
          { text: 'The cold did not vanish. Somebody has it.', real: false, why: 'Cold does not leave. Heat comes in.' },
          { text: 'It was in the last one they opened. It always is.', real: false, goods: 'box', why: 'About 700 sites were hit. France calls it sabotage.' },
          { text: 'One man did all 700 in one night. Ask any child.', real: false, why: 'It was done from afar, and France blames a whole unit.' },
          { text: '50 degrees is not hot. It is April in Ohio.', real: false, why: 'It was 50 Celsius. That is 122 Fahrenheit.' },
          { text: 'The peas went to live on a farm.', real: false, goods: 'peas', why: 'The spoiled food was thrown away.' },
          { text: 'My own freezer is dripping. That makes 701.', real: false, why: 'Not hacked. Go and check the lid.' },
        ],
        thoughts: [
          '"UNEXPECTED ITEM." YES. THANK YOU.',
          '"UPDATE NOW OR LATER?" EVERYBODY SAYS LATER.',
        ],
      },
    },
  ],

  boss: {
    name: 'WALK-IN',
    line: 'ONE FREEZER IS STILL COLD. IT JUST MOVED.',
    theme: 'walkin', music: 'boss', amb: 'market', hp: 9, look: 'freezer', bar: 'SHELF LIFE', summon: 'peas', reveal: 'lasagna',
    facts: [6, 7, 8],
    taunts: ['KEEP FROZEN', 'OPEN OTHER END', 'DO NOT REFREEZE', 'BEST BEFORE SEE LID', 'MAY CONTAIN TRACES', 'SERVES ONE'],      // it only knows what is printed on frozen food
    thought: 'THE LID STICKS. LIKE MINE. I KNOW WHERE TO HIT IT.', thoughtFace: 'smug',
  },

  ending: [
    { who: 'HIM', text: 'A LASAGNA. IT WORE FOIL BEFORE I DID.', face: 'neutral' },
    { who: 'HIM', text: 'THEY THAWED 700. IT WAS IN MINE.', face: 'eureka' },
    { who: 'MOM', text: 'HONEY? DID YOU LEAVE THE FREEZER OPEN?', face: 'mom_firm' },
    { who: 'HIM', text: 'SEVEN YEARS, MOM. WHO KEPT THIS FROM ME?', face: 'suspicious' },
    { who: 'MOM', text: 'I KEPT IT FOR YOU. YOU SAID LATER.', face: 'mom' },
    { who: 'HIM', text: '...I MEANT TO.', face: 'tired' },
  ],

  reality: {
    real: [
      'Hackers hit about 700 French retail sites in one night. At least 15 fires.',
      'Some fridges and freezers climbed as high as 50 C, which is 122 F.',
      "France blames a unit of Iran's Guards for October. Iran denies it.",
      'In 2019 researchers found that strangers could defrost store freezers online.',      // the year on the lasagna; it stays last
    ],
    fake: [
      'That anything was hiding in one of the freezers.',
      'Aisle nine, the jumping peas, the carts out shopping.',
      'The lasagna. Check your freezer anyway.',
    ],
    open: 'Who was behind the November attacks, and exactly how the hackers got into each shop.',
  },

  notes: {
    text: "As of October 17, 2026: in one night hackers turned up the defrost of fridges in hundreds of French supermarkets. Some reached 50 C, and food was thrown away. Update, December 24: France counts about 700 retail sites and at least 15 fires, and blames a cyber unit of Iran's Revolutionary Guards. Iran denies it. In November three French plasma stores were hit too; nobody is officially blamed for that, and the blood service says nothing was lost. Aisle nine, the carts, the peas and the lasagna are invented.",
  },

  ranks: [
    { max: 20, name: 'ROOM TEMPERATURE' },
    { max: 45, name: 'SOFT PEAS' },
    { max: 70, name: 'FREEZER BURN' },
    { max: 90, name: 'FROZEN SOLID' },
    { max: 101, name: 'KEPT SINCE 2019' },
  ],
};
PACKS.push(EP007);
