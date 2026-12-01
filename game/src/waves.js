// waves.js — wave definitions, spawning and the wave-clear bonus.
// One clear job: decide what each wave throws at the player.
import { CONFIG, waveDef, seedsNeededForWave } from './config.js';
import { spawnSeed, spawnWisp, spawnComet } from './entities.js';

export function createWaveState() {
  return {
    wave: 1,
    seedsCaughtInWave: 0,
    seedTimer: 0.5,
    wispTimer: 2.0,
    cometTimer: 4.0,
    banner: 0,
    bannerText: '',
  };
}

export function waveSeedsNeeded(wave) {
  return seedsNeededForWave(wave);
}

export function stepSpawning(state, dt, rng) {
  const def = waveDef(state.wave);
  const seedInterval = Math.max(0.32, CONFIG.seedSpawnInterval - (state.wave - 1) * CONFIG.seedSpawnStep);
  state.seedTimer -= dt;
  if (state.seedTimer <= 0) {
    spawnSeed(state, rng);
    state.seedTimer = seedInterval;
  }
  const wispInterval = Math.max(1.1, CONFIG.wispSpawnInterval - (state.wave - 1) * CONFIG.wispSpawnStep);
  state.wispTimer -= dt;
  if (state.wispTimer <= 0) {
    const live = state.wisps.length;
    if (live < def.wispMax + 2) spawnWisp(state, rng);
    state.wispTimer = wispInterval;
  }
  if (def.comets) {
    state.cometTimer -= dt;
    if (state.cometTimer <= 0) {
      spawnComet(state, rng);
      state.cometTimer = Math.max(2.2, 5.5 - state.wave * 0.4);
    }
  }
  if (state.banner > 0) state.banner -= dt;
}

// Returns true when the wave was cleared by this catch.
export function onSeedCaught(state) {
  state.seedsCaughtInWave += 1;
  if (state.seedsCaughtInWave >= waveSeedsNeeded(state.wave)) {
    const bonus = CONFIG.waveBonusPerWave * state.wave;
    state.score += bonus;
    state.wave += 1;
    state.seedsCaughtInWave = 0;
    state.banner = 2.2;
    state.bannerText = `WAVE CLEAR  +${bonus}`;
    return true;
  }
  return false;
}
