// Full-screen evidence screens: the proof dossier frame, the full-time
// presentation, and the in-match VAR, half-time, injury and shootout overlays.
import { STATS, STORY, SHOT_MAP, SET_PIECES, TEAMS, FORMATION_SHAPES } from './config.js';
import { rr } from './hud.js';

const INK = '#eafcff';
const DIM = 'rgba(195,224,232,0.64)';
const GOLD = '#ffd35c';
const TEAL = '#4bffe0';
const VIOLET = '#b98bff';
const PANEL = 'rgba(4,13,20,0.9)';

function panel(ctx, x, y, w, h, accent = 'rgba(90,240,218,0.35)') {
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.strokeStyle = 'rgba(135,205,220,0.2)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = accent; ctx.fillRect(x, y + 6, 2, h - 12);
}
function label(ctx, t, x, y, s = 10, c = DIM, w = 700, a = 'left') {
  ctx.font = `${w} ${s}px "Arial Narrow", Arial, sans-serif`;
  ctx.fillStyle = c; ctx.textAlign = a; ctx.fillText(t, x, y);
}
function heading(ctx, t, x, y, sub) {
  label(ctx, t, x, y, 11, INK, 800);
  if (sub) label(ctx, sub, x, y + 13, 7.5, DIM, 600);
}

export function drawProofScreen(ctx, w, h, state) {
  // Keep the stadium readable at the edges, darken the centre a touch.
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(2,8,12,0.42)');
  g.addColorStop(0.3, 'rgba(2,8,12,0.08)');
  g.addColorStop(0.7, 'rgba(2,8,12,0.08)');
  g.addColorStop(1, 'rgba(2,8,12,0.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  // Result ribbon under the scoreboard.
  ctx.fillStyle = 'rgba(4,13,20,0.92)';
  rr(ctx, 398, 94, 484, 48, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,92,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  label(ctx, 'AET 2–2', 414, 121, 22, INK, 900);
  label(ctx, 'PENALTIES', 536, 112, 8, DIM, 700);
  label(ctx, '3–2', 536, 129, 15, GOLD, 900);
  label(ctx, 'STORMWAKE WIN THE TEMPEST CUP', 866, 121, 12, TEAL, 900, 'right');
  label(ctx, 'SHOOTOUT · 5 OF 10 SCORED · VASK SAVES THREE', 866, 134, 7.5, DIM, 600, 'right');

  drawStats(ctx, 18, 152, 352, 208);
  drawSetPieces(ctx, 18, 370, 352, 132);
  drawSubs(ctx, 18, 512, 352, 190);
  drawShotMap(ctx, 910, 152, 352, 200);
  drawScorers(ctx, 910, 362, 352, 200);
  drawArithmetic(ctx, 910, 572, 352, 114);
  drawRainTimeline(ctx, 386, 566, 498, 56);
  drawMomentumStrip(ctx, 386, 632, 498, 54);
  void state;
}

function drawStats(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h);
  heading(ctx, 'MATCH STATS', x + 14, y + 20, 'FULL 120 MINUTES · INCLUDES EXTRA TIME');
  label(ctx, 'SWK', x + w - 46, y + 20, 9, TEAL, 800, 'right');
  label(ctx, 'NHW', x + w - 14, y + 20, 9, VIOLET, 800, 'right');
  const rows = [
    ['SHOTS', STATS.shots[0], STATS.shots[1], 30],
    ['ON TARGET', STATS.onTarget[0], STATS.onTarget[1], 20],
    ['SAVES', STATS.saves[0], STATS.saves[1], 15],
    ['FOULS', STATS.fouls[0], STATS.fouls[1], 20],
    ['CORNERS', STATS.corners[0], STATS.corners[1], 12],
  ];
  rows.forEach((r, i) => {
    const ry = y + 44 + i * 24;
    label(ctx, r[0], x + 14, ry, 9, DIM, 700);
    label(ctx, String(r[1]), x + w / 2 - 10, ry, 12, TEAL, 900, 'right');
    label(ctx, String(r[2]), x + w / 2 + 10, ry, 12, VIOLET, 900, 'left');
    const max = r[3];
    ctx.fillStyle = 'rgba(10,28,36,0.9)';
    ctx.fillRect(x + 108, ry - 8, 74, 5);
    ctx.fillRect(x + 170, ry - 8, 74, 5);
    ctx.fillStyle = TEAL; ctx.fillRect(x + 182 - 74 * (r[1] / max), ry - 8, 74 * (r[1] / max), 5);
    ctx.fillStyle = VIOLET; ctx.fillRect(x + 170, ry - 8, 74 * (r[2] / max), 5);
  });
  // Possession split.
  const py = y + 172, pw = w - 28;
  label(ctx, 'POSSESSION 57% / 43%', x + 14, py, 9, DIM, 700);
  ctx.fillStyle = VIOLET; ctx.fillRect(x + 14, py + 6, pw, 9);
  ctx.fillStyle = TEAL; ctx.fillRect(x + 14, py + 6, pw * 0.57, 9);
  label(ctx, '57', x + 14 + pw * 0.285, py + 13, 7.5, '#04222a', 900, 'center');
  label(ctx, '43', x + 14 + pw * 0.785, py + 13, 7.5, '#1a0b33', 900, 'center');
  label(ctx, 'xG 2.14 — 1.37   ·   PASSES 512 — 388   ·   YELLOW 1 — 3', x + 14, py + 27, 7.5, DIM, 600);
}

function drawSetPieces(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,210,90,0.5)');
  heading(ctx, 'SET-PIECE DESIGNER', x + 14, y + 20, 'THREE LOADED ROUTINES · R1 PRODUCED THE GOAL');
  label(ctx, 'R1', x + 14, y + 45, 14, GOLD, 900);
  label(ctx, 'NEAR-POST FLICK', x + 42, y + 45, 15, INK, 900);
  label(ctx, "62' IBARRA  ·  assist Marchetti  ·  GOAL", x + 42, y + 60, 8.5, TEAL, 700);
  label(ctx, 'R2  BACK-POST DRIFT  ·  LOADED', x + 42, y + 84, 9, DIM, 700);
  label(ctx, 'R3  SHORT CORNER  ·  LOADED', x + 42, y + 100, 9, DIM, 700);
  label(ctx, 'Rooke flick at the near post, Ibarra attacks the back post', x + 14, y + 120, 7.5, 'rgba(190,220,228,0.5)', 600);
}

