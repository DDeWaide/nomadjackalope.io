// ---------------------------------------------------------------------------
// EPISODE 004: THE NUKE SNIFFER (news of Dec 7-10, 2026).
// Three levels: a newswire feed, a closed city with the lights out, and a
// signal level aboard the plane (in his mind). Six people died in the real
// blast. None of them is named or shown, and nothing here plays it for laughs.
// ---------------------------------------------------------------------------
const EP004 = {
  brand: 'DOOMSCROLLER',
  number: 4,
  iso: '2026-12-12',
  date: 'DEC 12, 2026',
  title: 'THE NUKE SNIFFER',
  board: 'BLAST AT RUSSIAN NUCLEAR LAB. US SNIFFER PLANE LANDS IN UK',
  selectTitle: 'WHO FOLLOWS THE PLANE?',
  link: { name: 'Kyiv Independent', url: 'https://kyivindependent.com/us-radiation-detection-aircraft-arrives-in-uk-after-deadly-explosion-at-russian-nuclear-center/' },
  cast: { HIM: ['HIM', '#7ed957'], MOM: ['MOM (UPSTAIRS)', '#ff9ac4'] },

  sources: [
    { name: 'Kyiv Independent', url: 'https://kyivindependent.com/us-radiation-detection-aircraft-arrives-in-uk-after-deadly-explosion-at-russian-nuclear-center/' },
    { name: 'Kyiv Independent/Reuters', url: 'https://kyivindependent.com/scientists-developing-experimental-military-technology-killed-in-russian-nuclear-plant-blast-reuters-reports/' },
    { name: 'Ynet', url: 'https://www.ynetnews.com/article/r1mpkteemx' },
    { name: 'Moscow Times', url: 'https://ru.themoscowtimes.com/2026/12/07/ssha-perebrosili-v-evropu-samolet-dlya-obnaruzheniya-radiacii-posle-chp-v-sarove-a813784' },
    { name: 'United24', url: 'https://united24media.com/world/us-nuke-sniffer-plane-arrives-in-europe-after-explosion-at-russias-nuclear-weapons-center-25016' },
  ],

  // Facts the player uncovers, three per level. src points into sources.
  facts: [
    { text: 'The blast hit the Russian Federal Nuclear Center in Sarov on Dec 3, 2026.', src: [0, 2] },
    { text: 'Russian officials said a powder charge went off at a conventional ammunition site.', src: [0, 2] },
    { text: 'Officials said no radiation escaped and nuclear materials were never at risk.', src: [0, 4] },
    { text: 'Sarov is a closed city. In Soviet times it went by the name Arzamas-16.', src: [0] },
    { text: 'Officials counted five dead. Reuters identified six from obituaries and patents.', src: [1] },
    { text: 'Reuters found the six had worked on experimental military equipment since 2022. The project is unknown.', src: [1] },
    { text: 'A US Air Force WC-135R Constant Phoenix landed at RAF Mildenhall in England on Dec 6.', src: [0, 4] },
    { text: 'The plane samples the air for radioactive particles. It flew after Chernobyl and Fukushima.', src: [3, 4] },
    { text: 'Nothing confirms the flight is tied to the blast. No official reason for it has been given.', src: [0, 4] },
  ],

  // Cold open: real headlines (paraphrased), then what he does with them.
  feed: [
    { head: 'AN EXPLOSION HITS THE RUSSIAN FEDERAL NUCLEAR CENTER IN SAROV',
      think: 'A CITY THAT WAS NOT ON THE MAP. IT IS ON MY WALL NOW.' },
    { head: 'OFFICIALS: A POWDER CHARGE WENT OFF AT A CONVENTIONAL AMMUNITION SITE',
      think: '"CONVENTIONAL." AT THE PLACE THAT BUILDS THE OTHER KIND.' },
    { head: 'OFFICIALS: NO RADIATION ESCAPED',
      think: 'THAT IS WHAT YOU SAY FIRST. EITHER WAY.' },
    { head: 'OFFICIALS COUNT FIVE DEAD. REUTERS IDENTIFIES SIX',
      think: 'THE COUNT MOVED. I WROTE BOTH NUMBERS DOWN.' },
    { head: 'A US PLANE BUILT TO SNIFF THE AIR FOR FALLOUT LANDS IN ENGLAND',
      think: 'NOBODY SENDS THE SNIFFER UNLESS THERE IS SOMETHING TO SMELL.' },
    { head: 'NO OFFICIAL REASON FOR THE FLIGHT HAS BEEN GIVEN',
      think: 'SILENCE. I CAN WORK WITH SILENCE.' },
  ],
  snap: "IT'S ALL CONNECTED.",

  crawlLead: ['3:11 A.M.', 'SAME BASEMENT. WINDOWS TAPED SHUT.'],
  crawl: [
    'It is a period of official statements. On December 3 an explosion hit the Russian Federal Nuclear Center in Sarov, a closed city that once had no name on the map.',
    'Officials say a powder charge went off at a conventional ammunition site, that five people died, and that no radiation escaped. Reuters has since identified six.',
    'Three days later an American WC-135R, a plane built to sniff the air for fallout, landed in England. Nobody has said why. The sensible conclusion: nobody knows yet.',
    'But one man in a bathrobe has taped his windows shut. If the sniffer is flying, he reasons, there must be something up there to smell....',
  ],

  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', short: 'RESEARCHER', tag: 'WINDOWS TAPED. ROBE ON.',
      perk: 'FAST PRINTOUTS', head: 'foil', hp: 4, speed: 1.0, tossCd: 0.18,
      legend: Object.assign({}, SKIN, { H: '#5a3d2b', A: '#d8dde6', a: '#8e97a8', h: '#ffffff', m: '#8a3b3b',
        R: '#4a6fb5', r: '#34508a', L: '#8fb0e8', b: '#e0c060', P: '#9ec7e8', p: '#6f9bc4', W: '#f4f1e8', w: '#f0a0b8' }) },
    { id: 'spotter', name: 'THE PLANE SPOTTER', short: 'SPOTTER', tag: 'LOGS EVERY TAIL NUMBER. EVERY ONE.',
      perk: 'FAST FEET', head: 'cap', hp: 3, speed: 1.12, tossCd: 0.28,
      legend: Object.assign({}, SKIN, { H: '#3b2a22', A: '#2a3f6a', a: '#1c2b4a', h: '#f4f1e8', m: '#8a3b3b',
        R: '#5a6b44', r: '#3f4d30', L: '#c8ccb0', b: '#16121c', P: '#3a3a52', p: '#2a2a3e', W: '#f4f1e8', w: '#c9c4b5' }) },
    { id: 'counter', name: 'THE CLICK COUNTER', short: 'COUNTER', tag: 'HIS GEIGER COUNTER IS A KITCHEN TIMER.',
      perk: 'EXTRA HEARTS', head: 'mask', hp: 6, speed: 0.93, tossCd: 0.3,
      legend: Object.assign({}, SKIN, { A: '#f08a2c', a: '#b05f14', G: '#22303a', E: '#7fd3ff', m: '#8e97a8', M: '#3a3f4a',
        R: '#f08a2c', r: '#b05f14', L: '#ffd9a8', b: '#3a3f4a', P: '#e8e6dc', p: '#b9b6aa', W: '#2a2d42', w: '#4a4f6a',
        S: '#f08a2c', s: '#b05f14' }) },
  ],

  stages: [
    { mode: 'feed', name: 'OFFICIAL CHANNELS', music: 'lab',
      intro: ['EVERYONE HAS A THEORY.', 'A FEW PEOPLE HAVE A STATEMENT.', 'CATCH THE STATEMENTS.'],
      hint: 'PAD: MOVE  B: FLAG RUMORS  CATCH FACTS',
      facts: [0, 1, 2],
      feed: {
        title: 'NEWSWIRE', search: 'SAROV...', wheelShort: 'WC-135R', found: 'ON RADAR', wheelNote: 'ON APPROACH', icon: 'plane',
        factLabel: 'ON THE|RECORD', popHurt: 'FELL FOR IT!', popFalse: 'NOT A RUMOR -40', waveWord: 'BULLETIN',
        hint: 'CATCH THE RECORD   B: FLAG RUMORS', flaggedLabel: 'RUMORS FLAGGED',
        missThought: 'LOST IT. NO. IT IS STILL IN THE AIR. REFRESH.',
        waves: [{ dur: 20, speed: 32, every: 1.15 }, { dur: 22, speed: 42, every: 0.95 }, { dur: 24, speed: 52, every: 0.8 }],
        scams: ['CLOUD|OVER UK', 'IODINE|IS GONE', 'REACTOR|MELTED', 'CITY|ERASED', 'SECRET|TEST', 'GLOWING|SNOW', 'COVER|UP!!!'],
        junk: ['CAT|VIDEO', 'SOUP|RECIPE', 'SPORTS|SCORES', 'WEATHER|COLD', 'TRAFFIC|SLOW', 'SOCKS|ON SALE', 'QUIZ|RESULTS'],
        wheel: 'WC-135R|LANDS IN UK',
        thoughts: ['THE WIRE AT 3 A.M. EVERYONE IS SURE. NOBODY HAS A SOURCE.',
          'A RUMOR? FLAG IT WITH B. CATCH WHAT IS ON THE RECORD.',
          'FASTER NOW. RUMORS BREED IN THE DARK.',
          'THERE. ONE PLANE, COMING IN LOW OVER ENGLAND. CATCH IT!'],
      } },
    { mode: 'platform', name: 'THE CLOSED CITY', theme: 'closed', music: 'closed', dark: true,
      intro: ['A CITY BEHIND A FENCE.', 'I HAVE NEVER BEEN TO RUSSIA.', 'I HAVE A FLASHLIGHT.'],
      facts: [3, 4, 5],
      skins: { suit: 'hazmat' },
      slots: { a: 'minirover', b: 'dust', c: 'suit', d: 'drone', h: 'rock' },
      chunks: ['start', 'flat_a', 'suit_hall', 'steps', 'box_row', 'gap1', 'checkpoint', 'staircase', 'drone_alley',
        'ledges', 'goo_pools', 'cocoa_stop', 'checkpoint', 'pillars', 'suit_hall', 'high_road', 'yarn_room', 'hazard_run',
        'checkpoint', 'zigzag', 'tower', 'suit_hall', 'exit'],
      thoughts: [
        { at: 0, text: 'A FENCE AROUND A WHOLE CITY. THAT IS A LOT OF FENCE.' },
        { at: 1, text: 'MY COUNTER CLICKS FASTER NEAR A CLUE. IT IS A KITCHEN TIMER.' },
        { at: 2, text: 'YELLOW SUITS. I PUT THEM THERE. I ASSUME THERE ARE YELLOW SUITS.' },
        { at: 6, text: 'A CORKBOARD. BEHIND THE FENCE. SOMEONE ELSE IS COUNTING.' },
        { at: 8, text: 'RED LIGHTS OVERHEAD. THEY SEE ME FINE. I SEE EYES.' },
        { at: 10, text: 'BLACK ICE. OR SOMETHING THAT WANTS ME TO THINK IT IS ICE.' },
        { at: 13, text: 'A FEW WINDOWS ARE LIT. SOMEBODY ELSE IS AWAKE AT 3 A.M.' },
        { at: 16, text: 'RED YARN. IN THE DARK. EVEN HERE.' },
        { at: 20, text: 'A STACK WITH A RED LAMP. IT BLINKS LIKE IT KNOWS SOMETHING.' },
        { at: 22, text: '"READ MORE." THE BRIGHTEST THING IN THE WHOLE CITY.' },
      ] },
    { mode: 'signal', name: 'SNIFF THE AIR', music: 'signal',
      intro: ['THE PLANE SAMPLES THE AIR.', 'I SAMPLE THE PLANE.', 'SOME OF THIS STATIC IS ME.'],
      hint: 'PAD: FLY   A: LOG IT   B: CUT IT',
      facts: [6, 7, 8],
      signal: {
        title: 'AIR SAMPLER', needle: 'plane', footer: '< > FLY   A: LOG IT   B: CUT IT',
        idle: 'FLY WITH < >. STAY ON A READING UNTIL IT COMES CLEAR.',
        doneTitle: 'EVERY SAMPLE LOGGED',
        stations: [
          { id: 'takeoff', head: 'TAKEOFF', text: 'DEC 5: A WC-135R LEAVES OFFUTT AIR FORCE BASE IN NEBRASKA.' },
          { id: 'landing', head: 'LANDING', text: 'DEC 6: IT LANDS AT RAF MILDENHALL IN ENGLAND.' },
          { id: 'job', head: 'THE JOB', text: 'IT SAMPLES THE AIR FOR RADIOACTIVE PARTICLES. IT FLEW AFTER CHERNOBYL AND FUKUSHIMA.' },
          { id: 'treaty', head: 'THE TREATY', text: 'ITS SAMPLES HELP THE US CHECK A 1963 TREATY THAT BANS NUCLEAR TESTS IN THE AIR.' },
          { id: 'monitors', head: 'MONITORS', text: 'INTERNATIONAL MONITORS HAVE FOUND NO SIGN OF A RADIATION RELEASE.' },
          { id: 'link', head: 'THE LINK', text: 'NOBODY HAS CONFIRMED THE FLIGHT IS TIED TO THE BLAST. NO REASON HAS BEEN GIVEN.' },
          { id: 'cloud', head: 'THE CLOUD', text: 'A GLOWING CLOUD IS ALREADY OVER ENGLAND. I CAN TASTE IT.',
            debunk: 'MONITORS HAVE FOUND NO SIGN OF A RELEASE. THERE IS NO CLOUD.' },
          { id: 'knew', head: 'THEY KNEW', text: 'THE PLANE TOOK OFF BEFORE THE BLAST. THEY KNEW.',
            debunk: 'THE BLAST WAS DEC 3. THE PLANE LEFT NEBRASKA ON DEC 5.' },
          { id: 'test', head: 'SECRET TEST', text: 'THE "POWDER CHARGE" WAS A SECRET BOMB TEST. OBVIOUSLY.',
            debunk: 'NOTHING REPORTED POINTS TO A NUCLEAR TEST. OFFICIALS AND MONITORS REPORT NO RADIATION.' },
        ],
        factAt: { landing: 6, job: 7, link: 8 },
        thoughts: ['I AM ON THE PLANE NOW. IN MY MIND. THE AIR IS FULL OF READINGS.',
          'SOME OF THESE READINGS SOUND A LOT LIKE ME.'],
      } },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'ONE BLAST. ONE PLANE. THREE DAYS APART.' },
    { who: 'HIM', text: 'SO THE PLANE CAME FOR THE BLAST. OR FOR SOMETHING ELSE. OR...' },
    { who: 'HIM', text: '...OR NOBODY HAS SAID, AND I DO NOT ACTUALLY KNOW. HUH.' },
    { who: 'MOM', text: 'HONEY? WHY ARE THE WINDOWS TAPED SHUT?' },
    { who: 'HIM', text: 'AIR QUALITY, MOM. I AM MONITORING IT.' },
    { who: 'MOM', text: 'THAT IS MY KITCHEN TIMER. COCOA. BED. NOW.' },
  ],

  reality: {
    header: 'BACK IN REALITY',
    asOf: 'WHAT IS KNOWN AS OF DEC 12, 2026',
    pages: [
      { label: 'REPORTED', color: '#7ed957', items: [
        'A blast hit the Russian nuclear center in Sarov on Dec 3.',
        'Officials blamed a powder charge at an ammunition site.',
        'Officials counted five dead. Reuters identified six.',
      ] },
      { label: 'ALSO REPORTED', color: '#7ed957', items: [
        'Officials say no radiation escaped.',
        'A US WC-135R landed in England on Dec 6.',
        'No reason for the flight has been given.',
      ] },
      { label: 'MADE UP BY A MAN IN A BATHROBE', color: '#ff4d9a', items: [
        'The glowing cloud. The secret test. That anyone knew in advance.',
        'The yellow suits. The clicking counter. It is a kitchen timer.',
      ] },
      { label: 'FOR THE RECORD', color: '#4de3ff', items: [
        'Six people died. They are not named or shown here.',
        'Nothing ties the flight to the blast. The joke is the bathrobe.',
      ] },
    ],
  },

  notes: {
    text: 'As of December 12, 2026: an explosion on December 3 hit the Russian Federal Nuclear Center in Sarov, a closed city once known as Arzamas-16. Russian officials said a powder charge went off at a conventional ammunition site, that five people died and that no radiation escaped. Reuters, working from obituaries and patents, identified six dead and reported that they had worked on experimental military equipment since 2022; the project is unknown. On December 6 a US Air Force WC-135R Constant Phoenix, a plane that samples the air for radioactive particles, landed at RAF Mildenhall in England. No official reason for the flight has been given, and nothing confirms that it is tied to the blast. The six people who died are not named or shown here. The glowing cloud, the secret test, the idea that anyone knew in advance, the yellow suits and the clicking counter are invented.',
  },

  ranks: [
    { max: 20, name: 'BACKGROUND NOISE' },
    { max: 45, name: 'WEAK SIGNAL' },
    { max: 70, name: 'CONNECTING DOTS' },
    { max: 90, name: 'WINDOWS TAPED' },
    { max: 101, name: 'LOUD AND CLEAR' },
  ],
};
PACKS.push(EP004);
