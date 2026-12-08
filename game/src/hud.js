// Broadcast HUD: scoreboard, weather, momentum, fatigue, set-piece card,
// formation pills, radar and the cover lower-third.
import { TEAMS, SET_PIECES } from './config.js';
import { clamp } from './rng.js';

const PANEL = 'rgba(5,15,23,0.78)';
const EDGE = 'rgba(130,205,220,0.22)';
const INK = '#e9fbff';
const DIM = 'rgba(196,224,232,0.62)';

export function rr(ctx, x, y, w, h, r = 6) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, accent = 'rgba(85,240,215,0.5)') {
  rr(ctx, x, y, w, h, 7);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(x, y + 7, 2, h - 14);
}

function label(ctx, text, x, y, size = 10, color = DIM, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function fmtClock(minute, state) {
  const m = Math.min(120, Math.floor(minute));
  const sec = Math.floor((minute - Math.floor(minute)) * 60);
  if (state.phase === 'pens') return 'PENS';
  if (minute > 90) return `${m}'`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function drawHUD(ctx, w, h, state) {
  const shot = state.shotMode;
  if (shot === 'proof' || shot === 'fulltime') {
    drawScoreboard(ctx, state, 18, true);
    return;
  }
  drawTopLeft(ctx, state);
  drawWeather(ctx, state);
  drawScoreboard(ctx, state, 16, false);
  drawMomentum(ctx, state);
  drawFatigue(ctx, state);
  drawTactics(ctx, state);
  drawRadar(ctx, state);
  if (shot === 'press') {
    drawSetPieceCard(ctx, state);
    drawGoalBanner(ctx, state);
    drawControls(ctx, state);
  } else if (shot === 'cover') {
    drawCoverTitle(ctx, state);
    drawControls(ctx, state, true);
  } else if (state.phase === 'play' || state.phase === 'extra') {
    drawControls(ctx, state);
    if (state.emotion?.banner) drawGoalBanner(ctx, state);
  }
  if (state.varCheck) drawVarChip(ctx, state);
}

function drawTopLeft(ctx, state) {
  const x = 22, y = 18;
  ctx.fillStyle = 'rgba(5,15,23,0.72)';
  rr(ctx, x, y, 286, 58, 7); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  // Crest: storm ring.
  ctx.strokeStyle = '#4bffe0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 25, y + 28, 14, 0.3, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 25, y + 28, 8, Math.PI * 1.1, 2.9); ctx.stroke();
  label(ctx, 'TEMPEST CUP FINAL', x + 48, y + 22, 13, INK, 800);
  label(ctx, 'NIGHT · 23:00 · ATT 48,112', x + 48, y + 39, 9.5, DIM, 600);
  label(ctx, '11 v 11 · 5 SUBS · ET + PENS', x + 48, y + 51, 8.5, 'rgba(120,220,205,0.8)', 600);
}

function drawWeather(ctx, state) {
  const x = 994, y = 18, w = 264, h = 58;
  ctx.fillStyle = 'rgba(5,15,23,0.72)';
  rr(ctx, x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
  const v = state.rain ?? 0.72;
  const weather = state.weather?.phase || (v >= 0.9 ? 'DOWNPOUR' : v >= 0.6 ? 'HEAVY RAIN' : 'LIGHT RAIN');
  // Rain icon.
  ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 18 + i * 6, y + 16);
    ctx.lineTo(x + 14 + i * 6, y + 32);
    ctx.stroke();
  }
  label(ctx, weather, x + 48, y + 24, 13, '#c9f4ff', 800);
  label(ctx, 'PITCH: WET — BALL SKID +12%', x + 48, y + 40, 9.5, '#ffd35c', 700);
  // Rain intensity bar.
  for (let i = 0; i < 10; i++) {
    const on = i / 10 < v;
    ctx.fillStyle = on ? (v > 0.85 ? '#5ce7ff' : '#5caeff') : 'rgba(130,180,200,0.16)';
    ctx.fillRect(x + 48 + i * 12, y + 46, 8, 3);
  }
  label(ctx, v > 0.85 ? 'MAX' : `${Math.round(v * 100)}%`, x + 174, y + 50, 8, DIM, 700);
}

function drawScoreboard(ctx, state, y, compact) {
  const cx = 640;
  const w = 604, h = compact ? 66 : 82;
  const x = cx - w / 2;
  ctx.fillStyle = 'rgba(4,13,20,0.88)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(145,215,230,0.3)'; ctx.lineWidth = 1; ctx.stroke();
  // Team colour strips.
  ctx.fillStyle = TEAMS.sw.primary; ctx.fillRect(x, y, 5, h);
  ctx.fillStyle = TEAMS.nh.primary; ctx.fillRect(x + w - 5, y, 5, h);
  label(ctx, 'STORMWAKE', x + 24, y + (compact ? 34 : 38), compact ? 18 : 21, '#d8fff9', 800);
  label(ctx, 'NIGHTHOLLOW', x + w - 24, y + (compact ? 34 : 38), compact ? 18 : 21, '#ede2ff', 800, 'right');
  label(ctx, 'SWK', x + 24, y + (compact ? 48 : 55), 9, 'rgba(100,230,210,0.7)', 700);
  label(ctx, 'NHW', x + w - 24, y + (compact ? 48 : 55), 9, 'rgba(190,160,255,0.7)', 700, 'right');

  const score = state.displayScore || state.score;
  ctx.font = `900 ${compact ? 34 : 42}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${score[0]}  –  ${score[1]}`, cx, y + (compact ? 40 : 47));
  ctx.font = '700 9px Arial, sans-serif';
  ctx.fillStyle = 'rgba(165,205,215,0.7)';
  ctx.fillText('TEMPEST CUP FINAL', cx, y + 14);
  // Clock block.
  if (!compact) {
    ctx.fillStyle = 'rgba(90,240,215,0.12)';
    rr(ctx, cx - 58, y + 54, 116, 20, 4); ctx.fill();
    label(ctx, `${fmtClock(state.minute, state)} · ${state.minute > 90 ? 'ET' : state.half === 2 ? '2ND HALF' : '1ST HALF'}`, cx, y + 68, 10, '#bffcf1', 800, 'center');
  } else {
    const tag = state.scoreTag || '';
    label(ctx, tag, cx, y + 60, 9, '#ffd35c', 800, 'center');
  }
}

