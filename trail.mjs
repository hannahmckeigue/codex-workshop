export const width = 1280;
export const height = 810;
// Most areas use the full world size; an area can set its own `size`.
export const areaSize = area => area.size ?? {w: width, h: height};
export const avatars = [
  {name: 'Rowan', coat: '#46776f', hat: '#98cfbb', skin: '#b97459', shape: 'hood'},
  {name: 'Jun', coat: '#a64764', hat: '#f49a9b', skin: '#efd0a3', shape: 'pom'},
  {name: 'Mika', coat: '#506ea4', hat: '#acbcf1', skin: '#a56648', shape: 'flaps'},
  {name: 'Noor', coat: '#b37642', hat: '#ffd29b', skin: '#784330', shape: 'scarf'},
];

// distract: how good each companion is at leading the imp away (see imp.mjs).
// special: the move used with E during a snowball fight.
export const companions = [
  {name: 'Owl', detail: 'Spots clues', special: 'Dazzle',
    specialText: 'The owl swoops past the imp’s eyes. It spins in a daze!',
    distractText: 'The owl swoops round and round the imp until it’s too dizzy to stand. It totters off into the trees.'},
  {name: 'Dog', detail: 'Digs through snow', special: 'Guard',
    specialText: 'The dog plants its paws in front of you, ready to block the next blast.',
    distractText: 'The dog races happy circles round the imp, yapping. The dizzy imp stumbles off into the snow.'},
  {name: 'Black cat', detail: 'Slips into tight spaces', special: 'Hiss',
    specialText: 'The cat arches and hisses. The imp flinches, and your next snowball will count double!',
    distractText: 'The cat weaves round the imp, puffed up to twice its size. The imp squeaks and bolts into the firs.'},
];

const item = (id, name, x, y, kind, text) => ({id, name, x, y, kind, text});
const sign = (id, name, x, y, text) => item(id, name, x, y, 'sign', text);
const exit = (name, x = 1180, y = 170) => item('exit', name, x, y, 'exit');
const treat = (treatType, name, x, y) => ({...item('treat', name, x, y, 'treat'), treat: treatType});
const spawn = {x: 80, y: 690};

// A point `t` (0–1) of the way along a polyline, pushed `offset` pixels to its left.
export function along(route, t, offset = 0) {
  const lengths = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i][0], y - route[i][1]));
  let left = t * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const [ax, ay] = route[i];
      const [bx, by] = route[i + 1];
      const f = Math.min(1, left / lengths[i]);
      const nx = -(by - ay) / lengths[i];
      const ny = (bx - ax) / lengths[i];
      return [Math.round(ax + (bx - ax) * f + nx * offset), Math.round(ay + (by - ay) * f + ny * offset)];
    }
    left -= lengths[i];
  }
  return route[route.length - 1];
}

const groveRoute = [[80,690],[300,600],[520,630],[700,520],[740,380],[620,280],[820,200],[1000,180],[1180,170]];
// The six puzzle lanterns stand along the grove road, in this order along the way.
export const lanternSymbols = ['moon', 'star', 'heart', 'leaf', 'bell', 'snowflake'];
export const lanternOrder = ['star', 'leaf', 'snowflake', 'bell', 'moon', 'heart'];
const groveLanterns = lanternSymbols.map((symbol, i) => {
  const [x, y] = along(groveRoute, (i + 1) / 7.4, -34);
  return {...item('lamp-' + symbol, 'Lantern with a ' + symbol, x, y, 'lamp'), symbol};
});

// The Sled constellation for Moonstone Pass, on a 160×100 slab.
export const constellation = {
  stars: {A: [22, 72], B: [56, 76], C: [96, 76], D: [136, 58], E: [60, 34], F: [98, 30], G: [140, 22]},
  lines: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['B', 'E'], ['C', 'F'], ['F', 'G']],
};

// Moonstone light grid. Connection bits: N=1, E=2, S=4, W=8. `solution` has one lit path
// from the left of the top row to the right of the third row; `start` is how much each
// stone is turned (clockwise quarter turns) away from the solution.
export const moonGrid = {
  size: 4,
  solution: [
    12, 6, 12, 7,
    3, 9, 5, 12,
    10, 14, 3, 10,
    6, 10, 11, 9,
  ],
  start: [
    1, 2, 3, 1,
    2, 1, 1, 3,
    1, 3, 2, 1,
    3, 1, 2, 2,
  ],
  entry: {row: 0, side: 8},
  exit: {row: 2, side: 2},
};

