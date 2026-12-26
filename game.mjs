import {areas, avatars, companions, objective, width, height} from './trail.mjs';
import {coverArt, hearthArt, imp, landscape, pet, portrait, prop, snowfall, view} from './art.mjs';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const canvas = byId('world');
const g = canvas.getContext('2d');
const overlay = byId('overlay');
const hud = byId('hud');
const prompt = byId('prompt');
const dialog = byId('dialog');
const content = byId('dialog-content');
const status = byId('status');
const cover = coverArt();
const storageKey = 'lanterns-home-journey-v1';
const settingsKey = 'lanterns-home-settings-v1';
const keys = new Set();
const movement = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { announce('Browser storage is unavailable. Progress will last until this tab closes.'); }
}

const saved = read(storageKey);
let state = saved && Number.isInteger(saved.area) && areas[saved.area] && avatars[saved.avatar]
  && companions[saved.companion] && Array.isArray(saved.progress) && saved.progress.length === areas.length
  && saved.progress.every(entry => entry && Array.isArray(entry.found)) ? saved : null;
const preferences = {relaxed: false, still: matchMedia('(prefers-reduced-motion: reduce)').matches, ...read(settingsKey)};
let mode = 'title';
let scene, player, follower, encounter, hearth;
let area, progress;
let facing = 1;
let moving = false;
let previousTime = 0;
let snowTime = 0;
let modalBeforeFocus;

function announce(message) { status.textContent = message; }
function save() { store(storageKey, state); }

const action = (label, fn, primary = false) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (primary) button.className = 'primary';
  button.addEventListener('click', fn);
  return button;
};

function coverScreen(title, label, description, buttons) {
  overlay.innerHTML = '<div class="cover"><span class="eyebrow"></span><h1></h1><p></p><div class="actions"></div></div>';
  overlay.querySelector('.eyebrow').textContent = label;
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('p').textContent = description;
  overlay.querySelector('.actions').append(...buttons);
  hud.hidden = prompt.hidden = true;
  overlay.querySelector('button').focus();
}

function title() {
  mode = 'title';
  encounter = null;
  keys.clear();
  const buttons = [];
  if (state) buttons.push(action('Continue', enterArea, true));
  buttons.push(action('New Game', () => {
    if (!state) return choose();
    panel('Start a new journey?', 'Starting a new game will replace your saved journey when you set out.',
      action('Keep my journey', close), action('Choose travelers', choose, true));
  }, !state));
  coverScreen('Lanterns Home', 'A WINTER TRAIL', 'Find your way back to the chalet with a companion at your side.', buttons);
}

function panel(heading, description, ...elements) {
  if (!dialog.open) modalBeforeFocus = document.activeElement;
  keys.clear();
  content.replaceChildren();
  const title = document.createElement('h2');
  title.id = 'dialog-title';
  title.textContent = heading;
  content.append(title);
  if (description) {
    const p = document.createElement('p');
    p.textContent = description;
    content.append(p);
  }
  const buttons = document.createElement('div');
  buttons.className = 'actions';
  for (const element of elements) {
    if (element instanceof HTMLButtonElement) buttons.append(element);
    else content.append(element);
  }
  if (buttons.childElementCount) content.append(buttons);
  if (!dialog.open) dialog.showModal();
  content.querySelector('input, select, button')?.focus();
}

function close() {
  dialog.close();
  if (modalBeforeFocus?.isConnected) modalBeforeFocus.focus();
}

function choiceGrid(items, initial, draw, onChange) {
  const grid = document.createElement('div');
  grid.className = 'choices';
  items.forEach(({name, detail}, index) => {
    const button = action(name, () => {
      onChange(index);
      [...grid.children].forEach((entry, i) => entry.setAttribute('aria-pressed', String(i === index)));
    });
    const sprite = document.createElement('canvas');
    sprite.className = 'sprite';
    sprite.width = sprite.height = 32;
    sprite.setAttribute('aria-hidden', 'true');
    draw(sprite.getContext('2d'), index, 16, 27);
    const label = document.createElement('span');
    const subtitle = document.createElement('small');
    subtitle.textContent = detail;
    label.append(name, subtitle);
    button.replaceChildren(sprite, label);
    button.setAttribute('aria-pressed', String(index === initial));
    grid.append(button);
  });
  return grid;
}