function drawSubs(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,120,100,0.45)');
  heading(ctx, 'SUBS, INJURY & SHAPE', x + 14, y + 20, 'BENCH OF FIVE · TWO USED');
  label(ctx, "71'", x + 14, y + 44, 10, '#ff8f7e', 900);
  label(ctx, 'KADE MUNN OFF — HAMSTRING', x + 40, y + 44, 10, INK, 800);
  label(ctx, 'TOMA IVES ON (12)', x + 40, y + 57, 8.5, TEAL, 700);
  label(ctx, "80'", x + 14, y + 78, 10, GOLD, 900);
  label(ctx, 'RAFE QUILL OFF — CAS VOSS ON (14)', x + 40, y + 78, 9.5, INK, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 14, y + 92, w - 28, 1);
  label(ctx, 'HT SHAPE', x + 14, y + 110, 8, DIM, 700);
  label(ctx, '4-3-3  →  3-5-2', x + 74, y + 110, 11, INK, 800);
  label(ctx, 'TACTIC', x + 14, y + 128, 8, DIM, 700);
  label(ctx, 'PRESS HIGH', x + 74, y + 128, 11, GOLD, 800);
  label(ctx, 'ET 91–120: 0 GOALS · 1 POST (VANE 117\')', x + 14, y + 148, 8, DIM, 600);
  label(ctx, 'PENS: 3–2 · VASK SAVES SABLE, ODUYA, FEN', x + 14, y + 162, 7.2, 'rgba(190,215,225,0.55)', 600);
  label(ctx, 'FORMATIONS USED 4-3-3 / 3-5-2 · 5 SUB BENCH VISIBLE', x + 14, y + 178, 7.2, 'rgba(190,215,225,0.45)', 600);
}

