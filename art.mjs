import {along, areaSize, avatars} from './trail.mjs';

export const view = {width: 480, height: 270};
const layer = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
const rect = (g, color, x, y, w, h) => {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), w, h);
};

function polygon(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], index) => index ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fill();
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function disc(g, color, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const span = Math.floor(Math.sqrt(r * r - dy * dy));
    rect(g, color, cx - span, cy + dy, span * 2 + 1, 1);
  }
}

function oval(g, color, cx, cy, rx, ry) {
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.floor(rx * Math.sqrt(1 - (dy / ry) ** 2));
    rect(g, color, cx - span, cy + dy, span * 2 + 1, 1);
  }
}

// A crisp pixel line (no anti-aliasing), `thick` pixels tall.
function pixelLine(g, color, x0, y0, x1, y1, thick = 1) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i++) rect(g, color, x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, 1, thick);
}

// A fir with a light dusting of snow along the top of every tier: rounded at the ends,
// faintly shaded on the right, with the odd little dollop hanging off the edge.
function fir(g, x, y, size, dark, light, snow, heavy = false) {
  rect(g, '#493e4a', x - 2, y - size / 2, 4, size / 2);
  const tierHeight = size * .25;
  const cap = heavy ? 4 : 2;
  const shade = 'rgba(80, 100, 145, .18)';
  const fringes = [];
  const hems = new Map(); // the lowest row of each tier, where the bough tips hang down
  for (let row = 0; row < size * .87; row += 2) {
    const tier = Math.floor(row / tierHeight);
    const within = row - tier * tierHeight;
    const spread = Math.floor(1 + tier * size * .077 + within * .66);
    const top = y - size + row;
    hems.set(tier, {top, spread});
    rect(g, dark, x - spread, top, spread * 2 + 1, 2);
    rect(g, light, x - spread + 1, top, Math.floor(spread * .92), 2);
    if (row < 4 || within < cap) {
      const tuck = row >= 4 && within < 2 ? 1 : 0;
      rect(g, snow, x - spread + 1 + tuck, top, spread * 2 - 1 - tuck * 2, 2);
      rect(g, shade, x + Math.ceil(spread * .4), top, Math.max(0, Math.floor(spread * .6) - tuck), 2);
    } else if (within < cap + 2) fringes.push({top, spread, tier});
  }
  // A slightly ragged lower edge on every tier: each pixel column hangs 0–2 pixels below the
  // tier, a bit longer toward the ends, so no edge is a perfectly flat line. Hidden parts of
  // the edge are simply drawn over by the next tier down.
  for (const [tier, {top, spread}] of hems) {
    const rng = random(size * 13 + tier * 29 + x * 3);
    const lightEdge = x - spread + 1 + Math.floor(spread * .92);
    for (let k = -spread; k <= spread; k++) {
      const end = spread - Math.abs(k) < 3;
      const drop = Math.floor(rng() * 2.2) + (end && rng() < .6 ? 1 : 0);
      if (drop) rect(g, x + k < lightEdge ? light : dark, x + k, top + 2, 1, drop);
    }
  }
  // just a few small dollops, so the boughs still show through
  for (const {top, spread, tier} of fringes) {
    const rng = random(size * 31 + tier * 7 + x);
    for (let k = -spread + 2 + Math.floor(rng() * 3); k < spread - 2; k += 6 + Math.floor(rng() * 4)) {
      rect(g, snow, x + k, top, 2, 1 + Math.floor(rng() * 2));
    }
  }
}

