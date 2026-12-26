export const width = 850;
export const height = 540;
export const avatars = [
  {name: 'Rowan', detail: 'Fir parka', coat: '#46776f', hat: '#98cfbb', skin: '#b97459', shape: 'hood'},
  {name: 'Jun', detail: 'Cranberry coat', coat: '#a64764', hat: '#f49a9b', skin: '#efd0a3', shape: 'pom'},
  {name: 'Mika', detail: 'Blue duffle', coat: '#506ea4', hat: '#acbcf1', skin: '#a56648', shape: 'flaps'},
  {name: 'Noor', detail: 'Honey anorak', coat: '#b37642', hat: '#ffd29b', skin: '#784330', shape: 'scarf'},
];

export const companions = [
  {name: 'Owl', detail: 'Wise · spots clues', ability: 'The owl swoops past the imp’s blind side, drawing it away.'},
  {name: 'Dog', detail: 'Strong · digs through snow', ability: 'The dog braces the snow barrier. The imp tumbles harmlessly into a drift.'},
  {name: 'Black cat', detail: 'Scary · slips into tight spaces', ability: 'The cat arches and hisses. The imp bolts into the firs.'},
];

const item = (id, name, x, y, kind, text) => ({id, name, x, y, kind, text});
const sign = (id, name, x, y, text) => item(id, name, x, y, 'sign', text);
const exit = (name, x = 779, y = 113) => item('exit', name, x, y, 'exit');
const spawn = {x: 65, y: 435};