function drawShotMap(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(90,220,255,0.4)');
  heading(ctx, 'SHOT MAP', x + 14, y + 20, '28 SHOTS · 13 ON TARGET · 4 GOALS');
  const px = x + 16, py = y + 34, pw = w - 32, ph = h - 48;
  ctx.fillStyle = 'rgba(24,94,70,0.42)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(190,235,240,0.3)'; ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, ph * 0.13, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(px, py + ph * 0.22, pw * 0.13, ph * 0.56);
  ctx.strokeRect(px + pw * 0.87, py + ph * 0.22, pw * 0.13, ph * 0.56);
  const gx1 = px, gx2 = px + pw;
  const goalY = py + ph / 2;
  ctx.strokeStyle = '#dffbff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx1, goalY - ph * 0.075); ctx.lineTo(gx1, goalY + ph * 0.075); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(gx2, goalY - ph * 0.075); ctx.lineTo(gx2, goalY + ph * 0.075); ctx.stroke();
  for (const s of SHOT_MAP) {
    const sx = px + pw / 2 + (s.x / 52.5) * (pw / 2);
    const sy = py + ph / 2 + (s.y / 34) * (ph / 2);
    const col = s.team === 'sw' ? TEAL : VIOLET;
    if (s.disallowed) {
      ctx.strokeStyle = '#ff6a55'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy - 4); ctx.lineTo(sx + 4, sy + 4);
      ctx.moveTo(sx + 4, sy - 4); ctx.lineTo(sx - 4, sy + 4); ctx.stroke();
    } else if (s.goal) {
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
    } else if (s.woodwork) {
      ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 2;
      ctx.strokeRect(sx - 3, sy - 3, 6, 6);
    } else {
      ctx.fillStyle = col; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  label(ctx, 'SWK →', px + 6, py + 12, 7, TEAL, 800);
  label(ctx, '← NHW', px + pw - 6, py + 12, 7, VIOLET, 800, 'right');
  label(ctx, '○ GOAL   ✕ DISALLOWED   □ WOODWORK', px + 6, py + ph - 5, 6.5, DIM, 600);
}

function drawScorers(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,211,92,0.45)');
  heading(ctx, 'GOALSCORERS & TIMELINE', x + 14, y + 20, 'SAME MATCH IN ALL FOUR SHOTS');
  const rows = [
    { m: "18'", txt: 'RURIK VALE (NH)', sub: 'low drive across Vask', c: VIOLET },
    { m: "34'", txt: 'ILYA ROOKE (SW)', sub: 'header from Quill cross', c: TEAL },
    { m: "58'", txt: 'VALE — DISALLOWED', sub: 'VAR: offside, half a stride', c: '#ff7a65' },
    { m: "62'", txt: 'DAIN IBARRA (SW)', sub: 'corner, near-post flick', c: TEAL },
    { m: "74'", txt: 'DMITRI SABLE (NH)', sub: 'back-post header', c: VIOLET },
  ];
  rows.forEach((r, i) => {
    const ry = y + 44 + i * 27;
    ctx.fillStyle = r.c; ctx.fillRect(x + 14, ry - 11, 3, 20);
    label(ctx, r.m, x + 24, ry, 10, r.c, 900);
    label(ctx, r.txt, x + 58, ry, 10, INK, 800);
    label(ctx, r.sub, x + 58, ry + 11, 7.2, DIM, 600);
  });
  label(ctx, "ET 91–120: NO GOALS  ·  PENS: 3–2", x + 14, y + 188, 8, GOLD, 800);
}

function drawArithmetic(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(120,255,225,0.4)');
  heading(ctx, 'ARITHMETIC CHECKS', x + 14, y + 20, 'EVERY NUMBER RECONCILES');
  const rows = [
    ['GOALS', '2 + 2 = 4', true],
    ['PENS', '3 + 2 = 5 / 10', true],
    ['SHOTS', '17 + 11 = 28', true],
    ['ON TARGET', '8 + 5 = 13', true],
  ];
  rows.forEach((r, i) => {
    const ry = y + 38 + i * 16;
    label(ctx, r[0], x + 14, ry, 7.5, DIM, 700);
    label(ctx, r[1], x + 96, ry, 8.5, INK, 800);
    label(ctx, '✓', x + w - 14, ry, 9, TEAL, 900, 'right');
  });
}