function choose() {
  let avatar = 0;
  let companion = 0;
  const people = choiceGrid(avatars, avatar, portrait, index => { avatar = index; });
  const pets = choiceGrid(companions, companion, pet, index => { companion = index; });
  const companionTitle = document.createElement('strong');
  companionTitle.textContent = 'Choose your companion';
  panel('Choose your traveler', 'Snow has covered the trail. Your chalet is somewhere beyond the pass.',
    people, companionTitle, pets, action('Back', close), action('Set out', () => {
      state = {
        avatar, companion, area: 0, finished: false,
        progress: areas.map(() => ({found: [], cleared: false, defended: false})),
      };
      close();
      save();
      enterArea();
    }, true));
}

function settings() {
  const form = document.createElement('form');
  for (const [key, label] of [['relaxed', 'Relaxed encounters · no countdown'], ['still', 'Reduce motion · still snowfall']]) {
    const row = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = preferences[key];
    check.addEventListener('change', () => {
      preferences[key] = check.checked;
      store(settingsKey, preferences);
    });
    row.append(check, ' ' + label);
    form.append(row);
  }
  panel('Settings', null, form, action('Done', close, true));
}

function updateHud() {
  byId('chapter').textContent = String(state.area + 1).padStart(2, '0') + ' / 06';
  byId('area').textContent = area.name;
  byId('objective').textContent = objective(area, progress);
}

function enterArea() {
  if (state.finished) return ending();
  mode = 'play';
  area = areas[state.area];
  progress = state.progress[state.area];
  scene = landscape(area, state.area);
  player = {...area.spawn};
  follower = {x: player.x - 14, y: player.y + 8};
  keys.clear();
  overlay.replaceChildren();
  hud.hidden = false;
  updateHud();
  announce('');
  stage.tabIndex = -1;
  stage.focus();
  if (progress.pending && !progress.defended) {
    const gate = area.props.find(object => object.kind === 'exit');
    player = {x: gate.x - 26, y: gate.y + 14};
    follower = {x: player.x - 14, y: player.y + 8};
    startAmbush();
  }
}

function ending() {
  mode = 'ending';
  hearth = hearthArt(state.avatar, state.companion);
  coverScreen('Home at last', 'THE CHALET', 'The door clicks shut against the snow. ' + companions[state.companion].name
    + ' settles by the fire while you warm your hands.', [action('Back to title', title, true)]);
}

function hint() {
  if (mode === 'play' && !dialog.open) panel('Trail hint', area.hint, action('Back to the trail', close, true));
}

function note(heading, message) { panel(heading, message, action('Back to the trail', close, true)); }
function change(message) {
  save();
  updateHud();
  announce(message);
}

function clear(message) {
  progress.cleared = true;
  change(message);
}

function collect(object) {
  progress.found.push(object.id);
  change('Wood bundle collected · ' + progress.found.length + '/4.');
}

function nearest() {
  let best;
  let limit = 26;
  for (const object of area.props) {
    if (progress.found.includes(object.id) || (object.kind === 'bridge' && progress.cleared)) continue;
    const distance = Math.hypot(player.x - object.x, player.y - object.y);
    if (distance < limit) {
      best = object;
      limit = distance;
    }
  }
  return best;
}

function companionMove() {
  const object = nearest();
  if (state.companion === 0 && area.style === 'grove') {
    note('The owl spots a clue', 'Look for the amber lantern in the northwest clearing. The sign mentions a wick.');
  } else if (state.companion === 1 && object?.kind === 'drift') {
    collect(object);
    announce('The dog digs through the drift and pulls out a wood bundle.');
  } else if (state.companion === 2 && area.style === 'market' && !progress.key) {
    note('A peek under the shutter', 'The cat slips into the Cocoa stall in the northeast. A brass glint catches its eye.');
  } else {
    const guidance = ['The owl watches the treetops.', 'The dog sniffs the snow. Try near a snowbank.', 'The cat’s ears twitch.'][state.companion];
    announce(guidance);
  }
}