function glow(g, x, y, radius, color) {
  const fade = g.createRadialGradient(x, y, 1, x, y, radius);
  fade.addColorStop(0, color);
  fade.addColorStop(1, 'transparent');
  g.fillStyle = fade;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function route(g, points, color, size) {
  g.strokeStyle = color;
  g.lineWidth = size;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
  g.stroke();
}

function lodge(g, x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  rect(g, '#34334a', -54, -3, 120, 8);
  rect(g, '#422c35', -48, -43, 104, 43);
  for (let j = -43; j < 0; j += 5) {
    rect(g, '#684139', -46, j, 101, 3);
    rect(g, '#9d6148', -45, j, 43, 1);
  }
  rect(g, '#4d3540', 13, -81, 10, 33);
  rect(g, '#8e879e', 11, -83, 14, 4);
  for (let row = 0; row < 41; row++) {
    rect(g, '#d3d2e3', -10 - row, -78 + row, 22 + row * 2, 1);
    rect(g, '#7793b0', 4 + row, -78 + row, 40 - Math.floor(row * .4), 1);
    if (row > 6) rect(g, '#adbfda', -9 - row, -78 + row, 4, 1);
  }
  polygon(g, '#46313a', [[-5,-74],[-48,-33],[39,-33]]);
  polygon(g, '#744536', [[-5,-67],[-39,-35],[31,-35]]);
  for (let row = 0; row < 6; row++) rect(g, '#523741', -9-row*5, -60+row*5, 8+row*10, 2);
  rect(g, '#392a36', -10, -29, 19, 29);
  rect(g, '#ae6a47', -7, -26, 13, 26);
  rect(g, '#ffcd89', 2, -12, 2, 2);
  for (const [wx, wy] of [[-36,-28],[21,-27],[-10,-50]]) {
    glow(g, wx + 6, wy + 5, 17, '#ffac4e83');
    rect(g, '#412d39', wx-2, wy-2, 17, 16);
    rect(g, '#ffbd69', wx, wy, 13, 12);
    rect(g, '#ffe1a1', wx+1, wy+1, 5, 5);
    rect(g, '#8a5140', wx+6, wy, 1, 12);
    rect(g, '#8a5140', wx, wy+6, 13, 1);
  }
  rect(g, '#6b4c49', -17, 0, 35, 3);
  rect(g, '#a38987', -20, 3, 42, 2);
  g.restore();
}

// Bake a lodge into its own sprite so characters can walk behind it.
function lodgeSprite(x, y, s) {
  const full = layer(130, 96);
  lodge(full.getContext('2d'), 58, 88, 1);
  const w = Math.round(130 * s), h = Math.round(96 * s);
  const ox = Math.round(58 * s), oy = Math.round(88 * s);
  const canvas = layer(w, h);
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(full, 0, 0, w, h);
  return {
    sprite: {x, y, img: canvas, ox, oy},
    chimney: {x: x + 18 * s, y: y - 84 * s},
    block: {x: x - 50 * s, y: y - 22 * s, w: 106 * s, h: 22 * s},
  };
}

export function portrait(g, index, x, y, walk = 0, direction = 1) {
  const {coat, hat, skin, shape} = avatars[index];
  rect(g, '#29364b66', x - 8, y - 1, 16, 4);
  rect(g, '#262a3a', x-6, y-18, 12, 15);
  rect(g, coat, x-5, y-13, 10, 9);
  rect(g, coat, x-7, y-12, 3, 7);
  rect(g, coat, x+4, y-12, 3, 7);
  rect(g, skin, x-4, y-20, 8, 7);
  eye(g, x + direction - 3, y-18);
  eye(g, x + direction + 1, y-18);
  rect(g, hat, x-5, y-23, 10, 4);
  rect(g, hat, x-6, y-20, 12, 2);
  if (shape === 'hood' || shape === 'flaps') {
    rect(g, hat, x-6, y-18, 2, 5);
    rect(g, hat, x+4, y-18, 2, 5);
  }
  if (shape === 'pom') rect(g, '#ffe0ca', x-2, y-26, 4, 3);
  if (shape === 'scarf') rect(g, hat, x+4, y-13, 6, 3);
  rect(g, hat, x-5, y-13, 10, 2);
  rect(g, '#292d3f', x-5, y-5 + walk, 4, 5);
  rect(g, '#292d3f', x+1, y-5 - walk, 4, 5);
  rect(g, '#f4d8ae', x, y-9, 1, 1);
}

// The owl, about 20% smaller than before. `lift` raises it off the ground; `flap` 0/1 picks a wing pose.
function owl(g, x, y, lift = 0, flap = 0) {
  const by = y - lift;
  rect(g, '#685361', x - 5, by - 10, 10, 9);
  rect(g, '#ae9183', x - 6, by - 12, 12, 6);
  rect(g, '#ae9183', x - 6, by - 14, 2, 3);
  rect(g, '#ae9183', x + 4, by - 14, 2, 3);
  rect(g, '#e6cfb1', x - 4, by - 11, 8, 8);
  eye(g, x - 4, by - 11, 3, true);
  eye(g, x + 1, by - 11, 3, true);
  rect(g, '#df9a62', x - 1, by - 8, 2, 2);
  if (lift && flap) {
    // Wings up
    rect(g, '#997784', x - 10, by - 15, 4, 3);
    rect(g, '#997784', x - 8, by - 12, 3, 4);
    rect(g, '#997784', x + 6, by - 15, 4, 3);
    rect(g, '#997784', x + 5, by - 12, 3, 4);
  } else if (lift) {
    // Wings out and down
    rect(g, '#997784', x - 11, by - 8, 5, 3);
    rect(g, '#997784', x - 7, by - 9, 2, 5);
    rect(g, '#997784', x + 6, by - 8, 5, 3);
    rect(g, '#997784', x + 5, by - 9, 2, 5);
  } else {
    rect(g, '#997784', x - 7, by - 8, 2, 5);
    rect(g, '#997784', x + 5, by - 8, 2, 5);
  }
  rect(g, '#deaa71', x - 3, by - 2, 2, 2);
  rect(g, '#deaa71', x + 1, by - 2, 2, 2);
}

// Big eyes: a plain black square. Pass `shine` to add a little highlight in the top corner.
function eye(g, x, y, size = 2, shine = false) {
  rect(g, '#000000', x, y, size, size);
  if (shine) rect(g, '#ffffff', x, y, 1, 1);
}

// Companions. Pass `time` to animate them; leave it out for still icons.
// motion: {moving, facing (1 right, -1 left), idle (seconds standing still)}.
export function pet(g, index, x, y, step = 0, time = null, {moving = false, facing = 1, idle = 0} = {}) {
  if (index === 0) {
    if (time === null) {
      rect(g, '#26324866', x - 7, y, 14, 3);
      return owl(g, x, y);
    }
    const bob = Math.round(Math.sin(time * 4) * 2);
    rect(g, '#26324844', x - 5, y, 10, 2);
    return owl(g, x, y, 15 + bob, Math.floor(time * 7) % 2);
  }
  const t = time ?? 0;
  // Draw in "facing right" offsets; mirror them when the companion faces left.
  const r = (color, dx, dy, w, h) => rect(g, color, facing > 0 ? x + dx : x - dx - w + 1, y + dy, w, h);
  const e = (dx, dy, size = 3) => eye(g, facing > 0 ? x + dx : x - dx - size + 1, y + dy, size, true);
  const blink = time !== null && (t % 3.6) < .14;
  if (index === 1) return dog(r, e, t, step, moving, idle, blink, time !== null);
  return cat(r, t, step, moving, idle, blink, time !== null);
}

// The dog trots with a bounce and a fast wag, then sits down to pant with its tail sweeping the snow.
function dog(r, e, t, step, moving, idle, blink, live) {
  const fur = '#c78b59', dark = '#9c614a', ear = '#794c43', muzzle = '#fac78f', ink = '#352939', scarf = '#d4586c';
  r('#26324866', -9, 0, 19, 3);
  const sitting = !moving && idle > 1.2;
  if (sitting) {
    const sweep = live ? Math.round(Math.sin(t * 6)) : 0;
    const tilt = live && Math.floor(t / 2.5) % 3 === 2 ? 1 : 0;
    r(dark, -11 + sweep, -2, 6, 2);              // tail on the snow
    r(dark, -7, -7, 9, 7);                       // haunch
    r(fur, -6, -8, 7, 4);
    r(dark, -1, -12, 7, 12);                     // chest, upright
    r(fur, 0, -12, 5, 9);
    r(dark, 1, -4, 2, 4); r(dark, 4, -4, 2, 4);  // front legs
    r(fur, 0, -19 + tilt, 9, 9);                 // head up
    r(ear, -1, -19 + tilt, 3, 6 + tilt);
    r(muzzle, 4, -14 + tilt, 7, 4);
    r(ink, 9, -14 + tilt, 2, 2);
    if (blink) r(ink, 5, -16 + tilt, 3, 1); else e(5, -17 + tilt);
    r(scarf, 0, -11, 6, 2);
    if (live && Math.floor(t * 4) % 2) r('#e66f86', 7, -10 + tilt, 2, 2); // panting
    return;
  }
  const bounce = moving && step !== 0 ? -1 : 0;
  const wag = live ? (Math.floor(t * (moving ? 14 : 6)) % 2) * 2 - 1 : 0;
  const flop = moving && step !== 0 ? 1 : 0;
  r(dark, -9, -8 + bounce, 15, 7);
  r(fur, -8, -9 + bounce, 12, 5);
  r(fur, -12, -11 + bounce + wag, 4, 3);         // wagging tail
  r(fur, 1, -13 + bounce, 9, 9);
  r(ear, 0, -13 + bounce, 3, 6 + flop);          // ear flops as it trots
  r(muzzle, 5, -8 + bounce, 7, 4);
  r(ink, 10, -8 + bounce, 2, 2);
  if (blink) r(ink, 5, -10 + bounce, 3, 1); else e(5, -12 + bounce);
  r(scarf, 2, -6 + bounce, 3, 4);
  r(dark, -8, -3 + step, 3, 4);
  r(dark, 3, -3 - step, 3, 4);
}

// The cat slinks low with its tail held high, sits with its tail curled round its paws, and dozes off.
function cat(r, t, step, moving, idle, blink, live) {
  const fur = '#28263d', light = '#403953', gold = '#f3d388', ink = '#141322';
  r('#26324866', -8, 0, 17, 3);
  const catEye = (dx, dy) => {
    if (blink) return r(gold, dx, dy + 1, 2, 1);
    r(gold, dx, dy, 2, 2);
    r(ink, dx + 1, dy, 1, 2);
  };
  if (!moving && idle > 9) {
    // Curled up asleep, with little z's drifting up.
    r(fur, -6, -6, 12, 6);
    r(light, -5, -7, 10, 2);
    r(fur, 3, -9, 7, 6);
    r(fur, 3, -11, 2, 2); r(fur, 8, -11, 2, 2);
    r(gold, 5, -6, 2, 1); r(gold, 8, -6, 1, 1);  // closed eyes, as sleepy lines
    r(light, -6, -2, 10, 2);                    // tail wrapped round
    if (live) {
      const rise = (t * 6) % 12;
      r('#dfe8f4', 8 - rise / 3, -14 - rise, 3, 1);
      r('#dfe8f4', 9 - rise / 3, -13 - rise, 1, 1);
      r('#dfe8f4', 8 - rise / 3, -12 - rise, 3, 1);
    }
    return;
  }
  if (!moving && idle > 1) {
    const flick = live ? Math.round(Math.sin(t * 2.4) * 1.5) : 0;
    r(light, -8, -2, 13, 2);                    // tail curled along the snow
    r(light, 4 + flick, -4, 2, 2);              // its tip flicks
    r(fur, -5, -7, 8, 7);                       // haunch
    r(fur, 0, -11, 6, 11);                      // chest, upright
    r(light, 1, -11, 4, 3);
    r(fur, 2, -4, 2, 4); r(fur, 4, -4, 2, 4);   // front paws
    r(fur, 1, -17, 9, 7);                       // head
    r(fur, 1, -20, 2, 4); r(fur, 8, -20, 2, 4); // ears
    catEye(2, -15); catEye(6, -15);
    return;
  }
  const low = moving ? 1 : 0;
  const sway = live ? Math.round(Math.sin(t * (moving ? 5 : 2.5)) * 1.5) : 0;
  r(fur, -7, -7 + low, 13, 6);
  r(light, -7, -8 + low, 12, 3);
  r(fur, 1, -13 + low, 9, 8);
  r(fur, 1, -16 + low, 2, 4);
  r(fur, 8, -16 + low, 2, 4);
  r(light, -9, -10 + low, 3, 3);                // tail held high...
  r(light, -10, -17 + low, 2, 8);
  r(light, -10 + sway, -19 + low, 2, 2);        // ...curling at the tip
  catEye(2, -12 + low); catEye(6, -12 + low);
  r(fur, -6, -3 + step, 2, 4);
  r(fur, 4, -3 - step, 2, 4);
}

// ---- townsfolk ----
const looks = [
  {coat: '#4f7a5c', hat: '#d9c39a', skin: '#e0b08f', style: 'beanie'},
  {coat: '#6b5b8a', hat: '#5a4a6a', skin: '#c98e6c', scarf: '#c8445a', style: 'scarf'},
  {coat: '#8a5a44', hat: '#3d4a66', skin: '#f0caa6', style: 'cap'},
  {coat: '#c86b4a', hat: '#f2d6a0', skin: '#d9a57f', style: 'pom'},
  {coat: '#4e6f9a', hat: '#e8b04a', skin: '#8a5a40', style: 'pom'},
  {coat: '#a65a74', hat: '#e9d6c4', skin: '#e8bc9c', style: 'kerchief'},   // wool seller
  {coat: '#e4ddd0', hat: '#f6f2ea', skin: '#c9906c', style: 'baker'},      // baker
  {coat: '#4a6a7a', hat: '#8a4a3a', skin: '#7a4a34', style: 'cap'},        // bell seller
  {coat: '#7a4a3a', hat: '#c8445a', skin: '#f0caa6', style: 'pom'},        // cocoa seller
  {coat: '#5a4a6a', hat: '#3f6b52', skin: '#c98e6c', scarf: '#e8b04a', style: 'cap'},  // fiddler
  {coat: '#8a6a9a', hat: '#e9d6c4', skin: '#e0b08f', scarf: '#6f9a6a', style: 'pom'},  // parent, child in a bobble hat
];

export function villager(g, look, x, y, {step = 0, flip = 1, child = false, upper = false} = {}) {
  const {coat, hat, skin, scarf, style} = looks[look];
  const s = child ? 4 : 0; // children are shorter
  if (!upper) rect(g, '#29364b55', x - 7, y - 1, 14, 3);
  if (!upper) {
    rect(g, '#2e2b3d', x - 4, y - 5 + step, 3, 5);
    rect(g, '#2e2b3d', x + 1, y - 5 - step, 3, 5);
  }
  rect(g, coat, x - 5, y - 15 + s, 10, 11 - s);
  rect(g, coat, x - 6, y - 7, 12, 3);
  rect(g, coat, x - 7, y - 13 + s, 2, 6);
  rect(g, coat, x + 5, y - 13 + s, 2, 6);
  if (style === 'baker') rect(g, '#ffffff', x - 3, y - 12 + s, 6, 8);
  rect(g, skin, x - 4, y - 21 + s, 8, 7);
  eye(g, x - 3 + flip, y - 19 + s);
  eye(g, x + 1 + flip, y - 19 + s);
  rect(g, '#e8907a', x - 3, y - 16 + s, 1, 1);
  rect(g, '#e8907a', x + 3, y - 16 + s, 1, 1);
  if (style === 'baker') {
    rect(g, hat, x - 4, y - 28 + s, 8, 6);
    rect(g, hat, x - 5, y - 23 + s, 10, 2);
  } else if (style === 'cap') {
    rect(g, hat, x - 5, y - 24 + s, 10, 4);
    rect(g, hat, x + (flip > 0 ? 1 : -7), y - 21 + s, 6, 1);
  } else if (style === 'kerchief') {
    rect(g, hat, x - 5, y - 23 + s, 10, 4);
    rect(g, hat, x - 5, y - 19 + s, 2, 4);
    rect(g, hat, x + 3, y - 19 + s, 2, 4);
  } else {
    rect(g, hat, x - 5, y - 24 + s, 10, 4);
    rect(g, hat, x - 6, y - 21 + s, 12, 2);
    if (style === 'pom') rect(g, '#fff4e6', x - 2, y - 27 + s, 4, 3);
  }
  if (scarf || style === 'scarf') {
    rect(g, scarf, x - 5, y - 15 + s, 10, 2);
    rect(g, scarf, x + (flip > 0 ? 2 : -4), y - 14 + s, 2, 5);
  }
}

// ---- trees ----
const treeCache = new Map();
function treeSprite(size, dark, light, snow, heavy) {
  const key = [size, dark, light, snow, heavy].join();
  if (!treeCache.has(key)) {
    const w = Math.ceil(size * .9) + 8;
    const h = size + 2;
    const canvas = layer(w, h);
    fir(canvas.getContext('2d'), Math.floor(w / 2), size, size, dark, light, snow, heavy);
    treeCache.set(key, {img: canvas, ox: Math.floor(w / 2), oy: size});
  }
  return treeCache.get(key);
}

function rockSprite(dark, mid, pale) {
  const canvas = layer(24, 14);
  const g = canvas.getContext('2d');
  polygon(g, dark, [[2, 13], [4, 6], [10, 2], [19, 5], [22, 13]]);
  polygon(g, mid, [[6, 11], [8, 6], [11, 4], [15, 10]]);
  polygon(g, pale, [[4, 6], [10, 2], [19, 5], [14, 6], [9, 5]]);
  return {img: canvas, ox: 12, oy: 13};
}

// ---- Moonstone Pass scenery, in the pass palette ----
function crystalSprite(variant) {
  const canvas = layer(34, 46);
  const g = canvas.getContext('2d');
  g.scale(1.5, 1.5);
  const x = 11, y = 29;
  rect(g, '#25394e38', x - 8, y - 1, 16, 2);
  polygon(g, '#6c74ad', [[x - 7, y], [x - 9, y - 10], [x - 5, y - 15 + variant], [x - 2, y]]);
  polygon(g, '#a4abce', [[x - 3, y], [x - 4, y - 18], [x, y - 26 + variant], [x + 4, y - 17], [x + 3, y]]);
  polygon(g, '#dfe3f6', [[x - 2, y - 4], [x - 2, y - 17], [x, y - 22 + variant], [x + 1, y - 6]]);
  polygon(g, '#8186ab', [[x + 3, y], [x + 5, y - 11], [x + 9, y - 13 + variant], [x + 8, y]]);
  polygon(g, '#f4f6ff', [[x - 1, y - 16], [x, y - 22 + variant], [x + 1, y - 16]]);
  return {img: canvas, ox: 16, oy: 44};
}

function cairnSprite() {
  const canvas = layer(30, 33);
  const g = canvas.getContext('2d');
  g.scale(1.5, 1.5);
  const x = 10, y = 21;
  oval(g, '#444d70', x, y - 3, 8, 3);
  oval(g, '#62678d', x - 1, y - 8, 6, 3);
  oval(g, '#8186ab', x, y - 13, 4, 2);
  oval(g, '#a4abce', x, y - 17, 3, 2);
  rect(g, '#dfe3f6', x - 2, y - 19, 4, 1);
  return {img: canvas, ox: 15, oy: 32};
}

// A frozen icefall spilling between snowy boulders into an iced-over pool, in the pass's own colours.
function waterfallSprite() {
  const canvas = layer(112, 84);
  const g = canvas.getContext('2d');
  const x = 56, y = 80;
  const shadow = '#30364f', rock = '#444d70', face = '#565f86', lit = '#6f789f';
  const snow = '#e8ecf8', snowShade = '#c6cce6', ice = '#b8c6ea', iceLight = '#e2eafc', iceDeep = '#8f9fd0';
  // soft shadow and drifts where the rocks meet the ground
  oval(g, '#25394e30', x, y - 2, 50, 5);
  // boulders: two big ones either side of the cleft, smaller ones in front
  polygon(g, shadow, [[x - 50, y - 6], [x - 48, y - 34], [x - 38, y - 52], [x - 22, y - 60], [x - 9, y - 56], [x - 8, y - 10]]);
  polygon(g, rock, [[x - 46, y - 10], [x - 44, y - 34], [x - 35, y - 49], [x - 22, y - 55], [x - 12, y - 51], [x - 12, y - 12]]);
  polygon(g, face, [[x - 40, y - 16], [x - 38, y - 34], [x - 31, y - 44], [x - 22, y - 47], [x - 28, y - 30], [x - 30, y - 16]]);
  polygon(g, shadow, [[x + 8, y - 10], [x + 9, y - 58], [x + 24, y - 64], [x + 40, y - 56], [x + 50, y - 38], [x + 50, y - 6]]);
  polygon(g, rock, [[x + 12, y - 12], [x + 13, y - 54], [x + 25, y - 59], [x + 38, y - 52], [x + 46, y - 36], [x + 46, y - 10]]);
  polygon(g, lit, [[x + 16, y - 20], [x + 17, y - 48], [x + 25, y - 53], [x + 22, y - 36], [x + 21, y - 20]]);
  // the icefall itself, narrow at the lip and spreading as it falls
  polygon(g, iceDeep, [[x - 8, y - 58], [x + 9, y - 60], [x + 13, y - 12], [x - 13, y - 12]]);
  polygon(g, ice, [[x - 6, y - 58], [x + 7, y - 59], [x + 10, y - 13], [x - 10, y - 13]]);
  for (const [dx, color] of [[-5, iceLight], [-1, iceDeep], [2, iceLight], [6, iceLight]]) pixelLine(g, color, x + dx, y - 56, x + dx * 1.6, y - 15);
  // icicles hanging from the lip of each boulder
  for (const [ix, iy, len] of [[x - 20, y - 52, 6], [x - 15, y - 50, 4], [x - 30, y - 47, 5], [x + 20, y - 56, 5], [x + 28, y - 55, 7], [x + 36, y - 51, 4]]) {
    rect(g, iceLight, ix, iy, 2, len - 2);
    rect(g, ice, ix, iy + len - 2, 1, 2);
  }
  // snow heaped on top of the boulders, spilling over the edges
  polygon(g, snowShade, [[x - 47, y - 33], [x - 38, y - 51], [x - 22, y - 59], [x - 9, y - 55], [x - 10, y - 50], [x - 22, y - 52], [x - 36, y - 45], [x - 44, y - 30]]);
  polygon(g, snow, [[x - 45, y - 36], [x - 37, y - 52], [x - 22, y - 60], [x - 10, y - 56], [x - 14, y - 53], [x - 24, y - 55], [x - 35, y - 48]]);
  polygon(g, snowShade, [[x + 9, y - 57], [x + 24, y - 63], [x + 40, y - 56], [x + 49, y - 38], [x + 44, y - 40], [x + 36, y - 51], [x + 24, y - 57], [x + 12, y - 52]]);
  polygon(g, snow, [[x + 10, y - 58], [x + 24, y - 65], [x + 39, y - 58], [x + 46, y - 44], [x + 36, y - 53], [x + 24, y - 60], [x + 12, y - 55]]);
  polygon(g, snow, [[x - 9, y - 59], [x, y - 62], [x + 10, y - 60], [x + 6, y - 58], [x - 6, y - 57]]);
  // the frozen pool, ringed by drifts that blend into the snowy ground
  oval(g, iceDeep, x, y - 9, 24, 6);
  oval(g, ice, x, y - 10, 21, 4);
  rect(g, iceLight, x - 12, y - 11, 9, 1);
  rect(g, iceLight, x + 4, y - 9, 6, 1);
  pixelLine(g, iceDeep, x - 4, y - 12, x + 3, y - 8);
  for (const [dx, rx] of [[-40, 14], [-26, 9], [27, 10], [41, 13]]) {
    oval(g, snowShade, x + dx, y - 5, rx, 4);
    oval(g, snow, x + dx - 1, y - 6, rx - 2, 3);
  }
  return {img: canvas, ox: 56, oy: 80};
}

// ---- market ----
function lampPost(g, x, y) {
  rect(g, '#29364b55', x - 5, y - 1, 10, 3);
  rect(g, '#3d3a4f', x - 1, y - 30, 3, 30);
  rect(g, '#3d3a4f', x - 3, y - 2, 7, 2);
  rect(g, '#493b49', x - 5, y - 38, 11, 9);
  rect(g, '#ffd08a', x - 3, y - 36, 7, 5);
  rect(g, '#3d3a4f', x - 6, y - 40, 13, 2);
  rect(g, '#e8eef6', x - 5, y - 42, 11, 2);
}

const awningStripes = {wool: '#a66c8d', bread: '#c08a52', bells: '#5f8a8f', cocoa: '#b15c72', candles: '#c9a04f', toys: '#6f8a5a', ornaments: '#5a6f9a', chestnuts: '#8a5a3a', wreaths: '#3f6b52'};
const stallTops = {wool: '#d6c2c9', bread: '#efe2cf', bells: '#d4e0dc', cocoa: '#ecd4cf', candles: '#f2e6c8', toys: '#e4e8d4', ornaments: '#dfe4f2', chestnuts: '#efdcc8', wreaths: '#f2e8d8'};
const vendorLook = {wool: 5, bread: 6, bells: 7, cocoa: 8, candles: 1, toys: 2, ornaments: 4, chestnuts: 3, wreaths: 0};

function stallIcon(g, id, x, y) {
  if (id === 'wool') {
    rect(g, '#c8445a', x - 2, y - 3, 4, 4); rect(g, '#c8445a', x + 1, y - 4, 2, 2); rect(g, '#f2d6a0', x - 2, y + 1, 4, 1);
  } else if (id === 'bread') {
    oval(g, '#c08a52', x, y, 4, 2); rect(g, '#8a5a34', x - 2, y - 1, 1, 1); rect(g, '#8a5a34', x + 1, y - 1, 1, 1);
  } else if (id === 'bells') {
    disc(g, '#e2a93a', x, y, 2); rect(g, '#e2a93a', x - 3, y + 1, 6, 1);
  } else if (id === 'ornaments') {
    disc(g, '#4e6f9a', x, y, 2); rect(g, '#c9a04f', x, y - 3, 1, 1); rect(g, '#dfe8ff', x - 1, y - 1, 1, 1);
  } else if (id === 'chestnuts') {
    oval(g, '#7a4a2a', x, y, 3, 2); rect(g, '#e9c78a', x - 1, y - 1, 2, 1);
  } else if (id === 'wreaths') {
    disc(g, '#3f6b52', x, y, 3); disc(g, '#d8b98a', x, y, 1); rect(g, '#c8445a', x - 1, y + 2, 2, 2);
  } else if (id === 'candles') {
    rect(g, '#f2e8d4', x - 1, y - 1, 2, 4); rect(g, '#ffb35c', x - 1, y - 3, 2, 2);
  } else if (id === 'toys') {
    rect(g, '#c8445a', x - 3, y - 1, 6, 3); rect(g, '#e8b04a', x - 1, y - 3, 2, 2); rect(g, '#3a2f40', x - 3, y + 2, 2, 1); rect(g, '#3a2f40', x + 1, y + 2, 2, 1);
  } else {
    rect(g, '#b84f59', x - 2, y - 2, 4, 4); rect(g, '#b84f59', x + 2, y - 1, 1, 2); rect(g, '#f4e8dc', x - 2, y - 3, 4, 1);
  }
}

export function stall(g, id, x, y, time = 0, still = false) {
  const stripe = awningStripes[id];
  rect(g, '#25394e38', x - 37, y - 2, 74, 4);
  // back posts and the stallholder behind the counter
  rect(g, '#5a4048', x - 34, y - 47, 3, 47);
  rect(g, '#5a4048', x + 31, y - 47, 3, 47);
  rect(g, '#3a2f40', x - 31, y - 40, 62, 22);
  villager(g, vendorLook[id], x + (id === 'bells' ? 8 : -6), y - 8, {upper: true, flip: id === 'bells' ? -1 : 1});
  // goods hanging under the awning
  if (id === 'wool') {
    pixelLine(g, '#d9c39a', x - 22, y - 31, x + 22, y - 31);
    const colors = ['#c8445a', '#f2d6a0', '#6f9a6a', '#c8445a', '#f2d6a0', '#6f9a6a', '#c8445a'];
    colors.forEach((color, i) => {
      const mx = x - 20 + i * 6.5;
      rect(g, color, mx, y - 30, 4, 5);
      rect(g, color, mx + 3, y - 29, 2, 2);
      rect(g, '#fff4e6', mx, y - 26, 4, 1);
    });
  }
  if (id === 'bells') {
    for (let i = 0; i < 5; i++) {
      const bx = x - 18 + i * 9;
      const sway = still ? 0 : Math.round(Math.sin(time * 2.5 + i) * 1);
      rect(g, '#c8445a', bx + sway, y - 33, 1, 3);
      disc(g, '#e2a93a', bx + sway, y - 27, 2);
      rect(g, '#ffd36b', bx - 1 + sway, y - 28, 1, 1);
      rect(g, '#7a4a22', bx + sway, y - 25, 1, 1);
    }
  }
  // counter
  rect(g, '#6b4a42', x - 33, y - 16, 66, 16);
  rect(g, '#8c5b56', x - 33, y - 16, 66, 3);
  for (let i = -31; i < 33; i += 8) rect(g, '#5a3d3a', x + i, y - 12, 1, 12);
  rect(g, stripe, x - 33, y - 9, 66, 3);
  rect(g, '#d5aa80', x - 34, y - 17, 68, 2);
  // goods on the counter
  if (id === 'wool') {
    disc(g, '#c8445a', x - 14, y - 20, 3); disc(g, '#6f9a6a', x - 7, y - 20, 3); disc(g, '#f2d6a0', x + 12, y - 20, 3);
    pixelLine(g, '#e8d6b0', x + 14, y - 20, x + 19, y - 17);
  }
  if (id === 'bread') {
    for (const lx of [x - 14, x - 2, x + 10]) {
      oval(g, '#b8743f', lx, y - 20, 5, 3);
      oval(g, '#d9984e', lx - 1, y - 21, 3, 1);
      rect(g, '#8a5a34', lx - 2, y - 21, 1, 1); rect(g, '#8a5a34', lx + 1, y - 21, 1, 1);
    }
    rect(g, '#f4eee2', x + 18, y - 28, 6, 7);
    rect(g, '#9a9088', x + 19, y - 26, 4, 1); rect(g, '#9a9088', x + 19, y - 24, 3, 1);
    rect(g, '#c8445a', x + 20, y - 29, 2, 1);
  }
  if (id === 'bells') {
    rect(g, '#9a6a4a', x - 18, y - 22, 8, 5); rect(g, '#c8445a', x - 15, y - 22, 2, 5);
    rect(g, '#6f9a6a', x + 4, y - 21, 7, 4);
  }
  if (id === 'candles') {
    [[-18, 8], [-12, 5], [-6, 10], [4, 6], [10, 9], [16, 4]].forEach(([dx, tall], i) => {
      rect(g, ['#f2e8d4', '#e9c78a', '#c8584e'][i % 3], x + dx, y - 17 - tall, 3, tall);
      rect(g, '#ffd08a', x + dx + 1, y - 19 - tall, 1, 2);
      glow(g, x + dx + 1, y - 19 - tall, 5, '#ffcf7a55');
    });
  }
  if (id === 'toys') {
    rect(g, '#c8445a', x - 18, y - 21, 9, 4); rect(g, '#3a2f40', x - 17, y - 18, 2, 1); rect(g, '#3a2f40', x - 12, y - 18, 2, 1);
    rect(g, '#8a5a34', x - 4, y - 24, 6, 7); disc(g, '#e9c78a', x - 1, y - 26, 2);
    rect(g, '#4e6f9a', x + 8, y - 22, 6, 5); rect(g, '#e8b04a', x + 10, y - 25, 2, 3);
  }
  if (id === 'ornaments') {
    pixelLine(g, '#d9c39a', x - 22, y - 31, x + 22, y - 31);
    ['#c8445a', '#4e6f9a', '#e8b04a', '#6f9a6a', '#a66c8d', '#4e6f9a'].forEach((color, i) => {
      const bx = x - 19 + i * 7.5, drop = 3 + (i % 2) * 3;
      rect(g, '#d9c39a', bx, y - 30, 1, drop);
      disc(g, color, bx, y - 27 + drop, 2);
      rect(g, '#ffffff', bx - 1, y - 28 + drop, 1, 1);
    });
    for (const [dx, color] of [[-14, '#c8445a'], [-6, '#e8b04a'], [8, '#6f9a6a'], [15, '#4e6f9a']]) {
      disc(g, color, x + dx, y - 20, 2);
      rect(g, '#ffffff', x + dx - 1, y - 21, 1, 1);
    }
  }
  if (id === 'chestnuts') {
    rect(g, '#3a3440', x - 16, y - 22, 16, 6);
    rect(g, '#2a2430', x - 18, y - 23, 20, 2);
    glow(g, x - 8, y - 20, 9, '#ff9a4a66');
    for (const dx of [-14, -10, -6, -2]) { oval(g, '#7a4a2a', x + dx, y - 24, 2, 1); rect(g, '#e9c78a', x + dx, y - 25, 1, 1); }
    for (const dx of [6, 11, 16]) { rect(g, '#d8c29a', x + dx - 2, y - 23, 4, 6); rect(g, '#a8845a', x + dx - 2, y - 23, 4, 1); }
  }
  if (id === 'wreaths') {
    for (const [dx, dy] of [[-16, -28], [0, -29], [16, -28]]) {
      for (let a = 0; a < 12; a++) {
        const angle = a / 12 * Math.PI * 2;
        rect(g, a % 3 ? '#3f6b52' : '#5c8a63', x + dx + Math.cos(angle) * 4 - 1, y + dy + Math.sin(angle) * 4 - 1, 2, 2);
      }
      rect(g, '#c8445a', x + dx - 1, y + dy + 3, 3, 2);
    }
    for (const dx of [-12, 2, 14]) { rect(g, '#3f6b52', x + dx - 3, y - 20, 7, 3); rect(g, '#c8445a', x + dx, y - 21, 1, 1); }
  }
  if (id === 'cocoa') {
    rect(g, '#5a4a52', x - 18, y - 26, 12, 9); rect(g, '#3a2f40', x - 19, y - 27, 14, 2);
    for (const mx of [x - 2, x + 5, x + 12, x + 19]) {
      rect(g, '#b84f59', mx - 2, y - 21, 4, 4); rect(g, '#f4e8dc', mx - 2, y - 22, 4, 1);
    }
  }
  // scalloped striped awning with warm lights
  rect(g, '#e8eef6', x - 37, y - 56, 74, 3);
  for (let i = 0; i < 12; i++) {
    const color = i % 2 ? stripe : stallTops[id];
    rect(g, color, x - 36 + i * 6, y - 53, 6, 10);
    disc(g, color, x - 33 + i * 6, y - 43, 2);
  }
  for (let i = 0; i < 11; i++) {
    const on = still || Math.sin(time * 2 + i * 1.3 + x) > -.7;
    if (on) glow(g, x - 30 + i * 6, y - 40, 5, '#ffcf7a55');
    rect(g, on ? '#ffd08a' : '#a88a6a', x - 31 + i * 6, y - 41, 2, 2);
  }
  // hanging sign
  rect(g, '#5a4048', x + 33, y - 53, 8, 1);
  rect(g, '#5a4048', x + 37, y - 53, 1, 3);
  rect(g, '#8a5f4f', x + 33, y - 50, 9, 8);
  rect(g, '#d8b98a', x + 34, y - 49, 7, 6);
  stallIcon(g, id, x + 37, y - 46);
}

export function stallCorners(object) {
  return [[object.x - 36, object.y - 54], [object.x + 36, object.y - 54]];
}

// The square's own tree: a big fir hung with warm lights and a star.
function marketTree(g, x, y, palette, time, still) {
  const size = 110;
  fir(g, x, y, size, '#1f3d3a', '#2f5a4c', '#dfe8f0');
  const warm = ['#ffcf7a', '#ffb35c', '#ffd9a0', '#f2a68a'];
  for (let k = 0; k < 44; k++) {
    const row = 10 + (k * 37) % Math.floor(size * .76);
    const tier = Math.floor(row / (size * .25));
    const spread = Math.floor(1 + tier * size * .077 + (row % (size * .25)) * .66);
    const bx = x - spread + 2 + ((k * 53) % Math.max(1, spread * 2 - 3));
    const by = y - size + row;
    const on = still || Math.sin(time * 2.4 + k * 1.9) > -.6;
    if (on) glow(g, bx, by, 4, '#ffcf7a66');
    rect(g, on ? warm[k % 4] : '#a88a6a', bx, by, 1, 1);
  }
  glow(g, x, y - size + 1, 10, '#ffe7a8aa');
  polygon(g, '#ffd36b', [[x, y - size - 5], [x + 2, y - size], [x + 5, y - size], [x + 2, y - size + 2], [x + 3, y - size + 5], [x, y - size + 3], [x - 3, y - size + 5], [x - 2, y - size + 2], [x - 5, y - size], [x - 2, y - size]]);
  const gifts = [
    [-26, 0, 8, 6, '#c8445a', '#f2d6a0'], [-17, 2, 7, 5, '#6f9a6a', '#c8445a'], [-9, -1, 9, 8, '#e8b04a', '#c8445a'],
    [1, 2, 7, 5, '#4e6f9a', '#f2d6a0'], [9, 0, 10, 7, '#a66c8d', '#f2d6a0'], [20, 2, 7, 6, '#c8445a', '#6f9a6a'],
    [-21, 6, 9, 6, '#f2d6a0', '#c8445a'], [-6, 7, 8, 5, '#c8445a', '#e8b04a'], [6, 6, 9, 6, '#6f9a6a', '#f2d6a0'],
  ];
  for (const [dx, dy, w, h, color, ribbon] of gifts) {
    const top = y + dy - h + 2;
    rect(g, color, x + dx, top, w, h);
    rect(g, '#00000022', x + dx + w - 2, top, 2, h);
    rect(g, ribbon, x + dx + Math.floor(w / 2), top, 1, h);
    rect(g, ribbon, x + dx, top + Math.floor(h / 2), w, 1);
    rect(g, ribbon, x + dx + Math.floor(w / 2) - 1, top - 1, 3, 1);
  }
}

function insidePolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function strongbox(g, x, y, open) {
  rect(g, '#25394e38', x - 10, y - 1, 20, 3);
  rect(g, '#6b4636', x - 8, y - 9, 16, 9);
  rect(g, '#8a5c44', x - 7, y - 8, 14, 2);
  rect(g, '#4a4a5a', x - 8, y - 6, 16, 1);
  rect(g, '#4a4a5a', x - 5, y - 9, 1, 9);
  rect(g, '#4a4a5a', x + 4, y - 9, 1, 9);
  if (open) {
    rect(g, '#2a1f28', x - 7, y - 10, 14, 2);
    rect(g, '#6b4636', x - 8, y - 17, 16, 6);
    rect(g, '#4a4a5a', x - 8, y - 12, 16, 1);
  } else {
    rect(g, '#7a5040', x - 8, y - 12, 16, 4);
    rect(g, '#4a4a5a', x - 8, y - 12, 16, 1);
    rect(g, '#e2b04a', x - 1, y - 8, 3, 3);
    rect(g, '#7a4a22', x, y - 7, 1, 1);
  }
  rect(g, '#e8eef6', x - 8, y - (open ? 18 : 13), 16, 1);
}

// ---- grove lanterns ----
const symbols = {
  star: ['..#..', '.###.', '#####', '.#.#.', '#...#'],
  leaf: ['...##', '..###', '.###.', '###..', '#....'],
  snowflake: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
  bell: ['..#..', '.###.', '.###.', '#####', '..#..'],
  moon: ['.###.', '##...', '#....', '##...', '.###.'],
  heart: ['##.##', '#####', '#####', '.###.', '..#..'],
};

export function symbolIcon(g, symbol, x, y, color, scale = 1) {
  symbols[symbol].forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '#') rect(g, color, x + i * scale, y + j * scale, scale, scale);
  }));
}

