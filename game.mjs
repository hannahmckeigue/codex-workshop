import {areas, avatars, companionHelp, companions, areaSize, impTuning, lanternOrder, moonGrid, objective, treatNames, woodTotal} from './trail.mjs';
import {ambient, coverArt, lighting, drawSprite, lootIcon, groundProps, hearthScene, impAir, impGround, impSprite, landscape, overhead, pet, portrait, prop, ring, shieldBubble, snowfall, sparkle, spriteVisible, treatIcon, view} from './art.mjs';
import {bridgeGame, lightPath, markerImage, moonPanel, rotateMask, skyPanel} from './puzzles.mjs';
import {Imp, makeSchedule} from './imp.mjs';
import {setSound, sfx, unlockSound} from './sound.mjs';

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
const helpButton = byId('help');
const bubble = byId('bubble');
const bubbleText = byId('bubble-text');
// Storage keys keep the game's old name so existing saves carry over.
const storageKey = 'lanterns-home-journey-v2';
const legacyKey = 'lanterns-home-journey-v1';
const settingsKey = 'lanterns-home-settings-v1';
const keys = new Set();
const movement = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { announce('Browser storage is unavailable. Progress will last until this tab closes.'); }
}

function validJourney(saved) {
  return saved && Number.isInteger(saved.area) && areas[saved.area] && avatars[saved.avatar]
    && companions[saved.companion] && Array.isArray(saved.progress) && saved.progress.length === areas.length
    && saved.progress.every(entry => entry && Array.isArray(entry.found));
}

// Bring older saves up to date: drop the old ambush fields and plan imp visits for areas not reached yet.
function upgrade(saved) {
  for (const entry of saved.progress) {
    delete entry.pending;
    delete entry.defended;
    entry.hints = Number.isInteger(entry.hints) ? entry.hints : 0;
    // Round-2 puzzles: the old moonstone ring and legend no longer exist.
    delete entry.tiles;
    if (!Array.isArray(entry.read)) entry.read = [];
  }
  if (!Array.isArray(saved.treats)) saved.treats = [];
  const plan = saved.imp?.plan;
  if (!Array.isArray(plan) || plan.length !== areas.length) saved.imp = {plan: makeSchedule(impTuning, saved.area + 1), loot: null};
  saved.imp.loot ??= null;
  saved.version = 2;
  return saved;
}

function load() {
  const current = read(storageKey);
  if (validJourney(current)) return upgrade(current);
  const legacy = read(legacyKey);
  if (!validJourney(legacy)) return null;
  const upgraded = upgrade(legacy);
  store(storageKey, upgraded);
  return upgraded;
}

let state = load();
const preferences = {relaxed: false, still: matchMedia('(prefers-reduced-motion: reduce)').matches, sound: true, ...read(settingsKey)};
setSound(preferences.sound);
let mode = 'title';
let cover, scene, player, follower;
// How the companion is moving: which way it faces and how long it has stood still.
const petMotion = {moving: false, facing: 1, idle: 0};
// Sometimes the companion goes off to circle something: a hidden treat (the owl) or the snow imp.
let petTask = null;
let area, progress;
let foe = null;          // the snow imp, while it's in this area
let aim = {x: 1, y: 0};  // direction for snowballs and treats
let facing = 1;
let moving = false;
let previousTime = 0;
let snowTime = 0;
let areaTime = 0;
let solvedTime = 0;
let stepTime = 0;
let dig = 0;
let shake = 0;
let knock = null;
let tossed = null;
let marks = [];
let modalBeforeFocus;

// Messages pop up in the parchment box at the top of the game, then fade after a few seconds.
// Whenever the objective has changed, it is added to the same box.
let toastTimer = 0;
let shownGoal = '';
function announce(message) {
  status.replaceChildren();
  status.classList.remove('show');
  clearTimeout(toastTimer);
  // Only a new objective pops up, not every change to its count ("· 2/6").
  const goal = mode === 'play' && area ? objective(area, progress, lootHere()) : '';
  const key = goal.split(' · ')[0];
  const fresh = goal && key !== shownGoal ? goal : '';
  if (goal) shownGoal = key;
  if (!message && !fresh) return;
  if (message) status.append(message);
  if (fresh) {
    const line = document.createElement('span');
    line.className = 'goal';
    line.textContent = fresh;
    status.append(line);
  }
  void status.offsetWidth; // restart the slide-in
  placeToast();
  status.classList.add('show');
  toastTimer = setTimeout(() => status.classList.remove('show'), fresh ? 6500 : 5000);
}
function save() { store(storageKey, state); }

// Keep the centered message box clear of the fight hearts and the Help button: step it down below any it would overlap.
function placeToast() {
  status.style.top = '';
  const stageBox = stage.getBoundingClientRect();
  const box = status.getBoundingClientRect();
  // Start from the box's resting place in the stylesheet, not where it is mid-slide.
  let top = parseFloat(getComputedStyle(status).top);
  for (const element of [byId('fight'), helpButton]) {
    if (element.hidden || (hud.hidden && element !== helpButton)) continue;
    const r = element.getBoundingClientRect();
    if (r.right > box.left - 6 && r.left < box.right + 6 && r.bottom - stageBox.top > top - 4) top = r.bottom - stageBox.top + 8;
  }
  status.style.top = top + 'px';
}

const action = (label, fn, primary = false) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (primary) button.className = 'primary';
  button.addEventListener('click', fn);
  return button;
};

const companionName = () => companions[state.companion].name.toLowerCase();
const impPlan = () => state.imp.plan[state.area];
const lootHere = () => state.imp.loot && state.imp.loot.area === state.area ? state.imp.loot : null;
const woodCount = () => progress.found.filter(id => area.props.some(object => object.id === id && (object.kind === 'wood' || object.kind === 'drift'))).length;
const readCount = prefix => (progress.read ?? []).filter(id => id.startsWith(prefix)).length;
const unread = kind => area.props.find(object => object.kind === kind && !(progress.read ?? []).includes(object.id));
function markRead(object) {
  progress.read ??= [];
  if (progress.read.includes(object.id)) return false;
  progress.read.push(object.id);
  save();
  updateHud();
  return true;
}
const solved = () => progress.cleared || (area.style === 'market' && progress.key) || (area.style === 'home' && progress.lantern);
const exitProp = () => area.props.find(object => object.kind === 'exit');

