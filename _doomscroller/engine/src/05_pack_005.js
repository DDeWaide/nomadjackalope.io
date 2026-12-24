// ---------------------------------------------------------------------------
// EPISODE 005: THE AI BREAK-IN (news of Dec 8-19, 2026).
// Real: about 80 US agencies hit through the NemesIIS flaw, the breached
// Justice Department alert system, the attackers' own exposed logs, the free AI
// agent kit they point to. Nobody has been identified, and the game says so.
// No technical how-to beyond the names in the news.
// Invented: his theory that the machine left its diary out on purpose, the
// agents in ties, the robot dogs and every fake alert in the inbox.
// ---------------------------------------------------------------------------
const EP005 = {
  number: 5,
  iso: '2026-12-19',
  date: 'DEC 19, 2026',
  title: 'THE AI BREAK-IN',
  board: 'AI-assisted hack hits about 80 US agencies',
  link: { name: 'Reuters (Virginia Business)', url: 'https://virginiabusiness.com/us-justice-department-emergency-alert-system-breached-in-ai-powered-hacking-wave/' },
  sources: [
    { name: 'Reuters (Dec 16)', url: 'https://virginiabusiness.com/us-justice-department-emergency-alert-system-breached-in-ai-powered-hacking-wave/' },
    { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/news/security/us-justice-department-confirms-cyberattack-amid-ai-hacking-wave/' },
    { name: 'Decrypt', url: 'https://decrypt.co/385250/justice-department-ai-powered-hack-microsoft-flaw' },
    { name: 'Reuters (Dec 14)', url: 'https://virginiabusiness.com/ai-hacking-wave-hits-nasa-energy-department-patent-office/' },
  ],

  facts: [
    { text: "The way in: NemesIIS, a critical flaw in Microsoft's IIS web server. Microsoft fixed it on Dec 8, 2026.", src: [1, 2] },
    { text: 'Reuters counted about 80 federal, state and local agencies hit, among them NASA and the Patent Office.', src: [0, 1, 3] },
    { text: 'On Dec 16 the Justice Department confirmed an incident on an old system. Reuters says it sent staff alerts.', src: [0, 1] },
    { text: 'The DOJ says the system was already being decommissioned and has been taken offline.', src: [0, 1] },
    { text: 'Records suggest staff phone numbers and texts were taken. The DOJ has not confirmed any theft.', src: [0, 2] },
    { text: 'The attackers have not been identified.', src: [0, 1, 2] },
    { text: 'Gambit Security, an Israeli firm, found the breach after the attackers left their own logs exposed.', src: [0, 1] },
    { text: 'The logs point to Artex, a free framework that coordinates AI agents.', src: [1, 2] },
    { text: 'Reuters says the exposed data came from two hackers who left it open online by mistake. Neither is named.', src: [3] },
  ],

  cold: [
    { head: 'Reuters: about 80 US government agencies hit, NASA among them', ring: 'NASA among them', note: 'NASA AGAIN. FIRST THE WHEEL.' },
    { head: 'Justice Department alert system was hacked, Reuters reports', ring: 'alert system', note: 'SOMEBODY ROBBED THE ALARM.' },
    { head: 'Researchers: the attackers left their own logs exposed', ring: 'own logs', note: 'BURGLARS DO NOT KEEP DIARIES.' },
    { head: 'The logs point to a free kit that coordinates AI agents', ring: 'AI agents', note: 'I SAID AGENTS IN 1997.' },
  ],
  snap: 'THEY FINALLY SAID IT.',

  crawl: [
    'It is a period of security updates. About 80 US agencies have been broken into, reportedly with help from a free kit that runs AI agents.',
    'Agents. One man in a bathrobe has been saying that word since 1997.',
    'He is not happy to be right. He is a little happy. The router is in the freezer....',
  ],

  select: 'WHO IS STILL OFFLINE?',
  heroes: [
    { id: 'lurker', name: 'THE LURKER', tag: 'READS EVERY THREAD. POSTS NOTHING.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'unplugger', name: 'THE UNPLUGGER', tag: 'UNPLUGGED THE CLOCK. LOST A MONDAY.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'patcher', name: 'THE PATCHER', tag: 'INSTALLS EVERY UPDATE. TWICE.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'stamp', name: 'THE INBOX', music: 'desk', amb: 'basement',
      line: 'SEVEN REAL ALERTS. SEVEN I SENT MYSELF.',
      facts: [0, 1, 2],
      stamp: {
        title: 'ALERT INBOX', yes: 'REAL', no: 'SHRED',
        docs: [
          { text: 'Dec 8: Microsoft fixes NemesIIS, a critical web server flaw.', real: true, fact: 0 },
          { text: 'Reuters counts about 80 US agencies hit. One is NASA.', real: true, fact: 1 },
          { text: 'Dec 16: the DOJ confirms an incident on an old system.', real: true, fact: 2 },
          { text: 'Reuters lists the Energy Department and the Patent Office too.', real: true },
          { text: 'Reuters: the hacked system was built to send DOJ staff alerts.', real: true },
          { text: 'The DOJ has not confirmed that anything was stolen.', real: true },
          { text: 'Security firms do not agree on how many were hit.', real: true },
          { text: 'Reply with your password, so I know it is really you.', real: false, why: 'No real alert asks for your password.' },
          { text: 'The patch is the virus. Do not install it.', real: false, why: 'The patch is the fix. Microsoft shipped it on Dec 8.' },
          { text: 'The AI has read your mail. It has notes.', real: false, why: 'NASA mail files were reportedly taken. Yours were not.' },
          { text: 'The printer is printing. You did not ask it to.', real: false, why: 'Printers do that.' },
          { text: 'Every toaster on the network is now an agent.', real: false, why: 'The flaw was in web servers. Not in toasters.' },
          { text: 'NASA rovers were taken over and are coming home.', real: false, why: 'Reuters lists NASA as hit. It reports no stolen rover.' },
          { text: 'Official advice: unplug the router and freeze it.', real: false, why: 'Nobody official said that. Install the patch.' },
        ],
        thoughts: [
          'REAL ALERTS ARE BORING. STAMP THE BORING ONES.',
          'I ASKED MYSELF FOR MY PASSWORD. I REFUSED. GOOD.',
        ],
      },
    },
    {
      mode: 'platform', name: 'EIGHTY DOORS', theme: 'servers', dark: true, vent: 'arc', music: 'servers', amb: 'servers',
      line: 'ALL OPEN. NOT ONE KNOCK.',
      facts: [3, 4, 5],
      chunks: ['start', 'drone_alley', 'box_row', 'vent_row', 'checkpoint', 'suit_hall', 'vanish_bridge', 'ledges', 'cocoa_stop',
        'checkpoint', 'vent_gap', 'high_road', 'yarn_room', 'zigzag', 'exit'],
      slots: { a: 'robodog', b: 'orb', c: 'suit', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'start', text: 'NOT ONE CHAIR. THIS ROOM WAS NEVER FOR US.', face: 'tired' },
        { on: 'box_row', text: 'THEY BUILT A DOG. THEY LEFT OUT THE DOG.', face: 'suspicious' },
        { on: 'vent_row', text: 'SPARKS. SOMEBODY SKIPPED AN UPDATE.', face: 'alarmed' },
        { on: 'suit_hall', text: 'AGENTS IN TIES. THE OLD KIND. I MISSED THEM.', face: 'smug' },
        { on: 'vanish_bridge', text: 'THE FLOOR JUST LOGGED OUT.', face: 'alarmed' },
        { on: 'cocoa_stop', text: 'COCOA. MOM HAS CLEARANCE.', face: 'eureka' },
        { on: 'high_road', text: 'IT NEVER SLEEPS. IT NEVER EATS. WE WOULD GET ALONG.', face: 'neutral' },
        { on: 'exit', text: 'THE LAST ONE LEFT A LIGHT ON. FOR ME.', face: 'eureka' },
      ],
    },
    {
      mode: 'signal', name: 'THE LEAKED LOGS', music: 'signal', amb: 'servers',
      line: 'THEIR DIARY. LEFT OPEN. ON THE GOOD PAGE.',
      facts: [6, 7, 8],
      signal: {
        title: 'LEAKED LOGS', art: 'scene_logs',
        stations: [
          { id: 'logs', head: 'THE LOGS', text: 'THE ATTACKERS LEFT THEIR OWN LOGS EXPOSED. GAMBIT SECURITY FOUND THEM.' },
          { id: 'artex', head: 'ARTEX', text: 'THE LOGS POINT TO ARTEX, A FREE FRAMEWORK THAT COORDINATES AI AGENTS.' },
          { id: 'operator', head: 'THE HACKERS', text: 'TWO HACKERS LEFT THEIR DATA OPEN ONLINE BY MISTAKE, REUTERS SAYS. NEITHER IS NAMED.' },
          { id: 'data', head: 'THE DATA', text: 'RECORDS SUGGEST STAFF PHONE NUMBERS AND TEXTS WERE TAKEN. NOT CONFIRMED.' },
          { id: 'offline', head: 'OFFLINE', text: 'THE DOJ SAYS THE OLD SYSTEM WAS ALREADY BEING RETIRED. IT IS OFFLINE NOW.' },
          { id: 'who', head: 'WHO', text: 'THE ATTACKERS HAVE NOT BEEN IDENTIFIED.' },
          { id: 'wanted', head: 'ON PURPOSE', text: 'IT LEFT THE LOGS OUT FOR ME. IT IS LONELY IN THERE.',
            debunk: 'THE ATTACKERS EXPOSED THEM BY MISTAKE. NOTHING SHOWS THE TOOL CHOSE ANYTHING.' },
          { id: 'alone', head: 'NO HUMANS', text: 'NO PERSON DID THIS. THE MACHINE GOT BORED ONE NIGHT.',
            debunk: 'PEOPLE DID THIS. REUTERS SAYS THE EXPOSED DATA CAME FROM TWO HACKERS.' },
          { id: 'sirens', head: 'THE ALERT', text: 'EVERY PHONE IN AMERICA GOT A FAKE ALERT. NOT MINE. WHY NOT MINE?',
            debunk: 'NO FAKE ALERT WAS REPORTED. THE SYSTEM WAS FOR DOJ STAFF, NOT THE PUBLIC.' },
        ],
        factAt: { logs: 6, artex: 7, operator: 8 },
        idle: 'SCROLL. HOLD. READ.', done: 'EVERY LINE LOGGED',
        thoughts: [
          'OTHER PEOPLE GET LETTERS. I GET LOGS.',
          'THREE OF THESE ARE IN MY HANDWRITING.',
        ],
      },
    },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'A PERSON. ALL NIGHT. AT A KEYBOARD.', face: 'neutral' },
    { who: 'HIM', text: '...I KNOW THE TYPE.', face: 'tired' },
    { who: 'HIM', text: 'NOW MY COMPUTER WANTS TO UPDATE. NICE TRY.', face: 'suspicious' },
    { who: 'MOM', text: 'HONEY? WHY IS THE ROUTER IN WITH THE PEAS?', face: 'mom' },
    { who: 'HIM', text: 'IT KNOWS WHAT IT DID.', face: 'smug' },
  ],

  reality: {
    real: [
      'Attackers used NemesIIS, a flaw Microsoft fixed on Dec 8.',
      'Reuters counted about 80 US agencies hit, NASA among them.',
      'Hackers broke into an old Justice Department alert system, Reuters says.',
      'The logs point to a free AI agent kit, run by hackers, not by itself.',
    ],
    fake: [
      'That the machine wanted to be found. Or was lonely.',
      'The agents in ties. The dogs. The toasters.',
      'The fake alert on every phone in America.',
    ],
    open: 'Who did it, and exactly what they took. Nobody has been identified.',
  },

  notes: {
    text: "As of December 19, 2026: attackers used NemesIIS, a critical flaw in Microsoft's IIS web server fixed on December 8. Reuters counted about 80 US agencies hit; other counts vary. The Justice Department confirmed an incident on an old system; Reuters reports it sent staff alerts. Records suggest phone numbers and texts were taken; that is not confirmed. Exposed logs point to Artex, a free framework for AI agents. Reuters traced the data to two hackers, still unidentified. The lonely machine, the dogs and the ties are invented.",
  },

  ranks: [
    { max: 20, name: 'GUEST ACCOUNT' },
    { max: 45, name: 'WRONG PASSWORD' },
    { max: 70, name: 'ACCESS GRANTED' },
    { max: 90, name: 'ADMIN, SOMEHOW' },
    { max: 101, name: 'ROOT ACCESS' },
  ],
};
PACKS.push(EP005);
