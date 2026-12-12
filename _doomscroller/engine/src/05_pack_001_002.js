// ---------------------------------------------------------------------------
// EPISODE PACK. Everything story-specific lives in this one object: the text,
// the hero reskins, which pre-tested chunks make up each stage, which enemy
// fills each slot, and the note data for the music. This is the part a daily
// pipeline would generate; the engine below it never changes.
// ---------------------------------------------------------------------------
const SKIN = { S: '#e8b98f', s: '#c48f68', E: '#ffffff', e: '#16121c', O: '#f4f1e8', o: '#a9a79c', G: '#0b0a12' };

// Every pack file pushes its episode here; 05_registry.js turns the list into the board.
const PACKS = [];

const EP002 = {
  brand: 'DOOMSCROLLER',
  number: 2,
  date: 'NOV 24, 2026',
  title: 'THE CONTROLLED, MITIGATED DETONATION',
  board: 'FIVE TONS OF OLD EXPLOSIVE IN IOWA',
  selectTitle: 'WHO GOES TO IOWA?',
  cast: { HIM: ['HIM', '#7ed957'], CORN: ['CORN', '#f2c230'], MOM: ['MOM (UPSTAIRS)', '#ff9ac4'] },

  // Cold open: real headlines (paraphrased), then what he does with them.
  feed: [
    { head: 'ARMY: ABOUT FIVE TONS OF OLD LEAD AZIDE IN IOWA HAS GONE UNSTABLE',
      think: 'FIVE TONS. OF A THING I HAD NEVER HEARD OF UNTIL 3:04 A.M.' },
    { head: 'INSPECTORS FOUND IT HAD CRYSTALLIZED IN STORAGE',
      think: 'IT GREW CRYSTALS. IN A BUNKER. LIKE A GEODE OF LIES.' },
    { head: 'PLAN: SET IT OFF INSIDE BUNKERS BEHIND SAND, WATER AND FOAM',
      think: 'A WATER WALL. A FOAM WALL. WHAT ARE THEY WALLING IN?' },
    { head: 'COURT PAUSES THE PLAN, THEN LIFTS THE PAUSE',
      think: 'PAUSED. UNPAUSED. LIKE A VIDEO THEY DO NOT WANT ME TO FINISH.' },
    { head: 'ARMY HAS REMOVED THE BUNKERS\' BLAST DOORS',
      think: 'THEY TOOK THE DOORS OFF. WHAT DOES A BUNKER NEED TO LET OUT?' },
    { head: 'OFFICIALS: AIRBORNE LEAD WILL BE "LOW BUT ELEVATED"',
      think: 'LOW BUT ELEVATED. PICK ONE.' },
  ],
  snap: "IT'S ALL CONNECTED.",

  crawlLead: ['3:07 A.M.', 'SAME BASEMENT. SEVEN WEEKS LATER.'],
  crawl: [
    'It is a period of very loud calm. Near Middletown, Iowa, about five tons of an old primer explosive called lead azide has turned unstable in storage.',
    'The Army plans to set it off inside earth-covered bunkers on Wednesday morning, behind walls of sand, water, gel and foam. Nearby residents are urged to leave for a few days.',
    'A court paused the plan, then lifted the pause. Officials promise the airborne lead will be "low but elevated." The sensible move is to listen to them.',
    'But one man in a bathrobe has just replaced his foil. He will now travel to Iowa, in his mind, to find out what is really in those bunkers....',
  ],

  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', short: 'RESEARCHER', tag: 'BACK FROM SIBERIA. STILL IN THE ROBE.',
      perk: 'FAST PRINTOUTS', head: 'foil', hp: 4, speed: 1.0, tossCd: 0.18,
      legend: Object.assign({}, SKIN, { H: '#5a3d2b', A: '#d8dde6', a: '#8e97a8', h: '#ffffff', m: '#8a3b3b',
        R: '#4a6fb5', r: '#34508a', L: '#8fb0e8', b: '#e0c060', P: '#9ec7e8', p: '#6f9bc4', W: '#f4f1e8', w: '#f0a0b8' }) },
    { id: 'agronomist', name: 'CORN COUNTRY', short: 'CORN COUNTRY', tag: 'NEVER BEEN TO IOWA. OWNS THE HAT.',
      perk: 'FAST FEET', head: 'cap', hp: 3, speed: 1.12, tossCd: 0.28,
      legend: Object.assign({}, SKIN, { H: '#6b4a2a', A: '#c8402e', a: '#8a2a1e', h: '#f4f1e8', m: '#8a3b3b',
        R: '#b8402e', r: '#7a2a1e', L: '#2a2a3a', b: '#5a3d2b', P: '#3a5a9a', p: '#2a4070', W: '#6b4a2a', w: '#3a2818' }) },
    { id: 'hazmat', name: 'HOME HAZMAT', short: 'HOME HAZMAT', tag: 'SUIT IS A PONCHO AND DUCT TAPE.',
      perk: 'EXTRA HEARTS', head: 'mask', hp: 6, speed: 0.93, tossCd: 0.3,
      legend: Object.assign({}, SKIN, { A: '#f4f1e8', a: '#b9b6aa', G: '#22303a', E: '#7fd3ff', m: '#8e97a8', M: '#3a3f4a',
        R: '#f4f1e8', r: '#b9b6aa', L: '#c0c4c8', b: '#8f949a', P: '#e8e6dc', p: '#b9b6aa', W: '#f2c230', w: '#b98f1c',
        S: '#f2c230', s: '#b98f1c' }) },
  ],

  stages: [
    { name: 'MIDDLETOWN (I ASSUME)', theme: 'farm', music: 'farm',
      intro: ['I HAVE NEVER BEEN TO IOWA.', 'BUT I HAVE SEEN A CORNFIELD', 'IN A MOVIE ONCE.'],
      slots: { a: 'pheasant', b: 'dust', c: 'pheasant', d: 'dust', h: 'kernel' },
      chunks: ['start', 'flat_a', 'gap1', 'box_row', 'staircase', 'steps', 'checkpoint', 'hazard_run', 'double_gap',
        'germ_cloud', 'spring_up', 'tower', 'checkpoint', 'pits_plat', 'gauntlet', 'yarn_room', 'pillars',
        'hopper_field', 'cocoa_stop', 'mixed_1', 'exit'],
      thoughts: [
        { at: 0, text: 'FLAT. SO FLAT. WHERE WOULD YOU EVEN HIDE A SECRET OUT HERE?' },
        { at: 1, text: 'A PHEASANT. THE STATE BIRD IS THE GOLDFINCH. SO WHO SENT YOU?' },
        { at: 3, text: 'FLOATING QUESTION MARKS. I HAVE SO MANY. BONK THEM FROM BELOW.' },
        { at: 5, text: 'A LITTLE GRAY CLOUD WITH EYES. "LOW BUT ELEVATED." I AM DUCKING.' },
        { at: 6, text: 'A CORKBOARD! SOMEONE ELSE IS DOING RESEARCH OUT HERE.' },
        { at: 10, text: 'A SPRING IN THE MIDDLE OF A FIELD. HOLD JUMP AND TRUST IT.' },
        { at: 11, text: 'THE WATER TOWER BLINKED AT ME. WATER TOWERS DO NOT BLINK.' },
        { at: 15, text: 'RED YARN! NOW I CAN CONNECT EVERYTHING TO EVERYTHING.' },
        { at: 17, text: 'THE CORN IS POPPING. IN THE COLD. ON ITS OWN. THINK ABOUT IT.' },
        { at: 18, text: 'HOT COCOA. IN A CORNFIELD. AT NIGHT. NOT A TRAP AT ALL.' },
        { at: 20, text: '"READ MORE"? DO NOT MIND IF I DO.' },
      ] },
    { name: 'THE PLANT', theme: 'plant', music: 'plant',
      intro: ['"CONTROLLED."', '"MITIGATED."', 'THOSE ARE TWO VERY CALM WORDS.'],
      slots: { a: 'pheasant', b: 'dust', c: 'suit', d: 'drone', h: 'kernel' },
      chunks: ['start', 'suit_hall', 'goo_pools', 'steps', 'zigzag', 'lift_gap', 'checkpoint', 'drone_alley',
        'mixed_1', 'high_road', 'box_row', 'pillars', 'checkpoint', 'tower', 'gauntlet', 'ledges', 'lift_up',
        'yarn_room', 'suit_hall', 'cocoa_stop', 'spring_chain', 'double_gap', 'exit'],
      thoughts: [
        { at: 0, text: 'BUNKERS WITH DIRT ON TOP. WHAT KIND OF BUILDING WEARS A DISGUISE?' },
        { at: 1, text: 'A MAN IN A SUIT. AT A FARM. AT 2 A.M. NOTHING TO SEE, I AM SURE.' },
        { at: 2, text: 'FOAM ON THE FLOOR. MITIGATING ME, PROBABLY.' },
        { at: 5, text: 'A MOVING PLATFORM. RIDE IT. NEVER ASK WHO IS MOVING IT.' },
        { at: 7, text: 'DRONES. THEY SAID THERE WOULD BE DRONES. THEY DID NOT SAY FOR WHOM.' },
        { at: 13, text: 'A SAND WALL TWO STORIES HIGH. THAT IS A LOT OF BEACH FOR IOWA.' },
        { at: 16, text: 'AN ELEVATOR TO NOWHERE. THE BEST KIND.' },
        { at: 22, text: 'THE BUNKER DOOR IS MISSING. NOT LOCKED. MISSING. I AM GOING IN.' },
      ] },
    { name: 'THE DOCKET', theme: 'docket', music: 'docket',
      intro: ['PAUSED.', 'UNPAUSED.', 'THE FLOOR KEEPS CHANGING ITS MIND.'],
      slots: { a: 'suit', b: 'dust', c: 'suit', d: 'drone', h: 'kernel' },
      vanishAll: true,
      chunks: ['start', 'vanish_bridge', 'drone_alley', 'vanish_climb', 'checkpoint', 'pits_plat', 'hazard_run',
        'spring_chain', 'vanish_run', 'germ_cloud', 'checkpoint', 'ledges', 'lift_gap', 'mixed_1', 'yarn_room',
        'gauntlet', 'hopper_field', 'vanish_bridge', 'checkpoint', 'cocoa_stop', 'zigzag', 'lift_up',
        'vanish_climb', 'high_road', 'exit'],
      thoughts: [
        { at: 0, text: 'PAGES. SO MANY PAGES. THIS IS WHERE COURT FILINGS GO.' },
        { at: 1, text: 'STAYED. THEN UNSTAYED. DO NOT STAY ON ANY ONE PAGE TOO LONG.' },
        { at: 2, text: 'BLACK BARS FROM ABOVE. SOMEONE IS REDACTING ME IN REAL TIME.' },
        { at: 8, text: 'AN "EMERGENCY EXEMPTION." MY FAVORITE KIND OF EXEMPTION.' },
        { at: 15, text: 'MORE SUITS. MORE BRIEFCASES. I DO NOT THINK THOSE ARE LUNCHES.' },
        { at: 20, text: 'I CAN SEE THE BUNKER. THE ONE WITH NO DOOR.' },
        { at: 24, text: 'LAST LINK. WHATEVER IS IN THERE, IT IS WAITING FOR ME.' },
      ] },
  ],

  boss: {
    name: 'THE BUNKER', title: 'THEY', bar: 'THE NARRATIVE', theme: 'bunker', music: 'boss2', hp: 9,
    summon: 'dust', reveal: 'corn', revealWho: 'CORN',
    intro: ['SOMEONE IS INSIDE THE BUNKER.', 'SOMEONE TALL. IN A LONG COAT.', 'SUSPICIOUSLY... CORNY.'],
    taunts: ['FULLY MITIGATED', 'LOW BUT ELEVATED', 'SHELTER IN PLACE'],
    thought: 'PRINTOUTS BOUNCE OFF! WAIT FOR THE BLACK BAR TO SLIP. THEN THROW!',
    look: { coat: '#7d8a4e', coatLo: '#5c6738', belt: '#3f4628', buckle: '#d8c070', sleeve: '#6f7a44', paw: '#4f8f3a',
      collar: '#cfd6a8', hat: '#c8402e', hatBand: '#f4f1e8', top: '#f2c230', topTip: '#4f8f3a', kernels: '#c98f1c',
      tail: '#4f8f3a' },
  },

  ending: [
    { who: 'HIM', text: 'THREE EARS OF CORN. IN A FIELD JACKET.' },
    { who: 'HIM', text: 'CORN HAS EARS. IT HAS BEEN LISTENING THIS WHOLE TIME.' },
    { who: 'HIM', text: '...THAT IS NOT WHAT EARS OF CORN MEANS. BUT I FELT IT.' },
    { who: 'CORN', text: '(SAYS NOTHING. IT IS CORN.)' },
    { who: 'MOM', text: 'HONEY? IT IS FOUR IN THE MORNING. AGAIN.' },
    { who: 'HIM', text: 'I AM DOING RESEARCH, MOM. ON IOWA.' },
    { who: 'MOM', text: 'DRINK YOUR COCOA AND GO TO BED.' },
  ],

  reality: {
    header: 'BACK IN REALITY',
    asOf: 'WHAT IS KNOWN AS OF NOV 24, 2026',
    pages: [
      { label: 'REPORTED', color: '#7ed957', items: [
        'About 10,000 lb of degraded lead azide at the Iowa Army Ammunition Plant has partly crystallized.',
        'The Army plans to set it off inside earth-covered bunkers around 9 a.m. Nov 25.',
        'People near Middletown are urged to leave for a few days. Others shelter in place.',
      ] },
      { label: 'ALSO REPORTED', color: '#7ed957', items: [
        'A federal appeals court paused the plan Nov 19 and lifted the pause Nov 23.',
        'The EPA expects airborne lead to be "low but elevated" for a few hours.',
        'High wind or rain would push it back.',
      ] },
      { label: 'DISPUTED', color: '#f2c230', items: [
        'The urgency. A retired EPA official asks why it cannot wait out the cold.',
        'The risk. An engineer says some byproducts were never evaluated.',
      ] },
      { label: 'MADE UP BY A MAN IN A BATHROBE', color: '#ff4d9a', items: [
        'The suits. The pheasants. The blinking water tower.',
        'The corn in the field jacket. Especially the corn.',
      ] },
      { label: 'FOR THE RECORD', color: '#4de3ff', items: [
        'Lead azide is used to set off other explosives. The Army says moving or treating it was more dangerous.',
        'Real families are leaving home this week. The joke is the bathrobe, not them.',
      ] },
    ],
  },

  ranks: [
    { max: 20, name: 'MILDLY CURIOUS' },
    { max: 45, name: 'LOW BUT ELEVATED' },
    { max: 70, name: 'CONNECTING DOTS' },
    { max: 90, name: 'OUT OF YARN' },
    { max: 101, name: 'FULLY MITIGATED' },
  ],
};

