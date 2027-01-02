// ---------------------------------------------------------------------------
// EPISODE 010: THE AUDIT TRAIL (news of Dec 10-24, 2026).
// Real: Flock is to delete the logs of old police searches (planned for Jan 1, 2027,
// moved on Dec 29 to Feb 1; the story plays on Dec 26 and keeps its countdown), and what USA Today found officers typing into Flock's searches. The entries on
// the harmless cards of level 2 and on the board of level 3 were really typed, letter by
// letter as reported (nobody says when, so nothing dates them); the ones about a man in a
// bathrobe are his.
// No officer, victim or driver is named or hinted at, and what the misuse was
// about stays out of the jokes. The deletion is planned, not done: the words say so.
// Flock's own reason (state laws differ) and its download tools are in the facts.
// Invented: his belief that somebody looked for him, the road, the shredder and
// the board that counts down to New Year's.
// The shape: he wants to know who looked for him. Nobody did. Except one.
// ---------------------------------------------------------------------------
const EP010 = {
  number: 10,
  iso: '2026-12-26',
  date: 'DEC 26, 2026',
  title: 'THE AUDIT TRAIL',
  board: 'Old police search logs to be deleted',
  link: { name: '404 Media', url: 'https://www.404media.co/flock-to-delete-records-that-show-what-cops-use-flock-for/' },
  sources: [
    { name: 'Flock Safety', url: 'https://www.flocksafety.com/blog/updating-lpr-and-video-audit-log-retention' },
    { name: '404 Media', url: 'https://www.404media.co/flock-to-delete-records-that-show-what-cops-use-flock-for/' },
    { name: 'USA Today (Spokesman-Review)', url: 'https://www.spokesman.com/stories/2026/dec/10/thousands-of-cops-searched-flock-under-bogus-case-/' },
    { name: 'USA Today (Lee)', url: 'https://news.lee.net/news/nation-world/crime-courts/police-officers-shifts-ended-but-their-flock-searches-didnt/article_bcd54141-6b99-4d27-9af9-9d0b61a54959.html' },
    { name: 'Washington Post (Yahoo News)', url: 'https://www.yahoo.com/news/us/articles/private-company-reshaped-american-policing-171117396.html' },
    { name: 'Gadget Review', url: 'https://www.yahoo.com/news/us/articles/cops-typed-0-flock-surveillance-180207218.html' },      // cold open
    { name: 'Atlanta News First', url: 'https://www.atlantanewsfirst.com/2026/12/22/atlanta-community-leaders-press-city-save-flock-audit-logs-ahead-policy-change/' },      // what is real: the five
    { name: 'Los Angeles Times (Decatur Daily)', url: 'https://www.decaturdaily.com/news/other_news/national/flock-plans-to-delete-police-search-logs-will-evidence-of-surveillance-abuses-be-lost/article_2c19c64d-66fb-48d1-84c9-55a20b827d2b.html' },      // notes: who wants the logs saved
  ],

  facts: [
    { text: 'On Dec 16, 2026, Flock said it would delete old police search logs on Jan 1, 2027. On Dec 29 it moved that to Feb 1.', src: [0, 1] },
    { text: 'Each log shows the date, the time and the stated reason of a plate search.', src: [1] },
    { text: 'The network has more than 130,000 plate readers and records 20 billion scans a month, the Washington Post reports.', src: [4] },
    { text: 'Houston police gave "0" as the case number more than 79,000 times. Their policy requires none, USA Today found.', src: [2, 5] },
    { text: 'Reasons officers typed include "asdf," "idk," "nunya" and "because I said so."', src: [2] },
    { text: 'Reporters checked 23 police timecards against the logs. All 23 showed searches outside scheduled hours.', src: [3] },
    { text: 'So far Flock keeps the logs indefinitely. From Feb 1, 2027 they are to be deleted after two years.', src: [0, 1] },
    { text: 'Flock says state laws differ: Virginia wants such logs deleted after two years, Utah wants some kept at least five.', src: [0] },
    { text: 'Flock says old logs "can play an important role" in finding misuse, and that police can download them.', src: [0, 1] },
  ],

  // Real headlines: the second is the first half of a longer one (Gadget Review), the others are whole (USA Today, USA Today, 404 Media).
  cold: [
    { head: 'Thousands of cops searched Flock under bogus case numbers', ring: 'searched', note: 'FOR WHOM?' },
    { head: 'Cops typed "0" into a Flock surveillance system 79,000 times', ring: '79,000 times', note: 'ZERO TIMES 79,000. STILL ZERO.' },
    { head: "Police officers' shifts ended, but their Flock searches didn't", ring: "searches didn't", note: 'THE LOG NEVER SLEEPS EITHER.' },
    { head: 'Flock to delete records that show what cops use Flock for', ring: 'delete records', note: "NEW YEAR'S. NOBODY LOOKS." },
  ],
  snap: 'WHO LOOKED FOR ME?',

  crawl: [
    'It is a period of careful records. Cameras read the plates. Officers search them. A log remembers who looked, and why.',
    'On January 1 the old logs are to be deleted.',
    'One man in a bathrobe has not driven since 2009. He would still like to know who looked for him. He has six days....',
  ],

  select: 'WHO GETS THE KEYS?',
  heroes: [
    { id: 'researcher', name: 'THE DRIVER', tag: 'HAS NOT DRIVEN SINCE 2009.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'spotter', name: 'PLATE READER', tag: 'READS THEM BACK. OUT LOUD.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'cover', name: 'THE PEDESTRIAN', tag: 'WALKS. HERE, THAT IS SUSPICIOUS.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'PLATE RUN', theme: 'road', rules: ['cams'], music: 'closed', amb: 'field',
      toss: { vx: 170, vy: -235, g: 620, look: 'tape' },
      line: 'THE PLATE IS IN FOIL. I GO ON FOOT.', look: 26,
      facts: [0, 1, 2],
      chunks: ['start', 'road_first', 'box_row', 'road_truck', 'checkpoint', 'steps', 'road_stop', 'gap1', 'road_twins', 'cocoa_stop',
        'checkpoint', 'road_bridge', 'pits_plat', 'road_rush', 'exit'],
      slots: { a: 'cart', b: 'dust', c: 'guard', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'road_first', text: 'IT READS EVERY PLATE. IT HAS NOBODY TO TALK TO.', face: 'tired' },          // nothing before it: at the start the keys are explained
        { on: 'box_row', text: 'NO CAR. NO PLATE. THEY WILL HAVE TO TYPE "MAN".', face: 'smug' },
        { on: 'road_truck', text: 'TAPE LASTS FIVE SECONDS. THE LOG LASTS TWO YEARS.', face: 'suspicious' },
        { on: 'steps', text: 'NOBODY WALKS HERE. I AM THE ONLY SUSPECT.', face: 'smug' },
        { on: 'road_stop', text: 'A BUS STOP. NO BUS SINCE MAY. IT WAITS ANYWAY.', face: 'tired' },
        { on: 'road_twins', text: 'THEY WATCH EACH OTHER. WHO WRITES THAT DOWN?', face: 'suspicious' },
        { on: 'cocoa_stop', text: 'FIREWORKS. SIX DAYS EARLY. SOMEBODY IS COVERING NOISE.', face: 'alarmed' },
        { on: 'road_bridge', text: '20 BILLION A MONTH. SOMEBODY MUST HAVE ASKED ABOUT ME.', face: 'neutral' },
        { on: 'road_rush', text: 'RUN. NOT GUILTY. JUST LATE.', face: 'alarmed' },
        { on: 'exit', text: 'THE LOG IS IN HERE. I AM IN THE LOG. PROBABLY.', face: 'neutral' },
      ],
    },
    {
      mode: 'feed', name: 'REASON FOR SEARCH', music: 'feed', amb: 'basement',
      line: 'EVERY SEARCH HAS A REASON. I HAVE SEVERAL.',
      facts: [3, 4, 5],
      // The trick of this one: the silly entries were really typed, the sensible ones are his. Junk = as reported by USA Today, letter by letter.
      feed: {
        title: 'SEARCH LOG', skin: 'log', search: 'MY PLATE...',
        waves: [{ dur: 19, speed: 32, every: 1.15 }, { dur: 20, speed: 42, every: 0.95 }, { dur: 20, speed: 52, every: 0.8 }],
        scams: ['REASON|BATHROBE', 'REASON|TIN HAT', 'REASON|TOO QUIET', 'REASON|HE KNOWS', 'REASON|SLIPPERS', 'REASON|HIS SOUP', 'REASON|HIS DISH', 'REASON|UP AT 3', 'REASON|GENIUS', 'REASON|FOIL',
          'REASON|HE COUNTS', 'REASON|THE HUM'],
        junk: ['REASON|ASDF', 'CASE NO.|0', 'REASON|IDK', 'BECAUSE|I SAID SO', 'REASON|WORK', 'REASON|NUNYA', 'CASE NO.|0', 'REASON|SNOOP', 'CASE NO.|0', 'REASON|LOL', 'CASE NO.|0', 'REASON|OTHER', 'CASE NO.|0',
          'REASON|NOSEY', 'CASE NO.|12345', 'REASON|CURIOUS', 'CASE NO.|1', 'CASE NO.|99999'],
        prize: ['MY PLATE', '0 SEARCHES'],
        prizeNote: 'SEARCHING...', found: 'FOUND ME', factLabel: 'ON THE|RECORD', waveWord: 'PAGE',
        popHurt: 'THAT WAS MINE!', popFalse: 'REALLY TYPED. -40', popReal: 'REAL. +20', deal: true, flagged: 'FAKE REASONS FLAGGED',
        missThought: 'MISSED IT. IT COMES AROUND AGAIN. I DO TOO.',
        thoughts: [
          'THE SILLY ONES ARE REAL. THE PINK ONES ARE MINE.',
          '"BECAUSE I SAID SO." MOM WORKS THERE?',
          'ZERO. AGAIN ZERO. SOMEBODY LOVES THAT NUMBER.',
          'THERE. MY PLATE. NOW THE NUMBER...',
        ],
      },
    },
  ],

  boss: {
    name: 'MIDNIGHT DELETE',
    line: 'ZERO? NOBODY IS THAT BORING. IT WAS ERASED.',
    theme: 'records', music: 'boss', amb: 'servers', hp: 9, look: 'board', bar: 'DELETING', summon: 'pplane',
    // Which attacks in which third (08j_board_sim.js knows the common ones, 08k_shred_sim.js the shredders).
    moves: [['talk', 'shred', 'ledge', 'planes', 'rain', 'shred', 'ledge'], ['shred', 'ledge', 'talk', 'planes', 'shred', 'rain', 'ledge', 'talk'], ['names', 'shred', 'rain', 'ledge', 'names', 'planes', 'shred', 'talk']],
    facts: [6, 7, 8],
    taunts: ['ARE YOU SURE', 'PRESS ANY KEY', 'THIS CANNOT BE UNDONE', 'NOBODY ASKED FOR YOU', 'HAPPY NEW YEAR'],
    // What stands on the board (16l_boss_board.js): the last nine entries before midnight, all but the last two really typed. The 0 is the case number.
    says: { head: 'SEARCH LOG', icon: 'eye', dests: ['ASDF', 'IDK', 'NUNYA', 'SNOOP', 'NOSEY', 'WORK', 'I SAID SO', 'TIN HAT', 'ME'], gate: ' 0', late: 'DELETE', board: 'SHREDDED', run: 'NO MATCH',
      mid: 'UNTIL 2027', right: 'NO UNDO', step: 'STAND HERE', off: 'TIME IS UP', phase: ['PLEASE DO NOT|SAVE|ANYTHING.', 'LAST CHANCE|TO LOOK.'],
      today: 'THU 31 DEC', then: 'FRI 1 JAN', end: ['MY PLATE', '0 SEARCHES'], finale: 'newyear' },
    thought: 'THE CLOCK JAMS. HIT IT. SAVE A LINE.', thoughtFace: 'alarmed',
  },

  ending: [
    { who: 'HIM', text: 'I SAVED IT. IT STILL SAYS ZERO.', face: 'neutral' },
    { who: 'HIM', text: 'NOBODY LOOKED FOR ME. NOT ONCE.', face: 'tired' },
    { who: 'MOM', text: 'HONEY? THERE YOU ARE. I LOOKED EVERYWHERE.', face: 'mom' },
    { who: 'HIM', text: '...WHAT REASON DID YOU PUT?', face: 'suspicious' },
    { who: 'MOM', text: 'SOUP.', face: 'mom' },
    { who: 'HIM', text: 'ONE SEARCH.', face: 'smug' },
  ],

  reality: {
    real: [
      'Flock is to delete police search logs from before February 2025.',
      'Officers typed "0," "asdf" and "because I said so" in Flock searches.',
      'Logs can expose misuse. Atlanta police dismissed five officers after an audit.',
      'Police departments can download their old logs before they go.',
    ],
    fake: [
      'That somebody looked for him. The car has not moved since 2009.',
      'The beams that hurt, the shredders, the board, the countdown.',
      'That his zero was erased. It was only a zero.',
    ],
    open: 'How many police departments will save their old logs before Feb 1.',
  },

  notes: {
    text: 'As of January 2, 2027: on February 1 Flock is to delete the logs of police plate searches made before February 2025, and keep newer ones for two years. The first plan was January 1. It says state laws differ, and that police can download their logs. Advocates in Los Angeles and Atlanta want them saved. USA Today found "0," "asdf" and "because I said so" typed in Flock searches, years not given. Every silly entry in level 2 is one it reported. Everything about a man in a bathrobe is invented.',
  },

  ranks: [
    { max: 20, name: 'NO MATCH' },
    { max: 45, name: 'TYPO' },
    { max: 70, name: 'PARTIAL PLATE' },
    { max: 90, name: 'PERSON OF INTEREST' },
    { max: 101, name: 'ONE SEARCH' },
  ],
};
PACKS.push(EP010);
