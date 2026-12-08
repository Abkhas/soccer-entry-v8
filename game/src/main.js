// Boot, frame loop and the shared render pipeline for live play and the four
// staged gallery saves. Everything is drawn procedurally onto one 1280x720
// canvas; there are no assets and no network requests.
import { SHOTS, STORY, TACTICS, WEATHER, FORMATION_SHAPES } from './config.js';
import { createMatch, updateMatch, weatherAt, momentumAt, passBall, shootBall, startPens, endMatch } from './world.js';
import { buildStage, STAGE_FACTS } from './stage.js';
import { drawSky, drawStands, drawFloodlights, drawAdBoards } from './stadium.js';
import { drawPitch, drawGoalFrames, drawSubBox } from './pitch.js';
import { drawActors } from './actors.js';
import { drawRain, drawConfetti, drawHaze, drawVignette, drawGrain, drawFlash } from './effects.js';
import { drawHUD, rr } from './hud.js';
import { Camera } from './math3d.js';
import { drawProofScreen, drawFulltimeScreen, drawHalfTime, drawVar, drawInjury, drawPens } from './screens.js';
import { createInput } from './input.js';

const W = 1280, H = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = W; canvas.height = H;
ctx.imageSmoothingEnabled = true;
const camera = new Camera();
camera.resize(W, H);

const errors = [];
window.addEventListener('error', (e) => errors.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', (e) => errors.push('unhandled: ' + String(e.reason)));

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotMode = SHOTS[shotName] ? shotName : null;
const seed = Math.max(1, Number(params.get('seed')) || 1);
const selftest = params.get('selftest') === '1';

function initLive() {
  const s = createMatch(7, true);
  s.weather = weatherAt(0);
  s.rain = s.weather.v;
  s.momentumNow = momentumAt(0);
  s.showStamina = true;
  return s;
}

const state = shotMode ? buildStage(shotMode, seed) : initLive();
window.__STORMWAKE__ = { state, shotMode, seed };

if (!shotMode) {
  state.input = createInput(state, canvas, { onRestart: restart });
}

function restart() {
  location.reload();
}

// ---------------------------------------------------------------------------
// Render pipeline
// ---------------------------------------------------------------------------
function render(s = state) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#03080d';
  ctx.fillRect(0, 0, W, H);

  camera.resize(W, H);
  camera.set(s.cam.pos, s.cam.target, s.cam.fov);
  s.time = 6 + s.minute * 0.37;
  const time = s.time;

  drawSky(ctx, W, H, s);
  drawStands(ctx, camera, s);
  drawFloodlights(ctx, camera, s);
  drawAdBoards(ctx, camera, s);
  drawPitch(ctx, camera, s);
  drawGoalFrames(ctx, camera, s, 'back');
  drawSubBox(ctx, camera, s);
  drawActors(ctx, camera, s);
  drawGoalFrames(ctx, camera, s, 'front');

  // Weather and light sit in front of the action but behind the interface.
  drawRain(ctx, W, H, s, time);
  drawConfetti(ctx, W, H, s, time);
  drawHaze(ctx, W, H, s);
  drawFlash(ctx, W, H, s.emotion.flash);
  drawVignette(ctx, W, H);
  drawGrain(ctx, W, H);

  if (s.shotMode === 'proof') {
    drawProofScreen(ctx, W, H, s);
  } else if (s.shotMode === 'fulltime') {
    drawFulltimeScreen(ctx, W, H, s);
  } else {
    drawHUD(ctx, W, H, s);
    drawLiveOverlays(ctx, s);
  }

  drawBanner(ctx, s);
  ctx.restore();
}

let last = 0;
function loop(t) {
  const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
  last = t;
  if (!state.shotMode) {
    state.input?.tick(dt);
    updateMatch(state, dt, state.input ? state.input.controls : null);
    render();
    requestAnimationFrame(loop);
  }
}

