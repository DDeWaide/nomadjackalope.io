// ---------------------------------------------------------------------------
// EPISODE 006: THE ESCAPE HATCH (news of Dec 2026, with the record since 2017).
// Real: what AI builders and tech billionaires have said, filed or reportedly
// bought for the end of the world. Every fact keeps the hedge of its source; no
// AI leader has confirmed owning a doomsday bunker, and the game says so.
// Invented: the island (he draws it himself), its owner, the lift, all twelve
// floors, the doorman with the eye and the room behind the last door. It
// resembles nobody's home, and no real person appears outside headlines, facts
// and notes.
// ---------------------------------------------------------------------------
const EP006 = {
  number: 6,
  iso: '2026-12-24',
  date: 'DEC 24, 2026',
  title: 'THE ESCAPE HATCH',
  board: 'AI workers reportedly prep for doomsday',
  link: { name: 'SBS News', url: 'https://news.sbs.co.kr/english/article.do?news_id=N1008893774' },
  sources: [
    { name: 'Fortune (Dec 23)', url: 'https://fortune.com/2026/12/23/sam-altman-napa-valley-ranch-bunker-openai/' },
    { name: 'Fortune (Dec 4)', url: 'https://fortune.com/2026/12/04/billionaire-bunkers-peter-thiel-argentina-doomsday/' },
    { name: 'Business Insider', url: 'https://www.aol.com/articles/wealthy-tech-leaders-prepped-possible-105501765.html' },
    { name: 'SBS News', url: 'https://news.sbs.co.kr/english/article.do?news_id=N1008893774' },
    { name: 'Asia Business Daily', url: 'https://view.asiae.co.kr/en/article/science/2026121609431320164' },
    { name: 'The Decoder', url: 'https://the-decoder.com/some-anthropic-veterans-are-reportedly-buying-remote-land-in-case-ai-goes-awry/' },
    { name: 'New York Times (via NZ Herald)', url: 'https://nzherald.co.nz/business/a-boom-time-for-the-bunker-business-and-doomsday-capitalists/K3J4KGH6OSZ2JPE2VHH6RH2DNM' },
    { name: 'Fortune (2024)', url: 'https://fortune.com/2024/12/27/mark-zuckerberg-hawaii-underground-doomsday-bunker/' },
    { name: 'Douglas Rushkoff', url: 'https://archive.rushkoff.com/articles/1094-survival-of-the-richest.html' },
    { name: 'Fortune (2025)', url: 'https://fortune.com/2025/05/20/chatgpt-openai-ilya-sutskever-chief-scientist-planneddoomsday-bunker-agi/' },
    { name: 'Hawaii News Now', url: 'https://www.hawaiinewsnow.com/2024/12/26/facebook-ceo-addresses-hawaii-doomsday-bunker-rumors-rare-interview/' },
    { name: 'IBTimes UK', url: 'https://www.ibtimes.co.uk/openai-rejects-ai-catastrophe-claims-altman-napa-property-1840803' },      // cold open
    { name: 'IBTimes', url: 'https://www.ibtimes.com/mark-zuckerberg-denies-claims-that-he-has-massive-doomsday-bunker-under-his-hawaii-home-its-3757101' },      // cold open
  ],

  facts: [
    { text: "In 2017 Reid Hoffman guessed that over half of Silicon Valley's billionaires had \"apocalypse insurance.\"", src: [1, 2] },
    { text: 'A former OpenAI researcher paid about $150,000 for an abandoned mine to fortify, The Information reported.', src: [3, 4] },
    { text: 'Some early Anthropic staff are considering buying remote land in case AI goes wrong, the WSJ reported.', src: [5] },
    { text: 'A Kansas missile silo is now 15 stories of condos with a pool, a cinema and screens for windows.', src: [6] },
    { text: 'A CEO asked Douglas Rushkoff how to keep authority over his guards after a collapse, he wrote in 2018.', src: [8] },
    { text: 'Five wealthy investors weighed using robots as guards after a collapse, Douglas Rushkoff wrote in 2018.', src: [8] },
    { text: "In 2023 OpenAI's then chief scientist said they would build a bunker before releasing AGI, a book says.", src: [9] },
    { text: 'Sam Altman says he has reinforced concrete basements, but nothing he would call a bunker.', src: [0, 2] },
    { text: 'Asked about a Hawaii bunker, Mark Zuckerberg said it was "just like a little shelter" and "like a basement."', src: [7, 1] },
  ],

  cold: [
    { head: 'AI developers reportedly stock shelters with food and weapons', ring: 'AI developers', note: 'THEY KNOW WHAT THEY MADE.' },
    { head: 'OpenAI calls AI-doomsday talk about its CEO "speculation"', ring: '"speculation"', note: 'THAT IS MY JOB.' },
    { head: 'Book: OpenAI science chief wanted a shelter ready before AGI', ring: 'before AGI', note: 'SHELTER FIRST. THEN MACHINE.' },
    { head: 'Zuckerberg denies Hawaii doomsday bunker: "like a basement"', ring: 'like a basement', note: 'MINE IS 612 SQUARE FEET.' },
  ],
  snap: 'NOBODY SAYS BUNKER.',

  crawl: [
    'It is a period of wonderful machines. The people who build them say the future is bright.',
    'Some of those people are, reportedly, buying food, guns and an old mine.',
    'One man in a bathrobe has drawn an island that does not exist. Then he drew what is under it....',
  ],

  select: 'WHO IS ON THE LIST?',
  heroes: [
    { id: 'researcher', name: 'THE RESEARCHER', tag: 'BROUGHT A TAPE MEASURE. 25 FEET.', perk: 'FAST THROW', hp: 4, speed: 1.0, tossCd: 0.18 },
    { id: 'digger', name: 'THE DIGGER', tag: 'DIGS AT NIGHT. THE LAWN KNOWS.', perk: 'FAST FEET', hp: 3, speed: 1.12, tossCd: 0.28 },
    { id: 'canner', name: 'THE CANNER', tag: 'TWO YEARS OF SOUP. ALL TOMATO.', perk: 'MORE FOIL', hp: 6, speed: 0.93, tossCd: 0.3 },
  ],

  stages: [
    {
      mode: 'platform', name: 'THE ISLAND', theme: 'compound', vent: 'laser', exitArt: 'hatch', music: 'compound', amb: 'jungle',
      line: 'I DREW THIS ISLAND MYSELF. IT CHECKS OUT.',
      facts: [0, 1, 2],
      chunks: ['start', 'flat_a', 'wall_hop', 'gap1', 'checkpoint', 'suit_hall', 'pipe_run', 'vent_row', 'steps', 'checkpoint',
        'crane_lift', 'yarn_room', 'drone_alley', 'tower', 'exit'],
      slots: { a: 'robodog', b: 'orb', c: 'guard', d: 'drone', h: 'can' },
      thoughts: [
        { on: 'start', text: 'NOBODY POURS THIS MUCH CONCRETE FOR THE VIEW.', face: 'suspicious' },
        { on: 'flat_a', text: 'THE DOG SCANNED MY FACE. IT TRIED TO WAG.', face: 'alarmed' },
        { on: 'wall_hop', text: 'A WALL. ON AN ISLAND. THE OCEAN WAS NOT ENOUGH.', face: 'suspicious' },
        { on: 'suit_hall', text: 'HE GUARDS THE HOLE. ASK HIM IF HE GETS A BED.', face: 'neutral' },
        { on: 'vent_row', text: 'THEY BUILT A MACHINE. THEN A FENCE TO KEEP IT OUT.', face: 'tired' },
        { on: 'crane_lift', text: 'FORTY-ONE TRUCKS OF DIRT. ONE HOUSE. DO THE SUBTRACTION.', face: 'eureka' },
        { on: 'tower', text: 'COCOA. SO MOM IS ON THE LIST.', face: 'alarmed' },
        { on: 'exit', text: 'A HATCH IN THE LAWN. SOMEBODY MOWS AROUND IT.', face: 'eureka' },
      ],
    },
    {
      mode: 'descent', name: 'GOING DOWN', theme: 'shaft', music: 'descent', amb: 'shaft',
      line: 'TWELVE FLOORS. THE HOUSE HAS TWO.',
      facts: [3, 4, 5],
      descent: {
        floors: [
          { room: 'lobby', sign: 'RECEPTION', line: 'MARBLE. MINTS. MY NAME IN THE GUEST BOOK.' },
          { room: 'cinema', sign: 'CINEMA', line: 'TEN SEATS. WHO ARE THE OTHER NINE FOR?' },
          { room: 'dogpark', sign: 'DOG PARK', line: 'A PARK. A HYDRANT. NO DOG.' },
          { room: 'bowling', sign: 'BOWLING', line: 'THE WORLD ENDS. THEY KEEP SCORE.' },
          { room: 'pool', sign: 'SUMMER', line: 'THE SKY HAS DEAD PIXELS.' },
          { room: 'garden', sign: 'GARDEN', line: 'LETTUCE THAT NEVER SAW THE SUN. SAME.' },
          { room: 'armoury', sign: 'ARMORY', line: 'GOLF CLUBS. THE PLAN IS GOLF CLUBS.' },
          { room: 'cellar', sign: 'SEEDS AND WINE', line: 'SEEDS FOR LATER. ONE GLASS ALREADY POURED.' },
          { room: 'pantry', sign: 'PANTRY', line: 'TOMATO SOUP, WALL TO WALL. MY BRAND.' },
          { room: 'medbay', sign: 'WELLNESS', line: 'IT ASKED FOR MY DATE OF BIRTH. NO.' },
          { room: 'staff', sign: 'STAFF ONLY', line: 'THE BOLTS ARE ON OUR SIDE.' },
          { room: 'servers', sign: 'THE MANAGEMENT', line: 'THEY HID FROM IT. THEN GAVE IT THE KEYS.' },
        ],
        thoughts: [
          { on: 'lobby', text: '612 SQUARE FEET. MY WHOLE BASEMENT. THIS IS THE LOBBY.', face: 'suspicious' },
          { on: 'pool', text: '6,208 SQUARE FEET SO FAR. NOT ONE WET FOOTPRINT.', face: 'suspicious' },
          { on: 'pantry', text: 'ONE TIN IS MISSING. I HAD SOUP ON TUESDAY.', face: 'alarmed' },
          { on: 'staff', text: 'MONEY RUNS THIS PLACE UNTIL DAY FOUR. THEN THE GUARDS DO.', face: 'neutral' },
          { on: 'servers', text: 'THE LIGHTS WENT OUT. SOMETHING SAID SORRY.', face: 'alarmed' },
        ],
      },
    },
  ],

  boss: {
    name: 'THE LAST DOOR',
    line: 'ONE EYE. VERY POLITE. IT CALLED ME SIR.',
    theme: 'vault', music: 'boss', hp: 9, look: 'door', bar: 'THE DOORMAN', summon: 'orb', reveal: 'basement',
    facts: [6, 7, 8],
    taunts: ['PLEASE HOLD SIR', 'NOT ON LIST', 'SO VERY SORRY', 'YOUR CALL MATTERS'],
    // what the plate on the door says while it does something (16 characters stand still on it, longer ones run)
    says: { hello: 'GOOD EVENING, SIR.', stomp: 'MIND YOUR HEAD.', summon: 'MEET THE TEAM.', scan: 'SHOES OFF, SIR.', sorry: 'TERRIBLY SORRY.',
      phase: ['YOU ARE VALUED.', 'YOU WERE VALUED.'], update: 'UPDATE 1 OF 612.', dead: 'GOODBYE, SIR.' },
    thought: 'IT STARES WHEN IT APOLOGIZES. THAT IS WHEN I THROW.',
  },

  ending: [
    { who: 'DOOR', text: 'WELCOME HOME, SIR.' },
    { who: 'HIM', text: '612 SQUARE FEET. I KNOW THAT NUMBER.', face: 'suspicious' },
    { who: 'HIM', text: 'MY CANS. MY FOIL. MY LAMP.', face: 'alarmed' },
    { who: 'HIM', text: '...HOW LONG HAVE I BEEN IN MINE?', face: 'tired' },
    { who: 'MOM', text: 'COME UP, HONEY. IT IS A BASEMENT. A LITTLE ONE.', face: 'mom' },
    { who: 'HIM', text: 'THAT IS WHAT THEY ALL SAY.', face: 'suspicious' },
  ],

  reality: {
    real: [
      'Mark Zuckerberg says his Hawaii shelter is "like a basement."',
      'Sam Altman says he has basements, nothing he would call a bunker.',
      'An Anthropic employee reportedly stocked a basement for over $1,000.',
      'A Kansas missile silo is now condos with a pool and a cinema.',
    ],
    fake: [
      'The island, the hatch and the owner. He drew them himself.',
      'The lift, the twelve floors, the door with manners.',
      'The room behind the last door. That one is his.',
    ],
    open: 'Whether any AI leader has a doomsday bunker. Altman and Zuckerberg say they do not.',
  },

  notes: {
    text: 'As of December 24, 2026, no AI leader we checked has confirmed a doomsday bunker. Sam Altman says he has reinforced basements, not a bunker, and OpenAI calls the doomsday talk "speculation." Mark Zuckerberg says his shelter is "like a basement." Reports of stocked shelters, a mine and remote land rest on unnamed people. We found no credible bunker report about the heads of Anthropic, Google, Microsoft or Nvidia, or about Elon Musk. The island, its owner, the hatch, the lift and the door are invented. They are nobody\'s home.',
  },

  ranks: [
    { max: 20, name: 'ABOVE GROUND' },
    { max: 45, name: 'COAT CHECK' },
    { max: 70, name: 'BELOW THE POOL' },
    { max: 90, name: 'STAFF ONLY' },
    { max: 101, name: 'ON THE LIST' },
  ],
};
PACKS.push(EP006);
