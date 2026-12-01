// config.js — every tunable number for Lumen Harvest lives here.
// One clear job: constants only, no logic, no imports.
export const CONFIG = {
  width: 1280,
  height: 720,
  // Player movement
  playerRadius: 22,
  playerAccel: 2600,
  playerMaxSpeed: 420,
  playerFriction: 0.86,
  // Dash
  dashSpeed: 980,
  dashTime: 0.35,
  dashCooldown: 3.0,
  // Lives and combo
  maxLives: 3,
  maxCombo: 8,
  invulnTime: 1.5,
  // Scoring
  seedPoints: 10,
  shatterPoints: 50,
  waveBonusPerWave: 100,
  // Seeds
  seedRadius: 13,
  seedBaseSpeed: 70,
  seedSpeedPerWave: 14,
  // Wisps
  wispRadius: 20,
  wispBaseSpeed: 55,
  wispSpeedPerWave: 9,
  // Spawning (seconds between spawns at wave 1; shrinks per wave)
  seedSpawnInterval: 0.85,
  seedSpawnStep: 0.05,
  wispSpawnInterval: 2.6,
  wispSpawnStep: 0.18,
  // Waves
  firstWaveSeeds: 12,
  seedsPerWaveStep: 4,
  // Colours
  skyTop: '#0b1030',
  skyBottom: '#1a1440',
  gold: '#ffd76a',
  goldDeep: '#f5a623',
  hazard: '#b06cff',
  hazardDeep: '#7a2fd6',
  // Audio
  masterVolume: 0.5,
};

export const WAVE_TABLE = [
  { wave: 1, chasers: false, stormOrbs: false, comets: false, wispMax: 3 },
  { wave: 2, chasers: true, stormOrbs: false, comets: false, wispMax: 4 },
  { wave: 3, chasers: true, stormOrbs: true, comets: false, wispMax: 5 },
  { wave: 4, chasers: true, stormOrbs: true, comets: true, wispMax: 6 },
];

export function waveDef(wave) {
  if (wave <= WAVE_TABLE.length) return WAVE_TABLE[wave - 1];
  const last = WAVE_TABLE[WAVE_TABLE.length - 1];
  return { wave, chasers: true, stormOrbs: true, comets: true, wispMax: last.wispMax + (wave - 4) };
}

export function seedsNeededForWave(wave) {
  return CONFIG.firstWaveSeeds + (wave - 1) * CONFIG.seedsPerWaveStep;
}