function drawLiveOverlays(ctx, s) {
  if (s.phase === 'halftime') drawHalfTime(ctx, s);
  if (s.phase === 'var') drawVar(ctx, s);
  if (s.phase === 'injury') drawInjury(ctx, s);
  if (s.phase === 'pens' || (s.phase === 'fulltime' && s.pens && !s.pens.done)) drawPens(ctx, s);
  if (s.phase === 'fulltime' && s.pens?.done && s.pens.result[0] === 3 && s.pens.result[1] === 2) {
    drawFulltimeScreen(ctx, W, H, s);
  } else if (s.phase === 'fulltime') {
    drawLiveFinal(ctx, s);
  } else if (s.phase === 'menu') {
    drawMenu(ctx, s);
  }
}

function drawBanner(ctx, s) {
  if (!s.banner || s.banner.until == null) return;
  const now = performance.now();
  if (now > s.banner.until) { s.banner = null; return; }
  const b = s.banner;
  const w = 520, x = W / 2 - w / 2, y = 148;
  ctx.fillStyle = 'rgba(3,10,16,0.9)';
  rr(ctx, x, y, w, 52, 6); ctx.fill();
  ctx.strokeStyle = b.color || 'rgba(90,240,218,0.6)';
  ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = b.color || '#4bffe0';
  ctx.fillRect(x, y + 5, 3, 42);
  ctx.font = '900 18px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(b.title, W / 2, y + 23);
  ctx.font = '700 10px Arial, sans-serif';
  ctx.fillStyle = 'rgba(200,230,238,0.8)';
  ctx.fillText(b.sub || '', W / 2, y + 40);
}

function drawLiveFinal(ctx, s) {
  ctx.fillStyle = 'rgba(3,9,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  const winner = s.result === 'sw' ? 'STORMWAKE' : s.result === 'nh' ? 'NIGHTHOLLOW' : 'DRAW';
  ctx.textAlign = 'center';
  ctx.font = '900 64px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FULL TIME', W / 2, 300);
  ctx.font = '900 30px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = s.result === 'sw' ? '#4bffe0' : '#b98bff';
  ctx.fillText(winner === 'DRAW' ? 'HONOURS EVEN' : winner + ' WIN', W / 2, 348);
  ctx.font = '800 16px Arial, sans-serif';
  ctx.fillStyle = '#ffd35c';
  ctx.fillText(`${s.score[0]} – ${s.score[1]}${s.pens?.done ? '  ·  PENS ' + s.pens.result.join('–') : ''}`, W / 2, 382);
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillStyle = 'rgba(200,230,238,0.8)';
  ctx.fillText('R — PLAY AGAIN', W / 2, 420);
}

function drawMenu(ctx, s) {
  ctx.fillStyle = 'rgba(2,8,12,0.86)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 70px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = '#4bffe0';
  ctx.fillText('STORMWAKE', W / 2, 250);
  ctx.fillStyle = '#b98bff';
  ctx.fillText('NIGHTHOLLOW', W / 2, 312);
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillStyle = '#ffd35c';
  ctx.fillText('THE TEMPEST CUP FINAL · ENTER TO KICK OFF', W / 2, 372);
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillStyle = 'rgba(200,230,238,0.8)';
  ctx.fillText('WASD / ARROWS MOVE · SPACE SHOOT · E PASS · 7-9 ROUTINE · TAB TACTICS', W / 2, 410);
  void s;
}