const EP001 = {
  brand: 'DOOMSCROLLER',
  number: 1,
  date: 'OCT 4, 2026',
  title: 'THE PARTICULARLY DANGEROUS INFECTION',
  board: 'LAB WORKER DIES IN SIBERIA',
  selectTitle: 'WHO GOES TO SIBERIA?',
  cast: { HIM: ['HIM', '#7ed957'], MARMOT: ['MARMOT', '#e0b070'], MOM: ['MOM (UPSTAIRS)', '#ff9ac4'] },

  // Cold open: real headlines (paraphrased), then what he does with them.
  feed: [
    { head: 'LAB WORKER AT SIBERIAN ANTI-PLAGUE INSTITUTE DIES',
      think: 'ANTI-PLAGUE. EXACTLY WHAT A PRO-PLAGUE INSTITUTE WOULD CALL ITSELF.' },
    { head: 'OFFICIALS: "A PARTICULARLY DANGEROUS INFECTION"',
      think: 'THAT IS NOT A NAME. THAT IS WHAT YOU SAY INSTEAD OF A NAME.' },
    { head: 'HEALTH WATCHDOG: PNEUMONIA, CAUSE UNKNOWN',
      think: 'UNKNOWN. THEY KNOW. AND THEY KNOW THAT I KNOW.' },
    { head: 'ABOUT 200 PEOPLE PLACED UNDER OBSERVATION',
      think: 'OBSERVED BY WHO? WHO OBSERVES THE OBSERVERS?' },
    { head: 'TOWN POSTS PLAGUE WARNING, DELETES IT HOURS LATER',
      think: 'DELETED. THEY ALWAYS DELETE.' },
    { head: 'EXPERT: THE ANIMALS THAT CARRY IT ARE HIBERNATING',
      think: 'THE MARMOTS ARE "ASLEEP." CONVENIENT.' },
  ],
  snap: "IT'S ALL CONNECTED.",

  crawlLead: ['3:07 A.M.', 'A BASEMENT NOT FAR ENOUGH AWAY'],
  crawl: [
    'It is a period of very low trust. A lab worker at an anti-plague institute in Siberia has died, and about 200 people are being watched for symptoms.',
    'One regional leader says plague. The health watchdog says pneumonia of unknown cause. A warning was posted, then deleted.',
    'The sensible move is to wait for facts. But one man in a bathrobe has already waited for eleven whole minutes.',
    'Armed with printouts and a hat made of kitchen foil, he will now travel to Siberia, in his mind, to find out who is behind it all, and what the marmots know....',
  ],

  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', short: 'RESEARCHER', tag: 'DID HIS OWN RESEARCH. FOR 11 MINUTES.',
      perk: 'FAST PRINTOUTS', head: 'foil', hp: 4, speed: 1.0, tossCd: 0.18,
      legend: Object.assign({}, SKIN, { H: '#5a3d2b', A: '#d8dde6', a: '#8e97a8', h: '#ffffff', m: '#8a3b3b',
        R: '#4a6fb5', r: '#34508a', L: '#8fb0e8', b: '#e0c060', P: '#9ec7e8', p: '#6f9bc4', W: '#f4f1e8', w: '#f0a0b8' }) },
    { id: 'cover', name: 'DEEP COVER', short: 'DEEP COVER', tag: 'NOBODY SUSPECTS THE MUSTACHE.',
      perk: 'FAST FEET', head: 'fedora', hp: 3, speed: 1.12, tossCd: 0.28,
      legend: Object.assign({}, SKIN, { H: '#3b2a22', A: '#7a5a3a', a: '#4f3a26', m: '#3b2a22',
        R: '#c9a86a', r: '#9a7d48', L: '#e6d3a8', b: '#6e5530', P: '#3a3852', p: '#2a2840', W: '#16121c', w: '#3a3852' }),
      headLegend: { L: '#2a2018' } },
    { id: 'prepper', name: 'THE PREPPER', short: 'PREPPER', tag: 'OWNS 400 CANS OF BEANS.',
      perk: 'EXTRA HEARTS', head: 'mask', hp: 6, speed: 0.93, tossCd: 0.3,
      legend: Object.assign({}, SKIN, { A: '#f2c230', a: '#b98f1c', G: '#22303a', E: '#7fd3ff', m: '#8e97a8', M: '#3a3f4a',
        R: '#f2c230', r: '#b98f1c', L: '#fff0a8', b: '#3a3f4a', P: '#5a6b44', p: '#3f4d30', W: '#2a2d42', w: '#4a4f6a',
        S: '#3b8f6b', s: '#2a6b50' }) },
  ],

  stages: [
    { name: 'SHELEKHOV (PROBABLY)', theme: 'street', music: 'street',
      intro: ['I HAVE NEVER BEEN TO SIBERIA.', 'BUT I HAVE SEEN TWO PHOTOS', 'AND I AM VERY CONFIDENT.'],
      slots: { a: 'marmot', b: 'germ', c: 'marmot', d: 'germ', h: 'flea' },
      chunks: ['start', 'flat_a', 'gap1', 'box_row', 'staircase', 'steps', 'checkpoint', 'hazard_run', 'double_gap',
        'germ_cloud', 'spring_up', 'tower', 'checkpoint', 'pits_plat', 'gauntlet', 'yarn_room', 'pillars',
        'hopper_field', 'cocoa_stop', 'mixed_1', 'exit'],
      thoughts: [
        { at: 0, text: 'SNOW. ONION DOMES. EXACTLY AS I PICTURED IT. SUSPICIOUS.' },
        { at: 1, text: 'A MARMOT. AWAKE. IN OCTOBER. SO MUCH FOR HIBERNATING.' },
        { at: 3, text: 'QUESTION MARKS IN THE SKY. I HAVE BEEN SAYING THIS FOR YEARS.' },
        { at: 5, text: 'GREEN FLOATY THINGS. I AM NO DOCTOR BUT I AM AVOIDING THOSE.' },
        { at: 6, text: 'A CORKBOARD! SOMEONE ELSE IS DOING RESEARCH OUT HERE.' },
        { at: 10, text: 'A SPRING. HOLD JUMP AND IT THROWS YOU HIGHER. LIKE A GOOD THEORY.' },
        { at: 11, text: 'THE MOON JUST LOOKED AT ME. NOTED.' },
        { at: 15, text: 'RED YARN! NOW I CAN CONNECT EVERYTHING TO EVERYTHING.' },
        { at: 17, text: 'FLEAS. ON THE MARMOTS. THIS IS HOW IT STARTS, PROBABLY.' },
        { at: 18, text: 'HOT COCOA. JUST LIKE MOM MAKES. HOW DO THEY KNOW ABOUT MOM?' },
        { at: 20, text: '"READ MORE"? DO NOT MIND IF I DO.' },
      ] },
    { name: 'THE INSTITUTE', theme: 'lab', music: 'lab',
      intro: ['"ANTI-PLAGUE."', 'SURE. AND I AM', 'ANTI-STAYING-UP-LATE.'],
      slots: { a: 'marmot', b: 'germ', c: 'suit', d: 'drone', h: 'flea' },
      chunks: ['start', 'suit_hall', 'goo_pools', 'steps', 'zigzag', 'lift_gap', 'checkpoint', 'drone_alley',
        'mixed_1', 'high_road', 'box_row', 'pillars', 'checkpoint', 'tower', 'gauntlet', 'ledges', 'lift_up',
        'yarn_room', 'suit_hall', 'cocoa_stop', 'spring_chain', 'double_gap', 'exit'],
      thoughts: [
        { at: 0, text: 'THIS IS HOW I ASSUME A LAB LOOKS. VATS. PIPES. A SIGN THAT SAYS NOPE.' },
        { at: 1, text: 'A MAN IN A SUIT. NOBODY WEARS A TIE AT 3 A.M. FOR HONEST REASONS.' },
        { at: 2, text: 'GREEN GOO IN THE FLOOR. THAT CANNOT BE UP TO CODE.' },
        { at: 5, text: 'A MOVING PLATFORM. RIDE IT. DO NOT ASK WHO PAYS FOR IT.' },
        { at: 7, text: 'A DRONE. I KNEW MY MICROWAVE WAS REPORTING TO SOMEONE.' },
        { at: 13, text: 'THE HIGHER I CLIMB, THE MORE I UNDERSTAND. THAT IS HOW LADDERS WORK.' },
        { at: 16, text: 'AN ELEVATOR WITH NO BUTTONS. VERY SECURE. VERY NORMAL.' },
        { at: 22, text: 'ANOTHER LINK. ONE MORE CANNOT HURT.' },
      ] },
    { name: 'THE MEMORY HOLE', theme: 'feed', music: 'feed',
      intro: ['THE WARNING WAS POSTED.', 'THEN IT WAS NOT.', 'WATCH YOUR STEP.'],
      slots: { a: 'suit', b: 'germ', c: 'suit', d: 'drone', h: 'flea' },
      vanishAll: true,
      chunks: ['start', 'vanish_bridge', 'drone_alley', 'vanish_climb', 'checkpoint', 'pits_plat', 'hazard_run',
        'spring_chain', 'vanish_run', 'germ_cloud', 'checkpoint', 'ledges', 'lift_gap', 'mixed_1', 'yarn_room',
        'gauntlet', 'hopper_field', 'vanish_bridge', 'checkpoint', 'cocoa_stop', 'zigzag', 'lift_up',
        'vanish_climb', 'high_road', 'exit'],
      thoughts: [
        { at: 0, text: 'SO THIS IS WHERE DELETED POSTS GO.' },
        { at: 1, text: 'THEY VANISH WHEN I STAND ON THEM. KEEP MOVING.' },
        { at: 2, text: 'BLACK BARS FROM ABOVE. I AM BEING REDACTED IN REAL TIME.' },
        { at: 8, text: 'ONE POST DELETED. ONE! YOU KNOW WHAT ELSE THERE IS ONE OF? THE MOON.' },
        { at: 15, text: 'MORE SUITS. THE CLOSER I GET, THE BETTER DRESSED THEY ARE.' },
        { at: 20, text: 'I CAN SEE THE TOP FLOOR. WHOEVER RUNS THIS HAS A VERY NICE OFFICE.' },
        { at: 24, text: 'LAST LINK. THIS ONE GOES ALL THE WAY UP.' },
      ] },
  ],

  boss: {
    name: 'THE TOP FLOOR', title: 'THEY', bar: 'THE NARRATIVE', theme: 'office', music: 'boss', hp: 9,
    summon: 'germ', reveal: 'marmot', revealWho: 'MARMOT',
    look: { tail: '#9a6b3a', coat: '#c9a86a', coatLo: '#9a7d48', belt: '#6e5530', buckle: '#e0c060', sleeve: '#b8975a',
      paw: '#9a6b3a', collar: '#e6d3a8', hat: '#3a2a22', hatBand: '#e02f3f', top: '#c9975a', topTip: '#6e4a2a' },
    intro: ['SOMEONE IS BEHIND ALL OF THIS.', 'SOMEONE TALL. IN A LONG COAT.', 'SUSPICIOUSLY LUMPY.'],
    taunts: ['NO COMMENT', 'NOTHING TO SEE', 'UNKNOWN CAUSE'],
    thought: 'PRINTOUTS BOUNCE OFF! WAIT FOR THE BLACK BAR TO SLIP. THEN THROW!',
  },

  ending: [
    { who: 'HIM', text: 'THREE MARMOTS. IN A TRENCH COAT.' },
    { who: 'HIM', text: 'I KNEW IT.' },
    { who: 'HIM', text: '...I DID NOT KNOW IT. BUT I FELT IT.' },
    { who: 'MARMOT', text: '(YAWNS. THEY REALLY WERE JUST SLEEPY.)' },
    { who: 'MOM', text: 'HONEY? IT IS FOUR IN THE MORNING.' },
    { who: 'HIM', text: 'I AM DOING RESEARCH, MOM.' },
    { who: 'MOM', text: 'DRINK YOUR COCOA AND GO TO BED.' },
  ],

  reality: {
    header: 'BACK IN REALITY',
    asOf: 'WHAT IS KNOWN AS OF OCT 4, 2026',
    pages: [
      { label: 'REPORTED', color: '#7ed957', items: [
        'A lab worker at the Irkutsk anti-plague institute died in early October.',
        'About 200 people were put under medical observation.',
        'No other cases have been confirmed.',
      ] },
      { label: 'DISPUTED', color: '#f2c230', items: [
        'The cause. A regional leader said plague. The health watchdog says pneumonia of unknown cause.',
        'How she got sick. Colleagues and independent media describe a lab accident. Officials have not confirmed it.',
      ] },
      { label: 'MADE UP BY A MAN IN A BATHROBE', color: '#ff4d9a', items: [
        'The suits. The drones. The moon. Every single marmot.',
        'The trench coat. Especially the trench coat.',
      ] },
      { label: 'FOR THE RECORD', color: '#4de3ff', items: [
        'Plague lives in wild rodents in parts of Siberia. Institutes like this one exist to track it.',
        'A real person died. The joke is the bathrobe, not her.',
      ] },
    ],
  },

  ranks: [
    { max: 20, name: 'MILDLY CURIOUS' },
    { max: 45, name: 'LIGHTLY SUSPICIOUS' },
    { max: 70, name: 'CONNECTING DOTS' },
    { max: 90, name: 'OUT OF YARN' },
    { max: 101, name: 'FULLY UNSPOOLED' },
  ],
};

