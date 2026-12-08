// The Tempest Cup stadium at night: steep stands, a wall of rain-soaked
// supporters, roof trusses and four floodlight towers with volumetric beams.
import { makeRng } from './rng.js';
import { add, line3 } from './math3d.js';

const rng = makeRng(20261207);
const CROWD = [];
const CROWD_COLORS = ['#5d7d8f', '#8a6f61', '#435b74', '#7b5766', '#9a8a6a', '#365a63', '#6d6a92', '#a2947a', '#4a6472', '#7d4f5e'];
for (let i = 0; i < 3600; i++) {
  const side = i % 5;
  let x, y, z;
  if (side === 0) {
    x = -70 + rng.next() * 140;
    y = 46 + rng.next() * 24;
    z = 3 + (y - 46) * 0.72 + rng.next() * 0.8;
  } else if (side === 1) {
    x = -70 + rng.next() * 140;
    y = -46 - rng.next() * 22;
    z = 3 + (Math.abs(y) - 46) * 0.72 + rng.next() * 0.8;
  } else if (side === 2) {
    y = -38 + rng.next() * 76;
    x = -68 - rng.next() * 8;
    z = 2 + (Math.abs(x) - 68) * 0.9 + rng.next() * 0.8;
  } else if (side === 3) {
    y = -38 + rng.next() * 76;
    x = 68 + rng.next() * 8;
    z = 2 + (Math.abs(x) - 68) * 0.9 + rng.next() * 0.8;
  } else {
    x = -60 + rng.next() * 120;
    y = 54 + rng.next() * 12;
    z = 18 + rng.next() * 2;
  }
  CROWD.push({ x, y, z, c: rng.pick(CROWD_COLORS), s: rng.range(0.7, 1.5), flash: rng.next() < 0.014, ph: rng.next() * 6.28 });
}

const LIGHTS = [
  { x: -62, y: 60, z: 38 }, { x: 62, y: 60, z: 38 },
  { x: -62, y: -58, z: 38 }, { x: 62, y: -58, z: 38 },
];