export const areas = [
  {
    name: 'Snowbelt Woods', spawn, style: 'woods',
    palette: ['#637e9a', '#7796b0', '#9ab1c5', '#253f55', '#365467'],
    objective: 'Gather wood and rope to mend the footbridge',
    hints: [
      'The bridge crew left six bundles of wood and a coil of rope. The trail marker has a clue.',
      'Look by the south trail, the old lean-to, the fallen trunk, under the old fir in the west, and in the hollow by the trail. The rope is inside the lean-to.',
      'The last bundle is buried in the snowbank near the river: hold E to dig it out, or let the dog do it. At the bridge, drop each plank when it is right above the glowing gap.',
    ],
    route: [[80,690],[300,690],[460,620],[540,500],[620,430],[820,420],[900,300],[1000,170],[1180,170]],
    river: {x: 1055, bridgeY: 170},
    crossing: 1005,
    shelter: {x: 205, y: 205, scale: 1.05},
    props: [
      item('south', 'Bundle by the trail', 330, 735, 'wood'),
      item('lean', 'Bundle by the lean-to', 262, 238, 'wood'),
      item('trunk', 'Bundle by the fallen trunk', 720, 280, 'wood'),
      item('pine', 'Bundle under the old fir', 140, 470, 'wood'),
      item('hollow', 'Bundle in the hollow', 640, 660, 'wood'),
      item('drift', 'Snowbank', 900, 560, 'drift'),
      item('rope', 'Coil of rope', 165, 250, 'rope'),
      sign('bridge-note','Trail marker', 520, 560, 'The bridge crew left six bundles of wood and their rope behind. Look where the trees thin out, near the old shelter, and wherever the snow has piled up.'),
      item('bridge','Broken footbridge', 1000, 170, 'bridge'),
      exit('Cross into Lantern Grove'),
    ],
  },
  {
    name: 'Lantern Grove', spawn, style: 'grove',
    palette: ['#7f819d', '#9998b4', '#bbb7cf', '#343950', '#4b4f6c'],
    objective: 'Light the lanterns in the right order',
    hints: [
      'Three carved signs around the grove each explain part of the lantern order.',
      'The star is first and the heart is last. The snowflake comes right before the bell, and the bell before the moon. The leaf comes before the snowflake.',
      'Light them in this order: star, leaf, snowflake, bell, moon, heart. Then think about what you leave behind with every step.',
    ],
    answer: /^(?:(?:my|your|the) )?(?:foot ?steps?|foot ?prints?|tracks?|steps?)$/,
    route: groveRoute,
    props: [
      sign('order-1', 'Carved sign by the brook', 250, 520, 'Light the star first, and save the heart for last.'),
      sign('order-2', 'Carved sign under the firs', 900, 610, 'The bell burns before the moon, and right after the snowflake.'),
      sign('order-3', 'Carved sign in the clearing', 470, 300, 'The leaf is lit before the snowflake.'),
      ...groveLanterns,
      item('riddle', 'Trailkeeper', 1000, 225, 'keeper', 'The more of me you take, the more you leave behind. What am I?'),
      treat('gingerbread', 'Gingerbread star', 640, 735),
      exit('Enter Frostfair Square'),
    ],
  },
  {
    name: 'Frostfair Square', style: 'market', spawn: {x: 60, y: 540},
    size: {w: 960, h: 640},
    palette: ['#697c92', '#829ab2', '#adbed0', '#283d51', '#385267'],
    objective: 'Open the cocoa seller’s strongbox',
    hints: [
      'The gate key is locked in the strongbox behind the Cocoa stall. Each stall holds part of the code.',
      'The baker’s note says the order: bells, then bread, then mittens. Count the goods at each stall.',
      'The code is 5, 3, 7: five bells, three loaves, seven mittens.',
    ],
    route: [[60,540],[250,500],[400,380],[620,360],[820,300],[900,130]],
    square: [[150,470],[165,250],[300,145],[640,135],[830,225],[830,470],[620,560],[300,570]],
    lampposts: [[300, 350], [650, 410]],
    tree: [500, 300],
    code: [5, 3, 7],
    props: [
      item('wool','Wool stall', 230, 420, 'stall', 'Seven striped mittens hang on a line above the counter. The wool seller hums a carol as she knits an eighth.'),
      item('bread','Bakery stall', 370, 200, 'stall', 'Three golden loaves sit on the counter. The baker’s note is pinned beside them: “The strongbox opens with bells, then bread, then mittens.”'),
      item('bells','Bell stall', 560, 500, 'stall', 'Five brass bells sway from the awning, each tied with a red ribbon. The bell seller rings one just for you.'),
      item('cocoa','Cocoa stall', 720, 240, 'stall', 'The cocoa seller pours you a sip. “The gate key? It’s safe in my strongbox round the back. Only the baker remembers the code.”'),
      item('strongbox', 'Strongbox', 772, 252, 'strongbox'),
      item('candles', 'Candle stall', 230, 285, 'stall', 'Beeswax candles of every height glow along the counter. The candle maker swears they smell of pine.'),
      item('toys', 'Toy stall', 380, 520, 'stall', 'Carved wooden sleds, spinning tops and a little red train. A child presses their nose against the counter.'),
      item('ornaments', 'Ornament stall', 545, 180, 'stall', 'Glass baubles in every colour catch the lantern light. The seller wraps each one in straw, as gently as an egg.'),
      item('chestnuts', 'Chestnut cart', 770, 385, 'stall', 'Chestnuts crackle in a black iron pan. The smell of them follows you all around the square.'),
      item('wreaths', 'Wreath stall', 700, 490, 'stall', 'Wreaths of fir and holly, tied with red ribbon. “For your door,” says the seller, “so the lodge knows you’re home.”'),
      {...item('npc-chat-1', 'Townsperson in a green coat', 290, 385, 'npc'), look: 0, lines: ['“The baker writes everything down. Never trusts her memory!”', '“Have you tried the cocoa? It’s the best in the valley.”']},
      {...item('npc-chat-2', 'Townsperson with a red scarf', 320, 390, 'npc'), look: 1, flip: -1, lines: ['“Mind the snow imp. It loves sweets more than mischief, they say.”', '“My grandmother counted the bells every winter. Always the same number.”']},
      {...item('npc-tree-1', 'Couple admiring the tree', 468, 350, 'npc'), look: 5, lines: ['“They light it on the first snow, every year.”']},
      {...item('npc-tree-2', 'Townsperson humming a carol', 532, 352, 'npc'), look: 2, flip: -1, lines: ['“♪ …and the lanterns all aglow… ♪”']},
      {...item('npc-fiddler', 'Fiddler by the tree', 572, 312, 'npc'), look: 9, flip: -1, fiddle: true, lines: ['The fiddler winks and strikes up a jig.', '“Requests? I know every carol there is. Well, most of them.”']},
      {...item('npc-queue-1', 'Shopper in the cocoa queue', 706, 292, 'npc'), look: 4, lines: ['“Worth the wait. Every single winter.”']},
      {...item('npc-queue-2', 'Sleepy shopper', 690, 306, 'npc'), look: 0, lines: ['“Mmm… one more sip and I’ll be warm through.”']},
      {...item('npc-child-1', 'Child with a snowball', 430, 455, 'npc'), look: 3, child: true, lines: ['“Snowball fight! You’re next!”']},
      {...item('npc-child-2', 'Giggling child', 500, 462, 'npc'), look: 4, child: true, flip: -1, lines: ['“Hee! Missed me!”']},
      {...item('npc-child-3', 'Child at the toy stall', 446, 528, 'npc'), look: 10, child: true, flip: -1, lines: ['“I want the red train. No, the sled. No, the train!”']},
      {...item('npc-child-4', 'Child in a bobble hat', 478, 536, 'npc'), look: 3, child: true, flip: -1, lines: ['“We’re going sledding after this!”']},
      {...item('npc-couple-1', 'Friend with a cocoa', 330, 478, 'npc'), look: 8, mug: true, lines: ['“Careful, it’s hot!”']},
      {...item('npc-couple-2', 'Friend sipping cocoa', 352, 482, 'npc'), look: 6, flip: -1, mug: true, lines: ['“Marshmallows on top. Obviously.”']},
      {...item('npc-walker', 'Strolling shopper', 420, 425, 'npc'), look: 2, walk: [[420,425],[560,425]], lines: ['“Just looking, just looking!”', '“The mittens at the wool stall are lovely this year.”']},
      {...item('npc-elder', 'Grandparent out for a stroll', 300, 262, 'npc'), look: 7, walk: [[300,262],[460,252]], lines: ['“In my day the snow came up to the rooftops!”']},
      {...item('npc-sled', 'Parent pulling a sled', 600, 435, 'npc'), look: 10, walk: [[600,435],[750,435]], sled: true, lines: ['“One more lap round the square, then home for supper.”']},
      treat('cocoa', 'Spare cup of cocoa', 185, 215),
      exit('Unlock the market gate', 900, 130),
    ],
  },
  {
    name: 'Frozen Mill', spawn, style: 'mill',
    palette: ['#597e91', '#769aab', '#a2c2cb', '#244550', '#346374'],
    objective: 'Find the legend scraps and set the mill dials',
    hints: [
      'The miller’s number legend tore into three scraps that blew around the mill. Find all three before touching the controls.',
      'Spruce is 3 and a bell is 2. A wheel is spruce and bell together, doubled. An acorn is a wheel minus a spruce minus a bell.',
      'Spruce 3, bell 2, wheel 10, acorn 5. Set the dials to 6, 5, 21 and 5.',
    ],
    dials: [
      {label: 'First · Spruce × Bell', answer: 6},
      {label: 'Second · Wheel − Acorn', answer: 5},
      {label: 'Third · (Acorn + Bell) × Spruce', answer: 21},
      {label: 'Fourth · Wheel ÷ Bell', answer: 5},
    ],
    route: [[80,690],[300,650],[480,500],[600,320],[820,330],[920,220],[1060,180],[1200,170]],
    river: {x: 1110, bridgeY: 172},
    crossing: 1062,
    mill: {x: 980, y: 300, scale: 1.25, wheel: {x: 1100, y: 290}},
    walkway: {from: 1062, to: 1162, y: 172},
    props: [
      {...item('scrap-a', 'Scrap of paper on a post', 215, 330, 'scrap', 'Spruce = 3, and a bell is one less than a spruce.')},
      {...item('scrap-b', 'Scrap of paper by the drift', 560, 740, 'scrap', 'A wheel is spruce and bell together, doubled.')},
      {...item('scrap-c', 'Scrap of paper on a fence post', 960, 600, 'scrap', 'An acorn is a wheel, minus a spruce, minus a bell.')},
      item('dials','Mill controls', 925, 322, 'mill'),
      treat('marshmallow', 'Toasted marshmallows', 700, 660),
      exit('Cross the lowered walkway', 1200, 170),
    ],
  },
  {
    name: 'Moonstone Pass', light: 'sunset', spawn, style: 'pass',
    palette: ['#62678d', '#8186ab', '#a4abce', '#30364f', '#444d70'],
    objective: 'Redraw the Sled constellation, then guide the moonlight',
    hints: [
      'Three carved markers around the pass each show part of the Sled constellation. Read them all, then visit the pedestal.',
      'The sled’s runner goes A, B, C, D. Posts rise from B to E and from C to F, and the handle runs F to G. For the moonstones, light enters top left and must leave on the right of the third row.',
      'Lines: A–B, B–C, C–D, B–E, C–F, F–G. Moonlight path: down from the top left, right, up, right, down, down, then right out of the third row.',
    ],
    route: [[80,690],[280,560],[520,600],[620,330],[800,380],[960,280],[1180,170]],
    waterfall: {x: 170, y: 150},
    // A raised snowy ledge in the top-left corner. A stream runs across it from the top of the
    // map, spills over the cliff as the icefall, and flows on out of the left edge.
    ledge: {
      rim: [[440, 0], [410, 42], [340, 70], [255, 88], [170, 94], [90, 88], [30, 80], [0, 84]],
      cliff: 46,
      upper: [[300, -10], [286, 30], [238, 62], [176, 90]],
      lower: [[170, 146], [118, 166], [60, 182], [-20, 192]],
    },
    props: [
      {...item('marker-1', 'Carved marker by the falls', 420, 270, 'marker', 'The sled’s runner starts at the low star A and runs east through B to C.'), lines: [['A', 'B'], ['B', 'C']]},
      {...item('marker-2', 'Carved marker in the hollow', 300, 760, 'marker', 'From C, the runner curls up to D. From B, a post rises to E.'), lines: [['C', 'D'], ['B', 'E']]},
      {...item('marker-3', 'Carved marker on the ridge', 1010, 520, 'marker', 'From C, a post rises to F, and the handle reaches from F to G.'), lines: [['C', 'F'], ['F', 'G']]},
      item('tiles','Moonstone pedestal', 800, 380, 'stone'),
      treat('bell', 'Jingle bell on a ribbon', 975, 455),
      exit('Follow the lights out of the pass'),
    ],
  },
  {
    name: 'Lodge Approach', spawn, style: 'home', light: 'dusk',
    palette: ['#7e829d', '#a0a2bc', '#cbc5d3', '#353e58', '#4c536e'],
    objective: 'Follow your own footprints to the lodge',
    hints: [
      'Three paths split at the fork, each with different tracks in the snow. Only one set is yours.',
      'Hares hop, leaving long back feet ahead of small front ones. Foxes walk in a neat single line. Your boots go left, right, left, right.',
      'Your prints lead to the fir gate on the middle path. Open it, light the porch lantern, then open the lodge door.',
    ],
    gate: 'fir',
    // The lodge grounds lie north of one long split-rail fence. Three paths fork toward three gates in it;
    // only the fir gate is yours. The others lead to a hare's burrow and a fox's den just inside the fence.
    route: [[80,690],[300,620],[520,560],[600,450],[620,326],[700,270],[900,225],[1040,212],[1150,196]],
    paths: [[[520,560],[430,450],[400,336]], [[520,560],[760,450],[840,336]]],
    tracks: [
      {kind: 'boots', path: [[520,560],[600,450],[620,336]]},
      {kind: 'hare', path: [[520,560],[430,450],[400,340]]},
      {kind: 'fox', path: [[520,560],[760,450],[840,340]]},
    ],
    fence: [[8,352],[180,344],[400,334],[620,326],[840,334],[1060,346],[1272,356]],
    dens: [{kind: 'burrow', x: 392, y: 296}, {kind: 'den', x: 852, y: 300}],
    lodge: {x: 1160, y: 190, scale: 1.45},
    props: [
      item('birch','Birch gate', 400, 334, 'gate', 'Wide hopping tracks lead up to this gate and vanish beneath it, toward a burrow under the snow. Only a hare could squeeze through here.'),
      item('fir','Fir gate', 620, 326, 'gate', 'Your boot prints lead right up to this gate. Its latch opens with a familiar click.'),
      item('pine','Pine gate', 840, 334, 'gate', 'Neat single-file pawprints slip under this gate toward a fox’s den. Its latch is frozen solid. This isn’t your way home.'),
      sign('fork-note', 'Marker at the fork', 470, 600, 'Your boots left neat prints here this morning: left, right, left, right.'),
      item('porch','Porch lantern', 1080, 245, 'lantern'),
      treat('cookie', 'Ribbon-tied cookie', 250, 420),
      exit('Open the lodge door', 1152, 196),
    ],
  },
];