function interact() {
  const object = nearest();
  if (!object) return;
  switch (object.kind) {
    case 'sign':
      note(object.name, object.text);
      break;
    case 'wood':
      collect(object);
      break;
    case 'drift':
      collect(object);
      announce('You brush away loose snow and uncover a wood bundle.');
      break;
    case 'bridge':
      if (progress.found.length === 4) clear('You lash the wood together. The repaired bridge holds.');
      else note(object.name, 'You need four bundles to span the gap. You have ' + progress.found.length + '.');
      break;
    case 'keeper':
      if (progress.cleared) note(object.name, 'Safe travels. Follow the lights to the market.');
      else answerRiddle(object);
      break;
    case 'stall':
      if (object.id === 'cocoa') {
        progress.key = true;
        change('You have the brass key.');
      }
      note(object.name, object.text);
      break;
    case 'mill':
      if (progress.cleared) note(object.name, 'The walkway is lowered. The far bank is safe to cross.');
      else answerDials();
      break;
    case 'stone':
      if (progress.cleared) note(object.name, 'The tiles are glowing. Follow the light toward the exit.');
      else rotateTiles();
      break;
    case 'gate':
      if (object.id === area.gate) {
        progress.gate = true;
        change('The fir gate is open. Follow the path to the porch.');
      }
      note(object.name, object.text);
      break;
    case 'lantern':
      if (progress.gate) {
        progress.lantern = true;
        change('The lantern glows. You can open the chalet door.');
      } else note(object.name, 'Find the gate at the end of your footprints first.');
      break;
    case 'exit':
      leaveArea(object);
      break;
  }
}

function leaveArea(object) {
  if (area.style === 'home' && progress.lantern) {
    state.finished = true;
    save();
    ending();
    return;
  }
  if (area.style === 'market' && progress.key) {
    progress.cleared = true;
    updateHud();
  }
  if (!progress.cleared) return note(object.name, 'Finish this area’s objective to continue.');
  if (area.ambush && !progress.defended) {
    progress.pending = true;
    save();
    startAmbush();
  } else {
    state.area++;
    save();
    enterArea();
  }
}

function puzzleForm(heading, description, labels, validate, success, numeric = false) {
  const form = document.createElement('form');
  const inputs = labels.map(label => {
    const row = document.createElement('label');
    const input = document.createElement('input');
    input.required = true;
    input.autocomplete = 'off';
    if (numeric) input.type = 'number';
    row.append(label, input);
    form.append(row);
    return input;
  });
  const feedback = document.createElement('p');
  feedback.className = 'feedback';
  feedback.setAttribute('role', 'status');
  const submit = document.createElement('button');
  submit.className = 'primary';
  submit.textContent = 'Check answer';
  const buttons = document.createElement('div');
  buttons.className = 'actions';
  buttons.append(submit, action('Hint', () => { feedback.textContent = area.hint; }), action('Back', close));
  form.append(buttons, feedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (validate(inputs.map(input => input.value))) {
      close();
      clear(success);
    } else feedback.textContent = 'That didn’t work. Take another look and try again.';
  });
  panel(heading, description, form, avatarBadge());
}

function avatarBadge() {
  const badge = document.createElement('div');
  badge.className = 'traveler';
  const sprite = document.createElement('canvas');
  sprite.className = 'sprite';
  sprite.width = sprite.height = 32;
  sprite.setAttribute('aria-hidden', 'true');
  portrait(sprite.getContext('2d'), state.avatar, 16, 27);
  badge.append(sprite, avatars[state.avatar].name);
  return badge;
}

function answerRiddle(object) {
  puzzleForm(object.name, object.text, ['Your answer'],
    ([value]) => area.answer.test(value.trim().toLowerCase().replace(/[.!?]+$/, '')), 'The trailkeeper opens the way.');
}

function answerDials() {
  puzzleForm('Mill controls', 'Set the dials using the number legend in the northwest clearing.',
    area.dials.map(dial => dial.label),
    values => values.every((value, i) => Number(value) === area.dials[i].answer),
    'The mill wheel turns and lowers the walkway.', true);
}

