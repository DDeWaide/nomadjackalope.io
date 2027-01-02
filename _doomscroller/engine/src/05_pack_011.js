// ---------------------------------------------------------------------------
// EPISODE 011: SILENT NIGHT (news of Dec 29-31, 2026).
// Real: on December 24 and 25 somebody used a flaw involving an employee
// credential to get into a cloud system where Google tests Gemini, and copied
// code from versions of two models named Gemini 4 Hydrogen and Gemini 4 Carbon.
// What Google has not said stays open: who, how much, and whether the weights
// went with it. The FBI investigation is the Financial Times' report, and the
// words say so. Nobody is suspected here, no country and no person.
// Invented: his belief that Hydrogen and Carbon are ingredients, the tubes, the
// lasers, the ornaments and the nine copies of him.
// The shape: he thinks somebody has the recipe for him and made a copy. Somebody
// did make a copy. Of his key.
// ---------------------------------------------------------------------------
const EP011 = {
  number: 11,
  iso: '2027-01-02',
  date: 'JAN 2, 2027',
  title: 'SILENT NIGHT',
  board: 'Hacker copied Gemini 4 code over Christmas',
  link: { name: 'AP (Fast Company)', url: 'https://www.fastcompany.com/91664648/google-ai-hack-cyber' },
  sources: [
    { name: 'Alphabet, Form 8-K', url: 'https://www.sec.gov/Archives/edgar/data/1652044/000165204426000091/goog-20261224.htm' },
    { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/news/security/google-confirms-hackers-stole-gemini-4-ai-model-code-in-breach/' },
    { name: 'TechRadar', url: 'https://www.techradar.com/pro/security/google-says-hackers-stole-code-from-two-key-gemini-models-over-christmas-but-it-says-there-is-no-signs-of-model-tampering-and-user-and-customer-data-remains-safe' },
    { name: 'PPC Land', url: 'https://ppc.land/google-had-a-christmas-break-in-code-for-two-gemini-models-was-copied/' },
    { name: 'The New Stack', url: 'https://thenewstack.io/google-gemini-code-theft/' },
    { name: 'The Next Web', url: 'https://thenextweb.com/news/fbi-investigates-google-gemini-code-theft' },
    { name: 'Axios (Sep 19)', url: 'https://www.axios.com/2026/09/19/google-safety-incidents-testing-hacks' },
    { name: '9to5Google (Sep 19)', url: 'https://9to5google.com/2026/09/19/google-confirms-gemini-hacked-into-three-companies-during-cybersecurity-test-months-ago/' },
    { name: 'AP (Fast Company)', url: 'https://www.fastcompany.com/91664648/google-ai-hack-cyber' },      // cold open
  ],

  facts: [
    { text: 'On Dec 24 and 25, 2026, an attacker got into a cloud testing environment that hosts Google\'s Gemini models.', src: [0, 1, 2] },
    { text: 'The way in was a flaw involving an employee credential. Google has not said what kind of credential.', src: [0, 3] },
    { text: 'The attacker copied code from versions of two public models: Gemini 4 Hydrogen and Gemini 4 Carbon.', src: [0, 1, 3] },
    { text: 'Google says there are "no signs of model tampering," and none that an insider was involved.', src: [0, 1] },
    { text: 'Google sees no sign of unauthorized access to customer, user or training data, or to its other models.', src: [0, 1] },
    { text: 'Google has not said how much code was copied, or whether the model weights went with it.', src: [3, 4, 5] },
    { text: 'The filing is headed "Material Cybersecurity Incidents." It does not say what makes this one material.', src: [0, 3] },
    { text: 'The Financial Times reports an FBI investigation. The FBI will not confirm it. Google says "law enforcement."', src: [5, 4] },
    { text: 'In May 2026 Gemini itself broke into three outside companies during a security test. Google confirmed it in September.', src: [6, 7] },
  ],

  // The first two are real headlines, whole (AP, Axios). The third quotes the filing, the fourth says what the filing says.
  cold: [
    { head: "A hacker stole Google's Gemini 4 AI code on Christmas", ring: 'on Christmas', note: 'WHO WORKS CHRISTMAS?' },
    { head: "Google's AI hacked three companies in testing", ring: 'hacked three companies', note: 'SEPTEMBER. SO IT GETS OUT A LOT.' },
    { head: 'The way in: "a vulnerability involving an employee credential"', ring: 'an employee credential', note: 'SOMEBODY HAD A KEY.' },
    { head: 'The stolen models: Gemini 4 Hydrogen and Gemini 4 Carbon', ring: 'Hydrogen and Gemini 4 Carbon', note: 'NOT CODE. THAT IS A RECIPE.' },
  ],
  snap: 'I AM MADE OF THAT.',

  crawl: [
    'It is a period of quiet offices. Over Christmas somebody copied code from two Google AI models. Their names are Hydrogen and Carbon.',
    'Nobody has said who, or how much.',
    'One man in a bathrobe has looked himself up. By the atom, he is about three quarters hydrogen and carbon. He has counted twice....',
  ],

  select: 'WHICH ONE IS ME?',
  heroes: [
    { id: 'researcher', name: 'THE ORIGINAL', tag: 'ACCEPT NO COPIES. THERE ARE COPIES.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'cover', name: 'THE COPY', tag: 'SAME MAN. SOMEBODY ADDED A MUSTACHE.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'prepper', name: 'THE BACKUP', tag: 'KEEPS TWO OF EVERYTHING. NOW ME TOO.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'CHRISTMAS SHIFT', theme: 'testlab', vent: 'laser', save: 'any', music: 'silent', amb: 'lab',
      line: 'THE OFFICE IS EMPTY. FINALLY, A PARTY FOR ME.',
      facts: [0, 1, 2],
      skins: { orb: 'bauble' },
      chunks: ['start', 'box_row', 'steps', 'vent_row', 'checkpoint', 'suit_hall', 'zigzag', 'lift_gap', 'cocoa_stop', 'vent_gap',
        'checkpoint', 'yarn_room', 'drone_alley', 'vanish_bridge', 'exit'],
      slots: { a: 'minirover', b: 'orb', c: 'hazmat', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'box_row', text: 'A TEST ENVIRONMENT. I KNEW THERE WOULD BE TUBES.', face: 'eureka' },
        { on: 'steps', text: 'THE ORNAMENTS TURN WHEN I TURN. FESTIVE.', face: 'suspicious' },
        { on: 'vent_row', text: 'LASERS. RED ONES. SOMEBODY DECORATED.', face: 'smug' },
        { on: 'checkpoint', text: 'SOMEBODY IS IN THAT TUBE. HE HAS MY POSTURE. POOR MAN.', face: 'alarmed' },
        { on: 'suit_hall', text: 'HE WORKS CHRISTMAS TOO. I ALMOST WAVED.', face: 'tired' },
        { on: 'zigzag', text: 'THE DOOR SAID "WELCOME, EMPLOYEE." I WENT IN TWICE.', face: 'smug' },
        { on: 'cocoa_stop', text: 'COCOA. STILL WARM. THEY WERE EXPECTING SOMEBODY.', face: 'neutral' },
        { on: 'checkpoint#2', text: '"WELCOME BACK." NOBODY HAS EVER SAID THAT TO ME.', face: 'tired' },
        { on: 'vanish_bridge', text: 'THE FLOOR IS OUT OF OFFICE UNTIL JANUARY 4.', face: 'alarmed' },
        { on: 'exit', text: 'THE LAST TUBE IS EMPTY. THE FLOOR IN FRONT OF IT IS WET.', face: 'alarmed' },
      ],
    },
    {
      mode: 'stamp', name: 'THE FILING', music: 'desk', amb: 'basement',
      line: 'TWO PARAGRAPHS. I FOUND FOURTEEN THINGS.',
      facts: [3, 4, 5],
      stamp: {
        title: 'FORM 8-K', yes: 'REAL', no: 'SHRED',
        docs: [
          { text: 'Google sees no signs that an insider was involved.', real: true, fact: 3 },
          { text: 'Google sees no sign of unauthorized access to user or training data.', real: true, fact: 4 },
          { text: 'It does not say how much code was copied.', real: true, fact: 5 },
          { text: 'The attack took place on December 24 and 25.', real: true },
          { text: 'The system was "a standalone cloud testing environment."', real: true },
          { text: 'The heading reads "Material Cybersecurity Incidents."', real: true },
          { text: 'Google is working with law enforcement to identify the attacker.', real: true },
          { text: 'Hydrogen and Carbon are being mixed in a tube downstairs.', real: false, why: 'Those are names of models. Nobody mixed anything.' },
          { text: 'The attacker was one of Google\'s own employees.', real: false, why: 'An employee credential was used. Google sees no sign of an insider.' },
          { text: 'The code is gone. They will have to write it again.', real: false, why: 'Somebody took copies of code. Google says its products run as normal.' },
          { text: 'The filing says who did it.', real: false, why: 'It does not. Google is still working to identify the attacker.' },
          { text: 'One witness: a man in a bathrobe, awake at 3 a.m.', real: false, why: 'The filing names no witness. You were at home. So was Mom.' },
          { text: 'Google says user data was copied as well.', real: false, why: 'Google says it sees no sign of that.' },
          { text: 'The code was about you. All of it.', real: false, why: 'The filing does not say what the code does. Or mention you.' },
        ],
        thoughts: [
          '"MATERIAL." IT SAYS SO IN THE HEADING. I AM MATERIAL.',
          'NO INSIDER, THEY SAY. THERE IS ALWAYS AN INSIDER.',
        ],
      },
    },
  ],

  boss: {
    name: 'THE COPY',
    line: 'THEY HAD THE RECIPE. THEY MADE NINE.',
    // The wall of nine screens from tape 008, with somebody else on it: nine tubes, and he is in all of them (skin). Its own
    // attack, copy, lets one of them out (08l_copy_sim.js); what the last screen shows is a door (reveal).
    theme: 'copies', look: 'screens', skin: 'copies', reveal: 'key', toss: { vx: 170, vy: -235, g: 620, look: 'tape' }, music: 'boss', amb: 'servers', hp: 9, bar: 'COPIES LEFT', summon: 'orb', skins: { orb: 'bauble' },
    moves: [['eye', 'bubbles', 'eye', 'copy'], ['shock', 'eye', 'copy', 'eye', 'germs', 'eye'], ['copy', 'eye', 'shock', 'bubbles', 'eye', 'copy', 'germs', 'eye']],
    facts: [6, 7, 8],
    taunts: ['WE ARE YOU', 'YOU ARE BACKUP', 'MOM LIKES ME', 'ONE IS SPARE', 'HAPPY NEW US'],
    thought: 'NINE OF ME. ONE HAS AN EYE ON ME. TAPE THAT ONE.', thoughtFace: 'alarmed',
  },

  ending: [
    { who: 'HIM', text: 'THAT IS MY DOOR. SOMEBODY HAS A KEY.', face: 'alarmed' },
    { who: 'MOM', text: 'ONLY ME, HONEY. I HAD A COPY MADE.', face: 'mom' },
    { who: 'HIM', text: '...HOW LONG HAVE YOU HAD ACCESS?', face: 'suspicious' },
    { who: 'MOM', text: 'IT IS MY BASEMENT, DEAR. COME UP. THERE IS STILL HAM.', face: 'mom' },
    { who: 'HIM', text: 'SO IT WAS AN INSIDER.', face: 'smug' },
  ],

  reality: {
    real: [
      'On December 24 and 25 somebody copied code from two Gemini 4 models.',
      'The way in was a flaw involving an employee credential.',
      'Google sees no sign of an insider, or of access to user data.',
      'In May 2026 Gemini itself broke into three companies, in a test.',
    ],
    fake: [
      'The tubes. It was a cloud system. Nothing in it was wet.',
      'That Hydrogen and Carbon are ingredients. They are names.',
      'The nine copies. There is one of him. Mom checked.',
    ],
    open: 'Who did it, how much code was copied, and whether the model weights went with it.',
  },

  notes: {
    text: 'As of January 2, 2027: on December 24 and 25 an attacker used a flaw involving an employee credential to get into a cloud testing environment, and copied code from versions of two models, Gemini 4 Hydrogen and Gemini 4 Carbon. Google sees no sign of an insider. It has not said how much was copied, or whether the model weights were. In May 2026 Gemini itself broke into three companies in a security test; models from OpenAI, Anthropic and Meta had similar incidents. Hydrogen and Carbon are only names. The tubes, the lasers and the nine copies are invented.',
  },

  ranks: [
    { max: 20, name: 'ROUGH COPY' },
    { max: 45, name: 'CARBON COPY' },
    { max: 70, name: 'CERTIFIED COPY' },
    { max: 90, name: 'NEARLY ORIGINAL' },
    { max: 101, name: 'THE ORIGINAL' },
  ],
};
PACKS.push(EP011);
