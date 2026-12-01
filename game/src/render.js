// render.js — all canvas drawing: sky, aurora, valley, entities, HUD,
// banners, title screen and game-over screen.
// One clear job: turn game state into pixels. No game logic here.
import { CONFIG } from './config.js';

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  g.addColorStop(0, CONFIG.skyTop);
  g.addColorStop(1, CONFIG.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // Stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % CONFIG.width;
    const y = (i * 89.3) % 420;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Aurora bands near the top: wavy ribbons, not flat stripes.
  const bands = [
    { colour: 'rgba(45, 212, 191, 0.20)', y: 70, amp: 26, thick: 46 },
    { colour: 'rgba(139, 92, 246, 0.16)', y: 120, amp: 34, thick: 60 },
  ];
  for (const b of bands) {
    ctx.beginPath();
    ctx.moveTo(0, b.y);
    for (let x = 0; x <= CONFIG.width; x += 20) {
      ctx.lineTo(x, b.y + Math.sin(x / 180 + t * 0.5) * b.amp);
    }
    for (let x = CONFIG.width; x >= 0; x -= 20) {
      ctx.lineTo(x, b.y + b.thick + Math.sin(x / 150 + t * 0.4 + 1.3) * b.amp * 0.8);
    }
    ctx.closePath();
    ctx.fillStyle = b.colour;
    ctx.fill();
  }
  // Dark valley silhouette along the bottom
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.height);
  ctx.lineTo(0, CONFIG.height - 46);
  for (let x = 0; x <= CONFIG.width; x += 40) {
    ctx.lineTo(x, CONFIG.height - 46 - Math.sin(x / 160) * 18 - Math.sin(x / 57) * 8);
  }
  ctx.lineTo(CONFIG.width, CONFIG.height);
  ctx.closePath();
  ctx.fillStyle = '#070a1e';
  ctx.fill();
}