function lanternPost(g, x, y, lit, symbol) {
  rect(g, '#29364b55', x - 5, y - 1, 10, 3);
  rect(g, '#4d4151', x - 1, y - 26, 3, 26);
  rect(g, '#4d4151', x - 3, y - 1, 7, 1);
  if (lit) glow(g, x, y - 22, 20, '#ffc48e77');
  rect(g, '#3d3443', x - 6, y - 33, 13, 13);
  rect(g, lit ? '#ffc87a' : '#5d6077', x - 5, y - 31, 11, 10);
  if (lit) rect(g, '#ffe5b2', x - 3, y - 30, 3, 3);
  rect(g, '#3d3443', x - 7, y - 35, 15, 2);
  rect(g, '#d6d4e3', x - 6, y - 37, 13, 2);
  if (symbol) {
    rect(g, '#8a6a52', x - 4, y - 16, 9, 8);
    symbolIcon(g, symbol, x - 2, y - 15, lit ? '#ffe3a8' : '#3a2f33');
    symbolIcon(g, symbol, x - 2, y - 31, lit ? '#b36a2e' : '#9ea3bf');
  }
}

// ---- signs, scraps, markers ----
function signPost(g, x, y) {
  rect(g, '#29364b55', x - 7, y - 1, 14, 3);
  rect(g, '#5a4048', x - 1, y - 18, 3, 18);
  rect(g, '#6f4a44', x - 9, y - 22, 19, 10);
  rect(g, '#9a6a52', x - 8, y - 21, 17, 8);
  rect(g, '#6f4a44', x - 6, y - 19, 12, 1);
  rect(g, '#6f4a44', x - 6, y - 16, 9, 1);
  rect(g, '#e8eef6', x - 9, y - 23, 19, 2);
}

