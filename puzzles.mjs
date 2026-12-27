// Moonstone Pass puzzles: redraw the Sled constellation, then guide moonlight through a grid of stones.
import {constellation, moonGrid} from './trail.mjs';

const N = 1, E = 2, S = 4, W = 8;
const step = {[N]: [0, -1], [E]: [1, 0], [S]: [0, 1], [W]: [-1, 0]};
const opposite = {[N]: S, [E]: W, [S]: N, [W]: E};

export const rotateMask = (mask, turns) => {
  let m = mask;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15;
  return m;
};

// Which stones the moonlight reaches, and whether it leaves through the exit.
export function lightPath(turns) {
  const {size, solution, entry, exit} = moonGrid;
  const masks = solution.map((mask, i) => rotateMask(mask, turns[i]));
  const lit = new Set();
  const queue = [[0, entry.row, entry.side]];
  const seen = new Set();
  let solved = false;
  while (queue.length) {
    const [col, row, from] = queue.shift();
    const key = col + ',' + row + ',' + from;
    if (seen.has(key)) continue;
    seen.add(key);
    const index = row * size + col;
    if (!(masks[index] & from)) continue;
    lit.add(index);
    for (const side of [N, E, S, W]) {
      if (side === from || !(masks[index] & side)) continue;
      const [dx, dy] = step[side];
      const nc = col + dx, nr = row + dy;
      if (nc < 0 || nr < 0 || nc >= size || nr >= size) {
        if (nc >= size && row === exit.row && side === exit.side) solved = true;
        continue;
      }
      queue.push([nc, nr, opposite[side]]);
    }
  }
  return {lit, solved, masks};
}

const rect = (g, color, x, y, w, h) => {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), w, h);
};

// One carved moonstone, 20×20 pixels (shown at 2×).
function drawStone(g, mask, lit) {
  g.clearRect(0, 0, 20, 20);
  rect(g, '#2a2f48', 0, 0, 20, 20);
  rect(g, lit ? '#5a6496' : '#3b4160', 1, 1, 18, 18);
  rect(g, lit ? '#7c86bb' : '#4c5378', 1, 1, 18, 1);
  rect(g, lit ? '#7c86bb' : '#4c5378', 1, 1, 1, 18);
  rect(g, '#262a40', 1, 18, 18, 1);
  rect(g, '#262a40', 18, 1, 1, 18);
  for (const [cx, cy] of [[3, 3], [16, 3], [3, 16], [16, 16]]) rect(g, lit ? '#9aa6dc' : '#59608a', cx, cy, 1, 1);
  // Each open side is a carved channel from the middle to the edge.
  const arm = (side, inset, color) => {
    const a = 10 - inset, b = 2 * inset;
    if (side === N) rect(g, color, a, 0, b, 10 + inset);
    if (side === S) rect(g, color, a, 10 - inset, b, 10 + inset);
    if (side === W) rect(g, color, 0, a, 10 + inset, b);
    if (side === E) rect(g, color, 10 - inset, a, 10 + inset, b);
  };
  const open = [N, E, S, W].filter(side => mask & side);
  if (lit) {
    open.forEach(side => arm(side, 3, '#8fa8f0'));
    open.forEach(side => arm(side, 2, '#d8e4ff'));
    open.forEach(side => arm(side, 1, '#ffffff'));
  } else {
    open.forEach(side => arm(side, 3, '#6a72a0'));
    open.forEach(side => arm(side, 2, '#20243a'));
  }
}