function drawMomentum(ctx, state) {
  const x = 22, y = 92, w = 300, h = 82;
  panel(ctx, x, y, w, h);
  label(ctx, 'MOMENTUM', x + 14, y + 19, 12, INK, 800);
  const mom = state.momentumNow || { value: 0, swing: { note: 'Kick-off', m: 0 } };
  const v = clamp(mom.value, -100, 100);
  const bx = x + 14, by = y + 34, bw = w - 28, bh = 12;
  ctx.fillStyle = 'rgba(15,35,45,0.9)';
  rr(ctx, bx, by, bw, bh, 3); ctx.fill();
  const mid = bx + bw / 2;
  ctx.fillStyle = 'rgba(140,175,190,0.5)';
  ctx.fillRect(mid, by, 1, bh);
  if (v >= 0) {
    const g = ctx.createLinearGradient(mid, 0, mid + (bw / 2) * (v / 100), 0);
    g.addColorStop(0, 'rgba(50,190,175,0.4)');
    g.addColorStop(1, '#3dffe0');
    ctx.fillStyle = g;
    ctx.fillRect(mid, by + 1, (bw / 2) * (v / 100), bh - 2);
  } else {
    const g = ctx.createLinearGradient(mid, 0, mid - (bw / 2) * (-v / 100), 0);
    g.addColorStop(0, 'rgba(150,110,220,0.4)');
    g.addColorStop(1, '#b47aff');
    ctx.fillStyle = g;
    ctx.fillRect(mid - (bw / 2) * (-v / 100), by + 1, (bw / 2) * (-v / 100), bh - 2);
  }
  // Marker.
  const mx = mid + (bw / 2) * (v / 100);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, by - 3); ctx.lineTo(mx + 5, by - 9); ctx.lineTo(mx - 5, by - 9); ctx.closePath(); ctx.fill();
  label(ctx, v > 0 ? `+${Math.round(v)} STORMWAKE` : `${Math.round(v)} NIGHTHOLLOW`, bx, y + 62, 10, v >= 0 ? '#7dffe8' : '#d4b6ff', 800);
  label(ctx, `${Math.round(mom.swing.m)}' ${mom.swing.note}`, bx, y + 75, 8.5, DIM, 600);
}