function scrapPost(g, x, y, time, still) {
  rect(g, '#29364b55', x - 5, y - 1, 10, 3);
  rect(g, '#5a4048', x - 1, y - 16, 3, 16);
  const flutter = still ? 0 : Math.round(Math.sin(time * 5 + x) * 1);
  polygon(g, '#f2e8d4', [[x + 2, y - 15], [x + 10 + flutter, y - 14], [x + 9, y - 7 + flutter], [x + 2, y - 8]]);
  rect(g, '#9a8f80', x + 4, y - 12, 4, 1);
  rect(g, '#9a8f80', x + 4, y - 10, 3, 1);
  rect(g, '#c8445a', x + 1, y - 14, 2, 2);
}

function markerStone(g, x, y) {
  rect(g, '#29364b55', x - 9, y - 1, 18, 3);
  polygon(g, '#444d70', [[x - 8, y], [x - 8, y - 16], [x - 4, y - 21], [x + 4, y - 21], [x + 8, y - 16], [x + 8, y]]);
  polygon(g, '#62678d', [[x - 6, y - 2], [x - 6, y - 15], [x - 3, y - 19], [x + 3, y - 19], [x + 6, y - 15], [x + 6, y - 2]]);
  for (const [sx, sy] of [[-3, -14], [1, -12], [3, -8], [-2, -6], [4, -15]]) rect(g, '#dfe3f6', x + sx, y + sy, 1, 1);
  rect(g, '#bbbfdb', x - 4, y - 22, 8, 1);
}

// ---- gates, fences and tracks (Lodge Approach) ----
// A gate hung between two sturdy posts in the fence. Open, it swings back against its post.
function gate(g, x, y, open) {
  const wood = '#7a5444', dark = '#4e3640', light = '#a3735a', snow = '#e8eef6';
  rect(g, '#29364b55', x - 16, y - 1, 32, 3);
  for (const side of [-1, 1]) {
    rect(g, dark, x + side * 14 - 2, y - 20, 4, 20);
    rect(g, snow, x + side * 14 - 2, y - 22, 4, 2);
  }
  rect(g, dark, x - 14, y - 22, 28, 2);
  rect(g, snow, x - 15, y - 24, 30, 2);
  if (open) {
    rect(g, wood, x - 12, y - 17, 3, 15);
    rect(g, light, x - 11, y - 16, 1, 13);
    rect(g, '#8a6a52', x - 9, y - 2, 21, 2);
  } else {
    rect(g, wood, x - 12, y - 17, 24, 15);
    for (let i = -11; i < 12; i += 4) rect(g, light, x + i, y - 16, 2, 13);
    rect(g, dark, x - 12, y - 13, 24, 1);
    rect(g, dark, x - 12, y - 7, 24, 1);
    pixelLine(g, dark, x - 11, y - 4, x + 10, y - 15);
    rect(g, '#d4ab74', x + 8, y - 10, 2, 2);
    rect(g, snow, x - 12, y - 18, 24, 1);
  }
}

function denSprite(kind) {
  const canvas = layer(28, 18);
  const g = canvas.getContext('2d');
  if (kind === 'burrow') {
    // A snowy mound with a round hole: a hare's burrow.
    oval(g, '#25394e30', 14, 16, 12, 2);
    oval(g, '#c9d2e2', 14, 12, 12, 5);
    oval(g, '#e8eef6', 14, 10, 10, 4);
    oval(g, '#2c2a3c', 14, 13, 4, 3);
    rect(g, '#5b6587', 7, 9, 2, 1); rect(g, '#5b6587', 20, 10, 2, 1);
  } else {
    // A rocky den with a dark entrance and snow on top: a fox's den.
    polygon(g, '#4e5672', [[2, 17], [5, 7], [12, 3], [21, 4], [26, 17]]);
    polygon(g, '#6b7494', [[6, 9], [12, 4], [20, 5], [16, 9]]);
    polygon(g, '#e8eef6', [[5, 7], [12, 2], [21, 3], [23, 6], [14, 6]]);
    oval(g, '#1c1a28', 14, 14, 5, 4);
    rect(g, '#1c1a28', 9, 14, 10, 4);
  }
  return {img: canvas, ox: 14, oy: 17};
}

function fenceSection(g, ax, ay, bx, by) {
  const wood = '#7a5444', dark = '#4e3640', snow = '#e8eef6';
  if (Math.abs(bx - ax) < Math.abs(by - ay)) {
    // Running toward or away from the viewer: the rails stack into one band.
    const steps = Math.ceil(Math.abs(by - ay));
    for (let i = 0; i <= steps; i++) {
      const x = ax + (bx - ax) * i / steps, y = ay + (by - ay) * i / steps;
      rect(g, dark, x - 3, y - 11, 6, 3);
      rect(g, wood, x - 2, y - 11, 4, 2);
      rect(g, dark, x - 3, y - 6, 6, 3);
      rect(g, wood, x - 2, y - 6, 4, 2);
      rect(g, snow, x - 2, y - 12, 4, 1);
    }
    rect(g, '#29364b55', bx - 4, by - 1, 8, 3);
    rect(g, dark, bx - 3, by - 16, 6, 16);
    rect(g, '#a3735a', bx - 2, by - 15, 1, 14);
    rect(g, snow, bx - 3, by - 18, 6, 3);
    return;
  }
  pixelLine(g, wood, ax, ay - 11, bx, by - 11, 2);
  pixelLine(g, wood, ax, ay - 6, bx, by - 6, 2);
  pixelLine(g, snow, ax, ay - 12, bx, by - 12);
  rect(g, dark, bx - 1, by - 14, 3, 14);
  rect(g, snow, bx - 1, by - 15, 3, 1);
}

function drawTracks(g, kind, path) {
  const ink = '#4f5878aa';
  const pale = '#5b6587aa';
  const spacing = {boots: 13, hare: 24, fox: 11}[kind];
  const segments = path.slice(1).map((point, i) => [path[i], point]);
  let carry = 6;
  let count = 0;
  for (const [[ax, ay], [bx, by]] of segments) {
    const length = Math.hypot(bx - ax, by - ay);
    const dx = (bx - ax) / length, dy = (by - ay) / length;
    const nx = -dy, ny = dx;
    for (let d = carry; d < length - 4; d += spacing) {
      const x = ax + dx * d, y = ay + dy * d;
      if (kind === 'boots') {
        const side = count % 2 ? 1 : -1;
        const px = x + nx * 3 * side, py = y + ny * 3 * side;
        rect(g, ink, px, py, 2, 2);
        rect(g, ink, px + dx * 3, py + dy * 3, 2, 2);
        rect(g, pale, px + dx * 5, py + dy * 5, 2, 1);
      } else if (kind === 'hare') {
        for (const side of [-1, 1]) {
          for (let k = 0; k < 4; k++) rect(g, ink, x + nx * 3 * side + dx * (6 + k), y + ny * 3 * side + dy * (6 + k), 2, 1);
        }
        rect(g, ink, x, y, 2, 2);
        rect(g, ink, x - dx * 3, y - dy * 3, 2, 2);
      } else {
        rect(g, ink, x, y, 2, 2);
        rect(g, pale, x + dx * 3 + nx, y + dy * 3 + ny, 1, 1);
        rect(g, pale, x + dx * 3 - nx, y + dy * 3 - ny, 1, 1);
        rect(g, pale, x + dx * 4, y + dy * 4, 1, 1);
      }
      count++;
      carry = d + spacing - length;
    }
    carry = Math.max(0, carry);
  }
}

const segmentGap = (x, y, [ax, ay], [bx, by]) => {
  const length = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
};

export function riverPath(river, height) {
  const x = river.x;
  return [[x + 16, -20], [x - 10, 90], [x, river.bridgeY], [x - 9, 330], [x + 17, 520], [x - 6, 700], [x + 4, height + 30]];
}