function coverScreen(title, label, description, buttons) {
  if (mode !== 'ending') delete overlay.dataset.scene;
  overlay.innerHTML = '<div class="cover"><span class="eyebrow"></span><h1></h1><p></p><div class="actions"></div></div>';
  const eyebrow = overlay.querySelector('.eyebrow');
  eyebrow.textContent = label;
  eyebrow.hidden = !label;
  overlay.querySelector('h1').textContent = title;
  overlay.querySelector('p').textContent = description;
  overlay.querySelector('p').hidden = !description;
  overlay.querySelector('.actions').append(...buttons);
  hud.hidden = prompt.hidden = true;
  overlay.querySelector('button').focus();
}

function title() {
  mode = 'title';
  hideBubble();
  foe = null;
  keys.clear();
  cover = coverArt(state ? state.avatar : 0, state ? state.companion : 1);
  const buttons = [];
  if (state) buttons.push(action('Continue', enterArea, true));
  buttons.push(action('New Game', () => {
    if (!state) return choose();
    panel('Start a new journey?', 'Starting a new game will replace your saved journey when you set out.',
      action('Keep my journey', close), action('Choose travelers', choose, true));
  }, !state));
  coverScreen('Home By Dusk', '', '', buttons);
}

let dialogStyle = '';
function panel(heading, description, ...elements) {
  if (!dialog.open) modalBeforeFocus = document.activeElement;
  hideBubble();
  dialog.className = dialogStyle;
  dialogStyle = '';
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
  dialog.className = '';
  // During play, give focus back to the game, not to a HUD button that Space would press again.
  if (mode === 'play') stage.focus();
  else if (modalBeforeFocus?.isConnected) modalBeforeFocus.focus();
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
    label.append(name);
    if (detail) {
      const subtitle = document.createElement('small');
      subtitle.textContent = detail;
      label.append(subtitle);
    }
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
  panel('Choose your traveler', null,
    people, companionTitle, pets, action('Back', close), action('Set out', () => {
      state = {
        version: 2, avatar, companion, area: 0, finished: false, treats: [],
        imp: {plan: makeSchedule(impTuning), loot: null},
        progress: areas.map(() => ({found: [], read: [], cleared: false, hints: 0})),
      };
      close();
      save();
      enterArea();
    }, true));
}

function settings() {
  const form = document.createElement('form');
  const options = [
    ['relaxed', 'Relaxed encounters · more warmth, slower imp'],
    ['still', 'Reduce motion · still snowfall, no shaking'],
    ['sound', 'Sound effects'],
  ];
  for (const [key, label] of options) {
    const row = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = preferences[key];
    check.addEventListener('change', () => {
      preferences[key] = check.checked;
      store(settingsKey, preferences);
      if (key === 'sound') {
        setSound(check.checked);
        unlockSound();
        sfx('chime');
      }
    });
    row.append(check, ' ' + label);
    form.append(row);
  }
  panel('Settings', null, form, action('Back', help), action('Done', close, true));
}

// ---- the Help menu: hints, settings and controls ----
function help() {
  if (mode === 'ending' && dialog.open) return;
  const menu = document.createElement('div');
  menu.className = 'menu';
  const entry = (label, fn, enabled = true) => {
    const button = action(label, fn);
    button.disabled = !enabled;
    menu.append(button);
  };
  entry('Ask for a hint', hint, mode === 'play');
  entry('Settings', settings);
  entry('Controls', controls);
  const extra = [];
  if (mode === 'play') {
    // Your current objective, so you can check what to do next at any time.
    const goal = document.createElement('div');
    goal.className = 'goal-card';
    const where = document.createElement('small');
    where.textContent = area.name + ' · ' + (state.area + 1) + ' of ' + areas.length;
    const text = document.createElement('strong');
    text.textContent = objective(area, progress, lootHere());
    goal.append(where, text);
    extra.push(goal);
  }
  panel('Help', null, ...extra, menu, action('Back to the trail', close, true));
}

function controls() {
  const list = document.createElement('ul');
  list.className = 'keys';
  const rows = [
    [['W', 'A', 'S', 'D'], 'or the arrow keys to walk'],
    [['E'], 'talk, read and interact (hold to dig). In a fight: your companion’s special move'],
    [['Space'], 'ask your companion for help. In a fight: throw a snowball'],
    [['F'], 'toss a treat to distract the snow imp'],
    [['I'], 'open your satchel'],
    [['N'], 'open your notebook'],
    [['Esc'], 'pause, or close a window'],
  ];
  for (const [keysPressed, text] of rows) {
    const row = document.createElement('li');
    const label = document.createElement('span');
    for (const key of keysPressed) {
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      label.append(kbd, ' ');
    }
    row.append(label, text);
    list.append(row);
  }
  panel('Controls', null, list, action('Back', help), action('Done', close, true));
}

function updateHud() {
  if (mode !== 'play') return;
  const fight = byId('fight');
  fight.hidden = !foe?.fighting;
  stage.classList.toggle('fighting', Boolean(foe?.fighting));
  if (foe?.fighting) {
    byId('hearts').textContent = '♥'.repeat(foe.hearts) + '♡'.repeat(Math.max(0, foe.maxHearts - foe.hearts));
    byId('hearts').setAttribute('aria-label', 'Warmth ' + foe.hearts + ' of ' + foe.maxHearts);
    byId('grump').textContent = '❄'.repeat(foe.hp);
    byId('grump').setAttribute('aria-label', 'Imp grumpiness ' + foe.hp);
  }
}

function enterArea() {
  if (state.finished) return ending();
  mode = 'play';
  area = areas[state.area];
  progress = state.progress[state.area];
  scene = landscape(area, state.area);
  player = {...area.spawn};
  follower = {x: player.x - 14, y: player.y + 8};
  aim = {x: 1, y: 0};
  facing = 1;
  foe = null;
  petTask = null;
  areaTime = solvedTime = dig = shake = 0;
  knock = tossed = null;
  marks = [];
  keys.clear();
  overlay.replaceChildren();
  hud.hidden = false;
  hideBubble();
  updateHud();
  shownGoal = '';
  announce(area.name + ' · ' + (state.area + 1) + ' of ' + areas.length);
  stage.tabIndex = -1;
  stage.focus();
  if (lootHere()) spawnImp('thief');
}

function ending() {
  mode = 'ending';
  foe = null;
  overlay.dataset.scene = 'ending';
  coverScreen('Home at last', '', 'The door clicks shut against the snow. You sink into the big armchair with a mug of hot cocoa while '
    + ['your owl ruffles its feathers on the chair back', 'your dog stretches out on the rug', 'your cat curls up on the blanket'][state.companion]
    + ' and the fire crackles.', [action('Back to title', title, true)]);
  sfx('win');
}

