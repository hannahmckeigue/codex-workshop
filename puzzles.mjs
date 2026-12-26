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
  g.font = `bold ${Math.round(7 * scale)}px ui-monospace, monospace`;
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
  for (const [name, [x, y]] of Object.entries(constellation.stars)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'star';
    button.textContent = name;
    button.style.left = (x / 160 * 100) + '%';
    button.style.top = (y / 100 * 100) + '%';
    button.addEventListener('click', () => {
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
    });
    buttons[name] = button;
    wrap.append(button);
  }
  function render() {
    drawSky(canvas.getContext('2d'), 320, 200, lines, {selected});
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
