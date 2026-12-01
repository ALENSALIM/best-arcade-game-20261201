// entities.js — the player ship, seeds, wisps, chasers, storm orbs,
// comet shards, particles and floating score texts.
// One clear job: create and step every moving thing in the game.
import { CONFIG, waveDef } from './config.js';
import { range, chance } from './random.js';

export function createPlayer() {
  return {
    x: CONFIG.width / 2, y: CONFIG.height - 130,
    vx: 0, vy: 0, radius: CONFIG.playerRadius,
    dirX: 0, dirY: -1, wingPhase: 0,
    dashTime: 0, dashCooldown: 0, dashDirX: 0, dashDirY: -1,
    invuln: 0, trail: [],
  };
}

export function spawnSeed(state, rng) {
  const wave = state.wave;
  const speed = CONFIG.seedBaseSpeed + (wave - 1) * CONFIG.seedSpeedPerWave;
  state.seeds.push({
    kind: 'seed',
    x: range(rng, 40, CONFIG.width - 40),
    y: -20,
    vy: speed * range(rng, 0.8, 1.25),
    sway: range(rng, 0.4, 1.2),
    phase: rng() * Math.PI * 2,
    radius: CONFIG.seedRadius,
    sparkle: rng() * Math.PI * 2,
  });
}

export function spawnWisp(state, rng, kind) {
  const wave = state.wave;
  const speed = CONFIG.wispBaseSpeed + (wave - 1) * CONFIG.wispSpeedPerWave;
  const def = waveDef(wave);
  let type = kind;
  if (!type) {
    if (def.chasers && chance(rng, 0.35)) type = 'chaser';
    else if (def.stormOrbs && chance(rng, 0.25)) type = 'storm';
    else type = 'wisp';
  }
  state.wisps.push({
    kind: type,
    x: range(rng, 50, CONFIG.width - 50),
    y: -30,
    vx: range(rng, -30, 30),
    vy: speed * range(rng, 0.7, 1.2),
    radius: CONFIG.wispRadius,
    phase: rng() * Math.PI * 2,
    tail: [],
  });
}

export function spawnComet(state, rng) {
  const fromLeft = rng() < 0.5;
  state.comets.push({
    kind: 'comet',
    x: fromLeft ? -40 : CONFIG.width + 40,
    y: range(rng, 60, CONFIG.height - 160),
    vx: (fromLeft ? 1 : -1) * range(rng, 380, 520),
    vy: range(rng, -40, 40),
    radius: 14,
    warn: 0.6,
    phase: rng() * Math.PI * 2,
    tail: [],
  });
}

export function burst(state, x, y, colour, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.3, maxLife: 0.8,
      colour, size: 2 + Math.random() * 3,
    });
  }
}

export function floatText(state, x, y, text, colour) {
  state.floats.push({ x, y, text, colour, life: 1.0 });
}

export function stepPlayer(state, dt, input) {
  const p = state.player;
  const ax = input.axisX();
  const ay = input.axisY();
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    p.dirX = ax / len;
    p.dirY = ay / len;
  }
  // Mouse drag steers toward the pointer.
  if (input.dragging) {
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      p.vx += (dx / d) * CONFIG.playerAccel * dt;
      p.vy += (dy / d) * CONFIG.playerAccel * dt;
      p.dirX = dx / d;
      p.dirY = dy / d;
    }
  } else if (ax !== 0 || ay !== 0) {
    p.vx += p.dirX * CONFIG.playerAccel * dt;
    p.vy += p.dirY * CONFIG.playerAccel * dt;
  } else {
    p.vx *= CONFIG.playerFriction;
    p.vy *= CONFIG.playerFriction;
  }
  const speed = Math.hypot(p.vx, p.vy);
  const max = p.dashTime > 0 ? CONFIG.dashSpeed : CONFIG.playerMaxSpeed;
  if (speed > max) {
    p.vx = (p.vx / speed) * max;
    p.vy = (p.vy / speed) * max;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(p.radius, Math.min(CONFIG.width - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(CONFIG.height - p.radius, p.y));
  p.wingPhase += dt * 14;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.trail.unshift({ x: p.x, y: p.y, life: 0.3 });
    if (p.trail.length > 14) p.trail.pop();
  }
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);
  if (p.invuln > 0) p.invuln -= dt;
}

export function tryDash(state) {
  const p = state.player;
  if (p.dashCooldown > 0 || p.dashTime > 0) return false;
  p.dashTime = CONFIG.dashTime;
  p.dashCooldown = CONFIG.dashCooldown;
  p.dashDirX = p.dirX;
  p.dashDirY = p.dirY;
  p.vx = p.dashDirX * CONFIG.dashSpeed;
  p.vy = p.dashDirY * CONFIG.dashSpeed;
  return true;
}

export function stepSeeds(state, dt) {
  for (const s of state.seeds) {
    s.phase += dt * 2;
    s.y += s.vy * dt;
    s.x += Math.sin(s.phase) * s.sway * 30 * dt;
    s.sparkle += dt * 3;
  }
}

export function stepWisps(state, dt) {
  const p = state.player;
  for (const w of state.wisps) {
    w.phase += dt * 2;
    if (w.kind === 'chaser') {
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      w.vx += (dx / d) * 60 * dt;
      w.vy += (dy / d) * 40 * dt;
      const sp = Math.hypot(w.vx, w.vy);
      const cap = CONFIG.wispBaseSpeed * 1.6;
      if (sp > cap) { w.vx = (w.vx / sp) * cap; w.vy = (w.vy / sp) * cap; }
    } else if (w.kind === 'storm') {
      w.x += Math.sin(w.phase * 1.6) * 90 * dt;
    }
    w.x += w.vx * dt;
    w.y += w.vy * dt;
    w.tail.unshift({ x: w.x, y: w.y, life: 0.25 });
    if (w.tail.length > 8) w.tail.pop();
    for (const t of w.tail) t.life -= dt;
  }
  state.wisps = state.wisps.filter((w) => w.y < CONFIG.height + 60 && w.x > -80 && w.x < CONFIG.width + 80);
}

export function stepComets(state, dt) {
  for (const c of state.comets) {
    if (c.warn > 0) { c.warn -= dt; continue; }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.tail.unshift({ x: c.x, y: c.y, life: 0.4 });
    if (c.tail.length > 16) c.tail.pop();
    for (const t of c.tail) t.life -= dt;
  }
  state.comets = state.comets.filter((c) => c.x > -120 && c.x < CONFIG.width + 120);
}

export function stepParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floats) {
    f.y -= 40 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
}