// ---------------------------------------------------------------------------
// Self test: exercise the systems without a human at the keyboard.
// ---------------------------------------------------------------------------
function runSelftest() {
  const report = {};
  const check = (name, fn) => {
    try { report[name] = !!fn(); } catch (e) { report[name] = false; errors.push(name + ': ' + e.message); }
  };

  const s = initLive();
  check('boot', () => s.players.length === 22 && s.score.length === 2 && s.phase === 'kickoff');
  check('onPitch', () => s.players.filter((p) => p.onPitch).length === 22);
  check('move', () => {
    const p = s.players[s.controlled];
    const x0 = p.pos.x;
    s.phase = 'play';
    updateMatch(s, 0.3, { x: 1, y: 0, sprint: false, pass: false, charging: false, charge: 0 });
    return Math.abs(p.pos.x - x0) > 0.4;
  });
  check('pass', () => {
    const p = s.players[s.controlled];
    s.ball.owner = p;
    s.ball.lastTouch = p;
    s.ball.cooldown = 0;
    const x0 = s.ball.pos.x;
    passBall(s, p, null, 0.6);
    return s.ball.owner === null && Math.hypot(s.ball.vel.x, s.ball.vel.y) > 5;
  });
  check('shoot', () => {
    const p = s.players[s.controlled];
    const before = s.shots[p.team === 'sw' ? 0 : 1];
    s.ball.owner = p;
    s.ball.cooldown = 0;
    shootBall(s, p, { x: 52, y: 0 }, 0.9);
    return s.shots[p.team === 'sw' ? 0 : 1] === before + 1;
  });
  check('rainRamp', () => {
    const vals = [0, 25, 55, 80, 110].map((m) => weatherAt(m).v);
    return Math.min(...vals) < 0.35 && Math.max(...vals) > 0.85;
  });
  check('benchFive', () => s.bench.sw.length === 5 && s.bench.nh.length === 5);
  check('tactics', () => Object.keys(TACTICS).length === 3);
  check('formations', () => ['4-3-3', '4-4-2', '3-5-2'].every((f) => Boolean(FORMATION_SHAPES[f])));
  check('momentumAt62', () => {
    const m = momentumAt(62);
    return m != null && Math.abs(m.value) > 0;
  });

  // Render every staged save to the canvas, including both evidence overlays.
  for (const mode of Object.keys(SHOTS)) {
    check('stage_' + mode, () => {
      const st = buildStage(mode, 1);
      render(st);
      return st && st.phase && st.shotMode === mode;
    });
  }

  // Overlay smoke tests: these throw if a draw helper is broken.
  check('overlays', () => {
    const st = buildStage('proof', 1);
    drawProofScreen(ctx, W, H, st);
    const ft = buildStage('fulltime', 1);
    drawFulltimeScreen(ctx, W, H, ft);
    st.htSelection = { tactic: 'press', formation: '3-5-2' };
    drawHalfTime(ctx, st);
    drawVar(ctx, st);
    drawInjury(ctx, st);
    const p = createMatch(3, true);
    p.score = [2, 2];
    startPens(p);
    for (let i = 0; i < 80 && p.phase !== 'fulltime'; i++) updateMatch(p, 0.4, null);
    drawPens(ctx, p);
    return p.phase === 'fulltime' && p.pens.result[0] === 3 && p.pens.result[1] === 2;
  });

  check('storyFinal', () => STORY.pens.final[0] === 3 && STORY.pens.final[1] === 2 && STORY.end90.score[0] === 2 && STORY.end90.score[1] === 2);
  check('stageFacts', () => STAGE_FACTS.scoreAet[0] === 2 && STAGE_FACTS.scorePens[0] === 3 && STAGE_FACTS.scorePens[1] === 2);

  const ok = Object.values(report).every(Boolean) && errors.length === 0;
  const el = document.createElement('pre');
  el.id = 'selftest';
  el.style.position = 'absolute';
  el.style.left = '-9999px';
  el.textContent = JSON.stringify({ ok, checks: report, errors }, null, 2);
  document.body.appendChild(el);
  window.__SELFTEST__ = { ok, checks: report, errors };
  return { ok, checks: report, errors };
}

if (selftest) {
  const res = runSelftest();
  render();
  document.title = res.ok ? 'SELFTEST OK' : 'SELFTEST FAIL';
} else if (shotMode) {
  document.body.classList.add('shot-mode');
  render();
  document.getElementById('boot')?.remove();
} else {
  document.getElementById('boot')?.remove();
  requestAnimationFrame(loop);
}