export function moonPanel({turns, onTurn, onSolved}) {
  const {size} = moonGrid;
  const wrap = document.createElement('div');
  wrap.className = 'moon';
  const left = document.createElement('div');
  left.className = 'moon-crystal moon-in';
  left.style.gridRow = String(moonGrid.entry.row + 1);
  left.setAttribute('aria-hidden', 'true');
  const right = document.createElement('div');
  right.className = 'moon-crystal moon-out';
  right.style.gridRow = String(moonGrid.exit.row + 1);
  right.setAttribute('aria-hidden', 'true');
  const grid = document.createElement('div');
  grid.className = 'moon-grid';
  const names = ['top', 'second', 'third', 'bottom'];
  const sides = mask => [[N, 'up'], [E, 'right'], [S, 'down'], [W, 'left']].filter(([bit]) => mask & bit).map(([, name]) => name).join(', ');
  const buttons = turns.map((_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 20;
    canvas.setAttribute('aria-hidden', 'true');
    button.append(canvas);
    button.addEventListener('click', () => {
      turns[i] = (turns[i] + 1) % 4;
      onTurn(turns);
      render();
    });
    grid.append(button);
    return button;
  });
  function render() {
    const {lit, solved, masks} = lightPath(turns);
    buttons.forEach((button, i) => {
      drawStone(button.querySelector('canvas').getContext('2d'), masks[i], lit.has(i));
      button.classList.toggle('lit', lit.has(i));
      button.setAttribute('aria-label', 'Moonstone in the ' + names[Math.floor(i / size)] + ' row, column ' + (i % size + 1)
        + ', open ' + sides(masks[i]) + (lit.has(i) ? ', glowing' : ''));
    });
    right.classList.toggle('lit', solved);
    if (solved) onSolved();
  }
  wrap.append(left, grid, right);
  render();
  return wrap;
}

// ---- constellation ----
const pairKey = (a, b) => [a, b].sort().join('');
const targetKeys = new Set(constellation.lines.map(([a, b]) => pairKey(a, b)));
export const skySolved = lines => lines.length === targetKeys.size && lines.every(key => targetKeys.has(key));

function drawSky(g, w, h, lines, {selected = null, stars = Object.keys(constellation.stars), labels = true} = {}) {
  const scale = w / 160;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#151a30');
  sky.addColorStop(1, '#262c4a');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  let seed = 7;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 70; i++) rect(g, i % 4 ? '#3f4870' : '#6b74a3', Math.floor(rnd() * w / scale) * scale, Math.floor(rnd() * h / scale) * scale, scale, scale);
  g.strokeStyle = '#cfd8ff';
  g.lineWidth = Math.max(1, scale);
  for (const key of lines) {
    const [a, b] = [...key];
    const [ax, ay] = constellation.stars[a];
    const [bx, by] = constellation.stars[b];
    g.beginPath();
    g.moveTo(ax * scale, ay * scale);
    g.lineTo(bx * scale, by * scale);
    g.stroke();
  }
  g.font = `${Math.round(8 * scale)}px 'Pixelify Sans', monospace`;
  for (const name of stars) {
    const [x, y] = constellation.stars[name];
    const color = name === selected ? '#ffe08a' : '#f4f6ff';
    rect(g, color, x * scale - scale, y * scale - 2 * scale, 2 * scale, 4 * scale);
    rect(g, color, x * scale - 2 * scale, y * scale - scale, 4 * scale, 2 * scale);
    if (labels) {
      g.fillStyle = '#9aa3d6';
      g.fillText(name, x * scale + 3 * scale, y * scale - 3 * scale);
    }
  }
}

// The small carving shown when reading a marker: only the lines it describes.
export function markerImage(lines) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  canvas.className = 'sky-carving';
  canvas.setAttribute('aria-hidden', 'true');
  const used = [...new Set(lines.flat())];
  drawSky(canvas.getContext('2d'), 320, 200, lines.map(([a, b]) => pairKey(a, b)), {stars: used});
  return canvas;
}