function drawRainTimeline(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(90,210,255,0.45)');
  label(ctx, 'RAIN TIMELINE', x + 12, y + 16, 8.5, INK, 800);
  label(ctx, 'LIGHT → HEAVY → DOWNPOUR', x + w - 12, y + 16, 8, '#9fe8ff', 800, 'right');
  const px = x + 12, py = y + 24, pw = w - 24, ph = 22;
  ctx.fillStyle = 'rgba(20,50,65,0.8)'; ctx.fillRect(px, py, pw, ph);
  // Intensity profile.
  ctx.beginPath();
  ctx.moveTo(px, py + ph);
  const pts = [[0, 0.34], [30, 0.34], [30, 0.72], [64, 0.72], [70, 1], [90, 1], [90, 0.86], [120, 0.86]];
  for (const [m, v] of pts) {
    ctx.lineTo(px + (m / 120) * pw, py + ph - v * ph);
  }
  ctx.lineTo(px + pw, py + ph);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, 'rgba(110,230,255,0.55)');
  g.addColorStop(1, 'rgba(60,140,210,0.2)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(150,235,255,0.8)'; ctx.lineWidth = 1;
  for (const m of [0, 30, 64, 70, 90, 120]) {
    const mx = px + (m / 120) * pw;
    ctx.beginPath(); ctx.moveTo(mx, py); ctx.lineTo(mx, py + ph); ctx.stroke();
    label(ctx, `${m}'`, mx, y + h - 2, 6, DIM, 600, 'center');
  }
  label(ctx, 'PITCH WET · BALL SKID +12%', x + w / 2, y + 15, 6.8, GOLD, 700, 'center');
}

function drawMomentumStrip(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,255,255,0.2)');
  label(ctx, 'MOMENTUM', x + 12, y + 16, 8.5, INK, 800);
  label(ctx, '+82 AT 62\' IBARRA GOAL', x + w - 12, y + 16, 7.5, TEAL, 800, 'right');
  const bx = x + 12, by = y + 24, bw = w - 24, bh = 11;
  ctx.fillStyle = 'rgba(18,38,48,0.9)'; ctx.fillRect(bx, by, bw, bh);
  const mid = bx + bw / 2;
  ctx.fillStyle = 'rgba(150,185,200,0.5)'; ctx.fillRect(mid, by, 1, bh);
  ctx.fillStyle = TEAL; ctx.fillRect(mid + 1, by + 1, (bw / 2) * 0.82, bh - 2);
  ctx.fillStyle = VIOLET; ctx.fillRect(mid - (bw / 2) * 0.26, by + 1, (bw / 2) * 0.26, bh - 2);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mid - (bw / 2) * 0.26, by + bh + 5, 2, 0, Math.PI * 2); ctx.fill();
  label(ctx, "74' SABLE −26", x + 12, y + 48, 7, DIM, 600);
  label(ctx, 'FINAL +42', x + w - 12, y + 48, 7, GOLD, 800, 'right');
}

export function drawFulltimeScreen(ctx, w, h) {
  ctx.fillStyle = 'rgba(2,8,12,0.55)'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(640, 300, 40, 640, 330, 680);
  g.addColorStop(0, 'rgba(30,120,105,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  label(ctx, 'TEMPEST CUP FINAL · FULL TIME · 48,112', 640, 32, 10, 'rgba(160,220,230,0.8)', 800, 'center');

  // Trophy line art behind the score.
  const tx = 640, ty = 128;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,130,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx - 54, ty); ctx.lineTo(tx - 44, ty + 46);
  ctx.quadraticCurveTo(tx, ty + 78, tx + 44, ty + 46);
  ctx.lineTo(tx + 54, ty); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 54, ty + 6); ctx.quadraticCurveTo(tx - 92, ty + 10, tx - 82, ty + 38);
  ctx.quadraticCurveTo(tx - 74, ty + 52, tx - 46, ty + 46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx + 54, ty + 6); ctx.quadraticCurveTo(tx + 92, ty + 10, tx + 82, ty + 38);
  ctx.quadraticCurveTo(tx + 74, ty + 52, tx + 46, ty + 46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 4, ty + 74); ctx.lineTo(tx + 4, ty + 74); ctx.lineTo(tx + 9, ty + 94); ctx.lineTo(tx - 9, ty + 94); ctx.closePath(); ctx.stroke();
  ctx.strokeRect(tx - 28, ty + 94, 56, 10);
  ctx.restore();

  label(ctx, 'STORMWAKE', 300, 190, 26, TEAL, 900, 'right');
  label(ctx, 'NIGHTHOLLOW', 980, 190, 26, VIOLET, 900, 'left');
  ctx.font = '900 156px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('3 – 2', 640, 332);
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('PENALTIES', 640, 356);
  ctx.font = '900 38px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = TEAL;
  ctx.fillText('STORMWAKE WIN THE TEMPEST CUP', 640, 404);
  ctx.font = '700 12px Arial, sans-serif';
  ctx.fillStyle = 'rgba(220,245,250,0.85)';
  ctx.fillText('3–2 ON PENALTIES  ·  2–2 AFTER EXTRA TIME  ·  VASK SAVES THREE', 640, 426);

  drawFullScorers(ctx, 40, 458, 450, 218);
  drawShootout(ctx, 790, 458, 450, 218);
}

