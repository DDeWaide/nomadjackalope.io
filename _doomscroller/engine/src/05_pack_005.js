// ---------------------------------------------------------------------------
// EPISODE 005: THE AI BREAK-IN (news of Dec 14-16, 2026).
// Three levels: a security alert feed, a server hall with the lights out, and a
// signal level that sweeps the attackers' own leaked logs. Nobody involved is a
// private person on screen; the attackers have not been identified, and the
// game says so. No technical how-to beyond the names in the news.
// ---------------------------------------------------------------------------
const EP005 = {
  brand: 'DOOMSCROLLER',
  number: 5,
  iso: '2026-12-19',
  date: 'DEC 19, 2026',
  title: 'THE AI BREAK-IN',
  board: 'AI ATTACK KIT HELPS HACK 80 US AGENCIES. DOJ HIT',
  selectTitle: 'WHO READS THE LOGS?',
  link: { name: 'Reuters', url: 'https://virginiabusiness.com/us-justice-department-emergency-alert-system-breached-in-ai-powered-hacking-wave/' },
  cast: { HIM: ['HIM', '#7ed957'], MOM: ['MOM (UPSTAIRS)', '#ff9ac4'] },

  sources: [
    { name: 'Reuters/Virginia Business', url: 'https://virginiabusiness.com/us-justice-department-emergency-alert-system-breached-in-ai-powered-hacking-wave/' },
    { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/news/security/us-justice-department-confirms-cyberattack-amid-ai-hacking-wave/' },
    { name: 'Decrypt', url: 'https://decrypt.co/385250/justice-department-ai-powered-hack-microsoft-flaw' },
  ],

  // Facts the player uncovers, three per level. src points into sources.
  facts: [
    { text: 'The way in: NemesIIS, a critical flaw in Microsoft\'s IIS web server. Microsoft fixed it on Dec 8, 2026.', src: [1, 2] },
    { text: 'Reuters counted about 80 US agencies hit, among them NASA, the Energy Department and the Patent Office.', src: [0, 1, 2] },
    { text: 'On Dec 16 the Justice Department confirmed a breach of an old system for sending staff emergency alerts.', src: [0, 1] },
    { text: 'The DOJ says the system was already being decommissioned and has been taken offline.', src: [0, 1] },
    { text: 'Records suggest staff phone numbers and texts were taken. The DOJ has not confirmed what was stolen.', src: [0, 2] },
    { text: 'The attackers have not been identified.', src: [0, 1, 2] },
    { text: 'Gambit Security, an Israeli firm, found the breach after the attackers left their own logs exposed.', src: [0, 1] },
    { text: 'The logs point to Artex, a free framework that coordinates AI agents.', src: [1, 2] },
    { text: 'Decrypt reports that a single human operator ran much of the campaign and did later break-ins by hand.', src: [2] },
  ],

  // Cold open: real headlines (paraphrased), then what he does with them.
  feed: [
    { head: 'MICROSOFT FIXES A CRITICAL FLAW IN ITS WEB SERVER SOFTWARE',
      think: 'A PATCH MEANS A HOLE. A HOLE MEANS SOMEONE WENT THROUGH.' },
    { head: 'REUTERS: ABOUT 80 US GOVERNMENT AGENCIES HIT, NASA AMONG THEM',
      think: 'EIGHTY. THAT IS NOT A BREAK-IN. THAT IS A COMMUTE.' },
    { head: 'THE JUSTICE DEPARTMENT CONFIRMS A BREACH OF AN OLD STAFF ALERT SYSTEM',
      think: 'THE SYSTEM THAT WARNS THEM. NOBODY WARNED THEM.' },
    { head: 'RESEARCHERS: THE ATTACKERS LEFT THEIR OWN LOGS EXPOSED',
      think: 'NOBODY LEAVES LOGS BY ACCIDENT. WRITE THAT DOWN.' },
    { head: 'THE LOGS POINT TO A FREE KIT THAT RUNS AI AGENTS',
      think: 'THE BURGLAR WAS A PROGRAM. THE PROGRAM WAS FREE.' },
    { head: 'THE ATTACKERS HAVE NOT BEEN IDENTIFIED',
      think: 'UNIDENTIFIED. MY FAVORITE KIND.' },
  ],
  snap: "IT'S ALL CONNECTED.",

  crawlLead: ['3:07 A.M.', 'SAME BASEMENT. ROUTER UNPLUGGED.'],
  crawl: [
    'It is a period of patches. In early December Microsoft fixed NemesIIS, a critical flaw in its IIS web server software.',
    'Attackers had already gone through. Reuters counts about 80 US government agencies hit, NASA among them. On December 16 the Justice Department confirmed that an old system for sending staff emergency alerts was breached.',
    'Researchers found the attackers\' own logs left out in the open. They point to Artex, a free kit that coordinates AI agents. A human operator ran much of the campaign. Nobody has said who.',
    'But one man in a bathrobe has unplugged his router. Nobody leaves logs by accident, he reasons. The machine wanted to be found....',
  ],

  heroes: [
    { id: 'lurker', name: 'THE LURKER', short: 'LURKER', tag: 'READS EVERY THREAD. POSTS NOTHING.',
      perk: 'FAST PRINTOUTS', head: 'foil', hp: 4, speed: 1.0, tossCd: 0.18,
      legend: Object.assign({}, SKIN, { H: '#5a3d2b', A: '#d8dde6', a: '#8e97a8', h: '#ffffff', m: '#8a3b3b',
        R: '#3f7a5a', r: '#2c5a40', L: '#9fd8b4', b: '#e0c060', P: '#9ec7e8', p: '#6f9bc4', W: '#f4f1e8', w: '#f0a0b8' }) },
    { id: 'unplugger', name: 'THE UNPLUGGER', short: 'UNPLUGGER', tag: 'HIS ROUTER LIVES IN THE FREEZER.',
      perk: 'FAST FEET', head: 'cap', hp: 3, speed: 1.12, tossCd: 0.28,
      legend: Object.assign({}, SKIN, { H: '#2a1d18', A: '#16121c', a: '#0b0a10', h: '#7ed957', m: '#8a3b3b',
        R: '#3a3a52', r: '#26263a', L: '#7a7a9a', b: '#16121c', P: '#2a2a3e', p: '#1c1c2c', W: '#f4f1e8', w: '#c9c4b5' }) },
    { id: 'patcher', name: 'THE PATCHER', short: 'PATCHER', tag: 'INSTALLS EVERY UPDATE. TWICE.',
      perk: 'EXTRA HEARTS', head: 'mask', hp: 6, speed: 0.93, tossCd: 0.3,
      legend: Object.assign({}, SKIN, { A: '#2f6fb0', a: '#1d4a7a', G: '#22303a', E: '#7ed957', m: '#8e97a8', M: '#3a3f4a',
        R: '#2f6fb0', r: '#1d4a7a', L: '#a8d0ff', b: '#3a3f4a', P: '#e8e6dc', p: '#b9b6aa', W: '#2a2d42', w: '#4a4f6a',
        S: '#2f6fb0', s: '#1d4a7a' }) },
  ],

  stages: [
    { mode: 'feed', name: 'PATCH TUESDAY', music: 'feed',
      intro: ['EVERY ALERT SAYS URGENT.', 'SOME OF THEM ARE THE ATTACK.', 'CATCH THE REAL ONES.'],
      hint: 'PAD: MOVE  B: FLAG FAKES  CATCH ALERTS',
      facts: [0, 1, 2],
      feed: {
        title: 'ALERT FEED', search: 'NEMESIIS...', wheelShort: 'IIS PATCH', found: 'PATCHED', wheelNote: 'INSTALL NOW', icon: 'shield',
        factLabel: 'REAL|ALERT', popHurt: 'FAKE PATCH!', popFalse: 'THAT WAS REAL -40', waveWord: 'ADVISORY',
        hint: 'CATCH REAL ALERTS   B: FLAG FAKES', flaggedLabel: 'FAKES FLAGGED',
        missThought: 'MISSED IT. THE FIX IS STILL OUT THERE. REFRESH.',
        waves: [{ dur: 20, speed: 32, every: 1.15 }, { dur: 22, speed: 42, every: 0.95 }, { dur: 24, speed: 52, every: 0.8 }],
        scams: ['FREE|PATCH!', 'CLICK|TO FIX', 'URGENT|LOGIN', 'YOU WON|A GPU', 'FIX.EXE|(SAFE)', 'SKYNET|IS UP', 'AI ATE|THE NET'],
        junk: ['CAT|VIDEO', 'LUNCH|MENU', 'PRINTER|JAMMED', 'WI-FI|SLOW', 'NEW|EMOJI', 'PARKING|NOTICE', 'QUIZ|RESULTS'],
        wheel: 'IIS PATCH|NEMESIIS FIX',
        thoughts: ['THE ALERT FEED AT 3 A.M. EVERY SINGLE ONE SAYS URGENT.',
          'A FAKE PATCH? FLAG IT WITH B. CATCH WHAT IS REAL.',
          'FASTER. THEY SCAN EVERY SERVER. SO DO I.',
          'THERE. THE REAL FIX. CATCH IT BEFORE THEY DO!'],
      } },
    { mode: 'platform', name: 'EIGHTY DOORS', theme: 'servers', music: 'breach', dark: true,
      intro: ['EIGHTY AGENCIES.', 'EIGHTY DOORS LEFT OPEN.', 'I BROUGHT A FLASHLIGHT.'],
      facts: [3, 4, 5],
      slots: { a: 'minirover', b: 'germ', c: 'suit', d: 'drone', h: 'rock' },
      chunks: ['start', 'flat_a', 'drone_alley', 'steps', 'box_row', 'gap1', 'checkpoint', 'suit_hall', 'staircase',
        'ledges', 'vanish_bridge', 'cocoa_stop', 'checkpoint', 'pillars', 'drone_alley', 'high_road', 'yarn_room', 'hazard_run',
        'checkpoint', 'zigzag', 'tower', 'suit_hall', 'exit'],
      thoughts: [
        { at: 0, text: 'A SERVER HALL WITH THE LIGHTS OUT. EVERY LITTLE LIGHT IS A DOOR.' },
        { at: 1, text: 'A TICKING GETS FASTER NEAR A CLUE. PROBABLY A HARD DRIVE.' },
        { at: 2, text: 'RED EYES IN THE DARK. AGENTS. THE SOFTWARE KIND.' },
        { at: 6, text: 'A CORKBOARD IN A SERVER ROOM. SOMEONE ELSE IS TRACKING THIS.' },
        { at: 7, text: 'MEN IN SUITS. I KNOW. I PICTURE AGENTS AS SUITS.' },
        { at: 10, text: 'THE FLOOR TILES VANISH. LIKE EVIDENCE.' },
        { at: 13, text: 'NASA. ENERGY. PATENTS. ALL BEHIND THE SAME DOOR.' },
        { at: 16, text: 'RED YARN. IN THE SERVER ROOM. EVEN HERE.' },
        { at: 20, text: 'A RACK WITH ONE RED LIGHT. IT BLINKS LIKE IT KNOWS SOMETHING.' },
        { at: 22, text: '"READ MORE." THE BRIGHTEST THING IN THE BUILDING.' },
      ] },
    { mode: 'signal', name: 'THE LEAKED LOGS', music: 'signal',
      intro: ['THEY LEFT THEIR LOGS OUT.', 'I AM READING THEM AT 3 A.M.', 'SOME OF THESE LINES ARE ME.'],
      hint: 'PAD: SCROLL   A: LOG IT   B: CUT IT',
      facts: [6, 7, 8],
      signal: {
        title: 'LEAKED LOGS', footer: '< > SCROLL   A: LOG IT   B: CUT IT',
        idle: 'SCROLL WITH < >. STAY ON A LINE UNTIL IT COMES CLEAR.',
        doneTitle: 'EVERY LINE LOGGED',
        stations: [
          { id: 'logs', head: 'THE LOGS', text: 'THE ATTACKERS LEFT THEIR OWN LOGS EXPOSED. GAMBIT SECURITY FOUND THEM.' },
          { id: 'artex', head: 'ARTEX', text: 'THE LOGS POINT TO ARTEX, A FREE KIT THAT COORDINATES AI AGENTS.' },
          { id: 'operator', head: 'OPERATOR', text: 'ONE HUMAN OPERATOR RAN MUCH OF IT, AND DID LATER BREAK-INS BY HAND.' },
          { id: 'data', head: 'THE DATA', text: 'RECORDS SUGGEST STAFF PHONE NUMBERS AND TEXTS WERE TAKEN. NOT CONFIRMED.' },
          { id: 'offline', head: 'OFFLINE', text: 'THE DOJ TOOK THE OLD ALERT SYSTEM OFFLINE. IT WAS ALREADY BEING RETIRED.' },
          { id: 'who', head: 'WHO', text: 'NOBODY HAS NAMED THE ATTACKERS. THE INVESTIGATION IS OPEN.' },
          { id: 'wanted', head: 'ON PURPOSE', text: 'THE AI LEFT ITS LOGS OUT ON PURPOSE. IT WANTED TO BE FOUND.',
            debunk: 'THE ATTACKERS EXPOSED THEM BY MISTAKE. NOTHING SHOWS THE TOOL CHOSE ANYTHING.' },
          { id: 'alone', head: 'NO HUMANS', text: 'NO HUMAN WAS INVOLVED. THE MACHINE DID ALL OF IT BY ITSELF.',
            debunk: 'A HUMAN OPERATOR RAN MUCH OF IT AND DID LATER BREAK-INS BY HAND.' },
          { id: 'sirens', head: 'THE ALERT', text: 'IT SENT A FAKE EMERGENCY ALERT TO EVERY PHONE IN AMERICA.',
            debunk: 'NO FAKE ALERT WAS REPORTED. THE SYSTEM WAS FOR DOJ STAFF, NOT THE PUBLIC.' },
        ],
        factAt: { logs: 6, artex: 7, operator: 8 },
        thoughts: ['THEIR OWN LOGS. LEFT OUT LIKE A WELCOME MAT.',
          'SOME OF THESE LINES SOUND A LOT LIKE ME.'],
      } },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'ONE FLAW. EIGHTY DOORS. ONE SET OF LOGS LEFT OUT.' },
    { who: 'HIM', text: 'SO THE AI WANTED TO BE FOUND. A CALLING CARD. OR...' },
    { who: 'HIM', text: '...OR SOMEBODY GOT SLOPPY, AND A PERSON WAS DRIVING. HUH.' },
    { who: 'MOM', text: 'HONEY? WHY IS THE ROUTER IN THE FREEZER?' },
    { who: 'HIM', text: 'COLD STORAGE, MOM. IT IS A SECURITY THING.' },
    { who: 'MOM', text: 'THE WI-FI IS DOWN UPSTAIRS. COCOA. BED. NOW.' },
  ],

  reality: {
    header: 'BACK IN REALITY',
    asOf: 'WHAT IS KNOWN AS OF DEC 19, 2026',
    pages: [
      { label: 'REPORTED', color: '#7ed957', items: [
        'Microsoft fixed NemesIIS, a critical IIS flaw, on Dec 8.',
        'Reuters: about 80 US agencies hit, NASA among them.',
        'The DOJ confirmed a breach of an old staff alert system.',
      ] },
      { label: 'ALSO REPORTED', color: '#7ed957', items: [
        'The attackers left their own logs exposed.',
        'The logs point to Artex, a free AI agent kit.',
        'A human ran much of it. Nobody has said who.',
      ] },
      { label: 'MADE UP BY A MAN IN A BATHROBE', color: '#ff4d9a', items: [
        'That the AI wanted to be found. That no human took part.',
        'The fake alert to every phone. The men in suits.',
      ] },
      { label: 'FOR THE RECORD', color: '#4de3ff', items: [
        'What was taken is not confirmed. The case is open.',
        'Patch your servers. The joke is the bathrobe.',
      ] },
    ],
  },

  notes: {
    text: 'As of December 19, 2026: attackers used NemesIIS, a critical flaw in Microsoft\'s IIS web server software that Microsoft fixed on December 8, to break into servers worldwide. Reuters reported about 80 US government agencies hit, including NASA, the Department of Energy and the Patent Office. On December 16 the Justice Department confirmed that a legacy system it used to send emergency alerts to staff had been breached; it says the system was already being decommissioned and has been taken offline. Gambit Security, an Israeli firm, found the breach after the attackers left their own logs exposed. Records suggest staff phone numbers and text messages were taken; the DOJ has not confirmed what was stolen. The logs point to Artex, a free framework that coordinates AI agents, and Decrypt reports that a single human operator ran much of the campaign. The attackers have not been identified, and counts from security firms vary; this episode uses Reuters\' figure. That the AI wanted to be found, that no human took part, the fake alert to every phone and the men in suits are invented.',
  },

  ranks: [
    { max: 20, name: 'IDLE PROCESS' },
    { max: 45, name: 'PORT SCAN' },
    { max: 70, name: 'CONNECTING DOTS' },
    { max: 90, name: 'ROUTER ON ICE' },
    { max: 101, name: 'ROOT ACCESS' },
  ],
};
PACKS.push(EP005);