export function skyPanel({lines, onChange, onSolved}) {
  const wrap = document.createElement('div');
  wrap.className = 'sky';
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  canvas.setAttribute('aria-hidden', 'true');
  wrap.append(canvas);
  let selected = null;
  const buttons = {};
  // Choosing two stars in turn joins (or rubs out) the line between them.
  const tap = name => {
    if (!selected) selected = name;
    else if (selected === name) selected = null;
    else {
      const key = pairKey(selected, name);
      const index = lines.indexOf(key);
      if (index >= 0) lines.splice(index, 1);
      else lines.push(key);
      selected = null;
      onChange(lines);
    }
    render();
  };
  for (const [name, [x, y]] of Object.entries(constellation.stars)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'star';
    button.textContent = name;
    button.style.left = (x / 160 * 100) + '%';
    button.style.top = (y / 100 * 100) + '%';
    // Keyboard presses arrive as clicks with no pointer (detail 0); the mouse and touch are
    // handled by the drag code below.
    button.addEventListener('click', event => { if (event.detail === 0) tap(name); });
    buttons[name] = button;
    wrap.append(button);
  }
  // Drawing by dragging: press on a star, then sweep through the others. Each star you pass
  // joins to the last one. If the first line you sweep was already there, the sweep rubs out instead.
  let drag = null;
  const skyPoint = event => {
    const box = wrap.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width * 160, (event.clientY - box.top) / box.height * 100];
  };
  const starAt = ([px, py]) => Object.entries(constellation.stars).find(([, [x, y]]) => Math.hypot(x - px, y - py) < 7)?.[0];
  wrap.addEventListener('pointerdown', event => {
    const start = starAt(skyPoint(event));
    if (!start) return;
    event.preventDefault();
    wrap.setPointerCapture(event.pointerId);
    drag = {from: start, start, moved: false, erase: null, point: skyPoint(event)};
    buttons[start].focus({preventScroll: true});
    render();
  });
  wrap.addEventListener('pointermove', event => {
    if (!drag) return;
    drag.point = skyPoint(event);
    const over = starAt(drag.point);
    if (over && over !== drag.from) {
      const key = pairKey(drag.from, over);
      const index = lines.indexOf(key);
      drag.erase ??= index >= 0;
      if (drag.erase && index >= 0) lines.splice(index, 1);
      else if (!drag.erase && index < 0) lines.push(key);
      drag.from = over;
      drag.moved = true;
      selected = null;
      onChange(lines);
    }
    render();
  });
  const endDrag = () => {
    if (!drag) return;
    const {start, moved} = drag;
    drag = null;
    if (moved) render();
    else tap(start);   // a press without sweeping works like choosing a star
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', () => { drag = null; render(); });

  function render() {
    const g = canvas.getContext('2d');
    drawSky(g, 320, 200, lines, {selected: drag ? drag.from : selected});
    if (drag) {
      // a faint thread from the last star to the cursor
      const [fx, fy] = constellation.stars[drag.from];
      g.save();
      g.strokeStyle = drag.erase ? 'rgba(255, 160, 150, .8)' : 'rgba(255, 224, 138, .8)';
      g.lineWidth = 2;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(fx * 2, fy * 2);
      g.lineTo(drag.point[0] * 2, drag.point[1] * 2);
      g.stroke();
      g.restore();
    }
    for (const [name, button] of Object.entries(buttons)) {
      const joined = lines.filter(key => key.includes(name)).map(key => key.replace(name, '')).join(', ');
      button.setAttribute('aria-pressed', String(name === selected));
      button.setAttribute('aria-label', 'Star ' + name + (joined ? ', joined to ' + joined : '') + (name === selected ? ', selected' : ''));
    }
    if (skySolved(lines)) onSolved();
  }
  render();
  return wrap;
}