function drawFatigue(ctx, state) {
  const x = 982, y = 92, w = 276, h = 150;
  panel(ctx, x, y, w, h, 'rgba(255,205,90,0.45)');
  label(ctx, 'FATIGUE — STAMINA', x + 14, y + 19, 11, INK, 800);
  label(ctx, state.shotMode === 'press' ? "62' LIVE" : 'LIVE', x + w - 14, y + 19, 8.5, 'rgba(255,211,92,0.9)', 700, 'right');
  const rows = state.staminaRows || defaultRows(state);
  rows.forEach((r, i) => {
    const ry = y + 34 + i * 27;
    ctx.fillStyle = r.injured ? 'rgba(255,70,55,0.16)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(x + 8, ry - 10, w - 16, 23);
    label(ctx, r.name.split(' ').slice(-1)[0].toUpperCase(), x + 14, ry + 3, 10, r.injured ? '#ff9d8f' : '#dff7fb', 700);
    if (r.injured) {
      ctx.strokeStyle = '#ff5b4d'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 92, ry - 4); ctx.lineTo(x + 92, ry + 4);
      ctx.moveTo(x + 88, ry); ctx.lineTo(x + 96, ry);
      ctx.stroke();
    }
    const bx = x + 104, bw = 118, bh = 7;
    ctx.fillStyle = 'rgba(10,26,34,0.9)';
    ctx.fillRect(bx, ry - 3, bw, bh);
    const col = r.v > 60 ? '#4ff0b4' : r.v > 40 ? '#ffd35c' : '#ff5b4d';
    ctx.fillStyle = col;
    ctx.fillRect(bx, ry - 3, bw * (r.v / 100), bh);
    ctx.font = '800 10px Arial, sans-serif';
    ctx.fillStyle = col;
    ctx.textAlign = 'right';
    ctx.fillText(`${r.v}`, x + w - 14, ry + 4);
  });
}

function defaultRows(state) {
  if (state.minute > 90) {
    return [
      { name: 'Ivo Marchetti', v: 62 },
      { name: 'Dain Ibarra', v: 69 },
      { name: 'Toma Ives', v: 83 },
      { name: 'Milo Stray', v: 61 },
    ];
  }
  return [
    { name: 'Kade Munn', v: 63 },
    { name: 'Dain Ibarra', v: 80 },
    { name: 'Ilya Rooke', v: 86 },
    { name: 'Ivo Marchetti', v: 78 },
  ];
}

function drawTactics(ctx, state) {
  const x = 994, y = 250, w = 264;
  const fm = state.formation?.sw || '4-3-3';
  const tactic = state.tactics?.sw || 'press';
  ctx.fillStyle = 'rgba(5,15,23,0.72)';
  rr(ctx, x, y, w, 46, 6); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
  label(ctx, 'SHAPE', x + 12, y + 16, 8, DIM, 700);
  label(ctx, fm, x + 12, y + 33, 16, '#bffcf1', 800);
  label(ctx, 'TACTIC', x + w - 12, y + 16, 8, DIM, 700, 'right');
  label(ctx, tactic === 'press' ? 'PRESS HIGH' : tactic === 'bus' ? 'PARK THE BUS' : 'COUNTER', x + w - 12, y + 32, 12, '#ffd35c', 800, 'right');
  if (state.htSwitch) {
    label(ctx, "HT: 4-3-3 → 3-5-2", x + 98, y + 33, 8.5, 'rgba(120,255,225,0.75)', 700);
  }
}

