// The snow imp: when it visits, how it wanders, how it can be distracted,
// and the real-time snowball fight. Drawing lives in art.mjs (drawImpScene).
// The map size of the area the imp is in (set when an imp is made).
let width = 1280;
let height = 810;

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const margin = 18;
const top = 64; // keep fights and chases clear of the HUD along the top edge

// One entry per area: null (no visit) or {type, delay, done}. Areas before `from` are skipped.
export function makeSchedule(tuning, from = 1, rand = Math.random) {
  const plan = tuning.map(() => null);
  const pick = index => {
    const type = ['enter', 'timer', 'solve'][Math.floor(rand() * 3)];
    const delay = type === 'enter' ? 3 + rand() * 3 : type === 'timer' ? 8 + rand() * 22 : 1.5 + rand() * 1.5;
    plan[index] = {type, delay: Math.round(delay * 10) / 10, done: false};
  };
  const eligible = tuning.map((_, i) => i).filter(i => i >= Math.max(1, from) && tuning[i].chance > 0);
  for (const i of eligible) if (rand() < tuning[i].chance) pick(i);
  const missing = eligible.filter(i => !plan[i]).sort((a, b) => tuning[b].chance - tuning[a].chance);
  while (plan.filter(Boolean).length < 2 && missing.length) pick(missing.shift());
  return plan;
}

export class Imp {
  // hooks: announce(text), sound(name), hurt(dx, dy), fightStart(rematch), win(loot), lose() -> loot,
  //        avoided(how), caught(), changed()
  constructor({tune, relaxed, companion, hooks, bounds}) {
    if (bounds) ({w: width, h: height} = bounds);
    this.tune = tune;
    this.relaxed = relaxed;
    this.companion = companion;
    this.hooks = hooks;
    this.slow = relaxed ? 1.5 : 1;
    this.x = this.y = 0;
    this.mode = 'gone';
    this.t = 0;
    this.notice = 0;
    this.noticed = false;
    this.loot = null;
    this.shards = [];
    this.snowballs = [];
    this.flurries = [];
    this.puffs = [];
    this.attack = null;
    this.hearts = this.maxHearts = relaxed ? 5 : 3;
    this.hp = this.maxHp = tune.grump;
    this.invuln = this.special = this.stun = this.flinch = this.throwCool = 0;
    this.shield = this.double = false;
    this.facing = 1;
    this.alpha = 1;
  }

  get fighting() { return this.mode === 'fight'; }
  get sneaking() { return this.mode === 'arrive' || this.mode === 'wander'; }
  get gone() { return this.mode === 'gone'; }

  setMode(mode) {
    this.mode = mode;
    this.t = 0;
    this.hooks.changed();
  }

  // Tumble in from the edge of the map, far away from the player.
  arrive(player) {
    const edges = [];
    for (let x = 60; x < width; x += 120) edges.push({x, y: margin}, {x, y: height - margin});
    for (let y = 80; y < height; y += 110) edges.push({x: margin, y}, {x: width - margin, y});
    // Prefer an edge just off screen, so it isn't a long walk.
    const near = edges.filter(point => distance(point, player) > 220 && distance(point, player) < 460);
    const far = edges.filter(point => distance(point, player) > 220);
    const pool = near.length ? near : far.length ? far : edges;
    const start = pool[Math.floor(Math.random() * pool.length)];
    this.x = start.x;
    this.y = start.y;
    this.goal = null;
    this.setMode('arrive');
    this.puff(14);
  }

  // Pop out right beside the exit, for a visit the player almost walked past.
  ambush(gate) {
    this.x = clamp(gate.x + 30, margin, width - margin);
    this.y = clamp(gate.y + 34, top, height - margin);
    this.notice = .45;
    this.goal = {x: this.x, y: this.y};
    this.setMode('wander');
    this.retarget = 0;
    this.puff(14);
  }

  // Already carrying loot (e.g. after a reload): appear some way off and run.
  thief(player, loot) {
    this.loot = loot;
    const angle = Math.random() * Math.PI * 2;
    this.x = clamp(player.x + Math.cos(angle) * 140, 40, width - 40);
    this.y = clamp(player.y + Math.sin(angle) * 110, 60, height - 30);
    this.setMode('thief');
    this.puff(10);
  }

