// ---------------------------------------------------------------------------
// Song data: 16 steps per bar. A note name starts a note, "." holds it,
// "-" is a rest. Drums: k kick, s snare, h hat.
// ---------------------------------------------------------------------------
function bars() { return Array.prototype.slice.call(arguments).join(' | '); }
function rep(s, n) { return new Array(n).fill(s).join(' | '); }
function oct8(a, b) { return [a, '.', b, '.', a, '.', b, '.', a, '.', b, '.', a, '.', b, '.'].join(' '); }
function arp8(n) { const o = []; for (let i = 0; i < 8; i++) o.push(n[i % n.length], '.'); return o.join(' '); }
function q4(a, b) { return [a, '.', '.', '.', b, '.', '.', '.', a, '.', '.', '.', b, '.', '.', '.'].join(' '); }
function drive(a, b) { return [a, '.', a, '.', b, '.', a, '.', a, '.', a, '.', b, '.', a, '.'].join(' '); }
function gallop(a, b) { return [a, a, '.', a, a, '.', a, '.', a, a, '.', a, a, '.', b, '.'].join(' '); }
function whole(a) { return [a].concat(new Array(15).fill('.')).join(' '); }

const SONGS = {
  title: { bpm: 150, loop: false, tracks: {
    lead: bars(
      'A4 . C5 . E5 . A5 . G5 . E5 . C5 . E5 .',
      'F5 . . . E5 . D5 . E5 . . . . . - .',
      'A4 . C5 . E5 . A5 . B5 . C6 . B5 . G5 .',
      'A5 . . . . . . . E5 . A5 . . . . .'),
    arp: bars(
      arp8(['A3', 'C4', 'E4', 'C4']),
      'D4 . F4 . A4 . F4 . E4 . G#4 . B4 . G#4 .',
      'A3 . C4 . E4 . C4 . F4 . A4 . G4 . B4 .',
      'A3 . C4 . E4 . A4 . . . . . . . . .'),
    bass: bars(
      'A2 . . . A2 . . . F2 . . . F2 . . .',
      'D2 . . . D2 . . . E2 . . . E2 . . .',
      'A2 . . . A2 . . . F2 . . . G2 . . .',
      'A2 . . . . . . . A2 . A2 . . . . .'),
    drums: bars(rep('k . h . s . h . k . h . s . h .', 3), 'k . . . s . s . k . k . . . . .'),
  } },

  coldopen: { bpm: 84, tracks: {
    lead: bars(
      'A4 . . . - . E5 . . . - . D#5 . . .',
      '- . . . . . . . C5 . . . B4 . . .',
      'A4 . . . - . F5 . . . - . E5 . . .',
      '- . . . . . . . G#4 . . . . . . .'),
    bass: bars(whole('A2'), whole('A2'), whole('F2'), whole('E2')),
    drums: rep('k . . k . . . . . . . . . . . .', 4),
  } },

  crawl: { bpm: 112, tracks: {
    lead: bars(
      'D5 . . . . . . . A5 . . . . . G5 F5',
      'G5 . . . . . . . D5 . . . . . . .',
      'E5 . . . . . . . G5 . . . . . F5 E5',
      'F5 . . . . . D5 . D5 . . . . . . .',
      'G5 . . . . . . . Bb5 . . . . . A5 G5',
      'A5 . . . . . . . E5 . . . C#5 . E5 .',
      'D5 . . . F5 . . . A5 . . . D6 . . .',
      'D6 . . . . . . . . . . . - . . .'),
    arp: bars(
      arp8(['D4', 'F4', 'A4', 'F4']), arp8(['Bb3', 'D4', 'F4', 'D4']),
      arp8(['C4', 'E4', 'G4', 'E4']), arp8(['D4', 'F4', 'A4', 'F4']),
      arp8(['G3', 'Bb3', 'D4', 'Bb3']), arp8(['A3', 'C#4', 'E4', 'C#4']),
      arp8(['D4', 'F4', 'A4', 'F4']), 'D4 . . . . . . . D4 . D4 . D4 . . .'),
    bass: bars(
      q4('D2', 'A2'), q4('Bb1', 'F2'), q4('C2', 'G2'), q4('D2', 'A2'),
      q4('G1', 'D2'), q4('A1', 'E2'), q4('D2', 'A2'), 'D2 . . . . . . . D2 . D2 . D2 . . .'),
    drums: rep('k . . s . s k . k . . s . s s s', 8),
  } },

  street: { bpm: 138, tracks: {
    lead: bars(
      'A4 . C5 . E5 . C5 . A4 . C5 . E5 . A5 .',
      'G5 . E5 . C5 . E5 . G5 . . . E5 . . .',
      'F5 . A5 . C6 . A5 . F5 . A5 . C6 . A5 .',
      'B5 . G5 . D5 . G5 . B5 . . . D6 . . .',
      'C6 . . B5 A5 . . . E5 . . . A5 . . .',
      'G5 . . F5 E5 . . . C5 . . . E5 . . .',
      'F5 . . E5 D5 . . . F5 . A5 . D6 . . .',
      'E6 . . . B5 . G#5 . E5 . G#5 . B5 . E5 .'),
    bass: bars(
      oct8('A2', 'A3'), oct8('A2', 'A3'), oct8('F2', 'F3'), oct8('G2', 'G3'),
      oct8('A2', 'A3'), oct8('A2', 'A3'), oct8('D2', 'D3'), oct8('E2', 'E3')),
    drums: rep('k . h . s . h . k . h k s . h .', 8),
  } },

  lab: { bpm: 126, tracks: {
    lead: bars(
      'E5 . - . G5 . - . B5 . - . G5 . F#5 .',
      'E5 . - . - . - . D#5 . E5 . - . - .',
      'C5 . - . E5 . - . G5 . - . E5 . D5 .',
      'B4 . - . D#5 . - . F#5 . . . . . - .',
      'E5 . - . G5 . - . B5 . - . E6 . D6 .',
      'B5 . - . G5 . - . D5 . G5 . B5 . . .',
      'A5 . - . C6 . - . E6 . - . C6 . A5 .',
      'B5 . - . F#5 . - . D#5 . F#5 . B5 . . .'),
    bass: bars(
      'E2 . . . E2 . . . G2 . . . F#2 . . .',
      'E2 . . . E2 . . . D#2 . . . E2 . . .',
      'C2 . . . C2 . . . E2 . . . D2 . . .',
      'B1 . . . B1 . . . D#2 . . . F#2 . . .',
      'E2 . . . E2 . . . G2 . . . F#2 . . .',
      'G2 . . . G2 . . . B2 . . . D3 . . .',
      'A2 . . . A2 . . . C3 . . . E3 . . .',
      'B2 . . . B2 . . . A2 . . . F#2 . . .'),
    drums: rep('k . . h . . s . k . h . . . s h', 8),
  } },

  feed: { bpm: 152, tracks: {
    lead: bars(
      'D5 F5 A5 D6 A5 F5 D5 F5 A5 D6 A5 F5 D5 . A4 .',
      'D5 . . . F5 . E5 . D5 . . . A4 . . .',
      'Bb4 D5 F5 Bb5 F5 D5 Bb4 D5 F5 Bb5 F5 D5 Bb4 . F4 .',
      'C5 . . . E5 . G5 . C6 . . . G5 . E5 .',
      'D5 F5 A5 D6 A5 F5 D5 F5 A5 D6 A5 F5 D6 . F6 .',
      'C6 . A5 . F5 . A5 . C6 . . . A5 . . .',
      'Bb5 . G5 . D5 . G5 . Bb5 . D6 . Bb5 . G5 .',
      'A5 . E5 . C#5 . E5 . A5 . C#6 . E6 . . .'),
    bass: bars(
      drive('D2', 'D3'), drive('D2', 'D3'), drive('Bb1', 'Bb2'), drive('C2', 'C3'),
      drive('D2', 'D3'), drive('F2', 'F3'), drive('G2', 'G3'), drive('A2', 'A3')),
    drums: rep('k . h h s . h . k k h . s . h h', 8),
  } },

  boss: { bpm: 160, tracks: {
    lead: bars(
      'E5 . E5 . G5 . E5 . B5 . A5 . G5 . E5 .',
      'F5 . F5 . A5 . F5 . C6 . B5 . A5 . F5 .',
      'E5 . E5 . G5 . E5 . B5 . D6 . E6 . . .',
      'D6 . B5 . G5 . B5 . D6 . . . B5 . G5 .'),
    bass: bars(gallop('E2', 'E3'), gallop('F2', 'F3'), gallop('E2', 'E3'), gallop('G2', 'G3')),
    drums: rep('k . k h s . k h k . k h s . s s', 4),
  } },

  farm: { bpm: 132, tracks: {
    lead: bars(
      'G5 . B5 . D6 . B5 . G5 . . . D5 . . .',
      'E5 . G5 . C6 . G5 . E5 . . . C5 . . .',
      'D5 . F#5 . A5 . F#5 . D5 . E5 . F#5 . A5 .',
      'G5 . . . D5 . B4 . G4 . . . - . . .',
      'B5 . . A5 G5 . . . D5 . E5 . G5 . . .',
      'C6 . . B5 A5 . . . E5 . G5 . C6 . . .',
      'B5 . . A5 G5 . . . A5 . . . D5 . F#5 .',
      'G5 . D5 . B4 . D5 . G5 . . . . . - .'),
    arp: bars(
      arp8(['G3', 'B3', 'D4', 'B3']), arp8(['C4', 'E4', 'G4', 'E4']),
      arp8(['D4', 'F#4', 'A4', 'F#4']), arp8(['G3', 'B3', 'D4', 'B3']),
      arp8(['G3', 'B3', 'D4', 'B3']), arp8(['C4', 'E4', 'G4', 'E4']),
      arp8(['D4', 'F#4', 'A4', 'F#4']), arp8(['G3', 'B3', 'D4', 'G4'])),
    bass: bars(
      q4('G2', 'D2'), q4('C3', 'G2'), q4('D3', 'A2'), q4('G2', 'D2'),
      q4('G2', 'D2'), q4('C3', 'G2'), q4('D3', 'A2'), q4('G2', 'D2')),
    drums: rep('k . h . s . h . k . h . s . h h', 8),
  } },

  plant: { bpm: 118, tracks: {
    lead: bars(
      'D5 . - . - . F5 . E5 . - . - . A4 .',
      'D5 . - . - . F5 . G5 . - . F5 . E5 .',
      'Bb4 . - . - . D5 . C5 . - . - . F4 .',
      'A4 . - . C#5 . - . E5 . . . . . - .',
      'D6 . - . C6 . - . A5 . - . F5 . - .',
      'G5 . - . F5 . - . E5 . - . C5 . - .',
      'F5 . - . E5 . - . D5 . - . Bb4 . - .',
      'A4 . - . C#5 . - . E5 . A5 . . . - .'),
    bass: bars(
      'D2 . D2 . D2 . D2 . D2 . D2 . C2 . C2 .',
      'D2 . D2 . D2 . D2 . D2 . D2 . E2 . F2 .',
      'Bb1 . Bb1 . Bb1 . Bb1 . C2 . C2 . C2 . C2 .',
      'A1 . A1 . A1 . A1 . A1 . A1 . C#2 . E2 .',
      'D2 . D2 . D2 . D2 . D2 . D2 . C2 . C2 .',
      'C2 . C2 . C2 . C2 . C2 . C2 . E2 . E2 .',
      'Bb1 . Bb1 . Bb1 . Bb1 . G1 . G1 . G1 . G1 .',
      'A1 . A1 . A1 . A1 . A1 . . . A2 . . .'),
    drums: rep('k . . . h . . . k . k . h . . s', 8),
  } },

  boss2: { bpm: 166, tracks: {
    lead: bars(
      'E5 . G5 . B5 . G5 . E6 . D6 . B5 . G5 .',
      'C6 . B5 . A5 . E5 . C5 . E5 . A5 . . .',
      'D6 . C6 . B5 . F#5 . D5 . F#5 . B5 . . .',
      'E6 . . . B5 . . . G5 . E5 . B4 . D#5 .'),
    bass: bars(gallop('E2', 'E3'), gallop('C2', 'C3'), gallop('D2', 'D3'), gallop('B1', 'B2')),
    drums: rep('k . k h s . k h k k . h s . s s', 4),
  } },

  ending: { bpm: 92, tracks: {
    lead: bars(
      'E5 . . . G5 . . . C6 . . . G5 . . .',
      'A5 . . . E5 . . . C5 . . . E5 . . .',
      'F5 . . . A5 . . . C6 . . . A5 . . .',
      'G5 . . . . . . . B5 . . . D6 . . .',
      'E6 . . . C6 . . . G5 . . . C6 . . .',
      'A5 . . . C6 . . . E6 . . . C6 . . .',
      'F5 . . . A5 . . . G5 . . . B5 . . .',
      'C6 . . . . . . . . . . . - . . .'),
    arp: bars(
      arp8(['C4', 'E4', 'G4', 'E4']), arp8(['A3', 'C4', 'E4', 'C4']),
      arp8(['F3', 'A3', 'C4', 'A3']), arp8(['G3', 'B3', 'D4', 'B3']),
      arp8(['C4', 'E4', 'G4', 'E4']), arp8(['A3', 'C4', 'E4', 'C4']),
      'F3 . A3 . C4 . A3 . G3 . B3 . D4 . B3 .', arp8(['C4', 'E4', 'G4', 'E4'])),
    bass: bars(whole('C3'), whole('A2'), whole('F2'), whole('G2'), whole('C3'), whole('A2'),
      'F2 . . . . . . . G2 . . . . . . .', whole('C3')),
    drums: rep('. . . . h . . . . . . . h . . .', 8),
  } },

  market: { bpm: 140, tracks: {
    lead: bars(
      'C5 . E5 . G5 . E5 . C5 . . . G4 . . .',
      'D5 . F5 . A5 . F5 . D5 . . . A4 . . .',
      'E5 . G5 . C6 . G5 . E5 . D5 . C5 . . .',
      'D5 . . . G4 . B4 . D5 . . . - . . .',
      'C5 . E5 . G5 . E5 . C5 . . . G4 . . .',
      'F5 . A5 . C6 . A5 . F5 . . . C5 . . .',
      'E5 . D5 . C5 . D5 . E5 . G5 . A5 . . .',
      'G5 . . . E5 . D5 . C5 . . . . . - .'),
    arp: bars(
      arp8(['C4', 'E4', 'G4', 'E4']), arp8(['D4', 'F4', 'A4', 'F4']), arp8(['C4', 'E4', 'G4', 'C5']), arp8(['G3', 'B3', 'D4', 'B3']),
      arp8(['C4', 'E4', 'G4', 'E4']), arp8(['F4', 'A4', 'C5', 'A4']), arp8(['C4', 'E4', 'G4', 'E4']), arp8(['G3', 'B3', 'D4', 'G4'])),
    bass: bars(
      drive('C3', 'G2'), drive('D3', 'A2'), drive('C3', 'G2'), drive('G2', 'D3'),
      drive('C3', 'G2'), drive('F2', 'C3'), drive('C3', 'G2'), drive('G2', 'D3')),
    drums: rep('k . h . s . h k k . h . s . h h', 8),
  } },

  moon: { bpm: 92, tracks: {
    lead: bars(
      'E5 . . . . . B4 . . . D5 . . . . .',
      'C5 . . . . . A4 . . . . . - . . .',
      'E5 . . . . . G5 . . . F#5 . . . . .',
      'E5 . . . . . . . - . . . . . . .',
      'A5 . . . . . G5 . . . E5 . . . . .',
      'F#5 . . . . . D5 . . . . . - . . .',
      'E5 . . . G5 . . . B5 . . . A5 . . .',
      'E5 . . . . . . . . . . . - . . .'),
    arp: bars(
      arp8(['A3', 'E4', 'B4', 'E4']), arp8(['F3', 'C4', 'A4', 'C4']), arp8(['C4', 'G4', 'D5', 'G4']), arp8(['E3', 'B3', 'E4', 'B3']),
      arp8(['A3', 'E4', 'B4', 'E4']), arp8(['D4', 'A4', 'F#5', 'A4']), arp8(['C4', 'G4', 'B4', 'G4']), arp8(['E3', 'B3', 'E4', 'G#4'])),
    bass: bars(whole('A2'), whole('F2'), whole('C3'), whole('E2'), whole('A2'), whole('D3'), whole('C3'), whole('E2')),
    drums: rep('k . . . . . h . . . . . s . . .', 8),
  } },

  deduce: { bpm: 104, tracks: {
    lead: bars(
      'D5 . . . F5 . . . E5 . . . A4 . . .',
      'D5 . . . F5 . . . G5 . F5 . E5 . . .',
      'D5 . . . F5 . . . E5 . . . C#5 . . .',
      'D5 . . . . . . . - . . . . . . .'),
    arp: bars(arp8(['D4', 'F4', 'A4', 'F4']), arp8(['A#3', 'D4', 'F4', 'D4']), arp8(['G3', 'A#3', 'D4', 'A#3']), arp8(['A3', 'C#4', 'E4', 'C#4'])),
    bass: bars(q4('D2', 'D2'), q4('A#1', 'A#1'), q4('G2', 'G2'), q4('A2', 'A2')),
    drums: rep('k . . k . . . . k . . k . . h .', 4),
  } },

  docket: { bpm: 144, tracks: {
    lead: bars(
      'G4 . - . G4 . - . Bb4 . A4 . G4 . D5 .',
      'C5 . - . Bb4 . - . A4 . - . F4 . - .',
      'G4 . - . G4 . - . Bb4 . C5 . D5 . G5 .',
      'F5 . - . D5 . - . A4 . . . . . - .',
      'G5 . - . F5 . - . D5 . - . Bb4 . - .',
      'C5 . - . D5 . - . Eb5 . - . D5 . C5 .',
      'Bb4 . - . A4 . - . G4 . - . F#4 . - .',
      'G4 . D5 . G5 . - . - . . . F#5 . - .'),
    arp: bars(
      arp8(['G3', 'Bb3', 'D4', 'Bb3']), arp8(['Eb3', 'G3', 'Bb3', 'G3']),
      arp8(['G3', 'Bb3', 'D4', 'Bb3']), arp8(['D3', 'F#3', 'A3', 'F#3']),
      arp8(['Eb3', 'G3', 'Bb3', 'G3']), arp8(['C3', 'Eb3', 'G3', 'Eb3']),
      arp8(['D3', 'F#3', 'A3', 'F#3']), arp8(['G3', 'Bb3', 'D4', 'Bb3'])),
    bass: bars(drive('G2', 'D3'), drive('Eb2', 'Bb2'), drive('G2', 'D3'), drive('D2', 'A2'),
      drive('Eb2', 'Bb2'), drive('C2', 'G2'), drive('D2', 'A2'), drive('G2', 'D3')),
    drums: bars(rep('k . h . s . h . k k h . s . h h', 7), 'k . h . s . s . k k s . s s s s'),
  } },

  board: { bpm: 100, tracks: {
    lead: bars(
      'C5 . . . Eb5 . . . G5 . . . F5 . Eb5 .',
      'D5 . . . . . . . - . . . G4 . . .',
      'Ab4 . . . C5 . . . Eb5 . . . D5 . C5 .',
      'B4 . . . . . . . - . . . G4 . . .',
      'C5 . . . Eb5 . . . G5 . . . Bb5 . Ab5 .',
      'G5 . . . F5 . . . Eb5 . . . D5 . . .',
      'Ab4 . . . C5 . . . F5 . . . Eb5 . D5 .',
      'C5 . . . . . . . - . . . . . . .'),
    arp: bars(
      arp8(['C4', 'Eb4', 'G4', 'Eb4']), arp8(['Bb3', 'D4', 'F4', 'D4']),
      arp8(['Ab3', 'C4', 'Eb4', 'C4']), arp8(['G3', 'B3', 'D4', 'B3']),
      arp8(['C4', 'Eb4', 'G4', 'Eb4']), arp8(['Bb3', 'D4', 'F4', 'D4']),
      arp8(['Ab3', 'C4', 'F4', 'C4']), arp8(['G3', 'B3', 'D4', 'F4'])),
    bass: bars(
      'C3 . . . Eb3 . . . G3 . . . Bb2 . . .', 'Bb2 . . . D3 . . . F3 . . . D3 . . .',
      'Ab2 . . . C3 . . . Eb3 . . . C3 . . .', 'G2 . . . B2 . . . D3 . . . G2 . . .',
      'C3 . . . Eb3 . . . G3 . . . Bb2 . . .', 'Bb2 . . . D3 . . . F3 . . . D3 . . .',
      'F2 . . . Ab2 . . . C3 . . . Ab2 . . .', 'G2 . . . B2 . . . D3 . . . B2 . . .'),
    drums: rep('k . . . h . . . k . k . h . h .', 8),
  } },

  // a closed city at night: slow, low, mostly empty
  closed: { bpm: 96, tracks: {
    lead: bars(
      'E5 . . . - . . . F5 . . . E5 . . .',
      'D5 . . . - . . . - . . . C5 . B4 .',
      'E5 . . . - . . . F5 . . . G5 . . .',
      'E5 . . . . . . . - . . . - . . .',
      'A5 . . . - . . . G5 . . . F5 . . .',
      'E5 . . . - . . . - . . . D5 . C5 .',
      'B4 . . . - . . . C5 . . . D5 . . .',
      'E5 . . . . . . . - . . . - . . .'),
    arp: bars(
      arp8(['A3', 'E4', 'A4', 'E4']), arp8(['A3', 'F4', 'A4', 'F4']), arp8(['A3', 'E4', 'A4', 'E4']), arp8(['G3', 'D4', 'G4', 'D4']),
      arp8(['F3', 'C4', 'F4', 'C4']), arp8(['A3', 'E4', 'A4', 'E4']), arp8(['E3', 'B3', 'E4', 'B3']), arp8(['E3', 'B3', 'G#4', 'B3'])),
    bass: bars(whole('A2'), whole('F2'), whole('A2'), whole('G2'), whole('F2'), whole('A2'), whole('E2'), whole('E2')),
    drums: rep('k . . . . . h . k . . . . . h .', 8),
  } },

  // listening for something: a drone and a few high pips
  signal: { bpm: 76, tracks: {
    lead: bars(
      'B5 . - . - . - . - . - . F#5 . - .',
      '- . - . B5 . - . - . - . - . - .',
      'C6 . - . - . - . - . - . G5 . - .',
      '- . - . B5 . - . A5 . - . - . - .'),
    bass: bars(whole('B1'), whole('B1'), whole('C2'), whole('B1')),
    drums: rep('k . . . . . . . . . . . h . . .', 4),
  } },

  // a server hall with the lights out: a pulsing bass, a cold arp, a lead that types
  breach: { bpm: 120, tracks: {
    lead: bars(
      'D5 - D5 - F5 . E5 . - . D5 . A4 . . .',
      '- . - . D5 - D5 - F5 . G5 . A5 . . .',
      'A#5 . A5 . G5 . F5 . E5 . . . D5 . . .',
      'E5 . F5 . E5 . C5 . D5 . . . - . . .',
      'D5 - D5 - F5 . E5 . - . D5 . A4 . . .',
      '- . - . D5 - D5 - F5 . G5 . A5 . . .',
      'C6 . A#5 . A5 . G5 . F5 . E5 . F5 . G5 .',
      'A5 . . . . . . . - . . . - . . .'),
    arp: bars(
      arp8(['D4', 'A4', 'F4', 'A4']), arp8(['D4', 'A4', 'F4', 'A4']), arp8(['A#3', 'F4', 'D4', 'F4']), arp8(['C4', 'G4', 'E4', 'G4']),
      arp8(['D4', 'A4', 'F4', 'A4']), arp8(['D4', 'A4', 'F4', 'A4']), arp8(['A#3', 'F4', 'D4', 'F4']), arp8(['A3', 'E4', 'C#4', 'E4'])),
    bass: bars(drive('D2', 'D3'), drive('D2', 'D3'), drive('A#1', 'A#2'), drive('C2', 'C3'),
      drive('D2', 'D3'), drive('D2', 'D3'), drive('A#1', 'A#2'), drive('A1', 'A2')),
    drums: rep('k . h . s . h . k . k h s . h .', 8),
  } },

  clear: { bpm: 160, loop: false, tracks: {
    lead: 'C5 E5 G5 C6 . . G5 . C6 . . . . . . .',
    bass: 'C3 . . . G2 . . . C3 . . . . . . .',
    drums: 'k . . . s . . . k . k . . . . .',
  } },
};