function drawSetPieceCard(ctx, state) {
  const x = 22, y = 560, w = 292, h = 120;
  panel(ctx, x, y, w, h, 'rgba(255,210,90,0.55)');
  label(ctx, 'SET-PIECE DESIGNER', x + 12, y + 18, 10, '#ffd35c', 800);
  label(ctx, `ROUTINE ${SET_PIECES[0].code}`, x + w - 12, y + 18, 9, INK, 800, 'right');
  // Small corner diagram.
  const dx = x + 108, dy = y + 30, dw = 92, dh = 66;
  ctx.strokeStyle = 'rgba(170,225,235,0.4)'; ctx.lineWidth = 1;
  ctx.strokeRect(dx, dy, dw, dh);
  ctx.strokeStyle = 'rgba(170,225,235,0.25)';
  ctx.beginPath(); ctx.moveTo(dx, dy + dh * 0.22); ctx.lineTo(dx + dw * 0.26, dy + dh * 0.22); ctx.lineTo(dx + dw * 0.26, dy + dh); ctx.stroke();
  // Goal.
  ctx.strokeStyle = '#dffbff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(dx + 6, dy + dh - 18); ctx.lineTo(dx + 6, dy + dh - 6); ctx.stroke();
  // Flags & runs.
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
  const runs = [
    { x0: dx + 2, y0: dy + 2, x1: dx + 34, y1: dy + dh * 0.42 },
    { x0: dx + 2, y0: dy + 2, x1: dx + 66, y1: dy + dh * 0.35 },
    { x0: dx + 2, y0: dy + 2, x1: dx + 52, y1: dy + dh * 0.7 },
  ];
  for (const r of runs) {
    ctx.strokeStyle = 'rgba(90,255,225,0.9)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(r.x0, r.y0); ctx.lineTo(r.x1, r.y1); ctx.stroke();
    ctx.fillStyle = '#5affe4';
    ctx.beginPath(); ctx.arc(r.x1, r.y1, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(dx + 66, dy + dh * 0.35); ctx.lineTo(dx + 6, dy + dh * 0.55); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, SET_PIECES[0].name, x + 12, y + 42, 13, INK, 800);
  label(ctx, 'Rooke flicks near post', x + 12, y + 57, 8, DIM, 600);
  label(ctx, 'Ibarra attacks back post', x + 12, y + 68, 8, DIM, 600);
  label(ctx, 'LOADED · 62\'', x + 12, y + 94, 9, '#6effdd', 800);
  label(ctx, 'R2 BACK POST  ·  R3 SHORT', x + 12, y + 108, 7.5, DIM, 600);
}

function drawRadar(ctx, state) {
  const x = 1120, y = 588, w = 138, h = 92;
  ctx.fillStyle = 'rgba(4,14,20,0.78)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1; ctx.stroke();
  const px = x + 10, py = y + 18, pw = w - 20, ph = h - 30;
  ctx.fillStyle = 'rgba(30,110,80,0.4)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(190,235,240,0.35)';
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, ph * 0.14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(190,235,240,0.3)';
  ctx.fillRect(px, py + ph * 0.24, pw * 0.12, ph * 0.52);
  ctx.fillRect(px + pw * 0.88, py + ph * 0.24, pw * 0.12, ph * 0.52);
  const players = state.players?.filter((p) => p.onPitch) || [];
  for (const p of players) {
    const rx = px + ((p.pos.x + 52.5) / 105) * pw;
    const ry = py + ((p.pos.y + 34) / 68) * ph;
    ctx.fillStyle = p.team === 'sw' ? '#43ffe0' : '#be93ff';
    ctx.beginPath(); ctx.arc(rx, ry, 1.9, 0, Math.PI * 2); ctx.fill();
  }
  label(ctx, 'RADAR', x + 8, y + 12, 7.5, DIM, 800);
  label(ctx, state.formation?.sw || '4-3-3', x + w - 8, y + 12, 7.5, '#ffd35c', 800, 'right');
}

function drawGoalBanner(ctx, state) {
  const banner = state.emotion?.banner;
  if (!banner) return;
  const team = banner.team ? TEAMS[banner.team] : null;
  const w = 560, h = 58, x = 640 - w / 2, y = 104;
  ctx.fillStyle = 'rgba(4,13,20,0.86)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = team ? team.primary : EDGE; ctx.lineWidth = 1.5; ctx.stroke();
  if (team) {
    ctx.fillStyle = team.primary; ctx.fillRect(x, y, 4, h);
  }
  ctx.font = '900 26px "Arial Narrow", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = team ? team.primary : '#ffffff';
  ctx.fillText(banner.text, x + 18, y + 32);
  ctx.font = '700 11px Arial, sans-serif';
  ctx.fillStyle = '#dffaff';
  ctx.fillText(banner.sub, x + 18, y + 48);
  // Set-piece tag.
  if (banner.text.includes('GOAL') && state.shotMode === 'press') {
    ctx.fillStyle = 'rgba(255,210,90,0.16)';
    rr(ctx, x + w - 132, y + 12, 118, 34, 5); ctx.fill();
    label(ctx, 'SET-PIECE R1', x + w - 73, y + 26, 9, '#ffd35c', 800, 'center');
    label(ctx, 'NEAR-POST FLICK', x + w - 73, y + 39, 8, '#fff0c2', 700, 'center');
  }
}

function drawControls(ctx, state, compact) {
  if (compact) {
    label(ctx, 'PRESS SPACE TO KICK OFF', 640, 690, 10, 'rgba(210,245,250,0.7)', 700, 'center');
    return;
  }
  const items = [
    ['WASD', 'MOVE'], ['SHIFT', 'SPRINT'], ['LMB', 'PASS'], ['HOLD SPACE', 'CHARGED SHOT'], ['7 8 9', 'SET PIECE'], ['TAB', 'TACTICS'],
  ];
  let x = 330;
  const y = 700;
  ctx.font = '700 8.5px Arial, sans-serif';
  for (const [k, v] of items) {
    ctx.fillStyle = 'rgba(5,15,23,0.66)';
    const kw = ctx.measureText(k).width + 10;
    rr(ctx, x, y - 11, kw, 15, 3); ctx.fill();
    ctx.fillStyle = '#c9f4ff';
    ctx.textAlign = 'left';
    ctx.fillText(k, x + 5, y);
    ctx.fillStyle = 'rgba(180,215,225,0.62)';
    ctx.fillText(v, x + kw + 5, y);
    x += kw + 8 + ctx.measureText(v).width + 10;
  }
  void state;
}

function drawCoverTitle(ctx, state) {
  const x = 42, y = 458;
  ctx.save();
  ctx.fillStyle = 'rgba(4,13,20,0.52)';
  rr(ctx, x - 12, y - 34, 512, 148, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(120,240,220,0.28)'; ctx.lineWidth = 1; ctx.stroke();
  label(ctx, 'MAKEFUN SPORTS · LIVE FROM THE TEMPEST', x, y - 16, 9, '#7dffe8', 800);
  ctx.font = '900 38px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('THE TEMPEST CUP FINAL', x, y + 26);
  ctx.font = '800 16px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = 'rgba(205,255,248,0.9)';
  ctx.fillText('STORMWAKE  vs  NIGHTHOLLOW', x, y + 50);
  ctx.font = '900 24px "Arial Narrow", Arial, sans-serif';
  ctx.fillStyle = '#ffd35c';
  ctx.fillText('0 – 0', x, y + 84);
  label(ctx, 'KICK-OFF · NIGHT · HEAVY RAIN', x + 70, y + 82, 11, '#dffaff', 800);
  label(ctx, 'PITCH WET · 48,112 INSIDE · RIDE THE STORM', x, y + 103, 9, 'rgba(170,220,230,0.75)', 600);
  ctx.restore();
  void state;
}

function drawVarChip(ctx, state) {
  const x = 994, y = 306, w = 264, h = 54;
  ctx.fillStyle = 'rgba(40,8,8,0.86)';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,90,70,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  label(ctx, 'VAR REVIEW', x + 12, y + 17, 9, '#ff8b76', 800);
  label(ctx, state.varCheck.text, x + 12, y + 33, 12, '#ffffff', 800);
  label(ctx, state.varCheck.detail, x + 12, y + 46, 7.5, 'rgba(255,205,195,0.8)', 600);
}
