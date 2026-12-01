// main.js — game loop, state machine, collisions, scoring and restart.
// One clear job: run Lumen Harvest. Imports every other game module.
import { CONFIG, seedsNeededForWave } from './config.js';
import { mulberry32 } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  createPlayer, spawnSeed, spawnWisp, burst, floatText,
  stepPlayer, tryDash, stepSeeds, stepWisps, stepComets, stepParticles,
} from './entities.js';
import { createWaveState, stepSpawning, onSeedCaught } from './waves.js';
import { render } from './render.js';
import { buildShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

const audio = createAudio();
const input = createInput(canvas);

function newGame(rng) {
  return {
    rng,
    mode: 'title',
    score: 0,
    lives: CONFIG.maxLives,
    multiplier: 1,
    bestCombo: 1,
    wave: 1,
    seedsCaught: 0,
    seedsCaughtInWave: 0,
    seedsNeeded: seedsNeededForWave(1),
    bestScore: 0,
    muted: false,
    shake: 0,
    flash: 0,
    banner: 0,
    bannerText: '',
    player: createPlayer(),
    seeds: [],
    wisps: [],
    comets: [],
    particles: [],
    floats: [],
    // Wave timers and banner live on the state itself so stepSpawning
    // (which reads state.seedTimer and friends) sees them.
    ...createWaveState(),
    time: 0,
  };
}

let state = newGame(mulberry32((Date.now() % 2147483647) >>> 0));

// Read-only debug handle for playtesting (state inspection only).
window.__lumen = {
  get state() { return state; },
  get mode() { return state.mode; },
  get score() { return state.score; },
  get lives() { return state.lives; },
  get wave() { return state.wave; },
};

function startGame() {
  const best = state.bestScore;
  state = newGame(mulberry32((Date.now() % 2147483647) >>> 0));
  state.bestScore = best;
  state.mode = 'playing';
  audio.ensure();
}

function endGame() {
  state.mode = 'gameover';
  state.bestScore = Math.max(state.bestScore, state.score);
  audio.gameOver();
}

function loseLantern() {
  const p = state.player;
  if (p.invuln > 0) return;
  state.lives -= 1;
  state.multiplier = 1;
  state.shake = 1;
  state.flash = 1;
  p.invuln = CONFIG.invulnTime;
  audio.hit();
  if (state.lives <= 0) endGame();
}

function update(dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.5);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2);
  if (state.mode === 'title') {
    // A few seeds and wisps drift behind the title as ambience.
    stepSeeds(state, dt);
    stepWisps(state, dt);
    if (state.seeds.length < 6 && Math.random() < dt * 0.5) spawnSeed(state, state.rng);
    if (state.wisps.length < 3 && Math.random() < dt * 0.3) spawnWisp(state, state.rng);
    return;
  }
  if (state.mode !== 'playing') return;

  // Dash: Space or right-click.
  if (input.consume(' ') || input.consume('space')) {
    if (tryDash(state)) audio.dash();
  }
  stepPlayer(state, dt, input);
  stepSpawning(state, dt, state.rng);
  stepSeeds(state, dt);
  stepWisps(state, dt);
  stepComets(state, dt);
  stepParticles(state, dt);

  const p = state.player;
  const pr = p.radius + 6;

  // Catch seeds.
  for (let i = state.seeds.length - 1; i >= 0; i--) {
    const s = state.seeds[i];
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < pr + s.radius) {
      state.seeds.splice(i, 1);
      const gained = CONFIG.seedPoints * state.multiplier;
      state.score += gained;
      state.seedsCaught += 1;
      state.multiplier = Math.min(CONFIG.maxCombo, state.multiplier + 1);
      state.bestCombo = Math.max(state.bestCombo, state.multiplier);
      burst(state, s.x, s.y, '#ffd76a', 12, 180);
      floatText(state, s.x, s.y - 16, `+${gained}`, '#ffd76a');
      audio.pickup(state.multiplier);
      if (onSeedCaught(state)) {
        state.seedsNeeded = seedsNeededForWave(state.wave);
        audio.waveClear();
      }
      continue;
    }
    // A seed that falls past the bottom is missed: combo resets.
    if (s.y > CONFIG.height + 20) {
      state.seeds.splice(i, 1);
      state.multiplier = 1;
    }
  }

  // Wisps and comets: dash shatters, touch costs a lantern.
  const dashing = p.dashTime > 0;
  for (let i = state.wisps.length - 1; i >= 0; i--) {
    const w = state.wisps[i];
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < pr + w.radius) {
      if (dashing) {
        state.wisps.splice(i, 1);
        state.score += CONFIG.shatterPoints;
        burst(state, w.x, w.y, '#b06cff', 16, 240);
        floatText(state, w.x, w.y - 16, `+${CONFIG.shatterPoints}`, '#d9b8ff');
        audio.shatter();
      } else {
        loseLantern();
      }
    }
  }
  for (const c of state.comets) {
    if (c.warn > 0) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < pr + c.radius) {
      if (dashing) {
        state.score += CONFIG.shatterPoints;
        burst(state, c.x, c.y, '#ff9ecf', 16, 240);
        audio.shatter();
        c.x = -9999;
      } else {
        loseLantern();
      }
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  // Global keys, handled in every mode.
  if (input.consume('enter') && state.mode === 'title') startGame();
  if (input.consume('r')) startGame();
  if (input.consume('p') && (state.mode === 'playing' || state.mode === 'paused')) {
    state.mode = state.mode === 'playing' ? 'paused' : 'playing';
  }
  if (input.consume('m')) {
    state.muted = audio.toggleMute();
  }
  update(dt);
  render(ctx, state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}
frame.last = 0;

if (shotName) {
  // Deterministic screenshot mode: render exactly one fixed frame.
  // Hide the page hint so the shot is exactly the 1280x720 canvas.
  const hint = document.querySelector('.hint');
  if (hint) hint.style.display = 'none';
  const shotState = buildShotState(shotName, shotSeed);
  if (shotState) {
    state = shotState;
    render(ctx, state, 1.2);
    window.__shotReady = true;
  }
} else {
  requestAnimationFrame(frame);
}