// ---- Snowbelt Woods: lay the planks across the river ----
// A plank slides back and forth on a rope line. Drop it (Space, Enter or click) over the glowing slot.
export function bridgeGame({placed = 0, total = 6, relaxed = false, still = false, onPlace, onMiss, onDone}) {
  const W = 240, H = 120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'bridge-game';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'button');
  const left = 44, right = 196, deck = 70;
  const slot = (right - left) / total;
  let count = placed;
  let time = 0;
  let last = 0;
  let falling = null;     // {x, y, vy, good}
  let splash = null;      // {x, t}
  let lashing = count >= total ? 1.2 : -1;
  let done = false;
  const label = () => canvas.setAttribute('aria-label', count >= total
    ? 'All planks laid'
    : 'Plank ' + (count + 1) + ' of ' + total + ' swinging over the river. Press Space to drop it over the glowing gap.');
  label();

  const speed = () => (1.5 + count * .28) * (relaxed ? .65 : 1) * (still ? .6 : 1);
  const plankX = () => {
    const t = still ? Math.floor(time * 4) / 4 : time;
    return left + slot / 2 + (Math.sin(t * speed()) + 1) / 2 * (right - left - slot);
  };

  function drop() {
    if (falling || count >= total || done) return;
    const x = plankX();
    const target = left + slot * (count + .5);
    falling = {x, y: 24, vy: 0, good: Math.abs(x - target) <= slot * .3, target};
  }
  canvas.addEventListener('click', drop);
  canvas.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      drop();
    }
  });

  function draw() {
    const g = canvas.getContext('2d');
    // sky and far trees
    rect(g, '#3a4c6a', 0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      const x = i * 22 + 4, h = 18 + (i * 7) % 14;
      for (let r = 0; r < h; r += 2) rect(g, '#2c3d55', x - Math.floor(r / 3), 46 - h + r, Math.floor(r / 3) * 2 + 1, 2);
    }
    // river
    rect(g, '#405a7d', left - 4, deck + 6, right - left + 8, H - deck);
    for (let i = 0; i < 18; i++) {
      const x = left + ((i * 37 + time * 22) % (right - left));
      rect(g, '#7fa5c8', x, deck + 14 + (i * 13) % 34, 6, 1);
    }
    // banks with snow
    for (const [x0, x1] of [[0, left], [right, W]]) {
      rect(g, '#5a4a52', x0, deck, x1 - x0, H - deck);
      rect(g, '#7a6a6e', x0, deck + 4, x1 - x0, 3);
      rect(g, '#e8eef6', x0, deck - 4, x1 - x0, 6);
    }
    // bridge posts and the rope line overhead
    for (const x of [left - 3, right]) rect(g, '#4e3640', x, deck - 14, 4, 22);
    rect(g, '#c9a26b', left - 3, 14, right - left + 7, 1);
    // laid planks
    for (let i = 0; i < count; i++) {
      rect(g, '#513d48', left + i * slot, deck, Math.ceil(slot), 6);
      rect(g, '#a77a62', left + i * slot + 1, deck, Math.ceil(slot) - 2, 4);
      rect(g, '#e8eef6', left + i * slot + 2, deck - 1, Math.ceil(slot) - 5, 1);
    }
    // glowing target slot
    if (count < total && !falling) {
      const gx = left + count * slot;
      const pulse = still ? .5 : .5 + .5 * Math.sin(time * 5);
      g.globalAlpha = .35 + pulse * .4;
      rect(g, '#ffe08a', gx + 1, deck - 2, Math.ceil(slot) - 2, 2);
      rect(g, '#ffe08a', gx + 1, deck + 6, Math.ceil(slot) - 2, 1);
      g.globalAlpha = 1;
    }
    // the swinging plank on its rope, or the falling one
    const plank = (x, y, tilt = 0) => {
      for (let k = 0; k < slot - 2; k++) {
        const yy = y + Math.round((k - slot / 2) * tilt);
        rect(g, '#513d48', x - slot / 2 + 1 + k, yy, 1, 6);
        rect(g, '#a77a62', x - slot / 2 + 1 + k, yy, 1, 4);
      }
    };
    if (falling) plank(falling.x, falling.y, falling.good ? 0 : .25);
    else if (count < total) {
      const x = plankX();
      rect(g, '#c9a26b', x, 14, 1, 10);
      rect(g, '#6b5040', x - 2, 12, 5, 3);
      plank(x, 24);
    }
    if (splash) {
      const r = splash.t * 14;
      g.globalAlpha = Math.max(0, 1 - splash.t);
      for (let k = -3; k <= 3; k++) rect(g, '#dfeaf6', splash.x + k * r / 3, deck + 8 - Math.abs(Math.sin(k)) * r * .7, 2, 2);
      g.globalAlpha = 1;
    }
    // lashing the rope once every plank is down
    if (lashing >= 0) {
      const shown = Math.min(1, 1 - lashing / 1.2);
      for (let x = left; x < left + (right - left) * shown; x += 4) rect(g, '#d8b47a', x, deck + 1, 2, 3);
    }
    // plank counter
    for (let i = 0; i < total; i++) rect(g, i < count ? '#ffd08a' : '#2a3448', 8 + i * 7, 6, 5, 3);
  }

  function frame(now) {
    if (!canvas.isConnected && last) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    if (falling) {
      falling.vy += 420 * dt;
      falling.y += falling.vy * dt;
      if (falling.good && falling.y >= deck) {
        falling = null;
        count++;
        label();
        onPlace?.(count);
        if (count >= total) lashing = 1.2;
      } else if (!falling.good && falling.y >= deck + 10) {
        splash = {x: falling.x, t: 0};
        falling = null;
        onMiss?.();
      }
    }
    if (splash && (splash.t += dt * 1.6) >= 1) splash = null;
    if (lashing > 0) {
      lashing = Math.max(0, lashing - dt);
      if (lashing === 0 && !done) {
        done = true;
        draw();
        onDone?.();
        return;
      }
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return canvas;
}
