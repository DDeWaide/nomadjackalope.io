// ---------------------------------------------------------------------------
// Chunks for GATE 13 (episode 9, rule 'crowd'). Himself is right behind him, so
// nothing in here may ever make him wait: every hurdle is one tile high, every gap
// can be jumped at a run, and whoever misses a ledge runs on below it.
//   r rope barrier   s row of seats   g suitcases   j floor of the jet bridge   n back of the plane
//   } { baggage belt running right, left. In the ground row it is a moving walkway
// All of these but the raised belts are solid blocks that nobody else draws (T_BOX without
// a box): the rule paints them. What they are stands in lv.gate as [kind, from, to, row].
// ---------------------------------------------------------------------------
function gateMark(kind, belt) {
  return (lv, px, py, gx, y) => {
    const i = y * lv.w + gx, G = lv.gate || (lv.gate = []), q = G[G.length - 1], on = G.find((o) => o[0] === kind && o[3] === y && o[2] === gx);
    lv.tiles[i] = y === 8 ? T_SOLID : (y < 7 ? T_ONEWAY : T_BOX);
    if (on) on[2] = gx + 1; else G.push([kind, gx, gx + 1, y]);
    if (belt) (lv.belt || (lv.belt = {}))[i] = belt;
  };
}
CHUNK_MARKS.r = gateMark('rope'); CHUNK_MARKS.s = gateMark('seat'); CHUNK_MARKS.g = gateMark('bags');
CHUNK_MARKS.j = gateMark('bridge'); CHUNK_MARKS.n = gateMark('plane');
CHUNK_MARKS['}'] = gateMark('belt', 1); CHUNK_MARKS['{'] = gateMark('belt', -1);

Object.assign(CHUNKS, {
  // The maze of ropes in front of an empty desk. Three hops, each a good second apart.
  queue: [
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '............o.............',
    '.....o.....o.o.....o......',
    '..........................',
    '.....r......r......r......',
    '##########################',
    '##########################',
  ],
  // Along the backs of the seats. Whoever steps down between two rows just hops up again.
  seats: [
    '..........................',
    '..........................',
    '..........................',
    '..........................',
    '........o......o..........',
    '.....oo...........ooo.....',
    '...........a..............',
    '....ssss..ssss...sssss....',
    '##########################',
    '##########################',
  ],
  // Belts that run, and one that runs the other way. The high one keeps him out of the guard's reach.
  carousel: [
    '..............................',
    '..............................',
    '..............................',
    '...........ooo................',
    '..............................',
    '..........}}}}}}..........o...',
    '....oo........................',
    '...}}}}}}......c....{{{{{.....',
    '##############################',
    '##############################',
  ],
  // Out of the jet bridge, over the gap, along the back of the plane, over the next gap.
  gate_gap: [
    '....................................',
    '....................................',
    '....................................',
    '........o...............o...........',
    '.................b..................',
    '..............oo...oo...............',
    '....................................',
    '...jjjj...nnnnnnnnnnnnnn............',
    '#######....................#########',
    '#######....................#########',
  ],
  // A moving walkway, two suitcases somebody left behind, and nothing between him and himself.
  last_call: [
    '......................................',
    '......................................',
    '......................................',
    '.............d...............d........',
    '........o...........o.................',
    '.......o.o.........o.o.........ooo....',
    '......................................',
    '........g...........g.................',
    '##}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}}###',
    '######################################',
  ],
});
