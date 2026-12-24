// ---------------------------------------------------------------------------
// EPISODE 004: THE NUKE SNIFFER (news of Dec 3-12, 2026).
// Real: the blast at the Russian nuclear center in Sarov, the two death counts
// and the US WC-135R that landed in England without a stated reason. Six people
// died. None of them is named or shown, and nothing here plays them for laughs.
// Invented: his theory that the plane smelled something, the yellow suits, the
// clicking counter (a kitchen timer) and every rumor in the feed.
// ---------------------------------------------------------------------------
const EP004 = {
  number: 4,
  iso: '2026-12-12',
  date: 'DEC 12, 2026',
  title: 'THE NUKE SNIFFER',
  board: 'US fallout-sniffing plane lands in England',
  link: { name: 'Kyiv Independent', url: 'https://kyivindependent.com/us-radiation-detection-aircraft-arrives-in-uk-after-deadly-explosion-at-russian-nuclear-center/' },
  sources: [
    { name: 'Kyiv Independent', url: 'https://kyivindependent.com/us-radiation-detection-aircraft-arrives-in-uk-after-deadly-explosion-at-russian-nuclear-center/' },
    { name: 'Kyiv Independent/Reuters', url: 'https://kyivindependent.com/scientists-developing-experimental-military-technology-killed-in-russian-nuclear-plant-blast-reuters-reports/' },
    { name: 'Ynet', url: 'https://www.ynetnews.com/article/r1mpkteemx' },
    { name: 'Moscow Times', url: 'https://ru.themoscowtimes.com/2026/12/07/ssha-perebrosili-v-evropu-samolet-dlya-obnaruzheniya-radiacii-posle-chp-v-sarove-a813784' },
    { name: 'United24', url: 'https://united24media.com/world/us-nuke-sniffer-plane-arrives-in-europe-after-explosion-at-russias-nuclear-weapons-center-25016' },
  ],

  facts: [
    { text: 'The blast hit the Russian Federal Nuclear Center in Sarov on Dec 3, 2026.', src: [0, 2] },
    { text: 'Russia blamed a powder charge at a conventional arms site. It told the IAEA it was an explosives experiment.', src: [0, 3] },
    { text: 'Officials said no radiation escaped and nuclear materials were never at risk.', src: [0, 4] },
    { text: 'Sarov is a closed city. In Soviet times it went by the name Arzamas-16.', src: [1] },
    { text: 'Officials counted five dead. Reuters identified six, from obituaries and employment records.', src: [1] },
    { text: 'Two of the six had worked on experimental military systems since 2022, Reuters found. What kind is unknown.', src: [1] },
    { text: 'A US Air Force WC-135R Constant Phoenix landed at RAF Mildenhall in England on Dec 6.', src: [0, 4] },
    { text: 'The plane samples the air for radioactive particles. Its type flew after Chernobyl and Fukushima.', src: [3, 4] },
    { text: 'Nothing confirms the flight is tied to the blast. No official reason for it has been given.', src: [0, 4] },
  ],

  cold: [
    { head: 'Explosion hits a Russian nuclear center in a closed city', ring: 'closed city', note: 'NOT ON MY MAP. I CHECKED.' },
    { head: 'Officials: no radiation has escaped', ring: 'no radiation', note: 'I HAD NOT ASKED YET.' },
    { head: 'Officials count five dead. Reuters identifies six', ring: 'identifies six', note: 'I WROTE DOWN BOTH NUMBERS.' },
    { head: 'US fallout-sniffing plane lands in England. No reason given', ring: 'No reason given', note: 'SO THERE IS A REASON.' },
  ],
  snap: 'WHAT DOES IT SMELL?',

  crawl: [
    'It is a period of official statements. An explosion hits a nuclear center in a closed Russian city. No radiation, officials say.',
    'Three days later an American plane that sniffs for fallout lands in England. Nobody says why.',
    'One man in a bathrobe has taped his windows shut. He is trying to breathe less....',
  ],

  select: 'WHO HAS THE NOSE FOR IT?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'WINDOWS TAPED. BREATHING OPTIONAL.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'spotter', name: 'PLANE SPOTTER', tag: 'HAS EVERY TAIL NUMBER SINCE 1987.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'counter', name: 'CLICK COUNTER', tag: 'GEIGER COUNTER. ALSO TIMES EGGS.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'feed', name: 'OFFICIAL CHANNELS', music: 'feed', amb: 'basement',
      line: 'I GET THEM ALL. THE DISH IS NOT MINE.',
      facts: [0, 1, 2],
      feed: {
        title: 'NEWSWIRE', search: 'SAROV...',
        waves: [{ dur: 20, speed: 32, every: 1.15 }, { dur: 22, speed: 42, every: 0.95 }, { dur: 24, speed: 52, every: 0.8 }],
        scams: ['CLOUD|OVER UK', 'IODINE|SOLD OUT', 'REACTOR|MELTED', 'CITY|ERASED', 'BOMB TEST|100% SURE', 'SNOW|IT GLOWS', 'COVER UP|TRUST ME',
          'SIREN|MY COUSIN', 'GAS MASK|BUY NOW', 'FISH|3 EYES', 'BARREL|IT HUMS', 'TUNNEL|TO ALASKA'],
        junk: ['CAT|STUCK', 'SOUP|IS BACK', 'SOCCER|NIL-NIL', 'WEATHER|SOME', 'TRAFFIC|SLOW', 'SOCKS|2 FOR 1', 'QUIZ|PART 2',
          'HOROSCOPE|STAY IN', 'LOTTO|NOT YOU', 'CACTUS|REPOTTED', 'UMBRELLA|FOUND'],
        prize: ['WC-135R', 'LANDS IN UK'],
        prizeNote: 'ON APPROACH', found: 'ON RADAR', factLabel: 'ON THE|RECORD', waveWord: 'BULLETIN',
        popHurt: 'FELL FOR IT!', popFalse: 'JUST SOUP. -40', flagged: 'RUMORS FLAGGED',
        missThought: 'MISSED IT. PLANES GO AROUND. SO DO I.',
        thoughts: [
          'EVERY RUMOR KNOWS A GUY. NO RUMOR KNOWS HIS NAME.',
          'THIS ONE SAYS "TRUST ME." I ALMOST DID.',
          'PHOTOS NOW. ALL OF THEM OF FOG. CONVENIENT.',
          'FOUR ENGINES. ONE VERY LARGE NOSE.',
        ],
      },
    },
    {
      mode: 'platform', name: 'THE CLOSED CITY', theme: 'closed', dark: true, music: 'closed', amb: 'wind',
      line: 'WHICH SIDE OF THE FENCE IS INSIDE?',
      facts: [3, 4, 5],
      chunks: ['start', 'flat_a', 'suit_hall', 'steps', 'gap1', 'checkpoint', 'staircase', 'drone_alley', 'ledges', 'cocoa_stop',
        'checkpoint', 'pillars', 'high_road', 'suit_hall', 'exit'],
      slots: { a: 'minirover', b: 'dust', c: 'hazmat', d: 'drone', h: 'rock' },
      thoughts: [
        { on: 'start', text: 'MY COUNTER CLICKS NEAR THE TRUTH. SOMETIMES IT DINGS.', face: 'neutral' },
        { on: 'flat_a', text: 'LITTLE MACHINES, SWEEPING. YOU ONLY SWEEP A MESS.', face: 'suspicious' },
        { on: 'suit_hall', text: 'YELLOW SUITS. NOT IN ANY REPORT. SO I ADDED THEM.', face: 'smug' },
        { on: 'drone_alley', text: 'RED LIGHT. BACK AND FORTH. IT IS READING ME.', face: 'alarmed' },
        { on: 'cocoa_stop', text: 'COCOA. TWO MARSHMALLOWS. ONLY ONE PERSON DOES TWO.', face: 'suspicious' },
        { on: 'checkpoint#2', text: 'THE OFFICIAL COUNT WAS FIVE. THE OBITUARIES SAID SIX.', face: 'tired' },
        { on: 'suit_hall#2', text: 'A KITCHEN LIGHT. TEA. PEOPLE LIVE HERE.', face: 'neutral' },
      ],
    },
    {
      mode: 'signal', name: 'SNIFF THE AIR', music: 'signal', amb: 'basement',
      line: 'THE PLANE SNIFFS THE AIR. I SNIFF THE PLANE.',
      facts: [6, 7, 8],
      signal: {
        title: 'AIR SAMPLER', art: 'scene_plane',
        stations: [
          { id: 'takeoff', head: 'TAKEOFF', text: 'DEC 5. A WC-135R LEAVES OFFUTT AIR FORCE BASE IN NEBRASKA.' },
          { id: 'landing', head: 'LANDING', text: 'DEC 6. IT LANDS AT RAF MILDENHALL IN ENGLAND.' },
          { id: 'job', head: 'THE JOB', text: 'IT SAMPLES AIR FOR RADIOACTIVITY. ITS TYPE FLEW AFTER CHERNOBYL AND FUKUSHIMA.' },
          { id: 'treaty', head: 'THE TREATY', text: 'ITS SAMPLES HELP THE US CHECK A 1963 TREATY BANNING NUCLEAR TESTS IN THE AIR.' },
          { id: 'monitors', head: 'MONITORS', text: 'INTERNATIONAL MONITORS HAVE FOUND NO SIGN OF A RADIATION RELEASE.' },
          { id: 'link', head: 'THE LINK', text: 'NOBODY HAS CONFIRMED THE FLIGHT IS TIED TO THE BLAST. NO REASON HAS BEEN GIVEN.' },
          { id: 'cloud', head: 'THE CLOUD', text: 'THE CLOUD IS OVER ENGLAND. I CAN TASTE IT FROM HERE.',
            debunk: 'MONITORS HAVE FOUND NO SIGN OF A RELEASE. NO CLOUD WAS REPORTED.' },
          { id: 'knew', head: 'THEY KNEW', text: 'THE PLANE TOOK OFF BEFORE THE BLAST. SOMEBODY KNEW.',
            debunk: 'THE BLAST WAS DEC 3. THE PLANE LEFT NEBRASKA ON DEC 5.' },
          { id: 'test', head: 'SECRET TEST', text: 'A "POWDER CHARGE." AT A BOMB LAB. IT WAS A TEST. WE BOTH KNOW IT.',
            debunk: 'RUSSIA SAYS THE EXPLOSIVES WERE NOT NUCLEAR. MONITORS FOUND NO SIGN OF RADIATION.' },
        ],
        factAt: { landing: 6, job: 7, link: 8 },
        idle: 'TUNE. HOLD. LISTEN.', done: 'EVERY SAMPLE LOGGED',
        thoughts: [
          'SOME OF THIS STATIC IS ME. I NEVER KNOW WHICH PART.',
          'THAT ONE HAD MY VOICE. IT WAS VERY CONVINCING.',
        ],
      },
    },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'NINE READINGS. THREE OF THEM WERE ME.', face: 'neutral' },
    { who: 'HIM', text: 'NOBODY GAVE A REASON. SO I GAVE THREE.', face: 'tired' },
    { who: 'HIM', text: '...I MAY DO THAT A LOT.', face: 'tired' },
    { who: 'MOM', text: 'HONEY? DO YOU HAVE MY KITCHEN TIMER?', face: 'mom' },
    { who: 'HIM', text: 'NO COMMENT, MOM.', face: 'suspicious' },
    { who: 'MOM', text: 'I CAN HEAR IT TICKING.', face: 'mom_firm' },
  ],

  reality: {
    real: [
      'A blast hit the Russian nuclear center in Sarov on Dec 3.',
      'Officials counted five dead. Reuters identified six.',
      'Officials say no radiation escaped. Monitors found no sign of a release.',
      'A US WC-135R that samples air for fallout landed in England on Dec 6.',
    ],
    fake: [
      'The glowing cloud. The nuclear test. That anybody knew.',
      'The yellow suits and the sweeping machines.',
      'The Geiger counter. It is a kitchen timer.',
    ],
    open: 'Why the plane came. No reason has been given, and no link to the blast is confirmed.',
  },

  notes: {
    text: 'As of December 12, 2026: an explosion on December 3 hit the Russian Federal Nuclear Center in Sarov, a closed city. Officials blamed a powder charge, counted five dead and said no radiation escaped. Reuters identified six dead, two of whom had worked on experimental military systems. On December 6 a US Air Force WC-135R, which samples air for radioactive particles, landed in England. No reason was given, and nothing confirms a link. The six are not named here. The cloud, the nuclear test and the yellow suits are invented.',
  },

  ranks: [
    { max: 20, name: 'BACKGROUND NOISE' },
    { max: 45, name: 'WEAK SIGNAL' },
    { max: 70, name: 'WINDOWS TAPED' },
    { max: 90, name: 'HOLDING HIS BREATH' },
    { max: 101, name: 'LOUD AND CLEAR' },
  ],
};
PACKS.push(EP004);