function rotateTiles() {
  const {start, answer, shapes} = area.tiles;
  const values = [...(progress.tiles ?? start)];
  const grid = document.createElement('div');
  grid.className = 'tiles';
  const labels = ['top left','top right','bottom left','bottom right'];
  const directions = ['right and down','down and left','left and up','up and right'];
  values.forEach((value, i) => {
    const button = action(shapes[value], () => {
      values[i] = (values[i] + 1) % 4;
      progress.tiles = values;
      save();
      labelButton();
      if (values.every((value, index) => value === answer[index])) {
        close();
        clear('Moonlight flows around the ring. The path lights up.');
      }
    });
    function labelButton() {
      button.textContent = shapes[values[i]];
      button.setAttribute('aria-label', 'Rotate ' + labels[i] + ', currently connects ' + directions[values[i]]);
    }
    labelButton();
    grid.append(button);
  });
  const feedback = document.createElement('p');
  feedback.className = 'feedback';
  feedback.setAttribute('role','status');
  panel('Moonstone ring', 'Rotate the four tiles until their ends join in a loop.', grid, feedback,
    action('Hint', () => { feedback.textContent = area.hint; }), action('Back', close));
}

function startAmbush(elapsed = 0) {
  const signal = document.createElement('p');
  signal.className = 'signal';
  signal.setAttribute('role', 'status');
  const meter = document.createElement('progress');
  meter.max = 15;
  meter.value = 15;
  meter.hidden = preferences.relaxed;
  meter.setAttribute('aria-label', 'Seconds left in the encounter');
  encounter = {elapsed, signal, meter};
  panel('Snow imp!', 'Wait for the opening, then press Space to use your companion’s defense.', signal, meter,
    action('Use companion', defend, true), action('Pause', pauseEncounter));
  updateAmbush(0);
}

function updateAmbush(dt) {
  encounter.elapsed += dt;
  const {elapsed, signal, meter} = encounter;
  const {wait, window, cue} = area.ambush;
  const ready = elapsed >= wait && (preferences.relaxed || elapsed < wait+window);
  const text = ready ? cue : elapsed < wait ? 'The imp is watching. Wait…' : 'The opening has passed.';
  if (signal.textContent !== text) {
    signal.textContent = text;
    signal.classList.toggle('ready', ready);
  }
  meter.value = Math.max(15-elapsed, 0);
  meter.setAttribute('aria-valuetext', Math.ceil(meter.value) + ' seconds remaining');
  if (!preferences.relaxed && elapsed >= 15) failAmbush('The imp chased you back to the trail marker.');
}

function defend() {
  if (!encounter || encounter.paused || document.hidden) return;
  const {elapsed} = encounter;
  const {wait, window} = area.ambush;
  if (elapsed < wait) return failAmbush('Too soon. Wait until the opening appears.');
  if (!preferences.relaxed && elapsed >= wait+window) return failAmbush('The opening passed. Try as soon as the cue appears.');
  encounter = null;
  progress.defended = true;
  progress.pending = false;
  change('The trail is safe again.');
  panel('The imp retreats', companions[state.companion].ability, action('Continue along the trail', () => {
    close();
    leaveArea(area.props.find(object => object.kind === 'exit'));
  }, true));
}

function failAmbush(message) {
  encounter = null;
  panel('Try the defense again', message + ' Your puzzle progress is saved.', action('Retry', () => startAmbush(), true),
    action('Back to the trail', close));
}

function pauseEncounter() {
  encounter.paused = true;
  panel('Encounter paused', 'Your timer is paused.', action('Resume', () => startAmbush(encounter.elapsed), true),
    action('Back to title', () => { close(); title(); }));
}

function pause() {
  if (mode !== 'play') return;
  panel('Trail paused', area.name, action('Resume', close, true), action('Settings', settings),
    action('Back to title', () => { close(); title(); }));
}

function blocked(x, y) {
  if (x < 8 || y < 24 || x > width-8 || y > height-8) return true;
  if (!progress.cleared && area.style === 'woods' && x > 688) return true;
  if (!progress.cleared && area.style === 'mill' && x > 696) return true;
  return scene.obstacles.some(obstacle => x > obstacle.x-3 && x < obstacle.x+obstacle.w+3
    && y > obstacle.y-2 && y < obstacle.y+obstacle.h+2);
}

