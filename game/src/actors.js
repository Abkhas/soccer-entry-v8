// Players, goalkeeper poses and the wet ball. Drawn as depth-sorted
// billboards with authored kits, running cycles and stamina read-outs.
import { TEAMS } from './config.js';
import { clamp } from './rng.js';

export function drawActors(ctx, cam, state) {
  const list = [];
  for (const p of state.players) {
    if (!p.onPitch) continue;
    const q = cam.project({ x: p.pos.x, y: p.pos.y, z: 0 });
    if (!q) continue;
    list.push({ p, depth: q.depth });
  }
  list.sort((a, b) => b.depth - a.depth);
  for (const item of list) drawPlayer(ctx, cam, item.p, state);
  drawBall(ctx, cam, state);
}

function drawPlayer(ctx, cam, p, state) {
  const base = cam.project({ x: p.pos.x, y: p.pos.y, z: p.lift || 0 });
  if (!base) return;
  const h = 1.82 * base.s;
  if (h < 4) return;
  const team = TEAMS[p.team];
  const keeper = p.role === 'GK';
  const body = keeper ? team.keeper : team.primary;
  const shorts = keeper ? team.keeperShorts : team.shorts;
  const socks = keeper ? team.keeper : team.socks;
  const skin = team.skin;
  const hair = team.hair;

  // Ground shadow and selected ring.
  if (!p.pose || p.pose !== 'dive') {
    ctx.fillStyle = 'rgba(0,8,10,0.42)';
    ctx.beginPath();
    ctx.ellipse(base.x + h * 0.05, base.y + 1, h * 0.24, h * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.selected && state.showSelection !== false) {
    ctx.save();
    ctx.strokeStyle = 'rgba(90,255,225,0.9)';
    ctx.lineWidth = Math.max(1.5, h * 0.018);
    ctx.shadowColor = 'rgba(80,255,225,0.85)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 1, h * 0.3, h * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(base.x, base.y);
  if (p.pose === 'dive') {
    const dir = p.diveDir || -1;
    ctx.rotate(dir * 1.05);
    ctx.translate(0, -h * 0.09);
  } else if (p.pose === 'slide') {
    ctx.rotate(-0.38);
    ctx.translate(0, -h * 0.05);
  }
  const stride = p.pose === 'slide' ? 0.4 : Math.sin((p.anim || 0) * Math.PI * 2 + (p.runPhase || 0)) * 0.7;
  const run = p.pose === 'slide' || p.pose === 'dive' ? 0 : Math.min(1, Math.hypot(p.vel.x, p.vel.y) / 5);
  drawBody(ctx, h, body, shorts, socks, skin, hair, stride * run, p.team, p.no);
  ctx.restore();

  // Status above the head.
  if (state.showStamina && h > 14 && (!state.staminaNames || state.staminaNames.includes(p.name))) {
    const bw = Math.max(18, h * 0.34), bh = Math.max(3, h * 0.055);
    const bx = base.x - bw / 2, by = base.y - h - Math.max(7, h * 0.12);
    ctx.fillStyle = 'rgba(2,10,14,0.78)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    const v = clamp(p.stamina, 0, 100);
    ctx.fillStyle = v > 60 ? '#4ff0b4' : v > 35 ? '#ffd35c' : '#ff5b4d';
    ctx.fillRect(bx, by, bw * (v / 100), bh);
    ctx.fillStyle = 'rgba(5,16,20,0.75)';
    ctx.fillRect(bx + bw * (v / 100), by, bw * (1 - v / 100), bh);
    ctx.font = `700 ${Math.max(7, Math.round(h * 0.09))}px Arial, sans-serif`;
    ctx.fillStyle = '#e9fbff';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(v)}`, bx + bw + 3, by + bh);
  }
  if (p.injured) {
    const ix = base.x + h * 0.16, iy = base.y - h * 0.95;
    ctx.fillStyle = '#fff2ee';
    ctx.beginPath(); ctx.arc(ix, iy, Math.max(4, h * 0.07), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e33b2c'; ctx.lineWidth = Math.max(1.5, h * 0.018);
    ctx.beginPath();
    ctx.moveTo(ix - h * 0.035, iy); ctx.lineTo(ix + h * 0.035, iy);
    ctx.moveTo(ix, iy - h * 0.035); ctx.lineTo(ix, iy + h * 0.035);
    ctx.stroke();
  }
  if (state.showNames && h > 22) {
    ctx.font = `700 ${Math.max(7, Math.round(h * 0.075))}px "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(3,10,14,0.7)';
    const label = p.name.toUpperCase();
    const tw = ctx.measureText(label).width;
    ctx.fillRect(base.x - tw / 2 - 2, base.y - h - Math.max(9, h * 0.1) - 11, tw + 4, 11);
    ctx.fillStyle = p.team === 'sw' ? '#a9fff2' : '#e3d2ff';
    ctx.fillText(label, base.x, base.y - h - Math.max(9, h * 0.1) - 2);
  }
}

function drawBody(ctx, h, body, shorts, socks, skin, hair, stride, team, no) {
  const hip = -h * 0.48, sho = -h * 0.8, head = -h * 0.885;
  const tw = h * 0.24, sw = h * 0.17;
  const legW = Math.max(1.6, h * 0.075);

  // Back leg.
  const backX = -stride * h * 0.11;
  ctx.strokeStyle = socks;
  ctx.lineWidth = legW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-h * 0.045, hip);
  ctx.lineTo(-h * 0.05 + backX * 0.4, -h * 0.24);
  ctx.lineTo(-h * 0.06 + backX, -h * 0.03);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(4,10,14,0.9)';
  ctx.lineWidth = legW * 0.9;
  ctx.beginPath();
  ctx.moveTo(-h * 0.06 + backX, -h * 0.035);
  ctx.lineTo(-h * 0.11 + backX, -h * 0.005);
  ctx.stroke();

  // Shorts.
  ctx.fillStyle = shorts;
  ctx.beginPath();
  ctx.moveTo(-sw, hip - h * 0.02);
  ctx.lineTo(sw, hip - h * 0.02);
  ctx.lineTo(sw * 1.02, hip + h * 0.11);
  ctx.lineTo(sw * 0.12, hip + h * 0.1);
  ctx.lineTo(0, hip + h * 0.03);
  ctx.lineTo(-sw * 0.12, hip + h * 0.1);
  ctx.lineTo(-sw * 1.02, hip + h * 0.11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(-sw, hip - h * 0.005, sw * 0.35, h * 0.11);

  // Front leg.
  const frontX = stride * h * 0.11;
  ctx.strokeStyle = socks;
  ctx.lineWidth = legW;
  ctx.beginPath();
  ctx.moveTo(h * 0.045, hip);
  ctx.lineTo(h * 0.055 + frontX * 0.4, -h * 0.24);
  ctx.lineTo(h * 0.06 + frontX, -h * 0.03);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(4,10,14,0.9)';
  ctx.lineWidth = legW * 0.9;
  ctx.beginPath();
  ctx.moveTo(h * 0.06 + frontX, -h * 0.035);
  ctx.lineTo(h * 0.12 + frontX, -h * 0.005);
  ctx.stroke();

  // Torso.
  const tg = ctx.createLinearGradient(-tw, sho, tw, hip);
  tg.addColorStop(0, shade(body, 1.22));
  tg.addColorStop(0.45, body);
  tg.addColorStop(1, shade(body, 0.68));
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-tw * 0.94, sho);
  ctx.quadraticCurveTo(-tw * 1.02, sho + h * 0.12, -sw, hip);
  ctx.lineTo(sw, hip);
  ctx.quadraticCurveTo(tw * 1.02, sho + h * 0.12, tw * 0.94, sho);
  ctx.quadraticCurveTo(0, sho - h * 0.03, -tw * 0.94, sho);
  ctx.closePath();
  ctx.fill();
  // Side panel / sleeve seam.
  ctx.fillStyle = 'rgba(2,10,14,0.22)';
  ctx.beginPath();
  ctx.moveTo(tw * 0.45, sho);
  ctx.lineTo(tw * 0.94, sho);
  ctx.quadraticCurveTo(tw * 1.02, sho + h * 0.12, sw, hip);
  ctx.lineTo(sw * 0.4, hip);
  ctx.closePath();
  ctx.fill();
  // Collar.
  ctx.fillStyle = 'rgba(240,255,255,0.78)';
  ctx.beginPath();
  ctx.moveTo(-tw * 0.28, sho + h * 0.005);
  ctx.lineTo(tw * 0.28, sho + h * 0.005);
  ctx.lineTo(0, sho + h * 0.055);
  ctx.closePath();
  ctx.fill();

  // Arms.
  const armSwing = -stride * h * 0.06;
  ctx.strokeStyle = skin;
  ctx.lineWidth = Math.max(1.4, h * 0.045);
  ctx.beginPath();
  ctx.moveTo(-tw * 0.82, sho + h * 0.03);
  ctx.lineTo(-tw * 1.1, sho + h * 0.19 + armSwing);
  ctx.lineTo(-tw * 1.02, sho + h * 0.33 + armSwing);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tw * 0.82, sho + h * 0.03);
  ctx.lineTo(tw * 1.1, sho + h * 0.19 - armSwing);
  ctx.lineTo(tw * 1.05, sho + h * 0.33 - armSwing);
  ctx.stroke();
  // Sleeves.
  ctx.strokeStyle = body;
  ctx.lineWidth = Math.max(2, h * 0.058);
  ctx.beginPath();
  ctx.moveTo(-tw * 0.8, sho + h * 0.04);
  ctx.lineTo(-tw * 1.06, sho + h * 0.16 + armSwing);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tw * 0.8, sho + h * 0.04);
  ctx.lineTo(tw * 1.06, sho + h * 0.16 - armSwing);
  ctx.stroke();

  // Number.
  if (h > 23) {
    ctx.font = `800 ${Math.max(7, Math.round(h * 0.11))}px "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(3,8,12,0.55)';
    ctx.fillText(String(no), 0, sho + h * 0.19);
    ctx.fillStyle = '#f4ffff';
    ctx.fillText(String(no), 0, sho + h * 0.185);
  }

  // Head, neck, hair.
  ctx.fillStyle = skin;
  ctx.fillRect(-h * 0.018, sho - h * 0.055, h * 0.036, h * 0.06);
  ctx.beginPath();
  ctx.arc(0, head, h * 0.067, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, head - h * 0.012, h * 0.068, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fill();
  // Ear and jaw shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(h * 0.05, head + h * 0.005, h * 0.018, h * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye glint.
  if (h > 34) {
    ctx.fillStyle = 'rgba(250,250,245,0.85)';
    ctx.fillRect(-h * 0.035, head - h * 0.01, h * 0.012, h * 0.008);
    ctx.fillRect(h * 0.012, head - h * 0.01, h * 0.012, h * 0.008);
  }
  void team;
}

function shade(hex, k) {
  const m = hex.replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map((c) => c + c).join('') : m, 16);
  const r = clamp(Math.round(((n >> 16) & 255) * k), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * k), 0, 255);
  const b = clamp(Math.round((n & 255) * k), 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function drawBall(ctx, cam, state) {
  const b = state.ball;
  const p = cam.project(b.pos);
  if (!p) return;
  const r = clamp(2.5, 0.22 * p.s, 9);
  const ground = cam.project({ x: b.pos.x, y: b.pos.y, z: 0 });
  if (ground) {
    const lift = b.pos.z;
    ctx.fillStyle = `rgba(0,10,12,${0.4 - Math.min(0.25, lift * 0.08)})`;
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, r * 1.15, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion trail.
  if (b.trail && b.trail.length > 1 && Math.hypot(b.vel.x, b.vel.y) > 8) {
    for (let i = b.trail.length - 1; i >= 0; i--) {
      const t = cam.project(b.trail[i]);
      if (!t) continue;
      const a = (1 - i / b.trail.length) * 0.28;
      ctx.fillStyle = `rgba(232,248,255,${a})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r * (1 - i / b.trail.length) * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, '#e8f2f2');
  g.addColorStop(1, '#93aeb0');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(8,20,24,0.55)';
  ctx.lineWidth = Math.max(0.7, r * 0.12);
  ctx.stroke();
  // Pentagon patches.
  if (r > 3.4) {
    ctx.fillStyle = 'rgba(15,28,34,0.85)';
    ctx.beginPath();
    ctx.arc(p.x + r * 0.1, p.y - r * 0.12, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x - r * 0.42, p.y + r * 0.3, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + r * 0.48, p.y + r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.3, p.y - r * 0.42, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}