// ---- satchel and notebook ----
function itemIcon(draw) {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 24;
  icon.setAttribute('aria-hidden', 'true');
  draw(icon.getContext('2d'));
  return icon;
}

function inventory() {
  if (mode !== 'play' || dialog.open) return;
  const list = document.createElement('ul');
  list.className = 'inventory';
  const add = (label, draw, taken = false) => {
    const entry = document.createElement('li');
    if (taken) entry.className = 'taken';
    entry.append(itemIcon(draw), label + (taken ? ' · taken by the snow imp!' : ''));
    list.append(entry);
  };
  const counts = {};
  for (const treat of state.treats) counts[treat] = (counts[treat] ?? 0) + 1;
  for (const [treat, count] of Object.entries(counts)) {
    const name = treatNames[treat];
    add(name.charAt(0).toUpperCase() + name.slice(1) + (count > 1 ? ' ×' + count : ''), g => treatIcon(g, treat, 12, 19));
  }
  if (area.style === 'woods') {
    if (woodCount()) add('Wood bundles · ' + woodCount() + '/' + woodTotal(area), g => prop(g, area, {kind: 'wood', id: '', x: 11, y: 17}, {found: []}));
    if (progress.found.includes('rope')) add('Coil of rope', g => prop(g, area, {kind: 'rope', id: '', x: 12, y: 18}, {found: []}));
  }
  if (area.style === 'market' && progress.key) add('Brass gate key', g => lootIcon(g, {kind: 'key'}, 12, 17));
  if (area.style === 'home') add('Box of matches', g => lootIcon(g, {kind: 'match'}, 12, 19), lootHere()?.kind === 'match');
  add('Your warm scarf', g => lootIcon(g, {kind: 'scarf'}, 12, 18), lootHere()?.kind === 'scarf');
  const loot = lootHere();
  if (loot && (loot.kind === 'treat' || loot.kind === 'key')) add(loot.name.charAt(0).toUpperCase() + loot.name.slice(1), g => lootIcon(g, loot, 12, 18), true);
  panel('Your satchel', null, list, action('Open notebook', notebook), action('Back to the trail', close, true));
}

function notebook() {
  if (mode !== 'play') return;
  const pad = document.createElement('textarea');
  pad.className = 'notebook';
  pad.setAttribute('aria-label', 'Your notes');
  pad.spellcheck = false;
  pad.value = state.notes ?? '';
  pad.addEventListener('input', () => {
    state.notes = pad.value;
    save();
  });
  panel('Notebook', null, pad, action('Close notebook', close, true));
  pad.focus();
  pad.setSelectionRange(pad.value.length, pad.value.length);
}

// ---- hints ----
function revealHint() {
  progress.hints = Math.min(area.hints.length, (progress.hints || 0) + 1);
  save();
  return area.hints[progress.hints - 1];
}

function showHints() {
  const list = document.createElement('ol');
  list.className = 'hints';
  for (const text of area.hints.slice(0, progress.hints)) {
    const entry = document.createElement('li');
    entry.textContent = text;
    list.append(entry);
  }
  const buttons = [action('Back', help), action('Back to the trail', close, true)];
  if (progress.hints < area.hints.length) {
    const last = progress.hints === area.hints.length - 1;
    buttons.push(action(last ? 'Show the answer' : 'More help', () => { revealHint(); showHints(); }));
  }
  panel('Trail hint', null, list, ...buttons);
}

function hint() {
  if (mode !== 'play') return;
  if (!progress.hints) revealHint();
  showHints();
}

function hintButton(feedback) {
  const button = action('Hint', () => {
    feedback.textContent = revealHint();
    button.textContent = progress.hints < area.hints.length ? 'More help' : 'Hint';
  });
  return button;
}