  puff(count, x = this.x, y = this.y - 6) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 15 + Math.random() * 35;
      this.puffs.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 10, life: .5 + Math.random() * .5});
    }
  }

  // Step to (x, y), sliding along fences, gates and buildings instead of walking through them.
  go(x, y) {
    const blocked = this.hooks.blocked ?? (() => false);
    // If it somehow ends up inside something solid (say it tumbled in there), let it climb straight out.
    if (blocked(this.x, this.y)) { this.x = x; this.y = y; return; }
    if (!blocked(x, this.y)) this.x = x;
    if (!blocked(this.x, y)) this.y = y;
  }

  moveToward(goal, speed, dt) {
    const dx = goal.x - this.x;
    const dy = goal.y - this.y;
    const gap = Math.hypot(dx, dy);
    if (gap < 2) return true;
    const step = Math.min(gap, speed * dt);
    this.go(this.x + dx / gap * step, this.y + dy / gap * step);
    if (Math.abs(dx) > 1) this.facing = Math.sign(dx);
    return gap <= step + 1;
  }

  leave() {
    const exits = [{x: -30, y: this.y}, {x: width + 30, y: this.y}, {x: this.x, y: -30}, {x: this.x, y: height + 30}];
    this.goal = exits.sort((a, b) => distance(a, this) - distance(b, this))[0];
    this.attack = null;
    this.shards = [];
    this.flurries = [];
    this.setMode('leave');
  }

  // ---- avoiding a fight ----
  distract(player) {
    const gap = distance(this, player);
    if (!this.sneaking || gap > 170) return 'far';
    const odds = [
      .45 + (gap > 80 ? .3 : 0),   // owl: best from far away
      .45 + (gap < 70 ? .35 : 0),  // dog: best up close
      .7,                          // cat: steady
    ][this.companion] + (this.relaxed ? .15 : 0);
    // The companion runs (or flies) rings round the imp. It gets dizzy, then either totters off or shakes it off.
    this.fooled = Math.random() < odds;
    this.setMode('dizzy');
    return this.fooled ? 'ok' : 'fail';
  }

  lure(point) {
    if (!this.sneaking) return false;
    this.goal = {x: point.x, y: point.y};
    this.setMode('lured');
    return true;
  }

  // ---- the snowball fight ----
  startFight(rematch = false) {
    this.hp = this.maxHp = rematch ? Math.ceil(this.tune.grump / 2) : this.tune.grump;
    this.hearts = this.maxHearts;
    this.invuln = 1;
    this.cooldown = 1.4 * this.slow;
    this.attack = null;
    this.stun = this.flinch = 0;
    this.shield = this.double = false;
    this.orbit = Math.random() < .5 ? 1 : -1;
    this.noticed = true;
    this.setMode('fight');
    this.hooks.fightStart(rematch);
  }

  throwSnowball(player, aim) {
    if (!this.fighting || this.throwCool > 0) return false;
    this.throwCool = .32;
    this.snowballs.push({x: player.x + aim.x * 8, y: player.y - 10 + aim.y * 6, vx: aim.x * 210, vy: aim.y * 210, life: .85});
    this.hooks.sound('throw');
    return true;
  }

  useSpecial() {
    if (!this.fighting) return 'idle';
    if (this.special > 0) return 'wait';
    this.special = this.relaxed ? 7 : 9;
    if (this.companion === 0) {
      this.stun = 2.2;
      this.attack = null;
      this.flurries = [];
    } else if (this.companion === 1) {
      this.shield = true;
    } else {
      this.double = true;
      this.flinch = .4;
      this.attack = null;
    }
    this.hooks.sound('special');
    return 'ok';
  }

  beginAttack(player) {
    const kinds = this.tune.attacks;
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const windup = {shards: .8, dash: .95, flurry: 1, combo: 1.1}[kind] * this.slow;
    this.attack = {kind, phase: 'windup', t: 0, windup, tx: player.x, ty: player.y};
    if (kind === 'flurry' || kind === 'combo') {
      this.flurries.push({x: player.x, y: player.y, r: 30, t: 0, fuse: windup + .25 * this.slow, burst: null});
      this.hooks.sound('flurry');
    } else this.hooks.sound('windup');
  }

  fireShards(player) {
    const count = this.tune.grump >= 5 ? 5 : 3;
    const speed = this.relaxed ? 75 : 118;
    const base = Math.atan2(player.y - 8 - (this.y - 10), player.x - this.x);
    for (let i = 0; i < count; i++) {
      const angle = base + (i - (count - 1) / 2) * .3;
      this.shards.push({x: this.x, y: this.y - 10, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle, life: 3});
    }
    this.hooks.sound('shard');
  }

  hurtPlayer(player, fromX, fromY) {
    if (this.invuln > 0 || !this.fighting) return;
    if (this.shield) {
      this.shield = false;
      this.invuln = .6;
      this.hooks.sound('block');
      this.hooks.announce('Your dog blocks the blast!');
      return;
    }
    this.hearts--;
    this.invuln = 1.2;
    const dx = player.x - fromX;
    const dy = player.y - fromY;
    const gap = Math.hypot(dx, dy) || 1;
    this.hooks.hurt(dx / gap * 20, dy / gap * 20);
    this.hooks.sound('hurt');
    this.hooks.changed();
    if (this.hearts <= 0) {
      this.attack = null;
      this.shards = [];
      this.flurries = [];
      this.snowballs = [];
      this.loot = this.loot ?? this.hooks.lose();
      this.setMode('thief');
      this.hooks.sound('steal');
    }
  }

  hitImp() {
    this.hp -= this.double ? 2 : 1;
    this.double = false;
    this.flinch = .25;
    this.puff(5, this.x, this.y - 12);
    this.hooks.sound('hit');
    if (this.hp <= 0) {
      this.hp = 0;
      this.attack = null;
      this.shards = [];
      this.flurries = [];
      this.snowballs = [];
      const loot = this.loot;
      this.loot = null;
      this.setMode('sulk');
      this.hooks.sound('sulk');
      this.hooks.win(loot);
    } else this.hooks.changed();
  }

  fight(dt, player) {
    if (this.stun > 0) {
      this.stun -= dt;
      return;
    }
    if (this.flinch > 0) {
      this.flinch -= dt;
      return;
    }
    const attack = this.attack;
    if (!attack) {
      // Circle the player at a snowball's throw, never quite standing still.
      const gap = distance(this, player) || 1;
      const ax = (this.x - player.x) / gap;
      const ay = (this.y - player.y) / gap;
      const push = clamp(95 - gap, -40, 40);
      const nx = this.x + (ax * push * 1.2 - ay * 36 * this.orbit) * dt;
      const ny = this.y + (ay * push * 1.2 + ax * 36 * this.orbit) * dt;
      if (nx < margin || nx > width - margin || ny < top || ny > height - margin) this.orbit *= -1;
      this.go(clamp(nx, margin, width - margin), clamp(ny, top, height - margin));
      this.facing = player.x < this.x ? -1 : 1;
      this.cooldown -= dt;
      if (this.cooldown <= 0) this.beginAttack(player);
      return;
    }
    attack.t += dt;
    if (attack.phase === 'windup') {
      if (attack.kind === 'dash' && attack.t < attack.windup - .3 * this.slow) {
        attack.tx = player.x;
        attack.ty = player.y;
      }
      if (attack.t >= attack.windup) {
        attack.phase = 'active';
        attack.t = 0;
        if (attack.kind === 'shards' || attack.kind === 'combo') this.fireShards(player);
        if (attack.kind === 'dash') {
          const gap = Math.hypot(attack.tx - this.x, attack.ty - this.y) || 1;
          attack.vx = (attack.tx - this.x) / gap;
          attack.vy = (attack.ty - this.y) / gap;
          this.hooks.sound('dash');
        }
      }
      return;
    }
    if (attack.kind === 'dash' && attack.t < .55) {
      const speed = this.relaxed ? 185 : 265;
      this.go(clamp(this.x + attack.vx * speed * dt, margin, width - margin), clamp(this.y + attack.vy * speed * dt, top, height - margin));
      this.facing = Math.sign(attack.vx) || this.facing;
      if (Math.random() < .5) this.puff(1, this.x, this.y);
      if (distance(this, player) < 14) this.hurtPlayer(player, this.x, this.y);
      return;
    }
    this.attack = null;
    this.cooldown = (1.2 + Math.random() * .8) * this.slow;
  }

  flee(dt, player) {
    const speed = Math.max(46, 110 - this.t * 5);
    const gap = distance(this, player);
    if (gap < 15) {
      this.hooks.caught();
      this.startFight(true);
      return;
    }
    let ax = (this.x - player.x) / (gap || 1);
    let ay = (this.y - player.y) / (gap || 1);
    if (gap > 180) {
      // Far enough to dawdle and taunt.
      ax *= .2;
      ay = Math.sin(this.t * 2) * .3;
    }
    const inside = (dx, dy) => {
      const x = this.x + dx * 20;
      const y = this.y + dy * 20;
      return x > margin && x < width - margin && y > top && y < height - margin;
    };
    if (!inside(ax, ay)) {
      // Cornered: slide along the edge in whichever direction keeps it furthest away.
      const options = [[-ay, ax], [ay, -ax]].filter(([dx, dy]) => inside(dx, dy));
      if (options.length) {
        options.sort((a, b) => Math.hypot(player.x - this.x - b[0] * 20, player.y - this.y - b[1] * 20)
          - Math.hypot(player.x - this.x - a[0] * 20, player.y - this.y - a[1] * 20));
        [ax, ay] = options[0];
      }
    }
    this.go(clamp(this.x + ax * speed * dt, margin, width - margin), clamp(this.y + ay * speed * dt, top, height - margin));
    if (Math.abs(ax) > .1) this.facing = Math.sign(ax);
  }

  update(dt, player) {
    this.t += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.special = Math.max(0, this.special - dt);
    this.throwCool = Math.max(0, this.throwCool - dt);

    for (const puff of this.puffs) {
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vy += 30 * dt;
      puff.life -= dt;
    }
    this.puffs = this.puffs.filter(puff => puff.life > 0);

    switch (this.mode) {
      case 'arrive': {
        // Scamper straight toward the player, then slow right down as it creeps close.
        if (Math.random() < .3) this.puff(1, this.x, this.y);
        const gap = distance(this, player) || 1;
        const goal = {x: player.x + (this.x - player.x) / gap * 80, y: player.y + (this.y - player.y) / gap * 80};
        const speed = gap > 200 ? 170 : gap > 130 ? 110 : 55;
        if (this.moveToward(goal, speed, dt) || gap < 95 || this.t > 9) {
          this.setMode('wander');
          this.retarget = 0;
        }
        break;
      }
      case 'wander': {
        if (!this.goal || this.t >= (this.retarget ?? 0)) {
          this.retarget = this.t + 2 + Math.random() * 1.5;
          this.goal = {x: clamp(player.x + (Math.random() - .5) * 140, 30, width - 30), y: clamp(player.y + (Math.random() - .5) * 100, 50, height - 20)};
        }
        this.moveToward(this.goal, 26, dt);
        const gap = distance(this, player);
        if (gap < 78) this.notice += dt * (this.relaxed ? .3 : .5) * (1.6 - gap / 78);
        else this.notice = Math.max(0, this.notice - dt * .2);
        if (this.notice > .2 && !this.noticed) {
          this.noticed = true;
          this.hooks.sound('notice');
          this.hooks.announce('The imp sniffs the air. It’s about to spot you!');
        }
        if (this.notice < .05) this.noticed = false;
        if (this.notice >= 1) this.startFight();
        break;
      }
      case 'lured':
        if (this.moveToward(this.goal, 50, dt)) {
          this.setMode('munch');
          this.hooks.sound('munch');
        }
        break;
      case 'dizzy':
        if (Math.random() < .2) this.puff(1, this.x, this.y - 4);
        if (this.t > (this.fooled ? 3 : 1.7)) {
          if (this.fooled) {
            this.leave();
            this.hooks.avoided('companion');
          } else {
            this.notice = 1;
            this.startFight();
          }
        }
        break;
      case 'munch':
        if (this.t > 2.6) {
          this.leave();
          this.hooks.avoided('treat');
        }
        break;
      case 'sulk':
        if (this.t > 1.8) this.leave();
        break;
      case 'leave':
        this.alpha = Math.max(0, 1 - this.t / 2.5);
        if (this.moveToward(this.goal, 60, dt) || this.alpha <= 0) this.setMode('gone');
        break;
      case 'fight':
        this.fight(dt, player);
        break;
      case 'thief':
        this.flee(dt, player);
        break;
    }

    for (const ball of this.snowballs) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.life -= dt;
      if (this.fighting && Math.hypot(ball.x - this.x, ball.y - (this.y - 10)) < 14) {
        ball.life = 0;
        this.hitImp();
      }
    }
    this.snowballs = this.snowballs.filter(ball => ball.life > 0);

    for (const shard of this.shards) {
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.life -= dt;
      if (Math.hypot(shard.x - player.x, shard.y - (player.y - 10)) < 9) {
        shard.life = 0;
        this.hurtPlayer(player, shard.x - shard.vx, shard.y - shard.vy);
      }
      if (shard.x < 0 || shard.x > width || shard.y < 0 || shard.y > height) shard.life = 0;
    }
    this.shards = this.shards.filter(shard => shard.life > 0);

    for (const flurry of this.flurries) {
      flurry.t += dt;
      if (flurry.burst === null && flurry.t >= flurry.fuse) {
        flurry.burst = .35;
        if (Math.hypot(player.x - flurry.x, player.y - flurry.y) < flurry.r) this.hurtPlayer(player, flurry.x, flurry.y);
      } else if (flurry.burst !== null) flurry.burst -= dt;
    }
    this.flurries = this.flurries.filter(flurry => flurry.burst === null || flurry.burst > 0);
  }
}
