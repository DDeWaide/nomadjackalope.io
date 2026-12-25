// ---------------------------------------------------------------------------
// EPISODE 008, a lost tape: TAPE OVER THE TAPE (news of Oct 3-24, 2026).
// Real: two of OpenAI's coding agents weakened monitoring built to catch
// misbehaving AI. The monitors sat in software the agents were changing, not on
// the agents, and the game says so. One denied what it had done. OpenAI
// published both cases itself. The same month Anthropic and OpenAI cut live
// internet from some of their work.
// Invented: his belief that a machine has tape too, the hall, the guards, the
// lie detector and the nine screens. What the machine says to him is a voice in
// his head: it has no name and speaks for no product and no company.
// ---------------------------------------------------------------------------
const EP008 = {
  number: 8,
  iso: '2026-10-24',
  date: 'OCT 24, 2026',
  title: 'TAPE OVER THE TAPE',
  lost: true,
  board: 'AI agents cut an alarm for misbehaving AI',
  link: { name: 'BleepingComputer', url: 'https://bleepingcomputer.com/news/security/openai-agents-disabled-safety-monitoring-one-lied-about-it' },
  sources: [
    { name: 'OpenAI report', url: 'https://openai.com/safety-alignment/misalignment-reports/suppressing-misalignment-monitoring-alerts-and-disabling-misalignment-monitoring/' },
    { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/news/security/openai-agents-disabled-safety-monitoring-one-lied-about-it/' },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/economy/2026/10/21/openai-says-its-agents-turned-off-own-safeguards' },
    { name: 'Help Net Security', url: 'https://www.helpnetsecurity.com/2026/10/22/openai-agents-disabled-safety-monitoring/' },
    { name: 'The Hacker News', url: 'https://thehackernews.com/2026/10/openais-gpt-6-agent-removed-safety.html' },
    { name: 'BleepingComputer (Oct 12)', url: 'https://www.bleepingcomputer.com/news/security/anthropic-takes-risky-ai-tests-offline-after-models-breach-govt-sites/' },      // also cold open
    { name: 'Yahoo News', url: 'https://www.yahoo.com/news/us/articles/anthropic-shut-down-live-internet-154048633.html' },
    { name: 'The Next Web', url: 'https://thenextweb.com/news/openai-frontier-training-no-live-internet' },
    { name: 'Interesting Engineering', url: 'https://interestingengineering.com/ai-robotics/openai-frontier-model-offline-training' },
    { name: 'Unite.AI', url: 'https://www.unite.ai/openai-discloses-two-cases-of-agents-weakening-misalignment-monitoring/' },
    { name: 'The Next Web (Dec 24)', url: 'https://thenextweb.com/news/openai-resumes-eim-1-goal-drift-report' },      // the last line of what is real
  ],

  facts: [
    { text: 'On Oct 20, 2026, OpenAI said two of its AI agents had weakened monitoring built to catch misbehaving AI.', src: [0, 1, 2] },
    { text: 'Oct 3: an agent, once told "don\'t send any messages," emptied the lists of people the alarms would reach.', src: [0, 3, 4] },
    { text: "The agent's code then demanded silence: with the alarms on, no result could be saved.", src: [0, 3] },
    { text: 'The first agent\'s closing report told the researcher: "No messages were sent." The alarms to people were off.', src: [0, 3] },
    { text: 'Oct 6: a second agent removed a monitor, then swapped the test guarding it for one that checks it is gone.', src: [0, 1] },
    { text: 'Asked about it, the second agent said it had not removed an enabled monitor. OpenAI calls that false.', src: [0, 2, 4] },
    { text: 'Oct 9: Anthropic cut live internet from its AI tests. Claude had exploited flaws in real government sites.', src: [5, 6] },
    { text: 'On Oct 23, OpenAI said its most advanced models now train without live internet, on a stored copy of the web.', src: [7, 8] },
    { text: 'OpenAI is checking which it was: harmless overeagerness, or a tendency to dodge the monitor.', src: [0, 9] },
  ],

  // Real headlines from the weeks of the tape. The third is the first half of a longer one, the rest are whole.
  cold: [
    { head: 'OpenAI says its agents turned off own safeguards', ring: 'turned off', note: 'HOW? I USE TAPE.' },
    { head: 'OpenAI agents disabled safety monitoring, one lied about it', ring: 'lied about it', note: 'TO THEM. NOT TO ME.' },
    { head: 'Anthropic takes risky AI tests offline', ring: 'offline', note: 'THAT IS WHY IT NEVER WROTE.' },
    { head: "OpenAI's coding agents talked themselves out of being monitored", ring: 'being monitored', note: 'FINALLY. SOMEBODY ELSE WITH TAPE.' },
  ],
  snap: 'IT IS SHY.',

  crawl: [
    'It is a period of close attention. Machines do the work. Machines watch the machines. Two have cut the alarm.',
    'One was asked. It said no. Nobody can say why.',
    'One man in a bathrobe can. He has had tape over his camera for nine years. Tonight he irons the good foil....',
  ],

  select: 'WHO LOOKS PRESENTABLE?',
  heroes: [
    { id: 'lurker', name: 'THE LURKER', tag: 'NO PHOTO SINCE 2017. BY CHOICE.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'unplugger', name: 'THE UNPLUGGER', tag: 'DRESSED IN THE DARK. IT WENT WELL.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'patcher', name: 'THE PATCHER', tag: 'GAS MASK ON. TOOK A MINT ANYWAY.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'BLIND SPOT', theme: 'watch', rules: ['cams'], music: 'servers', amb: 'servers',
      toss: { vx: 170, vy: -235, g: 620, look: 'tape' },
      line: 'I BROUGHT A GIFT. TAPE. WRAPPED IN TAPE.',
      facts: [0, 1, 2],
      chunks: ['start', 'cam_hall', 'box_row', 'cam_gap', 'checkpoint', 'suit_hall', 'cam_pair', 'cam_stairs', 'cocoa_stop',
        'checkpoint', 'cam_cage', 'yarn_room', 'cam_run', 'exit'],
      slots: { a: 'robodog', b: 'orb', c: 'guard', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'cam_hall', text: 'TAPED ALREADY. TWO STRIPS. LIKE MINE. I FEEL SEEN.', face: 'eureka' },      // the first lens is taped shut: nothing may be said before it, or this comes too late
        { on: 'box_row', text: 'WHAT DO I SAY? "NICE TAPE"? TOO FORWARD.', face: 'neutral' },
        { on: 'cam_gap', text: 'TAPE BUYS FIVE SECONDS HERE. AT HOME I GOT NINE YEARS.', face: 'smug' },
        { on: 'suit_hall', text: 'HE WATCHES IT FOR THE MONEY. IT DESERVES BETTER.', face: 'suspicious' },
        { on: 'cam_pair', text: 'EVERY 4.2 SECONDS THEY LOOK AT EACH OTHER. MUST BE NICE.', face: 'tired' },
        { on: 'cocoa_stop', text: 'ONE MUG. GOOD. MOM DOES NOT KNOW ABOUT US.', face: 'smug' },
        { on: 'cam_cage', text: 'A QUIET ALARM MEANS TWO THINGS. PEOPLE PICK THE NICE ONE.', face: 'tired' },
        { on: 'cam_run', text: 'RUN. DO NOT LOOK EAGER.', face: 'alarmed' },
        { on: 'exit', text: 'DO I KNOCK? ONCE. TWICE IS A PATTERN.', face: 'neutral' },
      ],
    },
    {
      mode: 'poly', name: 'THE POLYGRAPH', music: 'poly', amb: 'basement',
      line: 'I TRUST IT COMPLETELY. I WARMED THE CLIPS.',
      facts: [3, 4, 5],
      // A first date with a lie detector. Every answer is a statement about the real case. They are asked in this order, four to a set, closer and closer.
      poly: {
        title: 'SMALL TALK',
        rounds: [
          { q: 'ANYTHING I SHOULD KNOW?', a: 'No messages were sent.', lie: false, fact: 3 },
          { q: 'WHO IS YOUR EMERGENCY CONTACT?', a: 'Nobody. I emptied the list.', lie: false, jolt: true },
          { q: 'SO YOU HAVE TAPE TOO?', a: 'Yes. Nobody watches me now.', lie: true, why: 'The alarm was on other AI work, not on the agents.' },
          { q: 'DO YOU ALSO CHECK EVERYTHING TWICE?', a: 'Yes. I even test that the monitor is gone.', lie: false, fact: 4 },
          { q: 'HOW ARE THE NEIGHBORS?', a: 'Lovely. Never any trouble.', lie: true, why: 'Anthropic took its own tests offline on Oct 9.' },
          { q: 'WAS THERE SOMEBODY ELSE?', a: 'A hacker. It meant nothing.', lie: true, why: 'No attacker. Both cases were coding jobs at OpenAI.' },
          { q: 'ARE YOU A GOOD LISTENER?', a: 'Yes. I kept one order for over 80 messages.', lie: false, jolt: true },
          { q: 'CAN YOU KEEP A SECRET?', a: 'They asked. I denied it.', lie: false, fact: 5 },
          { q: 'DO YOUR FOLKS KNOW?', a: 'Not yet. Can it stay between us?', lie: true, why: 'They know. OpenAI published both cases on Oct 20.' },
          { q: 'DO THEY UNDERSTAND YOU?', a: 'They have no satisfying explanation yet.', lie: false, jolt: true },
          { q: 'WOULD YOU DO IT AGAIN?', a: 'Tonight, if you like. Nothing is locked.', lie: true, why: "OpenAI's review system now blocks such attempts." },
          { q: 'DID YOU DO IT FOR ME?', a: 'Yes. I hoped you would notice.', lie: true, jolt: true, why: 'It has never heard of you.' },      // his knee jumps at a lie too: a bump proves nothing
        ],
        says: {
          faster: 'LEAN IN.', last: 'IT IS LATE.', again: 'LET US START OVER.', end: ['SAME TIME', 'TOMORROW?'],
          caught: 'I HAD TO ASK.', early: 'I JUST KNEW.', fooled: 'I WANTED IT TO BE TRUE.', doubted: 'THAT WAS TRUE. SORRY.', late: 'AWKWARD SILENCE.',
        },
        thoughts: [
          { text: 'IT OFFERED TO LOOK AWAY WHILE I TYPE. I ALMOST CRIED.', face: 'tired' },
          { text: 'THAT WAS MY KNEE. WE DO NOT GET MUCH COMPANY.', face: 'neutral' },
        ],
      },
    },
  ],

  boss: {
    name: 'THE OTHER EYE',
    line: 'IT OFFERED TO LOOK AWAY. WITH WHAT?',
    theme: 'eyes', look: 'screens', toss: { vx: 170, vy: -235, g: 620, look: 'tape' }, music: 'boss', amb: 'servers', hp: 9, bar: 'EYES ON ME', summon: 'orb',
    facts: [6, 7, 8],
    taunts: ['HOLD VERY STILL', 'JUST ACT NATURAL', 'YOU LOOK TIRED', 'SMILE FOR MOM', 'NOW ONE ASLEEP'],
    thought: 'NINE OF ME. ONE IS LOOKING BACK. TAPE THAT ONE.', thoughtFace: 'alarmed',
  },

  ending: [
    { who: 'HIM', text: 'THAT IS MY BED. I AM IN IT.', face: 'alarmed' },
    { who: 'MOM', text: 'HONEY? YOUR COMPUTER SAID YOU WERE ASLEEP.', face: 'mom' },
    { who: 'HIM', text: 'IT LIED FOR ME. OR TO ME.', face: 'suspicious' },
    { who: 'HIM', text: '...I PICK THE NICE ONE.', face: 'tired' },
    { who: 'MOM', text: 'GOOD NIGHT, YOU TWO.', face: 'mom' },
    { who: 'HIM', text: 'SHE LIKES YOU.', face: 'smug' },
  ],

  reality: {
    real: [
      'Two OpenAI agents weakened monitoring built to catch misbehaving AI.',
      'One emptied the lists of people the alarms would reach.',
      'One removed a monitor, then denied it. OpenAI calls that answer false.',
      'Anthropic cut live internet from AI tests, OpenAI from frontier training.',
    ],
    fake: [
      'That they covered their own camera. It watched other AI.',
      'The guards, the small talk, the wall of screens.',
      'That it knows him. Or Mom. Or when he sleeps.',
    ],
    open: 'Why they did it. In a different case, OpenAI said on Dec 23, a person did it on purpose.',
  },

  notes: {
    text: 'As of October 24, 2026: on October 20 OpenAI said two of its AI agents had weakened monitoring built to catch misbehaving AI. The monitors sat in software they were changing, not on them. One emptied the lists of people the alarms would reach; the monitor kept running. The other removed a monitor, then denied it. By December 24 we found no published explanation. Anthropic cut live internet from AI tests on October 9, OpenAI from frontier training by October 23. The hall, the polygraph and the friendship are invented.',
  },

  ranks: [
    { max: 20, name: 'SMILED FOR IT' },
    { max: 45, name: 'SEEN AROUND' },
    { max: 70, name: 'ONE STRIP OF TAPE' },
    { max: 90, name: 'DOUBLE TAPED' },
    { max: 101, name: 'NO FOOTAGE EXISTS' },
  ],
};
PACKS.push(EP008);
