// Weather and celebration effects: layered rain, surface splashes, lens
// droplets, confetti, floodlit haze, vignette and a fine film grain.
import { makeRng } from './rng.js';

const rng = makeRng(77123);
const RAIN = [];
for (let i = 0; i < 1500; i++) {
  RAIN.push({
    x: rng.range(-160, 1440),
    y: rng.range(-80, 800),
    sp: rng.range(520, 1080),
    len: rng.range(9, 34),
    a: rng.range(0.12, 0.52),
    w: rng.range(0.6, 1.8),
    layer: i < 500 ? 0 : i < 1050 ? 1 : 2,
  });
}
const CONFETTI = [];
for (let i = 0; i < 520; i++) {
  CONFETTI.push({
    x: rng.range(-100, 1380), y: rng.range(-500, 0),
    vx: rng.range(-26, 26), vy: rng.range(55, 150),
    w: rng.range(3, 8), h: rng.range(5, 12),
    rot: rng.range(0, 6.28), vr: rng.range(-4, 4),
    c: rng.pick(['#4bffe0', '#ffffff', '#b48cff', '#d7fff8', '#7de9ff', '#f4e6ff']),
    phase: rng.range(0, 6.28),
  });
}
const LENS = [];
for (let i = 0; i < 70; i++) {
  LENS.push({ x: rng.range(0, 1280), y: rng.range(0, 720), r: rng.range(1.2, 7), a: rng.range(0.05, 0.18) });
}

let grainCanvas = null;
function grain() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = 320;
  grainCanvas.height = 180;
  const g = grainCanvas.getContext('2d');
  const img = g.createImageData(320, 180);
  const nr = makeRng(9981);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 100 + nr.next() * 90;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return grainCanvas;
}

export function drawRain(ctx, w, h, state, time) {
  const intensity = state.rain ?? 0.7;
  const count = Math.floor(240 + intensity * 1080);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const d = RAIN[i];
    const t = time * d.sp;
    let y = ((d.y + t) % 820) - 50;
    let x = d.x - y * 0.11;
    if (x < -40) x += 1400;
    const scale = d.layer === 0 ? 0.55 : d.layer === 1 ? 1 : 1.5;
    const len = d.len * scale * (0.7 + intensity * 0.5);
    ctx.strokeStyle = `rgba(196,230,244,${d.a * (0.35 + intensity * 0.65)})`;
    ctx.lineWidth = d.w * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.15, y + len);
    ctx.stroke();
    if (d.layer === 2 && intensity > 0.6) {
      ctx.strokeStyle = `rgba(220,244,255,${d.a * 0.3})`;
      ctx.lineWidth = d.w * 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * 0.12, y + len);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Splashes along the near touchline and puddles.
  if (intensity > 0.5) {
    const n = Math.floor(intensity * 90);
    for (let i = 0; i < n; i++) {
      const p = RAIN[(i * 7 + 13) % RAIN.length];
      const x = ((p.x + time * 40) % 1320 + 1320) % 1320 - 20;
      const y = 470 + ((p.y + time * 90) % 230);
      const r = 1 + ((i * 13) % 7) * 0.35;
      ctx.strokeStyle = `rgba(200,238,248,${0.12 + (i % 4) * 0.04})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 2.2, r * 0.55, 0, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
  }

  if (state.lensRain) {
    ctx.save();
    for (const d of LENS) {
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.2);
      g.addColorStop(0, `rgba(225,245,255,${d.a})`);
      g.addColorStop(0.55, `rgba(160,205,225,${d.a * 0.5})`);
      g.addColorStop(1, 'rgba(150,200,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(d.x - d.r * 0.35, d.y - d.r * 0.4, d.r * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawConfetti(ctx, w, h, state, time) {
  const amount = state.emotion?.confetti || 0;
  if (amount <= 0.02) return;
  const n = Math.floor(CONFETTI.length * Math.min(1, amount));
  ctx.save();
  for (let i = 0; i < n; i++) {
    const c = CONFETTI[i];
    let y = c.y + c.vy * time + Math.sin(time * 1.7 + c.phase) * 18;
    y = ((y + 600) % 1240) - 300;
    const x = c.x + c.vx * time + Math.sin(time * 1.1 + c.phase) * 26;
    if (y < -40 || y > h + 40) continue;
    ctx.translate(x, y);
    ctx.rotate(c.rot + c.vr * time);
    ctx.fillStyle = c.c;
    ctx.globalAlpha = Math.min(1, amount) * 0.92;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, Math.max(1.5, c.h * Math.abs(Math.cos(time * 2 + c.phase))));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}

export function drawHaze(ctx, w, h, state) {
  const g = ctx.createLinearGradient(0, 120, 0, 470);
  g.addColorStop(0, 'rgba(120,170,200,0.10)');
  g.addColorStop(0.5, 'rgba(90,140,170,0.045)');
  g.addColorStop(1, 'rgba(80,120,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 90, w, 420);
  // Goal-mouth mist catches the floodlights.
  if (state.goalMist) {
    const mg = ctx.createRadialGradient(w * 0.7, h * 0.55, 10, w * 0.7, h * 0.55, 280);
    mg.addColorStop(0, 'rgba(190,225,240,0.10)');
    mg.addColorStop(1, 'rgba(190,225,240,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, w, h);
  }
}

export function drawVignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h * 0.46, h * 0.3, w / 2, h * 0.5, h * 0.92);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.65, 'rgba(0,4,8,0.18)');
  g.addColorStop(1, 'rgba(0,3,6,0.62)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const top = ctx.createLinearGradient(0, 0, 0, 100);
  top.addColorStop(0, 'rgba(0,4,8,0.5)');
  top.addColorStop(1, 'rgba(0,4,8,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, 110);
}

export function drawGrain(ctx, w, h, alpha = 0.035) {
  const g = grain();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(g, 0, 0, w, h);
  ctx.restore();
}

export function drawFlash(ctx, w, h, amount) {
  if (amount <= 0) return;
  ctx.fillStyle = `rgba(225,245,255,${Math.min(0.22, amount * 0.07)})`;
  ctx.fillRect(0, 0, w, h);
}

export function drawGoalBurst(ctx, w, h, x, y, amount) {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, 180 * amount);
  g.addColorStop(0, 'rgba(255,245,200,0.22)');
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