// Snow imp tuning per area. chance: odds it visits on a new journey (area 1 never).
// grump: snowball hits needed to win. attacks: what it may try in a fight.
export const impTuning = [
  {chance: 0},
  {chance: .45, grump: 3, attacks: ['shards']},
  {chance: .55, grump: 4, attacks: ['shards', 'dash']},
  {chance: .65, grump: 4, attacks: ['shards', 'dash', 'flurry']},
  {chance: .75, grump: 5, attacks: ['shards', 'dash', 'flurry', 'combo']},
  {chance: .8, grump: 6, attacks: ['shards', 'dash', 'flurry', 'combo']},
];

export const treatNames = {
  gingerbread: 'gingerbread star', cocoa: 'cup of cocoa', marshmallow: 'toasted marshmallow',
  bell: 'jingle bell', cookie: 'ribbon-tied cookie', acorn: 'sugared acorn',
};

// What Space does with your companion in each area. `mark` sparkles over a prop;
// `effect` does something to the puzzle (handled in game.mjs).
export const companionHelp = [
  { // Owl
    woods: {mark: 'nearest-wood', text: 'The owl circles the treetops and hoots over the nearest thing you still need.'},
    grove: {effect: 'next-lantern', text: 'The owl perches on the lantern that should be lit next.'},
    market: {mark: 'bread', text: 'The owl lands on the Bakery stall and peers at the note pinned there.'},
    mill: {effect: 'dial', dial: 0, text: 'The owl works out the first dial from up high and turns it for you.'},
    pass: {effect: 'moonstone', text: 'The owl’s keen eyes spot a moonstone turned the wrong way. It nudges it into place.'},
    home: {mark: 'fir', text: 'The owl glides along the middle path and lands on the fir gate.'},
  },
  { // Dog
    woods: {effect: 'dig', mark: 'drift', text: 'The dog sniffs the air and bounds toward the snowbank by the river.'},
    grove: {mark: 'unread-sign', text: 'The dog sniffs out a carved sign you haven’t read yet.'},
    market: {mark: 'strongbox', text: 'The dog sniffs around behind the Cocoa stall and barks at a strongbox.'},
    mill: {mark: 'unread-scrap', text: 'The dog noses through the snow toward a scrap of paper.'},
    pass: {mark: 'unread-marker', text: 'The dog paws the snow off a carved marker you haven’t read.'},
    home: {mark: 'fir', text: 'The dog follows your boot prints, sniffing, all the way to the fir gate.'},
  },
  { // Black cat
    woods: {mark: 'rope', text: 'The cat slips into the old lean-to and bats at a coil of rope.'},
    grove: {effect: 'next-lantern', text: 'The cat sits under the lantern that should be lit next and blinks slowly.'},
    market: {mark: 'bells', note: ['The cat counts bells', 'The cat stares up at the Bell stall, its head bobbing five times as the bells sway.']},
    mill: {effect: 'dial', dial: 2, text: 'The cat squeezes into the mill works and frees the third dial. It clicks into place.'},
    pass: {effect: 'moonstone', text: 'The cat bats at a moonstone until it spins into place.'},
    home: {mark: 'fir', text: 'The cat watches a hare hop off from the birch gate, then trots to the fir gate instead.'},
  },
];