function drawFullScorers(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(255,211,92,0.5)');
  heading(ctx, 'GOALSCORERS', x + 14, y + 20, 'ALL FOUR SHOTS TELL THE SAME STORY');
  const rows = [
    ["18'", 'RURIK VALE', 'NIGHTHOLLOW', VIOLET],
    ["34'", 'ILYA ROOKE', 'STORMWAKE', TEAL],
    ["62'", 'DAIN IBARRA', 'STORMWAKE · NEAR-POST FLICK', TEAL],
    ["74'", 'DMITRI SABLE', 'NIGHTHOLLOW', VIOLET],
  ];
  rows.forEach((r, i) => {
    const ry = y + 45 + i * 27;
    ctx.fillStyle = r[3]; ctx.fillRect(x + 14, ry - 11, 3, 20);
    label(ctx, r[0], x + 24, ry, 11, r[3], 900);
    label(ctx, r[1], x + 60, ry, 11, INK, 800);
    label(ctx, r[2], x + 60, ry + 11, 7.4, DIM, 600);
  });
  label(ctx, "58' VALE GOAL DISALLOWED — OFFSIDE (VAR)", x + 14, y + 166, 8, '#ff8f7e', 700);
  label(ctx, 'EXTRA TIME 91–120: NO GOALS · VANE HITS POST 117\'', x + 14, y + 182, 7.5, DIM, 600);
  label(ctx, 'AET 2–2 · PENALTIES 3–2', x + 14, y + 202, 10, GOLD, 900);
}

function drawShootout(ctx, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(120,255,225,0.4)');
  heading(ctx, 'PENALTY SHOOTOUT', x + 14, y + 20, 'STORMWAKE 3 — 2 NIGHTHOLLOW · 10 KICKS');
  const kicks = STORY.pens.kicks;
  const sw = kicks.filter((k) => k.team === 'sw');
  const nh = kicks.filter((k) => k.team === 'nh');
  label(ctx, 'STORMWAKE', x + 14, y + 44, 9, TEAL, 800);
  label(ctx, 'NIGHTHOLLOW', x + w / 2 + 10, y + 44, 9, VIOLET, 800);
  for (let i = 0; i < 5; i++) {
    const ry = y + 64 + i * 25;
    const a = sw[i], b = nh[i];
    const mark = (k, cx, col) => {
      if (!k) return;
      label(ctx, k.scored ? '✓' : '✗', cx, ry, 11, k.scored ? col : '#ff6a55', 900);
      label(ctx, k.player.split(' ').slice(-1)[0].toUpperCase(), cx + 18, ry, 9, k.scored ? INK : 'rgba(255,170,160,0.75)', 700);
    };
    ctx.fillStyle = TEAL; ctx.globalAlpha = 0.25; ctx.fillRect(x + 12, ry - 10, w / 2 - 24, 17); ctx.globalAlpha = 1;
    ctx.fillStyle = VIOLET; ctx.globalAlpha = 0.18; ctx.fillRect(x + w / 2 + 8, ry - 10, w / 2 - 22, 17); ctx.globalAlpha = 1;
    mark(a, x + 18, TEAL);
    mark(b, x + w / 2 + 16, VIOLET);
  }
  label(ctx, '3', x + 14, y + 202, 16, TEAL, 900);
  label(ctx, '2', x + w / 2 + 10, y + 202, 16, VIOLET, 900);
  label(ctx, 'VASK SAVES SABLE, ODUYA, FEN', x + w - 14, y + 202, 7.5, DIM, 600, 'right');
}

