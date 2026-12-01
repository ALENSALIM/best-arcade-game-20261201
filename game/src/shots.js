// shots.js — deterministic ?shot= mode for reproducible screenshots.
// One clear job: build a fixed, seeded frame for each shot name.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';
import { createPlayer, spawnSeed, spawnWisp, spawnComet } from './entities.js';
import { createWaveState } from './waves.js';

function baseState(seed) {
  const rng = mulberry32(seed);
  const player = createPlayer();
  player.x = 640;
  player.y = 480;
  return {
    rng,
    mode: 'playing',
    score: 0,
    lives: 3,
    multiplier: 1,
    bestCombo: 1,
    wave: 1,
    seedsCaught: 0,
    seedsCaughtInWave: 0,
    seedsNeeded: 12,
    bestScore: 0,
    muted: false,
    shake: 0,
    flash: 0,
    banner: 0,
    bannerText: '',
    player,
    seeds: [],
    wisps: [],
    comets: [],
    particles: [],
    floats: [],
    // Wave timers and banner live on the state itself.
    ...createWaveState(),
    time: 0,
  };
}

function scatterSeeds(state, count, yMin, yMax) {
  for (let i = 0; i < count; i++) {
    spawnSeed(state, state.rng);
    const s = state.seeds[state.seeds.length - 1];
    s.y = range(state.rng, yMin, yMax);
    s.x = range(state.rng, 60, CONFIG.width - 60);
  }
}

function scatterWisps(state, count, kinds) {
  for (let i = 0; i < count; i++) {
    spawnWisp(state, state.rng, kinds[i % kinds.length]);
    const w = state.wisps[state.wisps.length - 1];
    w.y = range(state.rng, 80, 520);
    w.x = range(state.rng, 60, CONFIG.width - 60);
  }
}

export function buildShotState(shot, seed) {
  if (shot === 'title') {
    const state = baseState(seed);
    state.mode = 'title';
    state.bestScore = 0;
    scatterSeeds(state, 6, 120, 500);
    scatterWisps(state, 3, ['wisp']);
    return state;
  }
  if (shot === 'action') {
    const state = baseState(seed);
    state.mode = 'playing';
    state.score = 18720;
    state.wave = 4;
    state.multiplier = 5;
    state.bestCombo = 5;
    state.lives = 3;
    state.seedsCaught = 96;
    state.seedsCaughtInWave = 8;
    state.seedsNeeded = 24;
    state.player.dashCooldown = 1.2;
    // A visible dash trail behind the ship.
    for (let i = 0; i < 10; i++) {
      state.player.trail.push({ x: 640 - i * 16, y: 480 + i * 4, life: 0.3 - i * 0.02 });
    }
    scatterSeeds(state, 8, 100, 560);
    scatterWisps(state, 5, ['wisp', 'chaser', 'storm']);
    return state;
  }
  if (shot === 'surge') {
    const state = baseState(seed);
    state.mode = 'playing';
    state.score = 21480;
    state.wave = 7;
    state.multiplier = 8;
    state.bestCombo = 8;
    state.lives = 1;
    state.seedsCaught = 132;
    state.seedsCaughtInWave = 20;
    state.seedsNeeded = 36;
    scatterSeeds(state, 10, 80, 560);
    scatterWisps(state, 9, ['wisp', 'chaser', 'storm', 'chaser']);
    spawnComet(state, state.rng);
    const c = state.comets[0];
    c.warn = 0;
    c.x = 300;
    c.y = 240;
    c.vx = 460;
    c.vy = 20;
    for (let i = 0; i < 12; i++) {
      c.tail.push({ x: 300 - i * 18, y: 240 - i, life: 0.4 - i * 0.02 });
    }
    return state;
  }
  if (shot === 'gameover') {
    const state = baseState(seed);
    state.mode = 'gameover';
    state.score = 24310;
    state.wave = 7;
    state.multiplier = 1;
    state.bestCombo = 8;
    state.lives = 0;
    state.seedsCaught = 148;
    state.seedsCaughtInWave = 0;
    state.seedsNeeded = 36;
    state.bestScore = 24310;
    scatterSeeds(state, 4, 120, 480);
    scatterWisps(state, 3, ['wisp', 'chaser']);
    return state;
  }
  return null;
}