const woodKinds = ['wood', 'drift'];
export const woodTotal = area => area.props.filter(object => woodKinds.includes(object.kind)).length;

export function objective(area, progress, loot) {
  if (loot) return 'Catch the snow imp and get your ' + loot.name + ' back';
  if (progress.cleared) return 'Follow the trail marker to the next area';
  const read = progress.read ?? [];
  if (area.style === 'woods') {
    const wood = progress.found.filter(id => area.props.some(object => object.id === id && woodKinds.includes(object.kind))).length;
    const rope = progress.found.includes('rope');
    if (wood === woodTotal(area) && rope) return 'Lay the planks across the broken bridge';
    return 'Gather wood and the bridge rope · ' + wood + '/' + woodTotal(area) + ' bundles' + (rope ? ' · rope ✓' : '');
  }
  if (area.style === 'grove') {
    const lit = progress.lit?.length ?? 0;
    return lit < lanternOrder.length ? 'Light the lanterns in order · ' + lit + '/6' : 'Answer the trailkeeper’s riddle';
  }
  if (area.style === 'market') return progress.key ? 'Use the brass key at the market gate' : area.objective;
  if (area.style === 'mill') {
    const scraps = read.filter(id => id.startsWith('scrap')).length;
    return scraps < 3 ? 'Find the legend scraps · ' + scraps + '/3' : 'Set the mill dials';
  }
  if (area.style === 'pass') {
    const markers = read.filter(id => id.startsWith('marker')).length;
    if (progress.sky) return 'Guide the moonlight through the moonstones';
    return markers < 3 ? 'Read the carved markers · ' + markers + '/3' : 'Redraw the Sled at the pedestal';
  }
  if (area.style === 'home' && progress.lantern) return 'Open the lodge door';
  if (area.style === 'home' && progress.gate) return 'Light the porch lantern';
  return area.objective;
}