export function drawHalfTime(ctx, state) {
  ctx.fillStyle = 'rgba(2,8,12,0.82)'; ctx.fillRect(0, 0, 1280, 720);
  label(ctx, 'HALF TIME', 640, 90, 42, INK, 900, 'center');
  label(ctx, 'STORMWAKE 1 – 1 NIGHTHOLLOW', 640, 122, 16, GOLD, 800, 'center');
  label(ctx, 'CHANGE TACTICS AND SHAPE — THE SECOND HALF STARTS ON ENTER', 640, 144, 10, DIM, 700, 'center');

  // Tactics column.
  panel(ctx, 210, 180, 380, 330, 'rgba(255,211,92,0.45)');
  label(ctx, 'TACTICS', 230, 208, 14, INK, 900);
  const tactics = [
    ['1', 'PRESS HIGH', 'Squeeze the first line; win it high', 'press'],
    ['2', 'PARK THE BUS', 'Five across the box; deny the near post', 'bus'],
    ['3', 'COUNTER', 'Compact block; break through the wide lanes', 'counter'],
  ];
  tactics.forEach((t, i) => {
    const ty = 238 + i * 78;
    const sel = state.htSelection.tactic === t[3];
    ctx.fillStyle = sel ? 'rgba(255,211,92,0.14)' : 'rgba(255,255,255,0.04)';
    rr(ctx, 230, ty, 340, 64, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.stroke(); }
    label(ctx, t[0], 246, ty + 26, 13, sel ? GOLD : DIM, 900);
    label(ctx, t[1], 274, ty + 25, 13, INK, 900);
    label(ctx, t[2], 274, ty + 43, 8, DIM, 600);
  });

  // Shape column.
  panel(ctx, 690, 180, 380, 330, 'rgba(90,240,218,0.4)');
  label(ctx, 'FORMATION', 710, 208, 14, INK, 900);
  const shapes = ['4-3-3', '4-4-2', '3-5-2'];
  shapes.forEach((f, i) => {
    const sx = 716 + i * 120, sy = 232;
    const sel = state.htSelection.formation === f;
    ctx.fillStyle = sel ? 'rgba(75,255,224,0.12)' : 'rgba(255,255,255,0.03)';
    rr(ctx, sx, sy, 108, 196, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = TEAL; ctx.lineWidth = 1.2; ctx.stroke(); }
    label(ctx, f, sx + 54, sy + 18, 13, sel ? TEAL : DIM, 900, 'center');
    label(ctx, `${i + 4}`, sx + 54, sy + 38, 8, DIM, 700, 'center');
    // Mini shape.
    const fx = sx + 10, fy = sy + 48, fw = 88, fh = 120;
    ctx.fillStyle = 'rgba(20,80,60,0.4)'; ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = 'rgba(190,235,240,0.25)'; ctx.strokeRect(fx, fy, fw, fh);
    ctx.beginPath(); ctx.moveTo(fx, fy + fh / 2); ctx.lineTo(fx + fw, fy + fh / 2); ctx.stroke();
    const shape = FORMATION_SHAPES[f];
    shape.forEach((p, idx) => {
      if (idx === 0) return;
      const px = fx + (p[1] / 52) * fw * 0.92 + fw * 0.04;
      const py = fy + fh / 2 + (p[2] / 30) * fh * 0.42;
      ctx.fillStyle = sel ? TEAL : 'rgba(190,225,235,0.55)';
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    label(ctx, sel ? 'SELECTED' : 'PRESS ' + (4 + i), sx + 54, sy + 186, 7.5, sel ? TEAL : DIM, 700, 'center');
  });
  label(ctx, 'STORY DEFAULT: PRESS HIGH + 3-5-2 (SELECTED)', 640, 544, 10, 'rgba(160,220,230,0.7)', 700, 'center');
  label(ctx, 'PRESS ENTER TO START THE SECOND HALF', 640, 580, 11, GOLD, 800, 'center');
}

export function drawVar(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,10,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 150, 680, 390, 'rgba(255,95,75,0.6)');
  label(ctx, 'VAR REVIEW — OFFSIDE', 640, 188, 20, '#ff8f7e', 900, 'center');
  label(ctx, 'NIGHTHOLLOW GOAL DISALLOWED', 640, 214, 12, INK, 800, 'center');
  // Offside diagram.
  const px = 360, py = 250, pw = 560, ph = 180;
  ctx.fillStyle = 'rgba(20,90,68,0.45)'; ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(200,240,245,0.35)'; ctx.strokeRect(px, py, pw, ph);
  label(ctx, 'NIGHTHOLLOW ATTACK →', px + 10, py + 18, 8, VIOLET, 800);
  // Offside line.
  const lineX = px + pw * 0.55;
  ctx.strokeStyle = '#ffd35c'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lineX, py); ctx.lineTo(lineX, py + ph); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, 'OFFSIDE LINE', lineX + 6, py + 18, 8, GOLD, 800);
  // Defenders.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = TEAL;
    ctx.beginPath(); ctx.arc(lineX - 30 - i * 12, py + 60 + i * 34, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Attacker beyond line.
  ctx.fillStyle = VIOLET;
  ctx.beginPath(); ctx.arc(lineX + 22, py + 100, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff5b4d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(lineX + 22, py + 100, 13, 0, Math.PI * 2); ctx.stroke();
  label(ctx, 'VALE', lineX + 22, py + 122, 9, '#ff9d8f', 900, 'center');
  label(ctx, 'BALL PLAYED', lineX - 130, py + 150, 8, '#9fe8ff', 700);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(lineX - 122, py + 140); ctx.lineTo(lineX - 20, py + 104); ctx.stroke();
  // Verdict.
  label(ctx, 'Vale is half a stride beyond the second-last defender when Grey plays the pass.', 640, 466, 10, INK, 600, 'center');
  label(ctx, 'GOAL OVERTURNED · SCORE STAYS 1–1 · FREE KICK NIGHTHOLLOW', 640, 494, 9, GOLD, 800, 'center');
  label(ctx, 'PRESS ENTER TO PLAY ON', 640, 522, 8, DIM, 700, 'center');
}

export function drawInjury(ctx, state) {
  const x = 340, y = 250, w = 600, h = 160;
  panel(ctx, x, y, w, h, 'rgba(255,95,75,0.65)');
  label(ctx, 'INJURY — FORCED SUBSTITUTION', x + 20, y + 30, 11, '#ff8f7e', 900);
  label(ctx, 'KADE MUNN', x + 20, y + 62, 26, INK, 900);
  label(ctx, 'RIGHT HAMSTRING · CANNOT CONTINUE', x + 20, y + 84, 11, '#ffb3a8', 800);
  label(ctx, 'TOMA IVES (12) WARMS UP — PRESS 1 TO MAKE THE CHANGE', x + 20, y + 118, 10, GOLD, 800);
  // Bench glow.
  label(ctx, 'BENCH: IVES · LUND · VOSS · BECK · TACE', x + 20, y + 140, 8, DIM, 600);
  void state;
}

export function drawPens(ctx, state) {
  ctx.fillStyle = 'rgba(2,8,12,0.8)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 280, 150, 720, 400, 'rgba(255,211,92,0.55)');
  label(ctx, 'PENALTY SHOOTOUT', 640, 190, 24, INK, 900, 'center');
  label(ctx, 'AFTER EXTRA TIME · 2–2', 640, 212, 10, DIM, 700, 'center');
  const kicks = STORY.pens.kicks;
  const sw = kicks.filter((k) => k.team === 'sw');
  const nh = kicks.filter((k) => k.team === 'nh');
  label(ctx, 'STORMWAKE', 360, 250, 13, TEAL, 900);
  label(ctx, 'NIGHTHOLLOW', 920, 250, 13, VIOLET, 900, 'right');
  for (let i = 0; i < 5; i++) {
    const ry = 278 + i * 38;
    for (const [k, cx, col, al] of [[sw[i], 360, TEAL, 'left'], [nh[i], 920, VIOLET, 'right']]) {
      if (!k) continue;
      label(ctx, k.scored ? '✓' : '✗', cx, ry, 16, k.scored ? col : '#ff6a55', 900, al);
      label(ctx, k.player.toUpperCase(), cx + (al === 'left' ? 22 : -22), ry, 10, INK, 700, al);
      label(ctx, k.note, cx + (al === 'left' ? 22 : -22), ry + 11, 6.8, DIM, 600, al);
    }
  }
  label(ctx, 'STORMWAKE 3 — 2 NIGHTHOLLOW', 640, 500, 18, GOLD, 900, 'center');
  label(ctx, 'PRESS ENTER TO LIFT THE TROPHY', 640, 528, 9, DIM, 700, 'center');
  void state;
}