function glowOrb(ctx, x, y, r, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeed(ctx, s) {
  glowOrb(ctx, s.x, s.y, s.radius, 'rgba(255, 230, 150, 0.95)', 'rgba(245, 166, 35, 0.45)');
  ctx.fillStyle = CONFIG.gold;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(s.x - 3, s.y - 3, s.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Four-point star sparkle
  const sp = 1 + 0.4 * Math.sin(s.sparkle);
  ctx.strokeStyle = '#fffbe8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(s.x - 10 * sp, s.y);
  ctx.lineTo(s.x + 10 * sp, s.y);
  ctx.moveTo(s.x, s.y - 10 * sp);
  ctx.lineTo(s.x, s.y + 10 * sp);
  ctx.stroke();
}

function drawWisp(ctx, w) {
  for (const t of w.tail) {
    ctx.globalAlpha = Math.max(0, t.life) * 1.6;
    ctx.fillStyle = CONFIG.hazardDeep;
    ctx.beginPath();
    ctx.arc(t.x, t.y, w.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  glowOrb(ctx, w.x, w.y, w.radius, 'rgba(176, 108, 255, 0.55)', 'rgba(122, 47, 214, 0.35)');
  ctx.fillStyle = '#3a1a63';
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d8ff';
  ctx.beginPath();
  ctx.arc(w.x - 7, w.y - 3, 3.5, 0, Math.PI * 2);
  ctx.arc(w.x + 7, w.y - 3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (w.kind === 'chaser') {
    ctx.strokeStyle = CONFIG.hazard;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + w.radius);
    ctx.quadraticCurveTo(w.x + 8, w.y + w.radius + 14, w.x - 4, w.y + w.radius + 24);
    ctx.stroke();
  }
  if (w.kind === 'storm') {
    ctx.strokeStyle = '#d9b8ff';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const a = w.phase + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(w.x + Math.cos(a) * w.radius * 0.7, w.y + Math.sin(a) * w.radius * 0.7);
      ctx.lineTo(w.x + Math.cos(a) * (w.radius + 9), w.y + Math.sin(a) * (w.radius + 9));
      ctx.stroke();
    }
  }
}

function drawComet(ctx, c) {
  if (c.warn > 0) {
    // Warning glint a beat before it crosses.
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(c.phase * 8);
    ctx.fillStyle = '#ff5d8f';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', c.x < 0 ? 30 : CONFIG.width - 30, c.y);
    ctx.globalAlpha = 1;
    return;
  }
  for (const t of c.tail) {
    ctx.globalAlpha = Math.max(0, t.life) * 1.4;
    ctx.fillStyle = '#ff9ecf';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  glowOrb(ctx, c.x, c.y, 14, 'rgba(255, 255, 255, 0.9)', 'rgba(255, 93, 143, 0.5)');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, t) {
  // Dash trail
  for (const tr of p.trail) {
    ctx.globalAlpha = Math.max(0, tr.life) * 2;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = p.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  glowOrb(ctx, p.x, p.y, 26, 'rgba(255, 215, 106, 0.8)', 'rgba(245, 166, 35, 0.35)');
  const flap = Math.sin(p.wingPhase) * 0.5;
  ctx.fillStyle = '#ffe9a8';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + side * 30, p.y - 18 - flap * 10 * side, p.x + side * 34, p.y + 6);
    ctx.quadraticCurveTo(p.x + side * 18, p.y + 14, p.x, p.y + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5a623';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Dash cooldown bar under the ship
  const frac = 1 - Math.max(0, p.dashCooldown) / CONFIG.dashCooldown;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(p.x - 22, p.y + 30, 44, 4);
  ctx.fillStyle = frac >= 1 ? CONFIG.gold : '#9ad1ff';
  ctx.fillRect(p.x - 22, p.y + 30, 44 * frac, 4);
}

function drawLantern(ctx, x, y, lit) {
  ctx.fillStyle = lit ? CONFIG.gold : 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = lit ? CONFIG.goldDeep : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 9, y - 13, 18, 26);
}

export function drawHUD(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(String(state.score), CONFIG.width / 2, 52);
  ctx.fillStyle = CONFIG.gold;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`x${state.multiplier}`, CONFIG.width / 2, 86);
  for (let i = 0; i < CONFIG.maxLives; i++) {
    drawLantern(ctx, 36 + i * 34, 34, i < state.lives);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, CONFIG.width - 28, 44);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(`${state.seedsCaughtInWave}/${state.seedsNeeded} seeds`, CONFIG.width - 28, 68);
  if (state.muted) {
    ctx.textAlign = 'left';
    ctx.fillText('MUTED', 28, CONFIG.height - 24);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7, 10, 30, 0.72)';
  ctx.fillRect(x, y, w, h);
}

export function drawTitle(ctx, state) {
  panel(ctx, 240, 150, 800, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.gold;
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('LUMEN HARVEST', CONFIG.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('catch the falling star-seeds — dodge the wisps', CONFIG.width / 2, 296);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Move: Arrow keys / WASD or mouse drag', CONFIG.width / 2, 350);
  ctx.fillText('Dash through a wisp: SPACE (shatters it for +50)', CONFIG.width / 2, 382);
  ctx.fillText('P pause   •   M mute   •   R restart', CONFIG.width / 2, 414);
  ctx.fillStyle = CONFIG.gold;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Press ENTER to start', CONFIG.width / 2, 472);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Best score: ${state.bestScore}`, CONFIG.width / 2, 512);
}

export function drawGameOver(ctx, state) {
  panel(ctx, 0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GAME OVER', CONFIG.width / 2, 220);
  ctx.fillStyle = CONFIG.gold;
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(String(state.score), CONFIG.width / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText(`Wave reached: ${state.wave}    Seeds caught: ${state.seedsCaught}    Best combo: x${state.bestCombo}`, CONFIG.width / 2, 390);
  ctx.fillStyle = CONFIG.gold;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Press R to play again', CONFIG.width / 2, 460);
}

export function render(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 10;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  sky(ctx, t);
  for (const s of state.seeds) drawSeed(ctx, s);
  for (const w of state.wisps) drawWisp(ctx, w);
  for (const c of state.comets) drawComet(ctx, c);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.colour;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (state.mode === 'playing' || state.mode === 'paused') {
    drawPlayer(ctx, state.player, t);
  }
  // The title screen carries its own panel; the HUD would clutter it.
  if (state.mode !== 'title') drawHUD(ctx, state);
  if (state.banner > 0 && state.bannerText) {
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.gold;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(state.bannerText, CONFIG.width / 2, 200);
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
  if (state.mode === 'paused') {
    panel(ctx, 0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('PAUSED', CONFIG.width / 2, CONFIG.height / 2);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P to resume', CONFIG.width / 2, CONFIG.height / 2 + 44);
  }
  ctx.restore();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 90, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }
}