// Board and notes data for the first two episodes (later packs carry these inline).
EP001.iso = '2026-10-04';
EP001.link = { name: 'The Moscow Times', url: 'https://www.themoscowtimes.com/2026/10/02/nearly-200-people-under-observation-after-irkutsk-lab-worker-dies-from-plague-a93857' };
EP001.notes = {
  text: 'As of October 4, 2026: a lab worker at the Irkutsk anti-plague institute died in early October, and about 200 people were put under medical observation. No other cases are confirmed. The cause is disputed. A regional leader said plague, while the federal health watchdog says pneumonia of unknown cause. Reports of a lab accident are not officially confirmed. The suits, drones, moon and marmots are invented.',
  sources: [
    { name: 'The Moscow Times', url: 'https://www.themoscowtimes.com/2026/10/02/nearly-200-people-under-observation-after-irkutsk-lab-worker-dies-from-plague-a93857' },
    { name: 'Euronews', url: 'https://www.euronews.com/2026/10/04/has-plague-returned-to-siberia-panic-in-russia-after-death-of-lab-worker' },
  ],
};
EP002.iso = '2026-11-24';
EP002.link = { name: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/11/24/us-army-says-detonation-of-lead-explosives-in-iowa-will-proceed' };
EP002.notes = {
  text: 'As of November 24, 2026: the Army plans a controlled detonation of about 10,000 pounds of degraded lead azide, a primer explosive that has partly crystallized in storage, at the Iowa Army Ammunition Plant near Middletown, Iowa. It is set for about 9 a.m. on November 25, inside earth-covered bunkers behind sand barriers, a water wall, gel and foam, and high wind or rain would push it back. People near Middletown are urged to relocate for a few days, and everyone else is told to shelter in place. A federal appeals court paused the plan on November 19 and lifted the pause on November 23. The EPA expects airborne lead to be "low but elevated" for a few hours. A retired EPA official questions the cold-weather urgency, and an engineer says some byproducts were not evaluated. The suits, pheasants, water tower and corn are invented.',
  sources: [
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/11/24/us-army-says-detonation-of-lead-explosives-in-iowa-will-proceed' },
    { name: 'Iowa Public Radio', url: 'https://www.iowapublicradio.org/ipr-news/2026-11-22/army-detonation-toxic-explosives-iowa-tuesday-epa-permit' },
    { name: 'KCRG', url: 'https://www.kcrg.com/2026/11/24/government-agencies-give-update-detonation-iowa/' },
    { name: 'U.S. Army', url: 'https://www.army.mil/article/297039/public_safety_advisory_controlled_mitigated_detonation_of_unstable_lead_azide_at_iowa_army_ammunition_plant' },
  ],
};
PACKS.push(EP001, EP002);