// ---- the landscape: a baked ground layer plus y-sorted sprites ----
export function landscape(area, index) {
  const {w: width, h: height} = areaSize(area);
  const canvas = layer(width, height);
  const g = canvas.getContext('2d');
  const rng = random(2023 + index * 668);
  const [base, mid, pale, dark, green] = area.palette;
  const obstacles = [];
  const sprites = [];
  const dynamic = [];
  const chimneys = [];
  const glows = [];
  const crystals = [];
  const fences = [];
  const gates = [];

  rect(g, base, 0, 0, width, height);
  for (let i = 0; i < 1250 * width * height / (1280 * 810); i++) {
    const x = rng() * width, y = rng() * height;
    rect(g, i % 4 ? mid : pale, x, y, 7 + rng() * 29, 2 + rng() * 4);
    if (i % 3 === 0) rect(g, base, x + 6, y + 3, 28, 2);
  }
  const paths = [area.route, ...(area.paths ?? [])];
  for (const path of paths) route(g, path, mid, path === area.route ? 42 : 30);
  for (const path of paths) route(g, path, pale, path === area.route ? 24 : 16);
  const nearPath = (x, y, gap) => paths.some(path => path.slice(1).some((point, j) => segmentGap(x, y, path[j], point) < gap));
  const reserved = [...area.props, area.spawn];

  if (area.river) {
    const line = riverPath(area.river, height);
    route(g, line, pale, 62);
    route(g, line, area.style === 'mill' ? '#497c94' : '#405a7d', 44);
    for (let i = 0; i < 130; i++) rect(g, '#a3cada70', area.river.x - 10 + rng() * 25, rng() * height, 8 + rng() * 8, 1);
    const {x, bridgeY} = area.river;
    obstacles.push({x: x - 36, y: 0, w: 66, h: bridgeY - 18}, {x: x - 36, y: bridgeY + 18, w: 66, h: height - bridgeY - 18});
  }
  // A raised ledge with a cliff face: the stream crosses it, falls as the icefall, and flows away.
  const ledge = area.ledge;
  const rimY = x => {
    if (!ledge) return -Infinity;
    const rim = ledge.rim;
    for (let i = 0; i < rim.length - 1; i++) {
      const [ax, ay] = rim[i], [bx, by] = rim[i + 1];
      if (x <= ax && x >= bx) return ay + (by - ay) * (ax - x) / (ax - bx || 1);
    }
    return -Infinity;
  };
  // true for spots on the cliff face, its foot, or in the stream, where nothing should stand
  const offLimits = (x, y, size = 0) => {
    if (!ledge) return false;
    const r = rimY(x);
    if (r > -Infinity && y > r - 8 && y < r + ledge.cliff + 12 + size * .3) return true;
    const near = (line, gap) => line.slice(1).some((p, j) => segmentGap(x, y, line[j], p) < gap);
    return near(ledge.upper, 18) || near(ledge.lower, 30);
  };
  if (ledge) {
    const {rim, cliff, upper, lower} = ledge;
    const foot = rim.map(([x, y]) => [x, y + cliff]);
    // cliff face: dark rock with lighter ledges and cracks
    polygon(g, '#30364f', [...rim, ...foot.slice().reverse()]);
    polygon(g, '#444d70', [...rim, ...rim.map(([x, y]) => [x, y + cliff * .55]).reverse()]);
    for (let x = 4; x < rim[0][0] - 4; x += 9) {
      const r = rimY(x);
      if (rng() < .55) rect(g, '#565f86', x, r + 6 + rng() * 14, 5 + rng() * 6, 2);
      if (rng() < .4) rect(g, '#262b42', x + 2, r + 22 + rng() * 14, 1, 6 + rng() * 6);
    }
    // a soft drift of snow banked against the foot of the cliff
    for (let x = 0; x < rim[0][0]; x += 14) oval(g, pale, x + 7, rimY(x + 7) + cliff - 1, 12, 4);
    // the ledge top: fresh snow
    polygon(g, pale, [[0, 0], ...rim]);
    for (let i = 0; i < 70; i++) {
      const x = rng() * rim[0][0], y = rng() * 90;
      if (y < rimY(x) - 4) rect(g, i % 3 ? mid : base, x, y, 8 + rng() * 16, 2);
    }
    // snow lip curling over the edge, with icicles beneath
    for (let x = 0; x < rim[0][0]; x += 2) {
      const r = rimY(x);
      rect(g, '#e8ecf8', x, r - 1, 2, 3 + ((x * 7) % 5 === 0 ? 1 : 0));
      if (x % 11 === 3) rect(g, '#c6cce6', x, r + 3, 1, 3 + (x % 3));
    }
    // the stream on the ledge, and on below the falls
    for (const [line, w] of [[upper, 22], [lower, 30]]) {
      route(g, line, '#dfe3f6', w + 10);
      route(g, line, '#405a7d', w);
      route(g, line, '#56739a', w - 10);
    }
    for (const line of [upper, lower]) {
      for (let i = 0; i < 26; i++) {
        const j = Math.floor(rng() * (line.length - 1)), t = rng();
        const [ax, ay] = line[j], [bx, by] = line[j + 1];
        rect(g, '#a3cada90', ax + (bx - ax) * t - 4 + rng() * 6, ay + (by - ay) * t - 3 + rng() * 6, 5 + rng() * 6, 1);
      }
    }
    // you can't climb the cliff, wade the stream, or stand on the ledge
    for (let x = 0; x < rim[0][0]; x += 8) obstacles.push({x, y: 0, w: 8, h: Math.max(rimY(x), rimY(x + 8)) + cliff - 6, solid: true, ledge: true});
    for (let j = 0; j < lower.length - 1; j++) {
      const [ax, ay] = lower[j], [bx, by] = lower[j + 1];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 10);
      for (let k = 0; k <= steps; k++) {
        const px = ax + (bx - ax) * k / steps, py = ay + (by - ay) * k / steps;
        obstacles.push({x: px - 12, y: py - 9, w: 24, h: 16, ledge: true});
      }
    }
  }
  if (area.style === 'woods') {
    // A fallen trunk lying in the snow
    polygon(g, '#51414b', [[690, 262], [770, 286], [784, 278], [702, 254]]);
    polygon(g, '#8c6159', [[691, 257], [771, 281], [784, 274], [703, 252]]);
    polygon(g, pale, [[695, 252], [777, 275], [786, 271], [707, 249]]);
    rect(g, '#c29479', 778, 277, 8, 6);
    rect(g, '#704c4b', 781, 278, 3, 3);
    obstacles.push({x: 692, y: 252, w: 92, h: 22});
  }
  if (area.style === 'market') {
    // Cobblestones with snow in the gaps, a ring of pale stones round the tree, and a kerb.
    polygon(g, '#9eabbe', area.square);
    g.save();
    g.beginPath();
    area.square.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.clip();
    const stones = ['#8592a6', '#8b98ab', '#808da1', '#8f9caf'];
    const [cx, cy] = area.tree;
    for (let y = 120, row = 0; y < 600; y += 8, row++) {
      for (let x = 130 + (row % 2) * 6; x < 860; x += 12) {
        const ring = Math.hypot((x - cx) / 1.9, y - cy);
        const color = ring > 30 && ring < 38 ? '#b4c0d0' : stones[Math.floor(rng() * stones.length)];
        oval(g, color, x, y, 5, 3);
        rect(g, '#9eabbe', x - 3, y - 3, 5, 1);
        if (rng() < .04) rect(g, '#dfe7f1', x - 2, y - 1, 4, 2);
      }
    }
    g.restore();
    g.strokeStyle = '#4d5a70';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.beginPath();
    area.square.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
    g.stroke();
    g.strokeStyle = '#a9b6c8';
    g.lineWidth = 1;
    g.stroke();
    for (const [x, y] of area.lampposts) {
      dynamic.push({x, y, w: 16, h: 44, draw: c => lampPost(c, x, y)});
      glows.push({x, y: y - 33, r: 22});
      obstacles.push({x: x - 3, y: y - 4, w: 7, h: 4});
    }
    const [tx, ty] = area.tree;
    dynamic.push({x: tx, y: ty + 8, w: 70, h: 130, draw: (c, time, progress, still) => marketTree(c, tx, ty, area.palette, time, still)});
    obstacles.push({x: tx - 30, y: ty - 8, w: 60, h: 16});
    glows.push({x: tx, y: ty - 50, r: 26});
    for (const object of area.props) {
      if (object.kind === 'stall') obstacles.push({x: object.x - 35, y: object.y - 16, w: 70, h: 13, solid: true});
      if (object.kind === 'strongbox') obstacles.push({x: object.x - 8, y: object.y - 8, w: 16, h: 6});
      if (object.kind === 'npc' && !object.walk) obstacles.push({x: object.x - 4, y: object.y - 5, w: 8, h: 4});
    }
  }
  if (area.style === 'home') {
    for (const {kind, path} of area.tracks) drawTracks(g, kind, path);
    // One long split-rail fence round the lodge grounds, with a gap at each gate.
    const gateProps = area.props.filter(object => object.kind === 'gate');
    const line = area.fence;
    for (let k = 1; k < line.length; k++) {
      const [ax, ay] = line[k - 1], [bx, by] = line[k];
      const length = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / length, uy = (by - ay) / length;
      // Split the run at any gate standing on it, so each piece ends right at a gate post.
      const cuts = gateProps.map(object => (object.x - ax) * ux + (object.y - ay) * uy)
        .filter((d, i) => d > -16 && d < length + 16 && Math.abs((gateProps[i].x - ax) * uy - (gateProps[i].y - ay) * ux) < 4)
        .sort((p, q) => p - q);
      const pieces = [];
      let from = 0;
      for (const d of cuts) { pieces.push([from, d - 15]); from = d + 15; }
      pieces.push([from, length]);
      for (const [d0, d1] of pieces) {
        if (d1 - d0 < 4) continue;
        const steps = Math.max(1, Math.round((d1 - d0) / 18));
        for (let i = 1; i <= steps; i++) {
          const p0 = d0 + (d1 - d0) * (i - 1) / steps, p1 = d0 + (d1 - d0) * i / steps;
          const [px, py, x, y] = [ax + ux * p0, ay + uy * p0, ax + ux * p1, ay + uy * p1];
          fences.push({x: (px + x) / 2, y: Math.max(py, y), w: Math.abs(x - px) + 6, h: 20, draw: c => fenceSection(c, px, py, x, y)});
        }
        for (let d = d0; d <= d1; d += 5) obstacles.push({x: ax + ux * d - 3, y: ay + uy * d - 4, w: 6, h: 5, solid: true});
      }
    }
    for (const object of gateProps) gates.push({id: object.id, box: {x: object.x - 16, y: object.y - 6, w: 32, h: 8}});
    // A hare's burrow and a fox's den just inside the fence, where the wrong tracks lead.
    for (const den of area.dens ?? []) {
      sprites.push({x: den.x, y: den.y, ...denSprite(den.kind)});
      obstacles.push({x: den.x - 9, y: den.y - 5, w: 18, h: 6, solid: true});
    }
  }

  for (const object of area.props) {
    if (object.kind === 'stone') obstacles.push({x: object.x - 15, y: object.y - 8, w: 30, h: 9, solid: true});
  }
  const house = area.lodge ?? area.shelter ?? area.mill;
  if (house) {
    const built = lodgeSprite(house.x, house.y, house.scale);
    sprites.push(built.sprite);
    chimneys.push(built.chimney);
    obstacles.push({...built.block, solid: true});
    for (const [wx, wy] of [[-36, -28], [21, -27], [-10, -50]]) glows.push({x: house.x + (wx + 6) * house.scale, y: house.y + (wy + 5) * house.scale, r: 18 * house.scale});
  }
  // The mill's waterwheel stands in the river beside the house, on an axle from its wall.
  const wheel = area.mill ? area.mill.wheel : null;
  if (wheel) {
    const wall = area.mill.x + 54 * area.mill.scale;
    dynamic.push({x: wheel.x, y: wheel.y + 18, w: 60, h: 40, draw: (c, time, progress, still) => millWheel(c, wheel.x, wheel.y, progress.cleared && !still ? time : 0, wall)});
  }

  // Pass scenery: the waterfall, moonstone crystals and cairns.
  const scenery = [];
  if (area.style === 'pass') {
    const {x, y} = area.waterfall;
    sprites.push({x, y, ...waterfallSprite()});
    obstacles.push({x: x - 46, y: y - 14, w: 92, h: 12});
    scenery.push({x, y, r: 70});
    const crystal = [crystalSprite(0), crystalSprite(3), crystalSprite(-2)];
    const cairn = cairnSprite();
    let placed = 0;
    for (let tries = 0; tries < 400 && placed < 26; tries++) {
      const cx = 30 + rng() * (width - 60), cy = 70 + rng() * (height - 90);
      if (nearPath(cx, cy, 34) || reserved.some(p => Math.abs(p.x - cx) < 40 && Math.abs(p.y - cy) < 44)
        || scenery.some(s => Math.hypot(s.x - cx, s.y - cy) < (s.r ?? 40))
        || offLimits(cx, cy, 30) || cy < rimY(cx) + 10) continue;
      const isCrystal = placed % 3 !== 2;
      sprites.push({x: cx, y: cy, ...(isCrystal ? crystal[placed % 3] : cairn)});
      obstacles.push({x: cx - 7, y: cy - 6, w: 14, h: 6});
      if (isCrystal) crystals.push({x: cx, y: cy});
      scenery.push({x: cx, y: cy});
      placed++;
    }
  }
  if (area.style === 'grove') {
    // Two extra always-lit posts at either end of the string of lights.
    for (const t of [.035, .97]) {
      const [x, y] = along(area.route, t, -34);
      dynamic.push({x, y, w: 16, h: 40, draw: c => lanternPost(c, x, y, true, null)});
      obstacles.push({x: x - 3, y: y - 4, w: 7, h: 4});
      scenery.push({x, y, r: 30});
    }
  }

  // ---- trees: dense walls at the edges, softer clusters inside ----
  const trees = [];
  const kept = [...scenery];
  for (let i = 0; i < 4200 && trees.length < 640; i++) {
    const x = 6 + rng() * (width - 12), y = 30 + rng() * (height - 28);
    const edge = Math.min(x, width - x, y, height - y);
    if (edge > 120 && rng() < .55) continue;
    const roll = rng();
    const giant = edge < 140 ? .3 : .12;
    const size = Math.round(roll < giant ? 60 + rng() * 30 : roll < giant + .35 ? 40 + rng() * 20 : 25 + rng() * 15);
    const spacing = 12 + size * .28;
    if (nearPath(x, y, 34) || nearPath(x, y - size * .5, 22)
      || reserved.some(p => Math.abs(p.x - x) < 26 + size * .3 && p.y > y - size * .95 - 4 && p.y < y + 6)
      || reserved.some(p => Math.abs(p.x - x) < 34 && Math.abs(p.y - y) < 46)
      || trees.some(tree => Math.hypot(tree.x - x, tree.y - y) < Math.max(spacing, 12 + tree.size * .28))
      || kept.some(s => Math.hypot(s.x - x, s.y - y) < (s.r ?? 30))
      || obstacles.some(o => !o.ledge && x > o.x - 14 && x < o.x + o.w + 14 && y > o.y - 10 && y < o.y + o.h + size * .6)
      || offLimits(x, y, size)
      || (area.fence && area.fence.slice(1).some((b, k) => segmentGap(x, y, area.fence[k], b) < 22))
      || (area.dens && area.dens.some(den => Math.hypot(den.x - x, den.y - y) < 26))
      || (area.style === 'market' && (insidePolygon(x, y, area.square) || area.square.some((point, j) => segmentGap(x, y, point, area.square[(j + 1) % area.square.length]) < 14)))) continue;
    trees.push({x, y, size, heavy: rng() < .3});
  }
  for (const tree of trees) {
    // A soft drift of snow around the trunk
    oval(g, '#25394e30', tree.x + 1, tree.y + 1, Math.round(tree.size * .3), 3);
    if (tree.size > 40) oval(g, pale, tree.x - 3, tree.y + 1, Math.round(tree.size * .18), 2);
    const look = area.style === 'pass' && tree.size < 30 && tree.heavy ? rockSprite(dark, mid, pale) : treeSprite(tree.size, dark, green, pale, tree.heavy);
    sprites.push({x: Math.round(tree.x), y: Math.round(tree.y), ...look});
    obstacles.push({x: tree.x - 6, y: tree.y - 10, w: 12, h: 11});
  }
  // Snowdrifts softening the path edges
  for (const path of paths) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const length = Math.hypot(bx - ax, by - ay);
      for (let d = 20; d < length; d += 46 + rng() * 40) {
        const side = rng() < .5 ? -1 : 1;
        const nx = -(by - ay) / length * side, ny = (bx - ax) / length * side;
        const x = ax + (bx - ax) * d / length + nx * (24 + rng() * 6);
        const y = ay + (by - ay) * d / length + ny * (24 + rng() * 6);
        oval(g, mid, x, y + 1, 9 + Math.round(rng() * 6), 3);
        oval(g, pale, x - 1, y, 7 + Math.round(rng() * 5), 2);
      }
    }
  }
  // Grove lights: posts in road order, from the first decorative post to the last.
  const posts = [];
  if (area.style === 'grove') {
    posts.push(along(area.route, .035, -34));
    for (const object of area.props.filter(object => object.kind === 'lamp')) posts.push([object.x, object.y]);
    posts.push(along(area.route, .97, -34));
  }
  const bunting = [];
  if (area.style === 'market') {
    const stalls = Object.fromEntries(area.props.filter(o => o.kind === 'stall').map(o => [o.id, o]));
    const [l1, l2] = area.lampposts.map(([x, y]) => [x, y - 40]);
    const corner = (stallObject, toward) => stallCorners(stallObject).sort((a, b) => Math.hypot(a[0] - toward[0], a[1] - toward[1]) - Math.hypot(b[0] - toward[0], b[1] - toward[1]))[0];
    const [tx, ty] = area.tree;
    const around = node => Array.isArray(node) ? Math.atan2(node[1] - ty, node[0] - tx) : Math.atan2(node.y - ty, node.x - tx);
    const nodes = [...Object.values(stalls), l1, l2].sort((a, b) => around(a) - around(b));
    const links = nodes.map((node, i) => [node, nodes[(i + 1) % nodes.length]]);
    const flags = ['#c8445a', '#e8b04a', '#6f9a6a', '#e07a4a', '#f2d6a0'];
    for (const [a, b] of links) {
      const pa = Array.isArray(a) ? a : corner(a, Array.isArray(b) ? b : [b.x, b.y]);
      const pb = Array.isArray(b) ? b : corner(b, pa);
      const length = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
      const sag = Math.min(26, length * .08);
      const rope = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        rope.push([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t + Math.sin(t * Math.PI) * sag]);
      }
      const count = Math.floor(length / 10);
      const hangs = [];
      for (let k = 1; k < count; k++) {
        const t = k / count;
        hangs.push({x: pa[0] + (pb[0] - pa[0]) * t, y: pa[1] + (pb[1] - pa[1]) * t + Math.sin(t * Math.PI) * sag, color: flags[k % flags.length]});
      }
      bunting.push({rope, hangs});
    }
  }

  return {canvas, obstacles, sprites, dynamic, fences, gates, chimneys, glows, crystals, posts, bunting, wheel};
}

function millWheel(g, x, y, time, wall) {
  rect(g, '#4e3640', wall, y - 2, x - wall, 4);
  rect(g, '#7a5444', wall, y - 2, x - wall, 1);
  disc(g, '#4a414f', x, y, 17);
  disc(g, '#5b5262', x, y, 15);
  for (let k = 0; k < 8; k++) {
    const angle = time * 1.6 + k * Math.PI / 4;
    pixelLine(g, '#8a9aa8', x, y, x + Math.cos(angle) * 15, y + Math.sin(angle) * 15, 2);
    rect(g, '#a8b6c2', x + Math.cos(angle) * 15 - 1, y + Math.sin(angle) * 15 - 1, 3, 3);
  }
  disc(g, '#3a3440', x, y, 3);
  // The lower part of the wheel dips into the river, with foam where the paddles churn.
  rect(g, '#497c94', x - 19, y + 9, 38, 10);
  rect(g, '#a3cada', x - 17, y + 9, 34, 1);
  if (time) for (let k = 0; k < 5; k++) rect(g, '#eef6fa', x - 14 + ((k * 7 + Math.floor(time * 20)) % 28), y + 10 + (k % 2), 3, 1);
}

// Draws one upright thing: a cached sprite or a drawing function.
export function drawSprite(g, sprite, time, progress, still) {
  if (sprite.img) g.drawImage(sprite.img, sprite.x - sprite.ox, sprite.y - sprite.oy);
  else sprite.draw(g, time, progress, still);
}

// True when a sprite could show inside the camera rectangle.
export function spriteVisible(sprite, cx, cy) {
  const w = sprite.img ? sprite.img.width : sprite.w;
  const h = sprite.img ? sprite.img.height : sprite.h;
  return sprite.x + w > cx - 10 && sprite.x - w < cx + view.width + 10 && sprite.y > cy - 10 && sprite.y - h < cy + view.height + 10;
}

// Ground-level animation, drawn before the sprites.
export function ambient(g, area, scene, time, still) {
  const t = still ? 0 : time;
  scene.crystals.forEach(({x, y}, i) => {
    g.globalAlpha = .25 + (.5 + .5 * Math.sin(t * 1.6 + i * 1.3)) * .35;
    glow(g, x, y - 20, 30, '#c4ccff');
    g.globalAlpha = 1;
  });
}

// Things you walk on: the woods footbridge and the mill walkway.
export function groundProps(g, area, progress) {
  if (area.style === 'woods') {
    const {bridgeY: py, x: river} = area.river;
    const start = area.crossing - 4, end = river + 50;
    for (let i = start; i < end; i += 6) {
      if (progress.cleared || i < start + 14 || i > end - 14) {
        rect(g, '#513d48', i, py - 8, 6, 16);
        rect(g, '#a77a62', i, py - 7, 5, 13);
      }
    }
    rect(g, '#513d48', start - 4, py - 10, 3, 20);
  }
  if (area.style === 'mill') {
    const {from, to, y} = area.walkway;
    for (let i = from; i < to; i += 6) {
      if (progress.cleared || i < from + 12 || i > to - 13) {
        rect(g, '#513d48', i, y - 8, 6, 16);
        rect(g, '#a77a62', i, y - 7, 5, 13);
      }
    }
  }
}