export const areas = [
  {
    name: 'Snowbelt Woods', spawn, style: 'woods',
    palette: ['#637e9a', '#7796b0', '#9ab1c5', '#253f55', '#365467'],
    objective: 'Gather wood and mend the footbridge',
    hint: 'Search by the south trail, the northwest lean-to, the far side of the fallen trunk, and the drift near the river. The dog can dig up the drift bundle.',
    route: [[65,435],[238,435],[337,390],[405,290],[558,280],[675,113],[779,113]],
    props: [
      item('south', 'Bundle by the trail', 210, 452, 'wood'),
      item('lean', 'Bundle by the lean-to', 148, 138, 'wood'),
      item('trunk', 'Bundle by the fallen trunk', 486, 145, 'wood'),
      item('drift', 'Snowbank', 610, 362, 'drift'),
      sign('bridge-note','Trail marker', 355, 379, 'The bridge crew left four bundles behind. Look where the trees thin out and near the old shelter.'),
      item('bridge','Broken footbridge', 669, 113, 'bridge'),
      exit('Cross into Lantern Grove'),
    ],
  },
  {
    name: 'Lantern Grove', spawn, style: 'grove',
    palette: ['#7f819d', '#9998b4', '#bbb7cf', '#343950', '#4b4f6c'],
    objective: 'Read the clues and answer the trailkeeper',
    hint: 'Read the three lantern signs. Think of something with a wick that gets shorter as it burns.',
    answer: /^(?:an? )?candle$/,
    route: [[65,435],[210,376],[370,394],[502,313],[462,211],[653,150],[779,113]],
    props: [
      sign('wick', 'Amber lantern sign', 179, 165, 'The answer has a wick. The owl watches this sign especially closely.'),
      sign('wax', 'Rose lantern sign', 340, 454, 'A warm drop slides down my side and hardens in the snow.'),
      sign('wind', 'Blue lantern sign', 546, 116, 'Shield me with your hand when the wind blows.'),
      item('riddle', 'Trailkeeper', 653, 150, 'keeper', 'I grow shorter as I work. I give you light until I disappear. What am I?'),
      exit('Enter Frostfair Square'),
    ],
  },
  {
    name: 'Frostfair Square', spawn, style: 'market',
    palette: ['#697c92', '#829ab2', '#adbed0', '#283d51', '#385267'],
    objective: 'Search the stalls for the gate key',
    hint: 'Check the stall signs for the warmest hiding place. The key is tucked behind the Cocoa stall’s shutter.',
    ambush: {cue: 'The imp turns toward the rattling stall. Now!', wait: 3, window: 3},
    route: [[65,435],[250,414],[368,295],[546,295],[630,215],[779,113]],
    props: [
      item('wool','Wool stall', 199, 348, 'stall', 'A basket of mittens and a tag that reads “Ask the baker.”'),
      item('bread','Bakery stall', 376, 145, 'stall', 'The baker’s note reads “I left it somewhere warmer than my oven.”'),
      item('bells','Bell stall', 510, 383, 'stall', 'The bells are frozen in place. A trail of cocoa powder runs northeast.'),
      item('cocoa','Cocoa stall', 615, 196, 'stall', 'Behind the shutter, your fingers close around a small brass key.'),
      exit('Unlock the market gate'),
    ],
  },
  {
    name: 'Frozen Mill', spawn, style: 'mill',
    palette: ['#597e91', '#769aab', '#a2c2cb', '#244550', '#346374'],
    objective: 'Set the mill dials to lower the walkway',
    hint: 'The legend gives a spruce 3, a wheel 6 and a bell 2. Solve the three dial labels in order from left to right.',
    legend: {spruce: 3, wheel: 6, bell: 2},
    dials: [
      {label: 'Left · Spruce + Bell', answer: 5},
      {label: 'Middle · Wheel − Bell', answer: 4},
      {label: 'Right · Wheel × Spruce', answer: 18},
    ],
    route: [[65,435],[207,411],[332,308],[415,167],[590,216],[701,156],[779,113]],
    props: [
      sign('legend','Number legend', 178, 133, 'Spruce = 3     Wheel = 6     Bell = 2'),
      item('dials','Mill controls', 590, 216, 'mill'),
      exit('Cross the lowered walkway'),
    ],
  },
  {
    name: 'Moonstone Pass', spawn, style: 'pass',
    palette: ['#62678d', '#8186ab', '#a4abce', '#30364f', '#444d70'],
    objective: 'Join the moonstone tiles into a glowing path',
    hint: 'Make a clockwise loop from the top-left tile: down and right, then left and down, then up and left, then right and up.',
    tiles: {start: [1, 3, 2, 0], answer: [0, 1, 3, 2], shapes: ['┌', '┐', '┘', '└']},
    ambush: {cue: 'The imp skids on a moonstone. Now!', wait: 4, window: 3},
    route: [[65,435],[187,354],[346,382],[416,196],[543,242],[651,179],[779,113]],
    props: [
      sign('diagram','Carved trail marker', 288, 175, 'Four corners make a ring. Start in the northwest and turn each stone until its two ends meet its neighbors.'),
      item('tiles','Moonstone pedestal', 543, 242, 'stone'),
      exit('Follow the lights out of the pass'),
    ],
  },
  {
    name: 'Chalet Approach', spawn, style: 'home',
    palette: ['#7e829d', '#a0a2bc', '#cbc5d3', '#353e58', '#4c536e'],
    objective: 'Follow the footprints to the chalet',
    hint: 'Follow the small boot prints on the middle path to the fir gate. Then light the porch lantern before opening the chalet door.',
    gate: 'fir',
    route: [[65,435],[206,375],[323,356],[483,287],[577,226],[700,172],[765,116]],
    props: [
      item('birch','Birch gate', 490, 419, 'gate', 'These wide tracks belong to a hare. They vanish beneath the fence.'),
      item('fir','Fir gate', 483, 287, 'gate', 'Your boot prints lead under this gate. Its latch opens with a familiar click.'),
      item('pine','Pine gate', 462, 140, 'gate', 'The prints vanish at a woodpile. This is a dead end.'),
      item('porch','Porch lantern', 689, 174, 'lantern'),
      exit('Open the chalet door', 765, 116),
    ],
  },
];

export function objective(area, progress) {
  if (progress.cleared) return 'Follow the trail marker to the next area';
  if (area.style === 'woods') return 'Gather wood · ' + progress.found.length + '/4 bundles';
  if (area.style === 'market' && progress.key) return 'Use the brass key at the market gate';
  if (area.style === 'home' && progress.lantern) return 'Open the chalet door';
  if (area.style === 'home' && progress.gate) return 'Light the porch lantern';
  return area.objective;
}