// ---- speech bubbles ----
// What someone says floats in a little bubble above their head until you walk away or it times out.
let speech = null;
function say(who, text) {
  speech = {who, until: snowTime + Math.min(9, 3.5 + text.length * .055)};
  bubbleText.textContent = text;
  bubble.hidden = false;
  sfx('page');
}
function hideBubble() {
  speech = null;
  bubble.hidden = true;
  status.classList.remove('behind');
}
function placeBubble(cameraX, cameraY) {
  if (!speech) return;
  const {who} = speech;
  if (mode !== 'play' || snowTime > speech.until || gap(who, player) > 110) return hideBubble();
  const head = who.kind === 'keeper' ? 36 : who.kind === 'stall' ? 52 : who.child ? 25 : 31;
  const scale = stage.clientWidth / view.width;
  bubble.style.left = Math.round((who.x - cameraX) * scale) + 'px';
  bubble.style.top = Math.round((who.y - head - cameraY) * scale) + 'px';
  // Fade the notice box while a bubble overlaps it, so the speech can be read.
  const a = bubble.getBoundingClientRect(), b = status.getBoundingClientRect();
  status.classList.toggle('behind', a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
}

// ---- interacting with the area ----
// style: 'wood' for signs, 'paper' for scraps, 'stone' for carved markers.
function note(heading, message, style = '') {
  dialogStyle = style ? 'sign-' + style : '';
  panel(heading, message, action('Back to the trail', close, true));
}
function change(message) {
  save();
  updateHud();
  announce(message);
}

function clear(message) {
  progress.cleared = true;
  sfx('solve');
  change(message);
}

function collect(object) {
  progress.found.push(object.id);
  sfx('collect');
  const ready = woodCount() === woodTotal(area) && progress.found.includes('rope');
  if (object.kind === 'rope') return change('You coil the rope over your shoulder.' + (ready ? ' Time to mend the bridge!' : ''));
  change('Wood bundle collected · ' + woodCount() + '/' + woodTotal(area) + '.' + (ready ? ' Time to mend the bridge!' : ''));
}

function digOut(object, byDog) {
  collect(object);
  if (byDog) {
    state.treats.push('acorn');
    change('The dog digs furiously and pulls out a wood bundle, plus a sugared acorn for your satchel!');
  } else announce('You brush away the loose snow and uncover a wood bundle.');
}

function pickTreat(object) {
  progress.found.push(object.id);
  state.treats.push(object.treat);
  sfx('collect');
  change('You tuck the ' + treatNames[object.treat] + ' into your satchel. Snow imps can’t resist treats: toss one with F.');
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

function mark(object) {
  if (object) marks.push({x: object.x, y: object.y - 34, until: snowTime + 8});
}

function companionMove() {
  const help = companionHelp[state.companion][area.style];
  if (!help) return;
  sfx('chime');
  if (help.effect === 'dig') {
    const drift = area.props.find(object => object.kind === 'drift');
    if (progress.found.includes(drift.id)) return announce('The dog has already dug out the snowbank. It wags its tail proudly.');
    if (gap(player, drift) < 70) return digOut(drift, true);
    mark(drift);
    return announce(help.text);
  }
  if (help.effect === 'dial') {
    if (progress.cleared) return announce('The walkway is already down. Your ' + companionName() + ' looks pleased.');
    progress.dialHelp ??= [];
    if (!progress.dialHelp.includes(help.dial)) progress.dialHelp.push(help.dial);
    mark(area.props.find(object => object.kind === 'mill'));
    return change(help.text);
  }
  if (help.effect === 'next-lantern') {
    progress.lit ??= [];
    if (progress.lit.length === lanternOrder.length) return announce('Every lantern is glowing. Your ' + companionName() + ' looks toward the trailkeeper.');
    mark(area.props.find(object => object.symbol === lanternOrder[progress.lit.length]));
    return announce(help.text);
  }
  if (help.effect === 'moonstone') {
    const pedestal = area.props.find(object => object.kind === 'stone');
    if (progress.cleared) return announce('The moonstones are already glowing.');
    if (!progress.sky) {
      mark(pedestal);
      return announce('The moonstones are dark. Your ' + companionName() + ' waits by the pedestal: the stars have to be redrawn first.');
    }
    const turns = progress.grid ??= [...moonGrid.start];
    const wrong = moonGrid.solution.findIndex((mask, i) => pathStones.has(i) && rotateMask(mask, turns[i]) !== mask);
    if (wrong >= 0) turns[wrong] = 0;
    mark(pedestal);
    if (lightPath(turns).solved) return clear(help.text + ' Moonlight pours through the stones to the pedestal!');
    return change(help.text);
  }
  if (help.mark === 'nearest-wood') {
    const left = area.props.filter(object => ['wood', 'drift', 'rope'].includes(object.kind) && !progress.found.includes(object.id));
    if (!left.length) return announce('The owl hoots happily. You have everything you need for the bridge.');
    mark(left.sort((a, b) => gap(a, player) - gap(b, player))[0]);
  } else if (help.mark?.startsWith('unread-')) {
    const kind = help.mark.slice(7);
    const next = unread(kind);
    if (!next) return announce('Your ' + companionName() + ' sits down. You’ve already read every one.');
    mark(next);
  } else if (help.mark) mark(area.props.find(object => object.id === help.mark));
  if (help.note) note(...help.note);
  else announce(help.text);
}

function interact() {
  const object = nearest();
  if (!object) return;
  switch (object.kind) {
    case 'sign':
      sfx('page');
      markRead(object);
      note(object.name, object.text, 'wood');
      break;
    case 'scrap': {
      sfx('page');
      const fresh = markRead(object);
      const count = readCount('scrap');
      note(object.name, '“' + object.text + '”' + (fresh ? ' · Scraps found ' + count + '/3.' : ''), 'paper');
      break;
    }
    case 'marker':
      sfx('page');
      markRead(object);
      dialogStyle = 'sign-stone';
      panel(object.name, null, markerImage(object.lines), action('Back to the trail', close, true));
      break;
    case 'npc':
      object.said = ((object.said ?? -1) + 1) % object.lines.length;
      // Spoken lines (in quote marks) go in a speech bubble; actions, like the fiddler's jig, pop up at the top.
      if (object.lines[object.said].startsWith('“')) say(object, object.lines[object.said]);
      else {
        hideBubble();
        announce(object.lines[object.said]);
      }
      break;
    case 'lamp':
      lightLantern(object);
      break;
    case 'strongbox':
      if (progress.keyTaken) note(object.name, progress.key ? 'The strongbox is empty. The brass key is safe in your pocket.'
        : 'The strongbox is empty, and the snow imp has your key!');
      else openStrongbox(object);
      break;
    case 'wood':
    case 'rope':
      collect(object);
      break;
    case 'treat':
      pickTreat(object);
      break;
    case 'bridge':
      if (woodCount() === woodTotal(area) && progress.found.includes('rope')) layPlanks();
      else note(object.name, 'To span the gap you need ' + woodTotal(area) + ' bundles of wood and a rope to lash them. You have '
        + woodCount() + ' bundle' + (woodCount() === 1 ? '' : 's') + (progress.found.includes('rope') ? ' and the rope.' : ' and no rope yet.'));
      break;
    case 'keeper':
      if (progress.cleared) say(object, '“Safe travels, friend. Follow the lights to the market.”');
      else if ((progress.lit?.length ?? 0) < lanternOrder.length) say(object, '“Light the six lanterns in their proper order, traveler. The carved signs know the way. Then we’ll talk.”');
      else answerRiddle(object);
      break;
    case 'stall':
      sfx('page');
      note(object.name, object.text);
      break;
    case 'mill':
      if (progress.cleared) note(object.name, 'The walkway is lowered. The far bank is safe to cross.');
      else if (readCount('scrap') < 3 && progress.hints < area.hints.length) note(object.name, 'Each dial is marked with little pictures: spruces, bells, wheels and acorns. Without the miller’s whole legend you’d only be guessing. Scraps found · ' + readCount('scrap') + '/3.');
      else answerDials();
      break;
    case 'stone':
      if (progress.cleared) note(object.name, 'The moonstones are glowing. Follow the light toward the exit.');
      else if (progress.sky) moonstones();
      else if (readCount('marker') < 3 && progress.hints < area.hints.length)
        note(object.name, 'The slab is dark and cold. The carved markers around the pass might wake it · ' + readCount('marker') + '/3.', 'stone');
      else starrySlab();
      break;
    case 'gate':
      if (object.id === area.gate && !progress.gate) {
        progress.gate = true;
        sfx('chime');
        change('The fir gate swings open. Follow the path to the porch.');
      }
      note(object.name, object.text);
      break;
    case 'lantern':
      if (progress.lantern) note(object.name, 'The lantern glows warmly. The lodge door is just ahead.');
      else if (lootHere()) note(object.name, 'You can’t light it without your matches. Catch that imp!');
      else if (progress.gate) {
        progress.lantern = true;
        sfx('solve');
        change('The lantern glows. You can open the lodge door.');
      } else note(object.name, 'Find the gate at the end of your footprints first.');
      break;
    case 'exit':
      leaveArea(object);
      break;
  }
}

function leaveArea(object) {
  if (foe?.fighting) return announce('You can’t leave in the middle of a snowball fight!');
  if (foe?.sneaking) return announce('The imp is blocking the trail! Distract it with Space, or toss a treat with F.');
  const loot = lootHere();
  if (loot) return note(object.name, 'You can’t go on without your ' + loot.name + '. Catch the snow imp first!');
  if (area.style === 'market' && progress.key) progress.cleared = true;
  const plan = impPlan();
  // A visit that hasn't happened yet catches you at the exit, so it is never skipped.
  if (plan && !plan.done && !foe && solved()) return spawnImp('exit');
  if (area.style === 'home' && progress.lantern) {
    finishVisit();
    state.finished = true;
    save();
    ending();
    return;
  }
  if (!progress.cleared) return note(object.name, 'Finish this area’s objective to continue.');
  if (foe) finishVisit();
  state.area++;
  save();
  enterArea();
}

function puzzleForm(heading, description, labels, validate, success, numeric = false, prefill = [], extra = null) {
  const form = document.createElement('form');
  const inputs = labels.map((label, i) => {
    const row = document.createElement('label');
    const input = document.createElement('input');
    input.required = true;
    input.autocomplete = 'off';
    if (numeric) {
      input.type = 'number';
      input.inputMode = 'numeric';
      if (numeric.max !== undefined) Object.assign(input, {min: numeric.min, max: numeric.max});
    }
    if (prefill[i] !== undefined && prefill[i] !== '') input.value = prefill[i];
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
  buttons.append(submit, hintButton(feedback), action('Back', close));
  form.append(buttons, feedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (validate(inputs.map(input => input.value))) {
      close();
      if (typeof success === 'function') success();
      else clear(success);
    } else {
      sfx('block');
      feedback.textContent = 'That didn’t work. Take another look and try again.';
    }
  });
  panel(heading, description, ...(extra ? [extra] : []), form);
  inputs.find(input => !input.value)?.focus();
}

function answerRiddle(object) {
  puzzleForm(object.name, object.text, ['Your answer'],
    ([value]) => area.answer.test(value.trim().toLowerCase().replace(/[.!?]+$/, '')), () => {
      clear('The trailkeeper steps aside and opens the way.');
      say(object, '“Well done, traveler! Sharp eyes and a clever mind. The market is just beyond the trees.”');
      sfx('win');
    });
}

function answerDials() {
  const helped = progress.dialHelp ?? [];
  puzzleForm('Mill controls', 'Each dial asks for a sum of the miller’s pictures. Your notebook (N) is handy for working them out.',
    area.dials.map(dial => dial.label),
    values => values.every((value, i) => Number(value) === area.dials[i].answer),
    'The mill wheel creaks into motion and lowers the walkway.', true,
    area.dials.map((dial, i) => helped.includes(i) ? dial.answer : ''));
}

function layPlanks() {
  const feedback = document.createElement('p');
  feedback.className = 'feedback';
  feedback.setAttribute('role', 'status');
  const game = bridgeGame({
    placed: progress.planks ?? 0,
    total: woodTotal(area),
    relaxed: preferences.relaxed,
    still: preferences.still,
    onPlace(count) {
      progress.planks = count;
      save();
      sfx('collect');
      feedback.textContent = count < woodTotal(area) ? 'Thunk! Plank ' + count + ' is in place.' : 'Every plank is down. Lashing them with the rope…';
    },
    onMiss() {
      sfx('toss');
      feedback.textContent = 'Splash! The plank tumbles into the river. You fish it out and try again.';
    },
    onDone() {
      setTimeout(() => {
        if (dialog.open) close();
        clear('You lash the planks together with the rope. The mended bridge holds!');
      }, 500);
    },
  });
  panel('Lay the planks', 'A plank slides along the rope above the river. Press Space or click to drop it over the glowing gap.', game, feedback, hintButton(feedback), action('Back', close));
  game.focus();
}

const pathStones = new Set([...lightPath(Array(moonGrid.size ** 2).fill(0)).lit]);

function lightLantern(object) {
  progress.lit ??= [];
  if (progress.lit.includes(object.symbol)) return note(object.name, 'This lantern already glows warmly.');
  if (object.symbol === lanternOrder[progress.lit.length]) {
    progress.lit.push(object.symbol);
    if (progress.lit.length === lanternOrder.length) {
      sfx('solve');
      return change('All six lanterns glow along the road. The trailkeeper beckons you over.');
    }
    sfx('chime');
    return change('The ' + object.symbol + ' lantern flickers to life · ' + progress.lit.length + '/' + lanternOrder.length + '.');
  }
  const had = progress.lit.length;
  progress.lit = [];
  sfx('flurry');
  change(had ? 'A cold gust sweeps down the road and blows every lantern out. That wasn’t the right one.'
    : 'The wick sputters and goes dark. That isn’t the first lantern.');
}

function openStrongbox(object) {
  const [a, b, c] = area.code;
  puzzleForm(object.name, 'A sturdy box with a three-digit brass lock. Each wheel turns from 0 to 9.',
    ['First wheel', 'Second wheel', 'Third wheel'],
    values => values.map(Number).join() === [a, b, c].join(),
    () => {
      progress.key = progress.keyTaken = true;
      sfx('solve');
      change('Click, click, click. The lid creaks open, and you take the brass gate key.');
    }, {min: 0, max: 9});
}

function puzzleShell(heading, description, body) {
  const feedback = document.createElement('p');
  feedback.className = 'feedback';
  feedback.setAttribute('role', 'status');
  panel(heading, description, body, feedback, hintButton(feedback), action('Back', close));
}

function starrySlab() {
  progress.skyLines ??= [];
  let done = false;
  const body = skyPanel({
    lines: progress.skyLines,
    onChange() { save(); sfx('page'); },
    onSolved() {
      if (done || progress.sky) return;
      done = true;
      progress.sky = true;
      save();
      updateHud();
      sfx('solve');
      setTimeout(() => {
        if (dialog.open) close();
        announce('The Sled glows on the slab, and the moonstones beneath it begin to hum.');
      }, 900);
    },
  });
  puzzleShell('The starry slab', 'Press on a star and sweep through the others to draw the Sled from the three carved markers. Sweep along a line again to rub it out.', body);
}

function moonstones() {
  progress.grid ??= [...moonGrid.start];
  let done = false;
  const body = moonPanel({
    turns: progress.grid,
    onTurn() { save(); sfx('page'); },
    onSolved() {
      if (done || progress.cleared) return;
      done = true;
      setTimeout(() => {
        if (dialog.open) close();
        clear('Moonlight pours from stone to stone and fills the pedestal. The way out of the pass shines.');
      }, 900);
    },
  });
  puzzleShell('Moonstones', 'Turn the carved stones to guide moonlight from the crystal on the left to the pedestal on the right.', body);
}

// ---- the snow imp ----
function finishVisit() {
  const plan = impPlan();
  if (plan) plan.done = true;
  save();
}

function steal() {
  let loot;
  if (area.style === 'market' && progress.key) {
    progress.key = false;
    loot = {kind: 'key', name: 'brass key'};
  } else if (area.style === 'home' && progress.lantern) {
    progress.lantern = false;
    loot = {kind: 'match', name: 'matches'};
  } else if (state.treats.length) {
    const treat = state.treats.pop();
    loot = {kind: 'treat', treat, name: treatNames[treat]};
  } else loot = {kind: 'scarf', name: 'scarf'};
  loot.area = state.area;
  state.imp.loot = loot;
  save();
  updateHud();
  announce('Oof! You tumble into a snowdrift and the imp snatches your ' + loot.name + '! Chase it down to get it back.');
  return loot;
}

function recover(loot) {
  if (loot.kind === 'key') progress.key = true;
  if (loot.kind === 'match') progress.lantern = true;
  if (loot.kind === 'treat') state.treats.push(loot.treat);
  state.imp.loot = null;
}

function spawnImp(how) {
  foe = new Imp({
    bounds: areaSize(area),
    tune: impTuning[state.area],
    relaxed: preferences.relaxed,
    companion: state.companion,
    hooks: {
      announce,
      sound: sfx,
      changed: updateHud,
      hurt(dx, dy) {
        knock = {dx, dy, t: .18};
        if (!preferences.still) shake = .25;
      },
      fightStart(rematch) {
        announce(rematch
          ? 'You caught the imp! It squeaks and demands a rematch.'
          : 'The imp spotted you! Snowball fight! Space throws a snowball, E calls on your ' + companionName() + '.');
        updateHud();
      },
      win(loot) {
        finishVisit();
        if (loot) recover(loot);
        state.treats.push('acorn');
        save();
        sfx('win');
        updateHud();
        announce(loot
          ? 'The imp gives up, hands back your ' + loot.name + ' and offers a sugared acorn to say sorry.'
          : 'The imp sulks and gives up, but leaves you a sugared acorn as a peace offering.');
      },
      lose: steal,
      avoided(how) {
        finishVisit();
        announce(how === 'treat'
          ? 'The imp munches happily, pats its tummy and wanders off.'
          : companions[state.companion].distractText);
      },
      caught() { sfx('notice'); },
      blocked: (x, y) => impBlocked(x, y),
    },
  });
  if (how === 'thief') {
    foe.thief(player, lootHere());
    announce('The snow imp is still scampering about with your ' + lootHere().name + '. Catch it!');
  } else if (how === 'exit') {
    foe.ambush(exitProp());
    announce('The snow imp hops out from behind the trail marker! Distract it, or get ready for a snowball fight.');
  } else {
    foe.arrive(player);
    announce('Something small and grumpy is crunching through the snow…');
  }
  sfx('giggle');
  updateHud();
}

function impSchedule(dt) {
  if (foe) return;
  const plan = impPlan();
  if (!plan || plan.done || lootHere()) return;
  if (plan.type === 'solve') {
    if (!solved()) return;
    solvedTime += dt;
    if (solvedTime >= plan.delay) spawnImp('arrive');
  } else if (areaTime >= plan.delay) spawnImp('arrive');
}

function companionAct() {
  if (foe?.sneaking && gap(foe, player) < 170) {
    const result = foe.distract(player);
    petTask = {target: foe, radius: state.companion === 0 ? 20 : 17, until: snowTime + (result === 'ok' ? 3 : 1.7)};
    announce(result === 'ok'
      ? 'Your ' + companionName() + ' dashes over and circles the imp…'
      : 'Your ' + companionName() + ' circles the imp… but it shakes its head and glares at you. Snowball fight!');
    return;
  }
  companionMove();
}

function special() {
  const result = foe.useSpecial();
  if (result === 'ok') announce(companions[state.companion].specialText);
  else if (result === 'wait') announce(companions[state.companion].special + ' will be ready in ' + Math.ceil(foe.special) + ' seconds.');
}

function tossTreat() {
  if (!state.treats.length) return announce('You have no treats. Look for one hidden somewhere in this area.');
  if (foe?.fighting) return announce('The imp is far too grumpy for treats right now!');
  if (foe?.mode === 'thief') return announce('The imp is too busy running off with your ' + lootHere()?.name + '!');
  if (!foe?.sneaking) return announce('Save your treats for the snow imp.');
  const treat = state.treats.pop();
  tossed = {
    x0: player.x, y0: player.y - 10, treat, t: 0,
    x1: clamp(player.x + aim.x * 64, 20, areaSize(area).w - 20), y1: clamp(player.y + aim.y * 50, 40, areaSize(area).h - 10),
  };
  sfx('toss');
  save();
  updateHud();
}

function updateToss(dt) {
  if (!tossed) return;
  tossed.t += dt / .55;
  if (tossed.t < 1) return;
  if (foe?.lure({x: tossed.x1, y: tossed.y1})) {
    foe.lastTreat = tossed.treat;
    announce('The imp sniffs the air… and waddles off toward the ' + treatNames[tossed.treat] + '.');
  } else {
    state.treats.push(tossed.treat);
    save();
    updateHud();
  }
  tossed = null;
}

// The owl spots hidden treats nearby and flies off to circle them for a few seconds.
function spotTreat() {
  if (state.companion !== 0 || petTask || foe) return;
  progress.spotted ??= [];
  const treat = area.props.find(object => object.kind === 'treat' && !progress.found.includes(object.id)
    && !progress.spotted.includes(object.id) && gap(object, player) < 130);
  if (!treat) return;
  progress.spotted.push(treat.id);
  save();
  petTask = {target: treat, radius: 14, until: snowTime + 5};
  sfx('chime');
  announce('Your owl hoots and flies off to circle something hidden nearby!');
}

// ---- play ----
function pause() {
  if (mode !== 'play') return;
  panel(foe?.fighting ? 'Snowball fight paused' : 'Trail paused', foe?.fighting ? 'The imp waits, tapping its foot.' : area.name,
    action('Resume', close, true), action('Help', help), action('Back to title', () => { close(); title(); }));
}

function blocked(x, y) {
  const {w: width, h: height} = areaSize(area);
  if (x < 8 || y < 24 || x > width-8 || y > height-8) return true;
  if (!progress.cleared && area.crossing && x > area.crossing) return true;
  const inside = box => x > box.x-3 && x < box.x+box.w+3 && y > box.y-2 && y < box.y+box.h+2;
  if (scene.gates.some(gate => !(gate.id === area.gate && progress.gate) && inside(gate.box))) return true;
  if (folkBlock(x, y)) return true;
  return scene.obstacles.some(obstacle => x > obstacle.x-3 && x < obstacle.x+obstacle.w+3
    && y > obstacle.y-2 && y < obstacle.y+obstacle.h+2);
}

// The imp can't pass fences, buildings or stalls, but it squeezes under gates and scrambles through trees.
function impBlocked(x, y) {
  const inside = box => x > box.x - 3 && x < box.x + box.w + 3 && y > box.y - 2 && y < box.y + box.h + 2;
  return scene.obstacles.some(obstacle => obstacle.solid && inside(obstacle));
}

// Strolling townsfolk walk a loop and pause when you come close to chat.
function walkFolk(dt) {
  for (const object of area.props) {
    if (!object.walk) continue;
    object.leg ??= 1;
    const [tx, ty] = object.walk[object.leg];
    const distance = Math.hypot(tx - object.x, ty - object.y);
    if (gap(object, player) < 30 || distance < .5) {
      object.step = 0;
      if (distance < .5) object.leg = (object.leg + 1) % object.walk.length;
      continue;
    }
    const share = Math.min(1, dt * 18 / distance);
    object.x += (tx - object.x) * share;
    object.y += (ty - object.y) * share;
    object.flip = tx < object.x ? -1 : 1;
    object.step = Math.floor(snowTime * 6) % 3 - 1;
  }
}

// People standing still are solid; walkers never block the way.
function folkBlock(x, y) {
  return area.style === 'market' && area.props.some(object => object.kind === 'npc' && !object.walk && Math.abs(x - object.x) < 6 && y > object.y - 6 && y < object.y + 2);
}

function setPrompt(text) {
  prompt.hidden = !text;
  if (text && prompt.textContent !== text) prompt.textContent = text;
}

function walk(dt) {
  const down = (...codes) => codes.some(code => keys.has(code));
  const dx = Number(down('KeyD','ArrowRight')) - Number(down('KeyA','ArrowLeft'));
  const dy = Number(down('KeyS','ArrowDown')) - Number(down('KeyW','ArrowUp'));
  const distance = Math.hypot(dx, dy);
  moving = distance > 0;
  if (dx) facing = dx;
  if (moving) {
    aim = {x: dx / distance, y: dy / distance};
    const x = player.x + dx * dt * 84 / distance;
    const y = player.y + dy * dt * 84 / distance;
    if (!blocked(x, player.y)) player.x = x;
    if (!blocked(player.x, y)) player.y = y;
    stepTime -= dt;
    if (stepTime <= 0) {
      sfx('step');
      stepTime = .3;
    }
  }
  if (knock) {
    const share = Math.min(dt, knock.t) / .18;
    const x = player.x + knock.dx * share;
    const y = player.y + knock.dy * share;
    if (!blocked(x, player.y)) player.x = x;
    if (!blocked(player.x, y)) player.y = y;
    knock.t -= dt;
    if (knock.t <= 0) knock = null;
  }
  const owl = state.companion === 0;
  spotTreat();
  if (petTask && (snowTime > petTask.until || petTask.target.gone || mode !== 'play')) petTask = null;
  let tx = player.x - facing * (owl ? 16 : 13);
  let ty = player.y + (owl ? 2 : 8);
  let speed = 105;
  if (petTask) {
    // Circle round the target, faster than walking pace.
    const angle = snowTime * (owl ? 4.5 : 6);
    tx = petTask.target.x + Math.cos(angle) * petTask.radius;
    ty = petTask.target.y + 4 + Math.sin(angle) * petTask.radius * .6;
    speed = owl ? 190 : 170;
  }
  const trail = Math.hypot(tx-follower.x,ty-follower.y);
  if (trail > (petTask ? 1 : 5)) {
    const fraction = Math.min(1, dt * speed / trail);
    if (Math.abs(tx - follower.x) > 1) petMotion.facing = Math.sign(tx - follower.x);
    follower.x += (tx-follower.x)*fraction;
    follower.y += (ty-follower.y)*fraction;
    petMotion.moving = true;
    petMotion.idle = 0;
  } else {
    petMotion.moving = false;
    petMotion.idle += dt;
    if (!owl) petMotion.facing = facing;
  }

  const object = foe?.fighting ? null : nearest();
  if (object?.kind === 'drift' && keys.has('KeyE')) {
    dig += dt;
    if (dig >= 2) {
      dig = 0;
      digOut(object, false);
    }
  } else dig = 0;

  const loot = lootHere();
  if (foe?.fighting) {
    const name = companions[state.companion].special;
    setPrompt('Space · Throw snowball    E · ' + name + (foe.special > 0 ? ' (' + Math.ceil(foe.special) + 's)' : ''));
  } else if (foe?.mode === 'thief' && loot) setPrompt('Catch the imp to get your ' + loot.name + ' back!');
  else if (foe?.sneaking && gap(foe, player) < 170) {
    setPrompt('Space · Ask your ' + companionName() + ' to distract it' + (state.treats.length ? '    F · Toss a treat (' + state.treats.length + ')' : ''));
  } else if (object) setPrompt((object.kind === 'drift' ? 'Hold E · Dig in the ' + object.name.toLowerCase() : 'E · ' + object.name));
  else setPrompt('');
}

function paint() {
  g.clearRect(0, 0, view.width, view.height);
  if (mode !== 'play') {
    if (mode === 'ending') hearthScene(g, state.avatar, state.companion, snowTime, preferences.still);
    else g.drawImage(cover, 0, 0);
  } else {
    const jitter = shake > 0 ? Math.round((Math.random() - .5) * 4) : 0;
    const {w: width, h: height} = areaSize(area);
    const x = Math.floor(Math.max(0, Math.min(width-view.width, player.x-view.width/2))) + jitter;
    const y = Math.floor(Math.max(0, Math.min(height-view.height, player.y-view.height/2)));
    const still = preferences.still;
    g.save();
    g.translate(-x,-y);
    g.drawImage(scene.canvas, 0, 0);
    groundProps(g, area, progress);
    ambient(g, area, scene, snowTime, still);
    if (foe) impGround(g, foe, snowTime);
    const step = moving && !dialog.open && !still ? Math.floor(snowTime*11)%3-1 : 0;
    const blink = foe?.fighting && foe.invuln > 0 && Math.floor(snowTime * 12) % 2;
    // Everything upright is sorted by its feet, so you pass behind trees, stalls and roofs.
    const foreground = [];
    for (const list of [scene.sprites, scene.dynamic, scene.fences]) {
      for (const sprite of list) if (spriteVisible(sprite, x, y)) foreground.push({y: sprite.y, draw: () => drawSprite(g, sprite, snowTime, progress, still)});
    }
    for (const object of area.props) {
      if (Math.abs(object.x - player.x) < view.width && Math.abs(object.y - player.y) < view.height) foreground.push({y: object.y, draw: () => prop(g, area, object, progress, snowTime, still)});
    }
    if (!blink) foreground.push({y: player.y, draw: () => portrait(g,state.avatar,player.x,player.y,step,facing)});
    const petStep = petMotion.moving && !still ? Math.floor(snowTime*11)%3-1 : 0;
    foreground.push({y: follower.y, draw: () => pet(g,state.companion,follower.x,follower.y,petStep, still ? 0 : snowTime, petMotion)});
    if (foe) foreground.push({y: foe.y, draw: () => impSprite(g, foe, snowTime, still)});
    foreground.sort((a,b) => a.y-b.y).forEach(object => object.draw());
    overhead(g, area, scene, snowTime, still, area.props);
    marks = marks.filter(entry => entry.until > snowTime);
    for (const entry of marks) sparkle(g, entry.x, entry.y + (still ? 0 : Math.sin(snowTime * 3) * 2), snowTime);
    if (dig > 0) {
      const drift = area.props.find(object => object.kind === 'drift');
      ring(g, drift.x, drift.y - 24, dig / 2);
    }
    if (tossed) {
      const t = Math.min(1, tossed.t);
      treatIcon(g, tossed.treat, tossed.x0 + (tossed.x1 - tossed.x0) * t, tossed.y0 + (tossed.y1 - tossed.y0) * t - Math.sin(t * Math.PI) * 30 + t * 10);
    }
    if (foe) {
      impAir(g, foe, snowTime);
      if (foe.shield && foe.fighting) shieldBubble(g, player.x, player.y, snowTime);
    }
    g.restore();
    // Your own little lamp, plus the porch lantern once it's lit, light up the dusk.
    const lights = [{x: player.x, y: player.y - 8, r: 52}, {x: follower.x, y: follower.y - 10, r: 22}];
    const porch = area.props.find(object => object.kind === 'lantern');
    if (porch && progress.lantern) lights.push({x: porch.x, y: porch.y - 20, r: 80});
    lighting(g, area, scene, x, y, snowTime, still, lights);
    placeBubble(x, y);
  }
  if (mode !== 'ending') snowfall(g,snowTime,preferences.still);
}

function frame(time) {
  // Schedule the next frame first, so one bad frame can never freeze the game.
  requestAnimationFrame(frame);
  const elapsed = previousTime ? (time-previousTime)/1000 : 0;
  const dt = Math.min(.05, elapsed);
  previousTime = time;
  if (!document.hidden) {
    snowTime += dt;
    if (document.hasFocus() && mode === 'play' && !dialog.open) {
      areaTime += dt;
      shake = Math.max(0, shake - dt);
      walk(dt);
      walkFolk(dt);
      impSchedule(dt);
      updateToss(dt);
      if (foe) {
        foe.update(dt, player);
        if (foe.gone) {
          foe = null;
          updateHud();
        }
      }
    }
    paint();
  }
}

document.addEventListener('keydown', event => {
  unlockSound();
  if (event.code === 'Escape') {
    event.preventDefault();
    if (dialog.open) close();
    else pause();
    return;
  }
  if (dialog.open || mode !== 'play') return;
  if (movement.includes(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  } else if (event.code === 'KeyE') {
    event.preventDefault();
    if (event.repeat) return;
    if (foe?.fighting) return special();
    keys.add('KeyE');
    if (nearest()?.kind !== 'drift') interact();
  } else if (event.code === 'Space') {
    // Space always belongs to the game during play, even if a HUD button has focus.
    event.preventDefault();
    if (event.repeat && !foe?.fighting) return;
    if (foe?.fighting) foe.throwSnowball(player, aim);
    else companionAct();
  } else if (event.code === 'KeyF' && !event.repeat) {
    event.preventDefault();
    tossTreat();
  } else if (event.code === 'KeyI' && !event.repeat) {
    event.preventDefault();
    inventory();
  } else if (event.code === 'KeyN' && !event.repeat) {
    event.preventDefault();
    notebook();
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));
document.addEventListener('pointerdown', unlockSound);
document.addEventListener('visibilitychange', () => { keys.clear(); previousTime = 0; });
window.addEventListener('blur', () => { keys.clear(); previousTime = 0; });
window.addEventListener('focus', () => { previousTime = 0; });
dialog.addEventListener('cancel', event => event.preventDefault());
helpButton.addEventListener('click', help);

// Developer helpers: open the game with ?debug to get window.lh in the console.
if (new URLSearchParams(location.search).has('debug')) {
  window.lh = {
    get state() { return state; },
    get imp() { return foe; },
    forceImp(how = 'arrive') { if (mode === 'play' && !foe) spawnImp(how); },
    goto(index) { state.area = index; save(); enterArea(); },
    heal() { if (foe) foe.hearts = foe.maxHearts; updateHud(); },
    treats(count = 3) { for (let i = 0; i < count; i++) state.treats.push('cookie'); save(); updateHud(); },
    get player() { return player; },
    get scene() { return scene; },
    get follower() { return follower; },
    blocked: (x, y) => blocked(x, y),
  };
}

title();
requestAnimationFrame(frame);