export function drawSky(ctx, w, h, state) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#02050c');
  g.addColorStop(0.45, '#071227');
  g.addColorStop(0.78, '#0a1a2c');
  g.addColorStop(1, '#071019');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Torn storm cloud bands, deliberately low over the roof line.
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 5; i++) {
    const y = 40 + i * 42;
    const grad = ctx.createLinearGradient(0, y, w, y + 40);
    grad.addColorStop(0, 'rgba(30,56,82,0)');
    grad.addColorStop(0.45, 'rgba(46,78,105,0.5)');
    grad.addColorStop(1, 'rgba(20,40,62,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(w * (0.5 + Math.sin(i) * 0.2), y, w * 0.55, 26, -0.03, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Far city glow.
  const glow = ctx.createRadialGradient(w * 0.5, 230, 20, w * 0.5, 230, 560);
  glow.addColorStop(0, 'rgba(98,140,160,0.10)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  void state;
}

function tierQuad(ctx, cam, pts, fill) {
  const q = pts.map((p) => cam.project(p));
  if (q.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(q[0].x, q[0].y);
  for (let i = 1; i < q.length; i++) ctx.lineTo(q[i].x, q[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawStands(ctx, cam, state) {
  // Far touchline stand: three stacked concrete tiers.
  const tiers = [
    { y0: 42, y1: 56, z0: 1.5, z1: 12, c0: '#0c1a26', c1: '#132635' },
    { y0: 56, y1: 70, z0: 12, z1: 25, c0: '#101f2c', c1: '#172c3d' },
    { y0: 70, y1: 82, z0: 25, z1: 36, c0: '#0b1722', c1: '#122433' },
  ];
  for (const t of tiers) {
    tierQuad(ctx, cam, [
      { x: -78, y: t.y0, z: t.z0 }, { x: 78, y: t.y0, z: t.z0 },
      { x: 78, y: t.y1, z: t.z1 }, { x: -78, y: t.y1, z: t.z1 },
    ], t.c0);
    // Rows and aisle breaks.
    for (let r = 0; r < 7; r++) {
      const f = (r + 1) / 7;
      tierQuad(ctx, cam, [
        { x: -78, y: t.y0 + (t.y1 - t.y0) * f, z: t.z0 + (t.z1 - t.z0) * f },
        { x: 78, y: t.y0 + (t.y1 - t.y0) * f, z: t.z0 + (t.z1 - t.z0) * f },
        { x: 78, y: t.y0 + (t.y1 - t.y0) * (f + 0.02), z: t.z0 + (t.z1 - t.z0) * (f + 0.02) },
        { x: -78, y: t.y0 + (t.y1 - t.y0) * (f + 0.02), z: t.z0 + (t.z1 - t.z0) * (f + 0.02) },
      ], r % 2 ? 'rgba(4,10,16,0.28)' : 'rgba(70,100,118,0.08)');
    }
  }
  // End stands.
  for (const sx of [-1, 1]) {
    for (const t of [
      { y0: -72, y1: 72, x0: 60, x1: 71, z0: 1.5, z1: 13 },
      { y0: -72, y1: 72, x0: 71, x1: 80, z0: 13, z1: 25 },
    ]) {
      tierQuad(ctx, cam, [
        { x: sx * t.x0, y: t.y0, z: t.z0 }, { x: sx * t.x0, y: t.y1, z: t.z0 },
        { x: sx * t.x1, y: t.y1, z: t.z1 }, { x: sx * t.x1, y: t.y0, z: t.z1 },
      ], '#0c1a26');
    }
  }

  // Crowd: tiny colour chips with occasional phone flashes.
  const t = state.time || 0;
  for (let i = 0; i < CROWD.length; i++) {
    const c = CROWD[i];
    const p = cam.project(c);
    if (!p || p.x < -20 || p.x > 1300 || p.y < 30 || p.y > 620) continue;
    const bob = Math.sin(t * 2.6 + c.ph) * 0.6;
    const size = Math.max(1.1, Math.min(3.6, p.s * c.s * 0.55));
    ctx.fillStyle = c.c;
    ctx.fillRect(p.x, p.y + bob, size, size * 1.5);
    if (c.flash) {
      ctx.fillStyle = `rgba(235,248,255,${0.35 + 0.35 * Math.sin(t * 9 + c.ph)})`;
      ctx.fillRect(p.x - 1, p.y - 1, size + 2, size + 2);
    }
  }

  // Roof canopy and truss over the far stand.
  const roof = [
    { x: -82, y: 78, z: 39 }, { x: 82, y: 78, z: 39 },
    { x: 82, y: 55, z: 42 }, { x: -82, y: 55, z: 42 },
  ];
  tierQuad(ctx, cam, roof, 'rgba(5,12,20,0.92)');
  for (let x = -78; x <= 78; x += 13) {
    line3(ctx, cam, { x, y: 55, z: 42 }, { x, y: 78, z: 39 }, 'rgba(48,76,94,0.5)', 1);
    line3(ctx, cam, { x, y: 55, z: 36 }, { x, y: 55, z: 42 }, 'rgba(42,66,82,0.5)', 1);
  }
  line3(ctx, cam, { x: -82, y: 55, z: 42 }, { x: 82, y: 55, z: 42 }, 'rgba(100,150,170,0.45)', 1.5);
  line3(ctx, cam, { x: -82, y: 78, z: 39 }, { x: 82, y: 78, z: 39 }, 'rgba(30,52,68,0.6)', 1);

  // LED ribbon under the upper tier.
  drawRibbon(ctx, cam, 43.4, 2.4, 1.0, ['#0d3a3a', '#071c28']);
  drawRibbonText(ctx, cam, 43.0, 2.55);
}

function drawRibbon(ctx, cam, y, z, h, colors) {
  const pts = [
    { x: -54, y, z }, { x: 54, y, z },
    { x: 54, y, z: z + h }, { x: -54, y, z: z + h },
  ];
  tierQuad(ctx, cam, pts, colors[0]);
  for (let i = -5; i <= 5; i += 2) {
    tierQuad(ctx, cam, [
      { x: i * 10, y: y - 0.01, z }, { x: (i + 1.6) * 10, y: y - 0.01, z },
      { x: (i + 1.6) * 10, y: y - 0.01, z: z + h }, { x: i * 10, y: y - 0.01, z: z + h },
    ], 'rgba(30,180,160,0.08)');
  }
}

function drawRibbonText(ctx, cam, y, z) {
  const labels = ['TEMPEST CUP FINAL', 'STORMWAKE', 'NIGHTHOLLOW', 'MAKEFUN', 'RIDE THE STORM'];
  for (let i = 0; i < labels.length; i++) {
    const x = -48 + i * 22;
    const p = cam.project({ x, y, z: z + 0.35 });
    if (!p) continue;
    const size = Math.max(5, Math.min(12, p.s * 0.5));
    ctx.font = `700 ${size}px "Arial Narrow", Arial, sans-serif`;
    ctx.fillStyle = i % 2 ? 'rgba(218,238,255,0.72)' : 'rgba(95,255,230,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], p.x, p.y);
  }
}

export function drawFloodlights(ctx, cam, state) {
  // Beams first, behind the pitch action.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) {
    const top = cam.project({ x: L.x, y: L.y, z: L.z });
    const foot = cam.project({ x: L.x * 0.15, y: 0, z: 0 });
    if (top && foot) {
      const g = ctx.createLinearGradient(top.x, top.y, foot.x, foot.y);
      g.addColorStop(0, 'rgba(150,220,255,0.16)');
      g.addColorStop(0.4, 'rgba(110,190,235,0.055)');
      g.addColorStop(1, 'rgba(80,160,220,0)');
      ctx.fillStyle = g;
      const spread = Math.max(40, top.s * 6);
      ctx.beginPath();
      ctx.moveTo(top.x - spread * 0.5, top.y);
      ctx.lineTo(top.x + spread * 0.5, top.y);
      ctx.lineTo(foot.x + spread * 2.4, foot.y);
      ctx.lineTo(foot.x - spread * 2.4, foot.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Towers and lamp grids.
  for (const L of LIGHTS) {
    const base = cam.project({ x: L.x, y: L.y, z: 5 });
    const top = cam.project({ x: L.x, y: L.y, z: L.z });
    if (!base || !top) continue;
    ctx.strokeStyle = 'rgba(38,62,78,0.95)';
    ctx.lineWidth = Math.max(2, base.s * 0.45);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    // Lamp rig.
    const rigW = Math.max(18, top.s * 4.6);
    const rigH = Math.max(10, top.s * 2.4);
    ctx.fillStyle = '#0a141d';
    ctx.fillRect(top.x - rigW / 2 - 2, top.y - rigH / 2 - 2, rigW + 4, rigH + 4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const lx = top.x - rigW / 2 + (c + 0.5) * (rigW / 4);
        const ly = top.y - rigH / 2 + (r + 0.5) * (rigH / 3);
        const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(5, rigW * 0.3));
        glow.addColorStop(0, 'rgba(255,255,240,1)');
        glow.addColorStop(0.25, 'rgba(210,240,255,0.9)');
        glow.addColorStop(1, 'rgba(140,210,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(lx, ly, Math.max(5, rigW * 0.3), 0, Math.PI * 2); ctx.fill();
      }
    }
    // Lens haze.
    const haze = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, rigW * 2.6);
    haze.addColorStop(0, 'rgba(190,235,255,0.16)');
    haze.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = haze;
    ctx.beginPath(); ctx.arc(top.x, top.y, rigW * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  void state;
}

export function drawAdBoards(ctx, cam, state) {
  const tone = state.time ? state.time : 0;
  for (const side of [-1, 1]) {
    for (let i = -5; i < 5; i++) {
      const x0 = i * 11, x1 = x0 + 10.4;
      const y = side * 36.2;
      const z0 = 0.1, z1 = 1.25;
      const pts = [
        { x: x0, y, z: z0 }, { x: x1, y, z: z0 },
        { x: x1, y, z: z1 }, { x: x0, y, z: z1 },
      ];
      const q = pts.map((p) => cam.project(p));
      if (q.some((p) => !p)) continue;
      ctx.beginPath();
      ctx.moveTo(q[0].x, q[0].y); for (let k = 1; k < q.length; k++) ctx.lineTo(q[k].x, q[k].y);
      ctx.closePath();
      ctx.fillStyle = i % 3 === 0 ? '#062c2c' : i % 3 === 1 ? '#1a0f2b' : '#0b1a2a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,220,210,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const mid = cam.project({ x: (x0 + x1) / 2, y, z: 0.7 });
      if (mid && mid.s > 9) {
        const label = i % 3 === 0 ? 'TEMPEST CUP' : i % 3 === 1 ? (i < 0 ? 'STORMWAKE' : 'NIGHTHOLLOW') : 'MAKEFUN';
        ctx.font = `700 ${Math.min(11, mid.s * 0.45)}px "Arial Narrow", Arial, sans-serif`;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(130,255,235,0.8)' : 'rgba(220,210,255,0.7)';
        ctx.textAlign = 'center';
        ctx.fillText(label, mid.x, mid.y);
      }
    }
  }
  void tone;
}

export { LIGHTS };