function walk(dt) {
  const down = (...codes) => codes.some(code => keys.has(code));
  const dx = Number(down('KeyD','ArrowRight')) - Number(down('KeyA','ArrowLeft'));
  const dy = Number(down('KeyS','ArrowDown')) - Number(down('KeyW','ArrowUp'));
  const distance = Math.hypot(dx, dy);
  moving = distance > 0;
  if (dx) facing = dx;
  if (moving) {
    const x = player.x + dx * dt * 84 / distance;
    const y = player.y + dy * dt * 84 / distance;
    if (!blocked(x, player.y)) player.x = x;
    if (!blocked(player.x, y)) player.y = y;
  }
  const tx = player.x - facing*13;
  const ty = player.y + 8;
  const gap = Math.hypot(tx-follower.x,ty-follower.y);
  if (gap > 5) {
    const fraction = Math.min(1, dt * 105 / gap);
    follower.x += (tx-follower.x)*fraction;
    follower.y += (ty-follower.y)*fraction;
  }
  const object = nearest();
  prompt.hidden = !object;
  if (object) prompt.textContent = 'E · ' + object.name;
}

function paint() {
  g.clearRect(0, 0, view.width, view.height);
  if (mode !== 'play') {
    g.drawImage(mode === 'ending' ? hearth : cover, 0, 0);
  } else {
    const x = Math.floor(Math.max(0, Math.min(width-view.width, player.x-view.width/2)));
    const y = Math.floor(Math.max(0, Math.min(height-view.height, player.y-view.height/2)));
    g.save();
    g.translate(-x,-y);
    g.drawImage(scene.canvas,0,0);
    const step = moving && !dialog.open && !preferences.still ? Math.floor(snowTime*11)%3-1 : 0;
    const foreground = area.props.map(object => ({y: object.y, draw: () => prop(g, area, object, progress)}));
    foreground.push({y: player.y, draw: () => portrait(g,state.avatar,player.x,player.y,step,facing)},
      {y: follower.y, draw: () => pet(g,state.companion,follower.x,follower.y,step)});
    if (encounter) {
      const px = player.x + (player.x > width-62 ? -30 : 29);
      const py = player.y - 21;
      foreground.push({y: py, draw: () => imp(g,px,py,preferences.still ? 0 : Math.floor(snowTime*5)%3-1)});
    }
    foreground.sort((a,b) => a.y-b.y).forEach(object => object.draw());
    g.restore();
  }
  if (mode !== 'ending') snowfall(g,snowTime,preferences.still);
}

function frame(time) {
  const elapsed = previousTime ? (time-previousTime)/1000 : 0;
  const dt = Math.min(.05, elapsed);
  previousTime = time;
  if (!document.hidden) {
    snowTime += dt;
    if (document.hasFocus()) {
      if (encounter && !encounter.paused && dialog.open) updateAmbush(elapsed);
      if (mode === 'play' && !dialog.open) walk(dt);
    }
    paint();
  }
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', event => {
  if (event.code === 'Escape') {
    event.preventDefault();
    if (encounter && !encounter.paused) pauseEncounter();
    else if (encounter?.paused) startAmbush(encounter.elapsed);
    else if (dialog.open) close();
    else pause();
    return;
  }
  if (dialog.open) {
    if (encounter && !encounter.paused && event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) defend();
    }
    return;
  }
  if (mode !== 'play') return;
  if (movement.includes(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  } else if (event.code === 'KeyE' && !event.repeat) {
    interact();
  } else if (event.code === 'Space' && !event.repeat && !(document.activeElement instanceof HTMLButtonElement)) {
    event.preventDefault();
    companionMove();
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));
document.addEventListener('visibilitychange', () => { keys.clear(); previousTime = 0; });
window.addEventListener('blur', () => { keys.clear(); previousTime = 0; });
window.addEventListener('focus', () => { previousTime = 0; });
dialog.addEventListener('cancel', event => event.preventDefault());
byId('settings').addEventListener('click', settings);
byId('hint').addEventListener('click', hint);

title();
requestAnimationFrame(frame);
