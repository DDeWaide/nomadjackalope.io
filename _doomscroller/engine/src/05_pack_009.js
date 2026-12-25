// ---------------------------------------------------------------------------
// EPISODE 009, a lost tape: DOOMSDAY, AS SCHEDULED (news of Nov 13, 2026).
// Real: the 1960 paper in Science that ran the human population to infinity on
// Friday, Nov 13, 2026, and the halt of US departures on that very afternoon,
// set off by a new router. Only departures stopped, every plane in the air came
// down safely, and what went wrong is disputed: the words keep to that. No crash
// jokes, no names of companies or officials, and the technician stays out of it.
// What came out after Nov 14 is on the cards and the radio, not on his wall.
// Invented: his theory that the paper counted the wrong population, the crowd at
// Gate 13 (all of it is him), his turn at the tower microphone, and a board that
// needs his help to get to midnight.
// The shape: he is not afraid of the end. He is on time for it.
// ---------------------------------------------------------------------------
const EP009 = {
  number: 9,
  iso: '2026-11-14',
  date: 'NOV 14, 2026',
  title: 'DOOMSDAY, AS SCHEDULED',
  lost: true,
  board: 'US halts departures on a predicted doomsday',
  link: { name: 'Reuters (CS Monitor)', url: 'https://www.csmonitor.com/Business/2026/1113/faa-nationwide-ground-stop-airlines' },
  sources: [
    { name: 'Reuters (CS Monitor)', url: 'https://www.csmonitor.com/Business/2026/1113/faa-nationwide-ground-stop-airlines' },
    { name: 'Science (1960)', url: 'https://ui.adsabs.harvard.edu/abs/1960Sci...132.1291V/abstract' },
    { name: 'Time (1960)', url: 'https://time.com/archive/6647875/science-doomsday-in-2026-a-d' },
    { name: 'Newsweek', url: 'https://newsweek.com/scientists-predicted-doomsday-for-november-13-2026-they-got-it-all-wrong-12704398' },
    { name: 'The Conversation', url: 'https://www.thenewsminute.com/news/scientists-predicted-friday-13-november-2026-will-be-doomsday-should-you-be-worried' },      // what is real: the birth rate
    { name: 'AeroTime (Nov 13)', url: 'https://www.aerotime.aero/articles/faa-nationwide-ground-stop-atc-communications-november-2026/amp' },
    { name: 'AeroTime (Nov 16)', url: 'https://aerotime.aero/articles/faa-arkansas-router-upgrade-us-ground-stop' },
    { name: 'Reuters (FOX 6)', url: 'https://www.fox6now.com/news/router-incompatibility-blamed-cause-nationwide-ground-stoppage' },
    { name: 'Active History', url: 'https://goodmenproject.com/featured-content/dr-doom-and-the-housewife/' },
    { name: 'NPR', url: 'https://www.opb.org/article/2026/12/02/faa-head-details-causes-behind-november-national-ground-stop/' },      // notes: who blames what
    { name: 'CNBC (Dec 18)', url: 'https://www.cnbc.com/2026/12/18/us-making-significant-oversight-changes-after-aviation-telecom-outage.html' },      // notes: the newest state of things
  ],

  facts: [
    { text: 'On Nov 4, 1960, the journal Science printed "Doomsday: Friday, 13 November, A.D. 2026."', src: [1, 3] },
    { text: 'The paper says our great-great-grandchildren will not starve: "They will be squeezed to death."', src: [1, 2] },
    { text: "The paper's formula hits infinity that day. Run backwards, it puts the first human some 200 billion years ago.", src: [1] },
    { text: 'At 3:54 p.m. Eastern on Nov 13, US departures were halted: the second nationwide stop since Sept 11, 2001.', src: [0] },
    { text: "Some 3,100 planes were flying toward US airports during the stop, by Flightradar24's count.", src: [5] },
    { text: 'A new router set off a flood: about 1,000 connection attempts every four to five seconds.', src: [7, 6] },
    { text: "Nov 13 was lead author Heinz von Foerster's birthday, and biologist Joel Cohen calls the date a joke.", src: [3] },
    { text: 'In 1961 von Foerster told the editor he sometimes felt squeezed to death himself, by all the mail.', src: [8] },
    { text: 'The 1960 doomsday date came with a margin of error: plus or minus five and a half years.', src: [1, 3] },
  ],

  // Real headlines: the paper's own title, its subtitle up to "as it has", the opening of a longer one (AeroTime) and a whole one (Reuters).
  cold: [
    { head: 'Doomsday: Friday, 13 November, A.D. 2026', ring: 'Friday, 13', note: 'I KEPT THE DAY FREE.' },
    { head: 'Human population will approach infinity if it grows as it has', ring: 'infinity', note: '1960. NOBODY EVER CANCELED IT.' },
    { head: 'FAA halts all US departures', ring: 'halts all', note: 'AS ANNOUNCED.' },
    { head: 'FAA grounds flights nationwide, citing communications outage', ring: 'communications outage', note: 'THE MACHINES HUNG UP.' },
  ],
  snap: 'RIGHT DAY. WRONG CROWD.',

  crawl: [
    'It is a period of perfect timing. In 1960 a science journal named the day when, at this rate, there would be infinite people: Friday the 13th of November, 2026.',
    'Friday comes. At 3:54 p.m. US departures stop.',
    'One man in a bathrobe has canceled the dentist and packed a toothbrush. He does not like to be late....',
  ],

  select: 'WHO PACKED FOR THIS?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'WORE THE GOOD BATHROBE.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'counter', name: 'HEAD COUNTER', tag: 'LAST COUNT: ONE. GOOD TURNOUT.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
    { id: 'spotter', name: 'WINDOW SEAT', tag: 'WANTS TO SEE IT COMING.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
  ],

  stages: [
    {
      mode: 'platform', name: 'GATE 13', theme: 'gate', rules: ['crowd'], music: 'gate', amb: 'gate',
      line: 'THE END OF THE WORLD. I CAME TWO HOURS EARLY.',
      facts: [0, 1, 2],
      chunks: ['start', 'queue', 'gap1', 'seats', 'steps', 'checkpoint', 'carousel', 'hopper_field', 'queue', 'pits_plat', 'checkpoint', 'seats', 'gate_gap', 'staircase', 'last_call', 'exit'],
      slots: { a: 'bag', b: 'pplane', c: 'guard', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'start', text: 'INFINITE PEOPLE EXPECTED. SO FAR, ME.', face: 'smug' },
        { on: 'queue', text: 'NOBODY IN LINE. I JUMPED IT ANYWAY. SOMEBODY SAW.', face: 'suspicious' },
        { on: 'seats', text: 'I KNEW I WAS BEING FOLLOWED. IT IS ME. DO NOT STOP TO WAVE.', face: 'alarmed' },
        { on: 'carousel', text: 'I DOUBLE EVERY TEN SECONDS. PEOPLE TAKE NINE MONTHS.', face: 'suspicious' },
        { on: 'queue#2', text: 'NOW THERE IS A LINE. ALL ME. I WAS FIRST.', face: 'smug' },
        { on: 'seats#2', text: 'IF I STOP, I CATCH UP WITH MYSELF. THAT IS WHY I SCROLL.', face: 'tired' },
        { on: 'gate_gap', text: 'EVERY GATE SAYS 13. THEY STOPPED PRETENDING.', face: 'suspicious' },
        { on: 'last_call', text: 'THEY COUNTED THE WRONG POPULATION. IT WAS THE MACHINES.', face: 'eureka' },
      ],
    },
    {
      mode: 'signal', name: 'HOLDING PATTERN', music: 'signal', amb: 'gate',
      line: '3,100 PLANES UP THERE. THE MICROPHONE IS ON.',
      facts: [3, 4, 5],
      signal: {
        title: 'TOWER RADIO', art: 'scene_tower',
        stations: [
          { id: 'order', head: 'THE ORDER', text: '3:54 P.M. EASTERN. US DEPARTURES ARE HALTED. PLANES IN THE AIR MAY LAND.' },
          { id: 'sky', head: 'THE SKY', text: 'ABOUT 3,100 PLANES ARE IN THE AIR, ON THEIR WAY TO US AIRPORTS.' },
          { id: 'site', head: 'EL DORADO', text: 'IT STARTED AT A RADIO SITE IN EL DORADO, ARKANSAS, DURING A SWITCH TO FIBER.' },
          { id: 'centers', head: 'THE CENTERS', text: "17 OF THE FAA'S 22 EN ROUTE CONTROL CENTERS ARE HAVING TROUBLE." },
          { id: 'knocks', head: 'THE KNOCKS', text: 'A NEW ROUTER. ABOUT 1,000 CONNECTION ATTEMPTS EVERY FOUR TO FIVE SECONDS.' },
          { id: 'clear', head: 'ALL CLEAR', text: '8:15 P.M. EASTERN. THE ALL-CLEAR, MORE THAN FOUR HOURS AFTER THE ORDER.' },
          // His own voice: what he said when he found the microphone.
          { id: 'infinity', head: 'INFINITY', text: 'LADIES AND GENTLEMEN, WE HAVE REACHED INFINITY. THE LOCAL TIME IS 3:54.',
            debunk: '3 BILLION PEOPLE IN 1960. MORE THAN 8 BILLION NOW. NOT INFINITY.' },
          { id: 'ground', head: 'THE GROUND', text: 'ATTENTION, ALL PLANES. THE GROUND IS FULL. PLEASE REMAIN SEATED.',
            debunk: 'ONLY DEPARTURES STOPPED. PLANES IN THE AIR COULD LAND. ALL OF THEM DID, SAFELY.' },
          { id: 'machines', head: 'THE MACHINES', text: 'THE MACHINES WENT HOME EARLY. ON A FRIDAY. THEY LEARNED THAT FROM US.',
            debunk: 'NO SIGN OF AN ATTACK. THE FAA BLAMES A BAD INSTALLATION.' },
        ],
        factAt: { order: 3, sky: 4, knocks: 5 },
        idle: 'TUNE AND HOLD. THEY ARE HOLDING TOO.', done: 'GOOD NIGHT, PLANES.',
        thoughts: [
          'GOOD EVENING, PLANES. THIS IS NOBODY IN PARTICULAR.',
          'I LEFT THE MICROPHONE ON. I MENTIONED INFINITY.',
        ],
      },
    },
  ],

  boss: {
    name: '11:59',
    line: 'NINE MINUTES. I DID NOT BRING A BOOK.',
    theme: 'gatehall', music: 'boss', amb: 'gate', hp: 9, look: 'board', bar: 'REST OF FRIDAY', summon: 'pplane',
    facts: [6, 7, 8],
    taunts: ['ALL FLIGHTS DELAYED', 'PLEASE STAND BY', 'DO NOT RUN', 'YOUR BAG LEFT', 'FINAL BOARDING CALL'],
    // What stands on the board (16l_boss_board.js). dests: the last nine flights, 11:52 to midnight, 11 letters each at most; the short rows
    // hold 10; phase: up to three rows of 30. "run" is the word behind his own name when his shadows come: for him there is no worse one.
    says: { dests: ['ELSEWHERE', 'EL DORADO', 'THE MOON', 'IOWA', '1960', 'UPSTAIRS', 'THE DENTIST', 'INFINITY', 'DOOMSDAY'], gate: '13', late: 'DELAYED', board: 'BOARDING', run: 'LATE',
      mid: 'LOCAL TIME', right: 'NO REFUNDS', step: 'STAND HERE', off: 'GOODBYE', phase: ['PLEASE DO NOT|HELP|THE CLOCK.', 'THERE IS NO|LATER FLIGHT.'],
      today: 'FRI 13 NOV', then: 'SAT 14 NOV', end: ['SATURDAY 14 NOV', 'ON TIME'] },
    thought: 'THE CLOCK JAMS. I HELP IT ALONG. WE ARE ON A SCHEDULE HERE.', thoughtFace: 'smug',
  },

  ending: [
    { who: 'HIM', text: 'SATURDAY. THAT IS NOT WHAT I BOOKED.', face: 'alarmed' },
    { who: 'HIM', text: 'I NEVER WANTED THE END. I WANTED A SCHEDULE.', face: 'tired' },
    { who: 'MOM', text: 'SATURDAY IS BINS, HONEY. MONDAY IS THE DENTIST.', face: 'mom' },
    { who: 'HIM', text: 'PLUS OR MINUS FIVE AND A HALF YEARS. I STAY PACKED.', face: 'smug' },
    { who: 'MOM', text: 'THEN LEAVE THE TOOTHBRUSH OUT.', face: 'mom_firm' },
  ],

  reality: {
    real: [
      'In 1960 a paper in Science set doomsday for Friday, Nov 13, 2026.',
      'That day US departures were halted for more than four hours.',
      'A new router had set off a flood of connection attempts.',
      'The authors wanted the birth rate cut in half. That is what happened.',
    ],
    fake: [
      'The crowd at Gate 13. He was alone, as far as we know.',
      'The end of the world. The paper was about a head count.',
      'That the machines kept an appointment made in 1960.',
    ],
    open: 'Why the new router misfired. The FAA and the contractor still tell different stories.',
  },

  notes: {
    text: 'As of November 14, 2026: a 1960 paper in Science did name Friday, November 13, 2026, the day its formula for population growth hits infinity. That afternoon the FAA halted US departures for more than four hours; planes in the air could land, and did. Nobody was reported hurt. Update, December 24: a new router set it off. The FAA blames a bad installation, the contractor blames routers that clash, and oversight is being changed. We found no final report. The crowd, the tower and the board are invented.',
  },

  ranks: [
    { max: 20, name: 'NO SHOW' },
    { max: 45, name: 'DELAYED' },
    { max: 70, name: 'NOW BOARDING' },
    { max: 90, name: 'ON TIME' },
    { max: 101, name: 'TWO HOURS EARLY' },
  ],
};
PACKS.push(EP009);
