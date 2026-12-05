// ---------------------------------------------------------------------------
// EPISODE 003: THE MOON WHEEL (news of Dec 2-5, 2026).
// Three levels, three modes: a Marketplace feed, the Moon in low gravity and
// an evidence board. The seller is never named or shown.
// ---------------------------------------------------------------------------
const EP003 = {
  brand: 'DOOMSCROLLER',
  number: 3,
  iso: '2026-12-05',
  date: 'DEC 5, 2026',
  title: 'THE MOON WHEEL',
  board: 'MOON-ROVER WHEEL LISTED ON FACEBOOK FOR $2,000',
  selectTitle: 'WHO GOES TO THE MOON?',
  link: { name: 'Space.com', url: 'https://www.space.com/space-exploration/a-stolen-nasa-moon-rover-wheel-ended-up-for-sale-on-facebook-and-landed-a-contractor-in-handcuffs' },
  cast: { HIM: ['HIM', '#7ed957'], MOM: ['MOM (UPSTAIRS)', '#ff9ac4'] },

  sources: [
    { name: 'Space.com', url: 'https://www.space.com/space-exploration/a-stolen-nasa-moon-rover-wheel-ended-up-for-sale-on-facebook-and-landed-a-contractor-in-handcuffs' },
    { name: 'The National Desk', url: 'https://thenationaldesk.com/news/americas-news-now/nasa-contractor-pleads-guilty-to-stealing-lunar-rover-wheel-trying-to-sell-it-on-facebook-marketplace-air-force-reservist-volatiles-investigating-polar-exploration-rover-viper-program-justice-department-johnson-space-center' },
    { name: 'NASA', url: 'https://www.nasa.gov/solar-system/artemis-moon-rovers-wheels-are-ready-to-roll/' },
  ],

  // Facts the player uncovers, three per level. src points into sources.
  facts: [
    { text: 'It was listed on Facebook Marketplace for $2,000 in June 2025.', src: [1] },
    { text: 'The Justice Department values the wheel at more than $40,000.', src: [0] },
    { text: 'A NASA employee found the listing and reported it to Johnson Space Center.', src: [0] },
    { text: 'The wheel came from VIPER: the Volatiles Investigating Polar Exploration Rover.', src: [2] },
    { text: "VIPER is built to hunt for water at the Moon's south pole. It flies no earlier than late 2027.", src: [2, 0] },
    { text: "VIPER's all-metal wheels have no tires. One rolled about 25 miles over Moon-like rocks in tests.", src: [2] },
    { text: 'The seller deleted the ad. Investigators still traced it to a former NASA contractor.', src: [0] },
    { text: 'On Dec 2, 2026 he pleaded guilty to theft of government property.', src: [0] },
    { text: 'Sentencing is set for Feb 25, 2027. The charge carries up to 10 years in prison.', src: [0] },
  ],

  // Cold open: real headlines (paraphrased), then what he does with them.
  feed: [
    { head: 'A NASA MOON-ROVER WHEEL SHOWED UP ON FACEBOOK MARKETPLACE',
      think: 'CONDITION: USED. USED WHERE, EXACTLY?' },
    { head: 'ASKING $2,000. THE GOVERNMENT VALUES IT AT OVER $40,000',
      think: 'NINETY-FIVE PERCENT OFF. NOBODY DISCOUNTS THE MOON THAT HARD.' },
    { head: 'A NASA EMPLOYEE SPOTTED THE LISTING AND REPORTED IT',
      think: 'THEY BROWSE MARKETPLACE TOO. WHAT ELSE ARE THEY WATCHING?' },
    { head: 'THE AD WAS DELETED. INVESTIGATORS TRACED IT ANYWAY',
      think: 'DELETED. EVERYTHING GOOD GETS DELETED.' },
    { head: 'A FORMER CONTRACTOR PLEADED GUILTY TO THEFT OF GOVERNMENT PROPERTY',
      think: 'ONE WHEEL. THE ROVER HAS FOUR. DO THE MATH.' },
    { head: 'THE WHEEL WAS BUILT FOR VIPER, A ROVER MEANT TO HUNT FOR WATER ON THE MOON',
      think: 'WATER. ON THE MOON. WHO IS MAKING ICE UP THERE, AND FOR WHAT DRINKS?' },
  ],
  snap: "IT'S ALL CONNECTED.",

  crawlLead: ['3:07 A.M.', 'SAME BASEMENT. ELEVEN DAYS LATER.'],
  crawl: [
    "It is a period of online bargains. On Facebook Marketplace, a wheel built for NASA's VIPER moon rover was listed for $2,000.",
    'The government values it at more than $40,000. A NASA employee recognized the listing and reported it. The ad vanished, but investigators traced the seller.',
    'This week a former contractor pleaded guilty to theft of government property. The sensible conclusion: one very bad sale.',
    'But one man in a bathrobe has noticed something else. If the wheel is down here... what is driving around up there....',
  ],

  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', short: 'RESEARCHER', tag: 'FOIL HELMET RATED FOR SPACE. PROBABLY.',
      perk: 'FAST PRINTOUTS', head: 'foil', hp: 4, speed: 1.0, tossCd: 0.18,
      legend: Object.assign({}, SKIN, { H: '#5a3d2b', A: '#d8dde6', a: '#8e97a8', h: '#ffffff', m: '#8a3b3b',
        R: '#4a6fb5', r: '#34508a', L: '#8fb0e8', b: '#e0c060', P: '#9ec7e8', p: '#6f9bc4', W: '#f4f1e8', w: '#f0a0b8' }) },
    { id: 'reseller', name: 'THE RESELLER', short: 'RESELLER', tag: 'KNOWS WHAT EVERYTHING IS WORTH.',
      perk: 'FAST FEET', head: 'cap', hp: 3, speed: 1.12, tossCd: 0.28,
      legend: Object.assign({}, SKIN, { H: '#2a1e16', A: '#2f8f7a', a: '#1f5f52', h: '#f4f1e8', m: '#8a3b3b',
        R: '#6a4fb5', r: '#4a3585', L: '#b9a8ef', b: '#f2c230', P: '#3a3a52', p: '#2a2a3e', W: '#f4f1e8', w: '#c9c4b5' }) },
    { id: 'astronaut', name: 'BACKYARD ASTRONAUT', short: 'ASTRONAUT', tag: 'HELMET IS A FISHBOWL.',
      perk: 'EXTRA HEARTS', head: 'mask', hp: 6, speed: 0.93, tossCd: 0.3,
      legend: Object.assign({}, SKIN, { A: '#f4f1e8', a: '#b9b6aa', G: '#22303a', E: '#f2c230', m: '#8e97a8', M: '#3a3f4a',
        R: '#f4f1e8', r: '#b9b6aa', L: '#d8dde6', b: '#e02f3f', P: '#e8e6dc', p: '#b9b6aa', W: '#8e97a8', w: '#5a606e',
        S: '#f4f1e8', s: '#b9b6aa' }) },
  ],

  stages: [
    { mode: 'feed', name: 'MARKETPLACE', music: 'market',
      intro: ['ONE MORE SCROLL.', 'THE GOOD DEALS ARE ALWAYS', 'AT THE BOTTOM.'],
      facts: [0, 1, 2],
      feed: {
        waves: [{ dur: 20, speed: 32, every: 1.15 }, { dur: 22, speed: 42, every: 0.95 }, { dur: 24, speed: 52, every: 0.8 }],
        scams: ['FREE|PS6', 'IPHONE|$9', 'GOLD|BAR $5', 'MOON|ROCK $1', 'ROLEX|$20', 'CRYPTO|X100', 'NASA|SUIT $3'],
        junk: ['COUCH|$40', 'LAMP|$5', 'BIKE|$60', 'CABLES|FREE', 'TREAD|MILL', 'BREAD|MAKER', 'TIRES|$25'],
        wheel: 'MOON WHEEL|$2,000',
        thoughts: ['MARKETPLACE AT 3 A.M. THE REAL DEALS COME OUT AT NIGHT.',
          'TOO CHEAP TO BE TRUE? FLAG IT WITH B. CATCH ANYTHING TRUE.',
          'FASTER. THE ALGORITHM KNOWS I AM CLOSE.',
          'THERE IT IS. ONE MOON WHEEL. GENTLY USED. CATCH IT!'],
      } },
    { mode: 'platform', name: 'THE SOUTH POLE (I ASSUME)', theme: 'moon', music: 'moon',
      intro: ['LOW GRAVITY.', 'HIGH SUSPICION.', 'HOLD A TO FLOAT.'],
      facts: [3, 4, 5],
      phys: { g: 430, holdG: 150, jumpV: 160, maxFall: 260 },
      clueArt: 'ice', exitArt: 'rover',
      slots: { a: 'minirover', b: 'dust', c: 'minirover', d: 'drone', h: 'rock' },
      chunks: ['start', 'flat_a', 'gap1', 'steps', 'box_row', 'checkpoint', 'pits_plat', 'hopper_field', 'spring_up',
        'ledges', 'checkpoint', 'double_gap', 'tower', 'germ_cloud', 'yarn_room', 'cocoa_stop', 'spring_chain', 'checkpoint',
        'zigzag', 'high_road', 'exit'],
      thoughts: [
        { at: 0, text: 'THE SOUTH POLE OF THE MOON. COLDER THAN THE BASEMENT. BARELY.' },
        { at: 1, text: 'A LITTLE ROVER. THREE WHEELS. I KNEW IT.' },
        { at: 3, text: 'HOLD A AND I FLOAT. THE MOON WANTS ME TO SEE SOMETHING.' },
        { at: 5, text: 'A CORKBOARD. ON THE MOON. SOMEONE ELSE IS ON THE CASE.' },
        { at: 6, text: 'ICE. REAL ICE. THEY BUILT A WHOLE ROVER TO COME FIND THIS?' },
        { at: 7, text: 'HOPPING ROCKS. NOBODY TOLD ME THE ROCKS HOP.' },
        { at: 13, text: 'DUST CLOUDS WITH EYES. MOON DUST IS VERY JUDGMENTAL.' },
        { at: 14, text: 'RED YARN. EVEN UP HERE. ESPECIALLY UP HERE.' },
        { at: 16, text: 'SPRINGS. ON THE MOON. HOLD A AND SEE HOW FAR THIS GOES.' },
        { at: 20, text: 'THERE IT IS. THE ROVER. LET ME COUNT THE WHEELS.' },
      ] },
    { mode: 'deduce', name: 'HOW THEY CAUGHT HIM', music: 'deduce',
      intro: ['PIN IT ALL UP.', 'STRING IT IN ORDER.', 'NO SKIPPING AHEAD.'],
      facts: [6, 7, 8],
      deduce: {
        cards: [
          { id: 'part', head: 'THE PART', text: "A WHEEL MADE FOR NASA'S VIPER MOON ROVER. VALUE: OVER $40,000." },
          { id: 'list', head: 'THE LISTING', text: 'FACEBOOK MARKETPLACE, JUNE 2025. ASKING $2,000.' },
          { id: 'tip', head: 'THE TIP', text: 'A NASA EMPLOYEE SPOTS THE LISTING AND REPORTS IT TO JOHNSON SPACE CENTER.' },
          { id: 'trace', head: 'THE TRACE', text: 'THE AD COMES DOWN. INVESTIGATORS IDENTIFY THE SELLER ANYWAY.' },
          { id: 'plea', head: 'THE PLEA', text: 'DEC 2, 2026: GUILTY OF THEFT OF GOVERNMENT PROPERTY.' },
          { id: 'next', head: 'WHAT NEXT', text: 'SENTENCING IS SET FOR FEB 25, 2027.' },
          { id: 'three', head: 'THE ROVER', text: 'IT IS UP THERE RIGHT NOW, DRIVING ON THREE WHEELS.',
            debunk: 'VIPER HAS NOT FLOWN. LAUNCH IS NO EARLIER THAN LATE 2027.' },
          { id: 'tape', head: 'THE TAPE', text: 'THE MOON LANDING WAS FILMED IN A BASEMENT. LIKE THIS ONE.',
            debunk: 'NOTHING IN THIS CASE SAYS ANYTHING LIKE THAT.' },
          { id: 'car', head: 'MOON CAR', text: 'THE MISSING PARTS ARE BEING BUILT INTO A SECRET MOON CAR.',
            debunk: 'THE TREADS CAME BACK. PROSECUTORS SAY OTHER PARTS ARE STILL MISSING. NOBODY SAID CAR.' },
        ],
        chain: ['part', 'list', 'tip', 'trace', 'plea', 'next'],
        factAt: { trace: 6, plea: 7, next: 8 },
        thoughts: ['PIN IT ALL UP. STRING IT IN THE ORDER IT HAPPENED.',
          'NOT ALL OF THESE ARE... STRICTLY... EVIDENCE.'],
      } },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'ONE WHEEL. ON FACEBOOK. FOR TWO THOUSAND DOLLARS.' },
    { who: 'HIM', text: 'SO THE MOON IS OUT A WHEEL. OR THE MOON IS OUT A ROVER. OR...' },
    { who: 'HIM', text: '...OR SOMEBODY MADE A VERY BAD SALE. HUH.' },
    { who: 'MOM', text: 'HONEY? WHY ARE YOU MESSAGING STRANGERS ABOUT WHEELS AT 4 A.M.?' },
    { who: 'HIM', text: 'LUNAR RESEARCH, MOM. IT IS TIME SENSITIVE.' },
    { who: 'MOM', text: 'COCOA. BED. NOW.' },
  ],

  reality: {
    header: 'BACK IN REALITY',
    asOf: 'WHAT IS KNOWN AS OF DEC 5, 2026',
    pages: [
      { label: 'REPORTED', color: '#7ed957', items: [
        'A former NASA contractor pleaded guilty Dec 2 to stealing it.',
        "The wheel was made for NASA's VIPER rover. Value: over $40,000.",
        'It was listed on Facebook Marketplace for $2,000 in June 2025.',
      ] },
      { label: 'ALSO REPORTED', color: '#7ed957', items: [
        'A NASA employee spotted the ad and reported it.',
        'He returned the treads. Prosecutors say other parts are missing.',
        'Sentencing is set for Feb 25, 2027.',
      ] },
      { label: 'MADE UP BY A MAN IN A BATHROBE', color: '#ff4d9a', items: [
        'The three-wheeled rover. VIPER has not even flown yet.',
        'The hopping rocks. The judgmental dust. The ice cocktails.',
      ] },
      { label: 'FOR THE RECORD', color: '#4de3ff', items: [
        'VIPER is real: a rover built to hunt for water on the Moon.',
        'The seller is not named or shown here. The joke is the bathrobe.',
      ] },
    ],
  },

  notes: {
    text: "As of December 5, 2026: a former NASA contractor pleaded guilty on December 2 to theft of government property. The wheel, made for NASA's VIPER moon-rover program and valued at more than $40,000, had been listed on Facebook Marketplace for $2,000 in June 2025. A NASA employee spotted the listing and reported it to Johnson Space Center; the ad was deleted, but investigators traced the seller. He returned the treads, and prosecutors say other parts are still missing. Sentencing is set for February 25, 2027. VIPER, built to hunt for water at the Moon's south pole, is set to fly no earlier than late 2027. The three-wheeled rovers, the hopping rocks and the ice cocktails are invented.",
  },

  ranks: [
    { max: 20, name: 'WINDOW SHOPPING' },
    { max: 45, name: 'LOWBALLER' },
    { max: 70, name: 'CONNECTING DOTS' },
    { max: 90, name: 'OUT OF YARN' },
    { max: 101, name: 'FULLY UNWHEELED' },
  ],
};
PACKS.push(EP003);