// Overhead things drawn after everyone: strings of lights, bunting, smoke and steam.
// Late in the journey the light changes: a warm sunset over Moonstone Pass, then dusk at the lodge,
// where the only light comes from windows, lanterns and the lamp you carry.
const shade = layer(view.width, view.height);
export function lighting(g, area, scene, cameraX, cameraY, time, still, lights = []) {
  const {width: w, height: h} = view;
  if (area.light === 'sunset') {
    g.save();
    g.globalCompositeOperation = 'multiply';
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#ffc79c');
    wash.addColorStop(1, '#d9a2b8');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    const sun = g.createRadialGradient(w * .85, -30, 10, w * .85, -30, w * .95);
    sun.addColorStop(0, 'rgba(255, 196, 120, .42)');
    sun.addColorStop(.5, 'rgba(255, 150, 100, .12)');
    sun.addColorStop(1, 'rgba(255, 140, 90, 0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
    g.restore();
  }
  if (area.light === 'dusk') {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#b0b9e0';
    g.fillRect(0, 0, w, h);
    g.restore();
    const s = shade.getContext('2d');
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, w, h);
    s.fillStyle = 'rgba(14, 18, 44, .38)';
    s.fillRect(0, 0, w, h);
    s.globalCompositeOperation = 'destination-out';
    const pools = [...scene.glows.map(light => ({x: light.x, y: light.y, r: light.r * 2.6})), ...lights];
    for (const light of pools) {
      const r = light.r * (still ? 1 : 1 + Math.sin(time * 5 + light.x) * .03);
      const x = light.x - cameraX, y = light.y - cameraY;
      if (x < -r || x > w + r || y < -r || y > h + r) continue;
      const fade = s.createRadialGradient(x, y, 0, x, y, r);
      fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
      fade.addColorStop(.55, 'rgba(0, 0, 0, .7)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      s.fillStyle = fade;
      s.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.drawImage(shade, 0, 0);
    for (const light of pools) glow(g, light.x - cameraX, light.y - cameraY, light.r * .8, '#ffb46a26');
  }
}

export function overhead(g, area, scene, time, still, props) {
  const t = still ? 0 : time;
  for (const chimney of scene.chimneys) {
    for (let i = 0; i < 6; i++) {
      const phase = (t * .3 + i / 6) % 1;
      const size = 3 + phase * 7;
      g.fillStyle = `rgba(226, 230, 240, ${(.5 * (1 - phase)).toFixed(3)})`;
      g.fillRect(Math.floor(chimney.x + Math.sin(phase * 5 + i) * 3 + phase * 12 - size / 2), Math.floor(chimney.y - phase * 46), size, size * .8);
    }
  }
  scene.glows.forEach(({x, y, r}, i) => glow(g, x, y, r + Math.sin(t * 3.1 + i * 1.7) * 2, '#ffc48e33'));
  // Warm lights strung between the grove lantern posts, following the road.
  const warm = ['#ffcf7a', '#ffb35c', '#ffd9a0', '#f2a68a'];
  scene.posts.slice(1).forEach(([bx, by], j) => {
    const [ax, ay] = scene.posts[j];
    const top = 35;
    const length = Math.hypot(bx - ax, by - ay);
    const sag = Math.min(18, length * .1);
    let px = ax, py = ay - top;
    const bulbs = Math.max(3, Math.floor(length / 13));
    for (let k = 1; k <= 24; k++) {
      const f = k / 24;
      const x = ax + (bx - ax) * f, y = ay - top + (by - ay) * f + Math.sin(f * Math.PI) * sag;
      pixelLine(g, '#3d3443', px, py, x, y);
      px = x; py = y;
    }
    for (let k = 1; k < bulbs; k++) {
      const f = k / bulbs;
      const x = ax + (bx - ax) * f, y = ay - top + (by - ay) * f + Math.sin(f * Math.PI) * sag + 2;
      const color = warm[(k + j) % warm.length];
      const flicker = still ? 1 : .75 + .25 * Math.sin(t * 3 + k * 1.7 + j);
      g.globalAlpha = flicker;
      glow(g, x, y, 6, color + '88');
      rect(g, color, x - 1, y - 1, 2, 2);
      g.globalAlpha = 1;
    }
  });
  for (const {rope, hangs} of scene.bunting) {
    rope.slice(1).forEach(([x, y], k) => pixelLine(g, '#4d4a62', rope[k][0], rope[k][1], x, y));
    hangs.forEach(({x, y, color}, i) => {
      const sway = still ? 0 : Math.sin(t * 2.2 + i * .6 + x * .01) * 1.2;
      polygon(g, color, [[x - 3, y], [x + 3, y], [x + sway, y + 7]]);
    });
  }
  if (area.style === 'market') {
    const cart = props.find(object => object.id === 'chestnuts');
    for (let i = 0; i < 6; i++) {
      const phase = (t * .35 + i / 6) % 1;
      const size = 2 + phase * 4;
      g.fillStyle = `rgba(214, 214, 226, ${(.45 * (1 - phase)).toFixed(3)})`;
      g.fillRect(Math.floor(cart.x - 8 + Math.sin(phase * 5 + i) * 3), Math.floor(cart.y - 28 - phase * 30), size, size);
    }
    const cocoa = props.find(object => object.id === 'cocoa');
    for (let i = 0; i < 5; i++) {
      const phase = (t * .45 + i / 5) % 1;
      g.fillStyle = `rgba(245, 240, 236, ${(.5 * (1 - phase)).toFixed(3)})`;
      g.fillRect(Math.floor(cocoa.x - 13 + Math.sin(phase * 6 + i) * 3), Math.floor(cocoa.y - 30 - phase * 22), 2, 3);
    }
    // Children trading snowballs
    const [a, b] = props.filter(object => object.child);
    if (a && b && !still) {
      const phase = (time * .7) % 2;
      const [from, to] = phase < 1 ? [a, b] : [b, a];
      const f = phase % 1;
      const x = from.x + (to.x - from.x) * f, y = from.y - 14 + (to.y - from.y) * f - Math.sin(f * Math.PI) * 16;
      disc(g, '#ffffff', x, y, 1);
    }
  }
}

export function prop(g, area, object, progress, time = 0, still = false) {
  const {kind, id, x, y} = object;
  if ((kind === 'wood' || kind === 'drift' || kind === 'rope' || kind === 'treat') && progress.found?.includes(id)) return;
  if (kind === 'drift') {
    polygon(g,'#d1e0ed',[[x-17,y],[x-13,y-6],[x-4,y-11],[x+7,y-12],[x+16,y-3],[x+19,y]]);
    polygon(g,'#eef4fa',[[x-12,y-6],[x-4,y-10],[x+7,y-11],[x+2,y-8]]);
    rect(g,'#96765c',x+3,y-4,6,4);
    return;
  }
  if (kind === 'wood') {
    rect(g,'#25394e38',x-10,y,22,3);
    rect(g,'#583b3a',x-9,y-5,20,7);
    rect(g,'#ad7b5e',x-9,y-8,18,4);
    rect(g,'#e0af81',x+6,y-7,5,6);
    rect(g,'#e5cfa5',x-3,y-9,2,11);
    return;
  }
  if (kind === 'rope') {
    rect(g, '#25394e38', x - 8, y, 16, 3);
    oval(g, '#8a6a45', x, y - 3, 7, 4);
    oval(g, '#c9a26b', x, y - 4, 6, 3);
    oval(g, '#8a6a45', x, y - 4, 3, 1);
    rect(g, '#c9a26b', x + 5, y - 2, 4, 1);
    return;
  }
  if (kind === 'treat') {
    glow(g, x, y - 5, 12, '#fff3c855');
    treatIcon(g, object.treat, x, y);
    return;
  }
  if (kind === 'bridge') return;
  if (kind === 'exit' && area.style === 'home') return;
  if (kind === 'keeper') return keeper(g, x, y);
  if (kind === 'stall') return stall(g, id, x, y, time, still);
  if (kind === 'strongbox') return strongbox(g, x, y, progress.keyTaken);
  if (kind === 'npc') {
    const flip = object.flip ?? 1;
    if (object.sled) {
      // A wooden sled with a bundled-up little one, pulled on a rope behind the parent.
      const sx = x - flip * 20;
      pixelLine(g, '#c9a26b', x - flip * 4, y - 8, sx + flip * 6, y - 3);
      rect(g, '#29364b55', sx - 8, y - 1, 16, 3);
      rect(g, '#8a5a3a', sx - 7, y - 4, 14, 3);
      rect(g, '#5a3d33', sx - 8, y - 1, 16, 1);
      villager(g, 10, sx, y - 2, {child: true, upper: true, flip});
    }
    villager(g, object.look, x, y, {step: object.step ?? 0, flip, child: object.child});
    if (object.mug) {
      rect(g, '#b84f59', x + flip * 5 - 1, y - 12, 4, 4);
      rect(g, '#f4e8dc', x + flip * 5 - 1, y - 13, 4, 1);
    }
    if (object.fiddle) {
      polygon(g, '#9a5a32', [[x + flip * 2, y - 16], [x + flip * 8, y - 13], [x + flip * 7, y - 10], [x + flip * 1, y - 13]]);
      pixelLine(g, '#e8d6b0', x - flip * 3, y - 19, x + flip * 9, y - 9);
    }
    return;
  }
  if (kind === 'lamp') return lanternPost(g, x, y, progress.lit?.includes(object.symbol), object.symbol);
  if (kind === 'sign') return signPost(g, x, y);
  if (kind === 'scrap') return scrapPost(g, x, y, time, still);
  if (kind === 'marker') return markerStone(g, x, y);
  if (kind === 'gate') return gate(g, x, y, id === area.gate && progress.gate);
  if (kind === 'stone') {
    rect(g, '#25394e38', x - 17, y - 1, 34, 4);
    oval(g, '#30364f', x, y - 3, 16, 4);
    rect(g, '#444d70', x - 8, y - 14, 16, 11);
    rect(g, '#62678d', x - 6, y - 14, 4, 11);
    oval(g, '#62678d', x, y - 15, 13, 4);
    oval(g, '#1b2036', x, y - 16, 10, 3);
    const awake = progress.sky || progress.cleared || (progress.read ?? []).filter(id => id.startsWith('marker')).length >= 3 || (progress.hints ?? 0) >= area.hints.length;
    const sky = awake;
    for (const [sx, sy] of [[-6, -16], [-2, -17], [2, -16], [5, -17], [0, -15], [-4, -15]]) rect(g, sky ? '#f4f6ff' : '#59628f', x + sx, y + sy, 1, 1);
    if (progress.cleared) {
      glow(g, x, y - 24, 30, '#ffe7a888');
      polygon(g, '#fff1c4', [[x - 4, y - 18], [x, y - 30], [x + 4, y - 18]]);
    } else {
      glow(g, x, y - 18, sky ? 22 : 14, '#c8d0ff55');
      polygon(g, sky ? '#dfe3f6' : '#8186ab', [[x - 3, y - 18], [x, y - 26], [x + 3, y - 18]]);
    }
    rect(g, '#dfe3f6', x - 12, y - 19, 5, 1);
    return;
  }
  if (kind === 'mill') {
    rect(g,'#25394e38',x-14,y,28,4);
    rect(g,'#353950',x-13,y-11,26,14);
    rect(g,'#8596ae',x-11,y-15,22,8);
    for (let i = 0; i < 4; i++) disc(g, '#5b6474', x - 7 + i * 5, y - 11, 1);
    rect(g,progress.cleared ? '#ffe39e' : '#b8e0ea',x-5,y-6,10,3);
    return;
  }
  rect(g,'#52404e',x-2,y-19,4,20);
  const lit = kind !== 'lantern' || progress.lantern;
  if (lit) glow(g,x,y-19,26,'#ffb15c74');
  rect(g,'#493b49',x-7,y-25,14,11);
  rect(g,lit ? '#ffcc83' : '#6d7287',x-5,y-23,10,6);
  if (kind === 'exit') rect(g,'#f9e0b2',x-2,y-21,4,2);
}

export function snowfall(g, time, still) {
  for (let i=0; i<82; i++) {
    const x = (i*77.23 + time*(still?0:3+i%7)) % view.width;
    const y = (i*47.77 + time*(still?0:7+i%11)) % view.height;
    rect(g,i%5 ? '#ebf4ff77' : '#ebf4ffb8',x,y,i%5 ? 1 : 2,i%5 ? 1 : 2);
  }
}

export function coverArt(avatar = 0, companion = 1) {
  const canvas = layer(view.width, view.height);
  const g = canvas.getContext('2d');
  const rng = random(993);
  for (let y = 0; y < 180; y += 3) {
    rect(g, `rgb(${22+y*.42},${30+y*.23},${58+y*.27})`, 0, y, 480, 3);
  }
  glow(g, 365, 60, 70, '#fdd2aa4d');
  for (let row = -26; row <= 26; row++) {
    const span = Math.floor(Math.sqrt(26*26-row*row));
    rect(g, '#f6dbbd', 366-span, 58+row, span*2+1, 1);
    if (row % 5 === 0) rect(g, '#dec2b8', 366-span+2, 58+row, Math.min(span*2, 14), 1);
  }
  for (let i = 0; i < 135; i++) rect(g, i%4 ? '#a6a8c8' : '#fff0d0', rng()*480, rng()*132, 1+i%2, 1+i%2);
  polygon(g,'#4c5074',[[0,143],[60,105],[118,125],[219,61],[279,124],[335,96],[390,130],[442,78],[480,113],[480,204],[0,204]]);
  polygon(g,'#81758e',[[149,107],[219,61],[259,101],[233,99],[218,81],[210,95],[190,96],[181,108]]);
  polygon(g,'#9a8296',[[409,106],[442,78],[472,105],[454,103],[441,92],[430,102]]);
  polygon(g,'#333d5a',[[0,116],[93,152],[157,139],[252,170],[317,138],[434,120],[480,139],[480,270],[0,270]]);
  for (let i = 0; i < 78; i++) {
    const x = i*6 + rng()*6;
    const y = 166 + 27*Math.sin(x/111) + rng()*14;
    fir(g,x,y,15+rng()*24,'#26384e','#344d60','#758ba3');
  }
  polygon(g,'#8196b3',[[0,191],[111,208],[197,175],[241,181],[303,164],[380,176],[480,162],[480,270],[0,270]]);
  polygon(g,'#acb9cf',[[0,225],[126,220],[225,196],[291,201],[338,188],[385,198],[480,184],[480,270],[0,270]]);
  polygon(g,'#d2d1dc',[[210,270],[293,235],[357,221],[382,202],[383,192],[394,192],[405,204],[381,226],[329,242],[296,270]]);
  for (let i = 0; i < 230; i++) {
    const y = 207 + rng()*63;
    rect(g, i%4 ? '#91a4bf' : '#e2dce4', rng()*480,y,2+rng()*8,1);
  }
  for (const [x,y,s] of [[272,188,48],[309,197,49],[435,202,63],[465,223,80],[242,219,53],[23,250,119],[143,235,58],[111,261,93],[462,270,83]]) {
    fir(g,x,y,s,'#24394d','#39576a','#b9c7d8');
  }
  glow(g, 380, 198, 47, '#ffb56d48');
  lodge(g, 374, 192, .95);
  for (let j = 0; j < 10; j++) rect(g, '#dcc6c335', 391+j*1.8, 109-j*2.4, 4+j*2, 2+j*.2);
  portrait(g, avatar, 326, 237);
  pet(g, companion, 310, 242, 0, companion === 0 ? 0 : null, {idle: 3});
  return canvas;
}

// ---- "Home at last": a cozy room drawn at half size, then scaled up 2× ----
const room = {w: 240, h: 135};
let hearthBase = null;
let hearthKey = '';
let hearthBuffer = null;

function seatedTraveler(g, index, x, y) {
  // (x, y): the middle of the seat cushion. Facing right, toward the fire.
  const {coat, hat, skin, shape} = avatars[index];
  // boots and legs under the blanket
  rect(g, '#292d3f', x + 9, y + 9, 5, 3);
  rect(g, '#292d3f', x + 12, y + 7, 3, 3);
  // body
  rect(g, coat, x - 4, y - 12, 10, 12);
  rect(g, coat, x - 5, y - 10, 2, 9);
  // knitted blanket over the lap and knees
  for (let row = 0; row < 7; row++) {
    rect(g, row % 2 ? '#e9dcc6' : '#c8584e', x - 3, y - 1 + row, 15 - (row > 4 ? 2 : 0), 1);
  }
  for (let i = 0; i < 5; i++) rect(g, '#f6eee0', x - 2 + i * 3, y + 6, 1, 2);
  // head
  rect(g, skin, x - 3, y - 20, 8, 8);
  eye(g, x + 2, y - 18);
  rect(g, '#e8907a', x + 3, y - 15, 1, 1);
  rect(g, hat, x - 4, y - 23, 9, 4);
  rect(g, hat, x - 5, y - 20, 4, 3);
  if (shape === 'hood' || shape === 'flaps') rect(g, hat, x - 5, y - 18, 2, 6);
  if (shape === 'pom') rect(g, '#ffe0ca', x - 1, y - 26, 4, 3);
  if (shape === 'scarf') {
    rect(g, hat, x - 4, y - 12, 10, 2);
    rect(g, hat, x - 4, y - 11, 2, 5);
  } else rect(g, hat, x - 4, y - 12, 9, 2);
  // arms holding the mug of cocoa
  rect(g, coat, x + 2, y - 9, 6, 3);
  rect(g, skin, x + 7, y - 9, 2, 3);
  rect(g, '#b84f59', x + 8, y - 12, 5, 5);
  rect(g, '#d86d72', x + 8, y - 12, 2, 5);
  rect(g, '#5a3226', x + 9, y - 12, 3, 1);
  rect(g, '#b84f59', x + 13, y - 11, 1, 3);
}

function armchair(g, x, y) {
  // (x, y): middle of the seat cushion
  rect(g, '#3c2531', x - 10, y + 10, 26, 3);
  rect(g, '#6e3440', x - 11, y - 24, 9, 34);
  rect(g, '#8a4450', x - 10, y - 24, 4, 32);
  disc(g, '#8a4450', x - 7, y - 24, 4);
  rect(g, '#7a3a48', x - 6, y - 2, 22, 10);
  rect(g, '#9a5060', x - 6, y - 3, 22, 3);
  rect(g, '#6e3440', x + 12, y - 6, 6, 14);
  disc(g, '#8a4450', x + 15, y - 6, 3);
  for (let i = 0; i < 3; i++) rect(g, '#5a2a36', x - 4 + i * 7, y + 2, 1, 4);
  rect(g, '#3c2531', x - 9, y + 8, 2, 4);
  rect(g, '#3c2531', x + 14, y + 8, 2, 4);
}

function drawHearthBase(avatar, companion) {
  const canvas = layer(room.w, room.h);
  const g = canvas.getContext('2d');
  const rng = random(317);
  // log walls
  rect(g, '#493343', 0, 0, room.w, room.h);
  for (let y = 0; y < 92; y += 7) {
    rect(g, (y / 7) % 2 ? '#63414c' : '#6d4650', 0, y, room.w, 6);
    rect(g, '#835456', 0, y, room.w, 1);
    rect(g, '#3e2a36', 0, y + 6, room.w, 1);
  }
  // wooden floor
  for (let y = 92; y < room.h; y += 5) {
    rect(g, (y / 5) % 2 ? '#6f4a4c' : '#7a5050', 0, y, room.w, 4);
    rect(g, '#503744', 0, y + 4, room.w, 1);
    for (let x = (y % 3) * 17; x < room.w; x += 42) rect(g, '#503744', x, y, 1, 4);
  }
  rect(g, '#3a2834', 0, 91, room.w, 2);
  for (let j = 0; j < 60; j++) rect(g, '#321f302a', rng() * room.w, rng() * 92, 3 + rng() * 9, 1);

  // window with a wreath
  rect(g, '#3a2834', 110, 14, 40, 38);
  rect(g, '#2d3a5e', 113, 17, 34, 32);
  polygon(g, '#7d86a8', [[113, 43], [124, 33], [133, 40], [147, 30], [147, 49], [113, 49]]);
  polygon(g, '#b9c0d8', [[113, 46], [122, 40], [133, 45], [147, 38], [147, 49], [113, 49]]);
  rect(g, '#6e4a44', 129, 17, 2, 32);
  rect(g, '#6e4a44', 113, 32, 34, 2);
  rect(g, '#8a5f4f', 108, 51, 44, 3);
  for (let a = 0; a < 20; a++) {
    const angle = a / 20 * Math.PI * 2;
    rect(g, a % 3 ? '#3f6b52' : '#5c8a63', 129 + Math.cos(angle) * 7, 25 + Math.sin(angle) * 7, 3, 3);
  }
  rect(g, '#c8445a', 128, 31, 4, 3);

  // fireplace
  rect(g, '#5f4751', 158, 32, 56, 60);
  for (let y = 34; y < 90; y += 6) {
    for (let x = 160 + ((y / 6) % 2) * 5; x < 212; x += 10) rect(g, '#7d6168', x, y, 8, 4);
  }
  rect(g, '#1e1622', 170, 58, 32, 33);
  rect(g, '#2a1f2c', 172, 60, 28, 30);
  rect(g, '#463039', 166, 89, 40, 3);
  // mantel
  rect(g, '#7a4a3a', 154, 52, 64, 5);
  rect(g, '#a56a4e', 154, 52, 64, 1);
  // framed picture above the mantel
  rect(g, '#8a5f3a', 172, 18, 28, 22);
  rect(g, '#d8c39a', 174, 20, 24, 18);
  polygon(g, '#6d7a9a', [[175, 36], [183, 26], [189, 32], [192, 29], [197, 36]]);
  polygon(g, '#eef2f8', [[181, 28], [183, 26], [185, 28]]);
  rect(g, '#ffd08a', 191, 22, 3, 3);
  // clock and candles on the mantel
  rect(g, '#8a5f3a', 183, 43, 8, 9);
  disc(g, '#f2e8d4', 187, 47, 3);
  rect(g, '#3a2834', 187, 45, 1, 2);
  rect(g, '#3a2834', 187, 47, 2, 1);
  for (const cx of [158, 211]) {
    rect(g, '#f2e8d4', cx, 44, 3, 8);
    rect(g, '#c8b89a', cx + 2, 44, 1, 8);
  }
  // garland along the mantel
  for (let x = 154; x < 218; x += 2) {
    const sag = Math.round(Math.sin(((x - 154) / 16) * Math.PI) * 2);
    rect(g, '#3f6b52', x, 56 + Math.abs(sag), 3, 3);
    if (x % 6 === 0) rect(g, '#5c8a63', x, 57 + Math.abs(sag), 2, 2);
  }
  // stockings
  [[160, '#c8445a'], [174, '#5c8a63'], [195, '#e9dcc6'], [207, '#c8445a']].forEach(([sx, color]) => {
    rect(g, '#f6eee0', sx, 58, 6, 2);
    rect(g, color, sx + 1, 60, 4, 8);
    rect(g, color, sx + 1, 66, 7, 3);
    rect(g, '#f6eee0', sx + 2, 62, 2, 1);
  });
  // bookshelf on the right
  rect(g, '#5a3a32', 222, 26, 18, 66);
  for (const shelf of [40, 56, 72, 88]) rect(g, '#7a4a3a', 222, shelf, 18, 2);
  const books = ['#c8445a', '#e8b04a', '#5c8a63', '#6d7aa8', '#e9dcc6', '#a66c8d'];
  for (const shelf of [40, 56, 72, 88]) {
    for (let bx = 224; bx < 238; bx += 3) rect(g, books[(bx + shelf) % books.length], bx, shelf - 10 + (bx % 2), 2, 10 - (bx % 2));
  }
  // rag rug
  for (let ring = 0; ring < 5; ring++) {
    oval(g, ['#8a4a4a', '#c88a5a', '#6f7f9a', '#e0c49a', '#a65a5a'][ring], 182, 116, 44 - ring * 7, 11 - ring * 2);
  }
  // side table with cookies and a candle
  rect(g, '#6b4636', 98, 96, 16, 3);
  rect(g, '#5a3a32', 104, 99, 3, 14);
  rect(g, '#5a3a32', 100, 112, 11, 2);
  oval(g, '#e9e4dc', 104, 94, 6, 2);
  for (const cx of [101, 104, 107]) disc(g, '#c98d55', cx, 93, 1);
  rect(g, '#f2e8d4', 110, 88, 2, 6);
  // basket of yarn
  rect(g, '#9a6a3a', 116, 118, 14, 8);
  for (let i = 0; i < 4; i++) rect(g, '#7a4a2a', 117 + i * 3, 119, 1, 6);
  disc(g, '#c8445a', 120, 116, 3);
  disc(g, '#6d7aa8', 126, 116, 3);
  pixelLine(g, '#c8445a', 123, 117, 134, 122);
  // potted fir by the bookshelf
  rect(g, '#9a5a44', 212, 112, 10, 9);
  fir(g, 217, 112, 22, '#2c4d48', '#3e6a5a', '#5f8a74');
  for (const [dx, dy, color] of [[-3, -6, '#ffd36b'], [2, -10, '#e6544f'], [-2, -14, '#ffd36b']]) rect(g, color, 217 + dx, 112 + dy, 1, 1);

  // the armchair, the traveler and the companion
  armchair(g, 140, 104);
  seatedTraveler(g, avatar, 142, 100);
  if (companion === 1) {
    // The dog stretched out on the rug, nose toward the fire
    rect(g, '#9c614a', 168, 117, 18, 6);
    rect(g, '#c78b59', 169, 116, 15, 4);
    rect(g, '#c78b59', 184, 113, 8, 7);
    rect(g, '#794c43', 184, 113, 3, 5);
    rect(g, '#fac78f', 190, 117, 4, 3);
    rect(g, '#352939', 193, 117, 1, 1);
    eye(g, 187, 115, 2, true);
    rect(g, '#c78b59', 162, 119, 7, 2);
    rect(g, '#9c614a', 182, 122, 6, 2);
  } else if (companion === 2) {
    // The cat curled up on the blanket
    oval(g, '#28263d', 146, 98, 5, 3);
    rect(g, '#28263d', 149, 94, 2, 2);
    rect(g, '#28263d', 152, 94, 2, 2);
    rect(g, '#403953', 141, 99, 9, 1);
    rect(g, '#f3d388', 149, 96, 2, 2);
    rect(g, '#141322', 150, 96, 1, 2);
  } else {
    // The owl perched on the chair back
    owl(g, 133, 82);
  }
  return canvas;
}

// Draw the animated ending onto the full 480×270 canvas.
export function hearthScene(g, avatar, companion, time, still) {
  const key = avatar + '-' + companion;
  if (key !== hearthKey) {
    hearthBase = drawHearthBase(avatar, companion);
    hearthBuffer = layer(room.w, room.h);
    hearthKey = key;
  }
  const b = hearthBuffer.getContext('2d');
  const t = still ? 0 : time;
  b.drawImage(hearthBase, 0, 0);
  // snow drifting past the window
  b.save();
  b.beginPath();
  b.rect(113, 17, 34, 26);
  b.clip();
  for (let i = 0; i < 14; i++) {
    const x = 113 + (i * 7.3 + t * (2 + i % 3)) % 34;
    const y = 17 + (i * 5.1 + t * (5 + i % 4)) % 30;
    rect(b, '#e8eef6', x, y, 1, 1);
  }
  b.restore();
  // the fire
  const flick = k => Math.sin(t * (7 + k) + k * 2) * 2;
  glow(b, 186, 80, 70 + Math.sin(t * 5) * 3, '#ffa95b40');
  polygon(b, '#ec8053', [[174, 88], [177, 76 + flick(1)], [181, 79], [185, 66 + flick(2)], [189, 74], [194, 64 + flick(3)], [197, 78], [199, 88]]);
  polygon(b, '#ffb35c', [[177, 88], [181, 78 + flick(4)], [185, 81], [189, 72 + flick(5)], [193, 80], [196, 88]]);
  polygon(b, '#ffe6a8', [[181, 88], [185, 82 + flick(6)], [188, 84], [191, 80 + flick(2)], [193, 88]]);
  rect(b, '#63392e', 175, 87, 24, 2);
  rect(b, '#7a4a3a', 178, 86, 18, 1);
  // candle flames and garland lights
  for (const [cx, cy] of [[159, 42], [212, 42], [110, 86]]) {
    rect(b, '#ffd08a', cx, cy + Math.round(Math.sin(t * 9 + cx) * .5), 1, 2);
    glow(b, cx, cy, 6, '#ffcf7a55');
  }
  for (let x = 156; x < 218; x += 6) {
    const on = still || Math.sin(t * 2 + x) > -.5;
    rect(b, on ? '#ffd08a' : '#a88a6a', x, 58 + Math.round(Math.abs(Math.sin(((x - 154) / 16) * Math.PI) * 2)), 1, 1);
  }
  // steam from the cocoa
  for (let i = 0; i < 4; i++) {
    const phase = (t * .5 + i / 4) % 1;
    b.fillStyle = `rgba(245, 240, 236, ${(.6 * (1 - phase)).toFixed(3)})`;
    b.fillRect(Math.floor(152 + Math.sin(phase * 6 + i) * 2), Math.floor(86 - phase * 14), 1, 2);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(hearthBuffer, 0, 0, view.width, view.height);
}

export function keeper(g, x, y) {
  rect(g, '#29364b66', x - 9, y - 1, 20, 4);
  rect(g, '#7a5a45', x + 8, y - 31, 2, 31);
  rect(g, '#7a5a45', x + 8, y - 31, 5, 2);
  glow(g, x + 12, y - 24, 17, '#ffd28b64');
  rect(g, '#493b49', x + 9, y - 29, 7, 8);
  rect(g, '#ffcc7d', x + 10, y - 27, 5, 5);
  rect(g, '#3c3048', x - 7, y - 4, 14, 4);
  rect(g, '#5b4a6e', x - 6, y - 15, 12, 12);
  rect(g, '#6e5c84', x - 5, y - 15, 4, 11);
  rect(g, '#5b4a6e', x - 8, y - 13, 3, 8);
  rect(g, '#5b4a6e', x + 5, y - 13, 3, 6);
  rect(g, '#d9a98a', x + 6, y - 9, 2, 2);
  rect(g, '#3a2d3d', x - 6, y - 8, 12, 2);
  rect(g, '#d4ab74', x - 1, y - 8, 2, 2);
  rect(g, '#d9a98a', x - 4, y - 22, 8, 6);
  rect(g, '#eef0f6', x - 4, y - 18, 8, 5);
  rect(g, '#eef0f6', x - 2, y - 13, 4, 2);
  rect(g, '#d0d4e0', x - 1, y - 16, 2, 1);
  eye(g, x - 3, y - 20);
  eye(g, x + 1, y - 20);
  rect(g, '#f4f4f8', x - 3, y - 21, 2, 1);
  rect(g, '#f4f4f8', x + 1, y - 21, 2, 1);
  rect(g, '#8a3f4a', x - 5, y - 27, 10, 5);
  rect(g, '#8a3f4a', x - 3, y - 30, 6, 3);
  rect(g, '#c9b9a0', x - 5, y - 23, 10, 2);
  rect(g, '#eef0f6', x - 1, y - 32, 3, 2);
}

// The snow imp. pose: walk, tumble, windup, slide, stunned, hurt, sulk, munch, carry.
export function impFigure(g, x, y, step = 0, pose = 'walk', flip = 1, time = 0) {
  const flash = pose === 'hurt';
  const body = flash ? '#e6ecfb' : '#4b4267';
  const fur = flash ? '#ffffff' : '#686291';
  const ear = flash ? '#f2f5ff' : '#67608d';
  const low = pose === 'slide' ? 5 : pose === 'sulk' ? 2 : 0;
  const hop = pose === 'tumble' ? -Math.abs(Math.sin(time * 12)) * 5 : 0;
  const by = y + low + hop;
  rect(g, '#393d6755', x - 13, y, 26, 5);
  if (pose === 'windup') glow(g, x, by - 14, 24, '#bfe2ff99');
  if (pose === 'slide') {
    rect(g, '#cfe3f6aa', x - 16 * flip - 6, y - 2, 12, 2);
    rect(g, '#cfe3f677', x - 22 * flip - 4, y - 4, 8, 1);
  }
  rect(g, body, x - 10, by - 13, 20, 12);
  rect(g, fur, x - 13, by - 17, 26, 10);
  if (pose === 'sulk') {
    rect(g, ear, x - 14, by - 19, 6, 4);
    rect(g, ear, x + 8, by - 19, 6, 4);
  } else {
    rect(g, ear, x - 12, by - 25, 4, 10);
    rect(g, ear, x + 8, by - 25, 4, 10);
    rect(g, '#b3c5de', x - 10, by - 23, 3, 5);
    rect(g, '#b3c5de', x + 9, by - 23, 3, 5);
  }
  rect(g, '#c9d9ef', x - 7, by - 19, 14, 4);
  // Face
  const eye = '#000000';
  if (pose === 'stunned') {
    for (const ex of [x - 6, x + 3]) {
      rect(g, eye, ex, by - 13, 1, 1); rect(g, eye, ex + 2, by - 13, 1, 1);
      rect(g, eye, ex + 1, by - 12, 1, 1);
      rect(g, eye, ex, by - 11, 1, 1); rect(g, eye, ex + 2, by - 11, 1, 1);
    }
    for (let i = 0; i < 3; i++) {
      const angle = time * 5 + i * 2.1;
      rect(g, '#ffe08a', x + Math.cos(angle) * 12, by - 28 + Math.sin(angle) * 3, 2, 2);
    }
  } else if (pose === 'sulk') {
    rect(g, eye, x - 7, by - 11, 4, 1);
    rect(g, eye, x + 3, by - 11, 4, 1);
    rect(g, '#2b2640', x - 2, by - 6, 4, 1);
    rect(g, '#2b2640', x - 3, by - 5, 1, 1);
    rect(g, '#2b2640', x + 2, by - 5, 1, 1);
  } else if (pose === 'munch') {
    rect(g, eye, x - 7, by - 12, 1, 1); rect(g, eye, x - 6, by - 13, 2, 1); rect(g, eye, x - 4, by - 12, 1, 1);
    rect(g, eye, x + 3, by - 12, 1, 1); rect(g, eye, x + 4, by - 13, 2, 1); rect(g, eye, x + 6, by - 12, 1, 1);
    const chew = Math.floor(time * 6) % 2;
    rect(g, '#2b2640', x - 2, by - 7, 4, 1 + chew);
    rect(g, '#f29fb0', x - 9, by - 9, 3, 2);
    rect(g, '#f29fb0', x + 6, by - 9, 3, 2);
  } else {
    const angry = pose === 'windup' || pose === 'slide' || pose === 'carry';
    rect(g, eye, x - 7 + flip, by - 14, 4, 4);
    rect(g, eye, x + 3 + flip, by - 14, 4, 4);
    if (angry) {
      rect(g, body, x - 8, by - 16, 4, 1);
      rect(g, body, x + 4, by - 16, 4, 1);
      rect(g, fur, x - 8, by - 15, 2, 1);
      rect(g, fur, x + 6, by - 15, 2, 1);
    }
    rect(g, '#2b2640', x - 1, by - 7, 3, 1);
    if (pose === 'carry') rect(g, '#f4f6ff', x - 1, by - 6, 1, 1);
  }
  // Arms
  if (pose === 'windup' || pose === 'carry') {
    rect(g, fur, x - 15, by - 24, 3, 9);
    rect(g, fur, x + 12, by - 24, 3, 9);
    if (pose === 'windup') {
      rect(g, '#dff4ff', x - 16, by - 27, 4, 3);
      rect(g, '#dff4ff', x + 12, by - 27, 4, 3);
    }
  } else if (pose === 'munch') {
    rect(g, fur, x - 4, by - 9, 3, 3);
    rect(g, fur, x + 2, by - 9, 3, 3);
  } else {
    rect(g, fur, x - 15, by - 12, 3, 6);
    rect(g, fur, x + 12, by - 12, 3, 6);
  }
  rect(g, '#403955', x - 8, y - 3 + step, 5, 5);
  rect(g, '#403955', x + 3, y - 3 - step, 5, 5);
}

export function treatIcon(g, type, x, y) {
  if (type === 'gingerbread') {
    polygon(g, '#9a5a32', [[x, y - 13], [x + 3, y - 8], [x + 8, y - 8], [x + 4, y - 4], [x + 6, y + 1], [x, y - 2], [x - 6, y + 1], [x - 4, y - 4], [x - 8, y - 8], [x - 3, y - 8]]);
    polygon(g, '#c07a44', [[x, y - 11], [x + 2, y - 7], [x + 6, y - 7], [x + 3, y - 4], [x + 4, y - 1], [x, y - 3], [x - 4, y - 1], [x - 3, y - 4], [x - 6, y - 7], [x - 2, y - 7]]);
    rect(g, '#fff4e6', x - 1, y - 6, 2, 2);
    rect(g, '#fff4e6', x - 3, y - 8, 1, 1);
    rect(g, '#fff4e6', x + 2, y - 8, 1, 1);
  } else if (type === 'cocoa') {
    rect(g, '#b84f59', x - 5, y - 9, 10, 9);
    rect(g, '#d86d72', x - 5, y - 9, 3, 9);
    rect(g, '#b84f59', x + 5, y - 7, 3, 1); rect(g, '#b84f59', x + 7, y - 7, 1, 4); rect(g, '#b84f59', x + 5, y - 4, 3, 1);
    rect(g, '#f4e8dc', x - 5, y - 11, 10, 3);
    rect(g, '#ffffff', x - 2, y - 13, 4, 2);
    rect(g, '#e8f0fa', x - 6, y, 12, 1);
  } else if (type === 'marshmallow') {
    rect(g, '#8b6a4f', x - 7, y - 1, 15, 1);
    rect(g, '#8b6a4f', x + 6, y - 2, 1, 1);
    rect(g, '#e9b26a', x - 5, y - 6, 5, 5);
    rect(g, '#fbe9cc', x - 4, y - 5, 3, 2);
    rect(g, '#d9984e', x + 1, y - 6, 5, 5);
    rect(g, '#f7dcb0', x + 2, y - 5, 3, 2);
  } else if (type === 'bell') {
    disc(g, '#e2a93a', x, y - 5, 5);
    disc(g, '#ffd36b', x - 1, y - 6, 3);
    rect(g, '#7a4a22', x - 2, y - 3, 4, 1);
    rect(g, '#c8445a', x - 5, y - 12, 4, 3);
    rect(g, '#c8445a', x + 1, y - 12, 4, 3);
    rect(g, '#e05a6e', x - 1, y - 11, 2, 2);
  } else if (type === 'acorn') {
    oval(g, '#b47a44', x, y - 4, 4, 5);
    rect(g, '#6a4630', x - 5, y - 9, 10, 3);
    rect(g, '#6a4630', x, y - 11, 1, 2);
    rect(g, '#fff4e6', x - 2, y - 5, 1, 1);
  } else {
    disc(g, '#c98d55', x, y - 5, 6);
    disc(g, '#dba56a', x - 1, y - 6, 4);
    for (const [dx, dy] of [[-3, -7], [2, -8], [0, -4], [3, -3], [-3, -3]]) rect(g, '#5a3626', x + dx, y + dy, 1, 1);
    rect(g, '#c8445a', x - 7, y - 6, 14, 1);
    rect(g, '#c8445a', x - 1, y - 9, 3, 3);
  }
}

export function lootIcon(g, loot, x, y) {
  if (!loot) return;
  if (loot.kind === 'treat') return treatIcon(g, loot.treat, x, y);
  if (loot.kind === 'key') {
    disc(g, '#e2b04a', x - 4, y - 5, 3);
    rect(g, '#2b2233', x - 4, y - 5, 1, 1);
    rect(g, '#e2b04a', x - 1, y - 6, 8, 2);
    rect(g, '#e2b04a', x + 4, y - 4, 1, 2);
    rect(g, '#e2b04a', x + 6, y - 4, 1, 3);
  } else if (loot.kind === 'match') {
    rect(g, '#a33f4f', x - 6, y - 8, 12, 7);
    rect(g, '#e8d6b0', x - 6, y - 6, 12, 2);
    rect(g, '#d8b98a', x + 2, y - 12, 1, 5);
    rect(g, '#e05a3a', x + 1, y - 14, 3, 2);
  } else {
    for (let i = 0; i < 6; i++) rect(g, i % 2 ? '#e8eef6' : '#c8445a', x - 9 + i * 3, y - 6 + Math.abs(i - 2.5), 3, 3);
    rect(g, '#c8445a', x + 7, y - 4, 2, 5);
  }
}

export function sparkle(g, x, y, time) {
  const size = 2 + Math.round((Math.sin(time * 6) + 1) * 1.5);
  glow(g, x, y, 12, '#fff6c855');
  rect(g, '#fff6c8', x - size, y, size * 2 + 1, 1);
  rect(g, '#fff6c8', x, y - size, 1, size * 2 + 1);
  for (let i = 0; i < 3; i++) {
    const angle = time * 2.5 + i * 2.1;
    rect(g, '#ffe08a', x + Math.cos(angle) * 9, y + Math.sin(angle) * 5, 1, 1);
  }
}

export function ring(g, x, y, fraction, color = '#ffe7a8') {
  g.strokeStyle = '#1a2133aa';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y, 9, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
  g.stroke();
}

function impPose(imp) {
  if (imp.mode === 'arrive') return 'tumble';
  if (imp.mode === 'dizzy') return 'stunned';
  if (imp.mode === 'munch') return 'munch';
  if (imp.mode === 'sulk') return 'sulk';
  if (imp.mode === 'thief') return 'carry';
  if (imp.mode === 'fight') {
    if (imp.stun > 0) return 'stunned';
    if (imp.flinch > 0) return 'hurt';
    if (imp.attack?.phase === 'windup') return 'windup';
    if (imp.attack?.kind === 'dash') return 'slide';
  }
  return 'walk';
}

// Things on the snow under everyone: flurry warnings and the dash line.
export function impGround(g, imp, time) {
  for (const flurry of imp.flurries) {
    const {x, y, r} = flurry;
    if (flurry.burst !== null) {
      g.globalAlpha = Math.max(0, flurry.burst / .35);
      oval(g, '#eef6ff', x, y, r, Math.round(r * .55));
      g.globalAlpha = 1;
      continue;
    }
    const charge = Math.min(1, flurry.t / flurry.fuse);
    g.globalAlpha = .25 + charge * .35;
    oval(g, '#cfe6ff', x, y, r, Math.round(r * .55));
    g.globalAlpha = 1;
    for (let i = 0; i < 10; i++) {
      const angle = time * 4 + i / 10 * Math.PI * 2;
      rect(g, '#ffffff', x + Math.cos(angle) * r * charge, y + Math.sin(angle) * r * .55 * charge, 2, 2);
    }
  }
  const attack = imp.attack;
  if (attack?.kind === 'dash' && attack.phase === 'windup') {
    g.globalAlpha = .3 + .3 * Math.sin(time * 20);
    route(g, [[imp.x, imp.y], [attack.tx, attack.ty]], '#d8ecff', 5);
    g.globalAlpha = 1;
  }
}

export function impSprite(g, imp, time, still) {
  if (imp.gone) return;
  const pose = impPose(imp);
  const walking = ['wander', 'lured', 'leave', 'thief', 'fight', 'arrive'].includes(imp.mode) && pose !== 'stunned';
  const step = walking && !still ? Math.floor(time * 9) % 3 - 1 : 0;
  g.globalAlpha = imp.alpha;
  impFigure(g, Math.floor(imp.x), Math.floor(imp.y), step, pose, imp.facing, time);
  if (imp.mode === 'munch' && imp.lastTreat) treatIcon(g, imp.lastTreat, Math.floor(imp.x), Math.floor(imp.y) - 2);
  if (imp.mode === 'thief' && imp.loot) lootIcon(g, imp.loot, Math.floor(imp.x), Math.floor(imp.y) - 28 + (still ? 0 : Math.round(Math.sin(time * 8))));
  g.globalAlpha = 1;
}

// Things in the air over everyone: projectiles, puffs and the notice bubble.
export function impAir(g, imp, time) {
  for (const ball of imp.snowballs) {
    disc(g, '#9fb0c8', ball.x, ball.y + 1, 2);
    disc(g, '#ffffff', ball.x, ball.y, 2);
  }
  for (const shard of imp.shards) {
    const cx = Math.cos(shard.angle);
    const cy = Math.sin(shard.angle);
    for (let i = 0; i < 6; i++) rect(g, i < 2 ? '#ffffff' : '#a8d4f2', shard.x - cx * i, shard.y - cy * i, 2, 2);
  }
  for (const puff of imp.puffs) {
    g.globalAlpha = Math.min(1, puff.life * 1.6);
    rect(g, '#f4f8ff', puff.x, puff.y, 2, 2);
  }
  g.globalAlpha = 1;
  if (imp.mode === 'wander' && imp.notice > .05) {
    const x = Math.floor(imp.x);
    const y = Math.floor(imp.y) - 40;
    rect(g, '#131b2bdd', x - 7, y - 9, 14, 13);
    rect(g, '#131b2bdd', x - 1, y + 4, 3, 2);
    const fill = Math.round(imp.notice * 11);
    rect(g, '#ffe08a', x - 6, y + 3 - fill, 12, fill);
    g.fillStyle = imp.notice > .7 ? '#c8445a' : '#e8eef6';
    g.font = 'bold 9px monospace';
    g.textAlign = 'center';
    g.fillText(imp.notice > .7 ? '!' : '?', x + .5, y + 1);
  }
}

export function shieldBubble(g, x, y, time) {
  g.strokeStyle = `rgba(255, 226, 160, ${(.55 + .2 * Math.sin(time * 6)).toFixed(3)})`;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(x, y - 10, 13, 15, 0, 0, Math.PI * 2);
  g.stroke();
}
