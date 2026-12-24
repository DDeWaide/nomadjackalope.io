// ---------------------------------------------------------------------------
// EPISODE 003: THE MOON WHEEL (news of Dec 2-5, 2026).
// Real: a wheel made for NASA's VIPER moon rover, stolen, listed on Facebook
// Marketplace, spotted by a NASA employee; a guilty plea. The seller is never
// named or shown.
// Invented: his theory that something up there is driving on three wheels, the
// little rovers, the hopping rocks, the geysers, and every scam in the feed.
// ---------------------------------------------------------------------------
const EP003 = {
  number: 3,
  iso: '2026-12-05',
  date: 'DEC 5, 2026',
  title: 'THE MOON WHEEL',
  board: 'NASA moon-rover wheel listed on Facebook',
  link: { name: 'Space.com', url: 'https://www.space.com/space-exploration/a-stolen-nasa-moon-rover-wheel-ended-up-for-sale-on-facebook-and-landed-a-contractor-in-handcuffs' },
  sources: [
    { name: 'Space.com', url: 'https://www.space.com/space-exploration/a-stolen-nasa-moon-rover-wheel-ended-up-for-sale-on-facebook-and-landed-a-contractor-in-handcuffs' },
    { name: 'The National Desk', url: 'https://thenationaldesk.com/news/americas-news-now/nasa-contractor-pleads-guilty-to-stealing-lunar-rover-wheel-trying-to-sell-it-on-facebook-marketplace-air-force-reservist-volatiles-investigating-polar-exploration-rover-viper-program-justice-department-johnson-space-center' },
    { name: 'NASA', url: 'https://www.nasa.gov/solar-system/artemis-moon-rovers-wheels-are-ready-to-roll/' },
  ],

  facts: [
    { text: 'The wheel was listed on Facebook Marketplace for $2,000 in June 2025.', src: [1] },
    { text: 'The Justice Department values it at more than $40,000.', src: [0] },
    { text: 'A NASA employee found the listing and reported it to Johnson Space Center.', src: [0] },
    { text: "The wheel belongs to NASA's VIPER program: the Volatiles Investigating Polar Exploration Rover.", src: [0, 2] },
    { text: "VIPER is built to hunt for water at the Moon's south pole. It flies no earlier than late 2027.", src: [2, 0] },
    { text: "VIPER's all-metal wheels have no tires. One rolled about 25 miles over Moon-like rocks in tests.", src: [2] },
    { text: 'The seller deleted the ad. Investigators still traced it to a former NASA contractor.', src: [0] },
    { text: 'On Dec 2, 2026 he pleaded guilty to theft of government property.', src: [0] },
    { text: 'Sentencing is set for Feb 25, 2027. The charge carries up to 10 years in prison.', src: [0] },
  ],

  cold: [
    { head: 'NASA moon-rover wheel listed on Facebook Marketplace for $2,000', ring: 'wheel', note: 'ONE. WHERE ARE THE OTHER THREE?' },
    { head: 'Government values the wheel at over $40,000', ring: 'over $40,000', note: '95% OFF THE MOON.' },
    { head: 'A NASA employee spotted the listing and reported it', ring: 'NASA employee', note: 'THEY SHOP WHERE I SHOP.' },
    { head: 'The rover it was built for has not flown yet', ring: 'has not flown', note: 'THEN WHO LOST A WHEEL?' },
  ],
  snap: 'COUNT THE WHEELS.',

  crawl: [
    'It is a period of great deals. A wheel made for a NASA moon rover turns up on Facebook Marketplace. $2,000.',
    'NASA notices. The ad vanishes. Investigators find the seller anyway, and he pleads guilty.',
    'One man in a bathrobe has one question. If a wheel is down here, what is up there, driving on three....',
  ],

  select: 'WHO CAN PICK UP TODAY?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'FOIL RATED FOR SPACE. BY HIM.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'reseller', name: 'THE RESELLER', tag: 'NO HOLDS WITHOUT A DEPOSIT.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'astronaut', name: 'BACKYARD ASTRO', tag: 'HELMET WAS A FISHBOWL. FISH IS FINE.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'feed', name: 'MARKETPLACE', music: 'feed', amb: 'basement',
      line: 'JUST LOOKING. SINCE MIDNIGHT.',
      facts: [0, 1, 2],
      feed: {
        title: 'MARKETPLACE', search: 'MOON PARTS...',
        waves: [{ dur: 20, speed: 32, every: 1.15 }, { dur: 22, speed: 42, every: 0.95 }, { dur: 24, speed: 52, every: 0.8 }],
        scams: ['CONSOLE|$9 NEW', 'PHONE|NO SCREEN', 'GOLD BAR|$5', 'MOON ROCK|$1 EACH', 'WATCH|TICKS', 'COIN|X100', 'SPACESUIT|WORN ONCE',
          'UFO|RUNS GOOD', 'JET PACK|NO TITLE', 'RAY GUN|AS IS', 'ALIEN|TAME', "MAP|DON'T ASK"],
        junk: ['COUCH|$40', 'LAMP|$5 FIRM', 'BIKE|1 PEDAL', 'CABLES|FREE', 'TREADMILL|UNUSED', 'TOASTER|ONE SIDE', 'TIRES|SET OF 3',
          'GUITAR|4 STRINGS', 'TV|YOU HAUL', 'FISH TANK|NO FISH', 'GNOME|MUST GO'],
        prize: ['MOON WHEEL', '$2,000'],
        prizeNote: 'DELETING...', found: 'FOUND IT', factLabel: 'TRUE|DETAIL', waveWord: 'SCROLL',
        popHurt: 'SCAMMED!', popFalse: 'JUST A COUCH. -40', flagged: 'SCAMS FLAGGED',
        missThought: 'GONE. NO. REFRESH. IT IS STILL THERE.',
        thoughts: [
          'I KNOW THAT COUCH. KEEP SCROLLING.',
          'SERIOUS BUYERS ONLY. MY PEOPLE.',
          'THREE PEOPLE ARE VIEWING THIS. TWO ARE NASA.',
          'THERE. THE WHEEL. IS THIS STILL AVAILABLE?',
        ],
      },
    },
    {
      mode: 'platform', name: 'THE SOUTH POLE', theme: 'moon', vent: 'geyser', clueArt: 'ice', exitArt: 'rover', music: 'moon', amb: 'moon',
      line: 'NO AIR. NO WITNESSES. TIRE TRACKS.',
      facts: [3, 4, 5],
      phys: { g: 430, holdG: 150, jumpV: 160, maxFall: 260 },
      chunks: ['start', 'flat_a', 'gap1', 'steps', 'checkpoint', 'pits_plat', 'spring_up', 'vent_row', 'high_road', 'checkpoint',
        'hopper_field', 'pillars', 'yarn_room', 'tower', 'exit'],
      slots: { a: 'minirover', b: 'dust', c: 'minirover', d: 'drone', h: 'rock' },
      thoughts: [
        { on: 'start', text: 'HOLD THE JUMP. FLOAT. THE MOON IS NOT EVEN TRYING.', face: 'smug' },
        { on: 'flat_a', text: 'THREE WHEELS. ONE BARE AXLE. NOBODY PULLED IT OVER.', face: 'eureka' },
        { on: 'pits_plat', text: 'ICE. ON THE MOON. WHOSE DRINK IS THIS?', face: 'suspicious' },
        { on: 'vent_row', text: 'SOMETHING CLEARED ITS THROAT. IT WAS THE MOON.', face: 'alarmed' },
        { on: 'high_road', text: 'NO WIND HERE. MY FOOTPRINTS WILL OUTLIVE MY NAME.', face: 'tired' },
        { on: 'hopper_field', text: 'THE ROCKS HOP. SELLER DID NOT DISCLOSE.', face: 'suspicious' },
        { on: 'exit', text: 'ONE. TWO. THREE. THEY LEFT IT UP ON BLOCKS.', face: 'eureka' },
      ],
    },
    {
      mode: 'stamp', name: 'THE CASE FILE', music: 'desk', amb: 'basement',
      line: 'HALF IS REAL. I WROTE THE OTHER HALF.',
      facts: [6, 7, 8],
      stamp: {
        title: 'CASE FILE', yes: 'REAL', no: 'SHRED',
        docs: [
          { text: 'The ad came down. Investigators identified the seller anyway.', real: true, fact: 6 },
          { text: 'Dec 2, 2026: guilty plea, theft of government property.', real: true, fact: 7 },
          { text: 'Sentencing is set for Feb 25, 2027.', real: true, fact: 8 },
          { text: 'June 2025: listed on Facebook Marketplace for $2,000.', real: true },
          { text: 'A NASA employee saw the listing and reported it.', real: true },
          { text: 'He returned the treads. Prosecutors say other parts are missing.', real: true },
          { text: 'In tests, one wheel rolled about 25 miles over Moon-like rocks.', real: true },
          { text: 'VIPER is up there right now, driving on three wheels.', real: false, why: 'VIPER has not flown. It goes no earlier than late 2027.' },
          { text: 'Lab result: Moon dust in the treads.', real: false, why: 'It has never been to the Moon. Neither has VIPER.' },
          { text: 'The other three wheels are listed in Nevada.', real: false, why: 'One wheel, one listing. That is all that was reported.' },
          { text: 'NASA sold it to pay for the next rocket.', real: false, why: 'It was stolen. A former contractor pleaded guilty.' },
          { text: 'The NASA employee who found it was also bidding.', real: false, why: 'The employee reported it to Johnson Space Center.' },
          { text: 'There is a secret Moon car. This is its spare.', real: false, why: 'Nobody said car. VIPER is a rover, and not a secret.' },
          { text: 'It turns on its own at full moon.', real: false, why: 'It is a wheel.' },
        ],
        thoughts: [
          'I STAMP WHAT HAPPENED. I SHRED WHAT I ONLY FELT.',
          'I AM SHREDDING DOCUMENTS. I HAVE BECOME THEY.',
        ],
      },
    },
  ],

  boss: null,

  ending: [
    { who: 'HIM', text: 'ONE WHEEL. ONE AD. ONE GUILTY PLEA.', face: 'neutral' },
    { who: 'HIM', text: 'THERE IS NO THEY. THERE IS A GUY.', face: 'tired' },
    { who: 'HIM', text: '...SO WHO SENT THE GUY?', face: 'eureka' },
    { who: 'MOM', text: 'HONEY? A MAN IS HERE FOR MY COUCH.', face: 'mom_firm' },
    { who: 'HIM', text: 'TELL HIM NO LOWBALLS.', face: 'smug' },
  ],

  reality: {
    real: [
      'A former NASA contractor pleaded guilty on Dec 2 to stealing the wheel.',
      'It was listed on Facebook Marketplace for $2,000 in June 2025.',
      'The government values it at more than $40,000.',
      'A NASA employee spotted the ad and reported it.',
    ],
    fake: [
      'A rover on three wheels. VIPER has not flown yet.',
      'The hopping rocks, the geysers, the ice for the drinks.',
      'That anybody sent him.',
    ],
    open: 'Where the other missing parts are. He returned the treads. Prosecutors say more is gone.',
  },

  notes: {
    text: "As of December 5, 2026: a former NASA contractor pleaded guilty on December 2 to theft of government property. The wheel, made for NASA's VIPER moon rover and valued at more than $40,000, was listed on Facebook Marketplace for $2,000 in June 2025. A NASA employee reported it, and investigators traced the seller after the ad was deleted. He returned the treads; prosecutors say other parts are missing. Sentencing is set for February 25, 2027. He is not named here. The three-wheeled rovers and hopping rocks are invented.",
  },

  ranks: [
    { max: 20, name: 'WINDOW SHOPPER' },
    { max: 45, name: 'LOWBALLER' },
    { max: 70, name: 'SERIOUS BUYER' },
    { max: 90, name: 'CASH IN HAND' },
    { max: 101, name: 'PICKED UP TODAY' },
  ],
};
PACKS.push(EP003);
