// Wet night pitch: mown bands, standing water, touchlines, goals and the
// offside line. Everything is projected through the same camera as the actors.
import { PITCH } from './config.js';
import { line3 } from './math3d.js';

const PUDDLES = [
  { x: -31, y: 12, rx: 7.2, ry: 3.2, a: 0.5 },
  { x: 24, y: -18, rx: 9.4, ry: 3.8, a: 0.42 },
  { x: 44.5, y: 3, rx: 5.2, ry: 2.4, a: 0.55 },
  { x: 46.5, y: 18, rx: 3.8, ry: 2.0, a: 0.5 },
  { x: -45, y: -5, rx: 5.6, ry: 2.5, a: 0.48 },
  { x: 2, y: 24, rx: 8.8, ry: 2.8, a: 0.38 },
  { x: -8, y: -27, rx: 6.0, ry: 2.3, a: 0.4 },
];

export function pitchCorners(expand = 0) {
  return [
    { x: -PITCH.L / 2 - expand, y: -PITCH.W / 2 - expand },
    { x: PITCH.L / 2 + expand, y: -PITCH.W / 2 - expand },
    { x: PITCH.L / 2 + expand, y: PITCH.W / 2 + expand },
    { x: -PITCH.L / 2 - expand, y: PITCH.W / 2 + expand },
  ];
}

export function pitchPath(ctx, cam, expand = 0) {
  const pts = pitchCorners(expand).map((p) => cam.project(p));
  if (pts.some((p) => !p)) return false;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  return true;
}

export function drawPitch(ctx, cam, state) {
  // Run-off and technical area.
  if (pitchPath(ctx, cam, 7)) {
    const g = ctx.createLinearGradient(0, 180, 0, 720);
    g.addColorStop(0, '#0b1a20');
    g.addColorStop(1, '#132b2c');
    ctx.fillStyle = g;
    ctx.fill();
  }

  if (!pitchPath(ctx, cam, 0)) return;
  const g = ctx.createLinearGradient(0, 140, 0, 720);
  g.addColorStop(0, '#1a5e42');
  g.addColorStop(0.45, '#1a6848');
  g.addColorStop(1, '#155539');
  ctx.fillStyle = g;
  ctx.fill();

  // Mown bands across the pitch.
  ctx.save();
  pitchPath(ctx, cam, 0);
  ctx.clip();
  for (let i = 0; i < 16; i++) {
    const x0 = -PITCH.L / 2 + (i * PITCH.L) / 16;
    const x1 = x0 + PITCH.L / 16;
    const q = [
      { x: x0, y: -PITCH.W / 2 }, { x: x1, y: -PITCH.W / 2 },
      { x: x1, y: PITCH.W / 2 }, { x: x0, y: PITCH.W / 2 },
    ].map((p) => cam.project(p));
    if (q.some((p) => !p)) continue;
    ctx.beginPath();
    ctx.moveTo(q[0].x, q[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(q[k].x, q[k].y);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(70,190,130,0.055)' : 'rgba(2,28,24,0.075)';
    ctx.fill();
  }

  // Standing water: dark pools with a cold sky reflection.
  for (const pd of PUDDLES) {
    const c = cam.project({ x: pd.x, y: pd.y, z: 0.02 });
    if (!c) continue;
    const ex = pd.rx * c.s, ey = pd.ry * c.s * 0.36;
    const wg = ctx.createRadialGradient(c.x - ex * 0.2, c.y - ey * 0.2, 1, c.x, c.y, Math.max(ex, 2));
    wg.addColorStop(0, `rgba(150,205,225,${pd.a * 0.55})`);
    wg.addColorStop(0.55, `rgba(28,70,88,${pd.a})`);
    wg.addColorStop(1, 'rgba(8,26,34,0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, ex, ey, 0.02, 0, Math.PI * 2);
    ctx.fill();
    // Broken highlight along the top edge.
    ctx.strokeStyle = `rgba(190,235,245,${pd.a * 0.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, ex * 0.86, ey * 0.72, 0.02, Math.PI * 1.05, Math.PI * 1.8);
    ctx.stroke();
  }

  // Long floodlight reflections smeared by the wet surface.
  const sheen = ctx.createLinearGradient(0, 170, 0, 680);
  sheen.addColorStop(0, 'rgba(175,225,235,0.10)');
  sheen.addColorStop(0.4, 'rgba(150,215,220,0.035)');
  sheen.addColorStop(1, 'rgba(140,210,220,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 120, 1280, 600);
  for (const sx of [0.18, 0.4, 0.62, 0.83]) {
    const rg = ctx.createLinearGradient(0, 170, 0, 620);
    rg.addColorStop(0, 'rgba(200,245,255,0.13)');
    rg.addColorStop(0.7, 'rgba(150,225,240,0.03)');
    rg.addColorStop(1, 'rgba(150,225,240,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(1280 * sx - 28, 160);
    ctx.lineTo(1280 * sx + 28, 160);
    ctx.lineTo(1280 * sx + 150, 640);
    ctx.lineTo(1280 * sx - 190, 640);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Markings.
  const white = 'rgba(235,248,244,0.86)';
  const w = (x, y, a, b, c, d, width = 1.7) => {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: 0 };
    const p = cam.project(mid);
    const lw = p ? Math.max(1, Math.min(3.4, width * (p.s / 18))) : 1;
    line3(ctx, cam, a, b, c || white, lw);
    void x; void y; void d;
  };
  const L = PITCH.L / 2, W = PITCH.W / 2;
  // Touchlines and goal lines.
  w(0, 0, { x: -L, y: -W, z: 0 }, { x: L, y: -W, z: 0 });
  w(0, 0, { x: -L, y: W, z: 0 }, { x: L, y: W, z: 0 });
  w(0, 0, { x: -L, y: -W, z: 0 }, { x: -L, y: W, z: 0 });
  w(0, 0, { x: L, y: -W, z: 0 }, { x: L, y: W, z: 0 });
  // Halfway line and centre circle.
  w(0, 0, { x: 0, y: -W, z: 0 }, { x: 0, y: W, z: 0 });
  arc(ctx, cam, 0, 0, PITCH.CENTER_R, white);
  const spot = cam.project({ x: 0, y: 0, z: 0.01 });
  if (spot) {
    ctx.fillStyle = white;
    ctx.beginPath(); ctx.ellipse(spot.x, spot.y, Math.max(1.4, spot.s * 0.1), Math.max(1, spot.s * 0.05), 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const side of [-1, 1]) {
    const gx = side * L;
    const boxX = gx - side * PITCH.PEN_DEPTH;
    // Penalty area.
    w(0, 0, { x: boxX, y: -PITCH.PEN_WIDTH / 2, z: 0 }, { x: gx, y: -PITCH.PEN_WIDTH / 2, z: 0 });
    w(0, 0, { x: boxX, y: PITCH.PEN_WIDTH / 2, z: 0 }, { x: gx, y: PITCH.PEN_WIDTH / 2, z: 0 });
    w(0, 0, { x: boxX, y: -PITCH.PEN_WIDTH / 2, z: 0 }, { x: boxX, y: PITCH.PEN_WIDTH / 2, z: 0 });
    // Six-yard box.
    const sixX = gx - side * PITCH.SIX_DEPTH;
    w(0, 0, { x: sixX, y: -PITCH.SIX_WIDTH / 2, z: 0 }, { x: sixX, y: PITCH.SIX_WIDTH / 2, z: 0 });
    w(0, 0, { x: sixX, y: -PITCH.SIX_WIDTH / 2, z: 0 }, { x: gx, y: -PITCH.SIX_WIDTH / 2, z: 0 });
    w(0, 0, { x: sixX, y: PITCH.SIX_WIDTH / 2, z: 0 }, { x: gx, y: PITCH.SIX_WIDTH / 2, z: 0 });
    // Penalty spot and arc.
    const px = gx - side * 11;
    const ps = cam.project({ x: px, y: 0, z: 0.01 });
    if (ps) { ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(ps.x, ps.y, 2, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
    const a0 = side > 0 ? Math.PI * 0.72 : -Math.PI * 0.28;
    arc(ctx, cam, px, 0, 9.15, white, a0, a0 + Math.PI * 0.56, 26);
    // Corner arcs.
    for (const sy of [-1, 1]) {
      const cx = gx, cy = sy * W;
      const start = side > 0 ? (sy > 0 ? Math.PI * 0.5 : Math.PI) : (sy > 0 ? 0 : Math.PI * 1.5);
      arc(ctx, cam, cx, cy, 1.0, white, start, start + Math.PI / 2, 8);
    }
  }
  // Offside line, only while a flag is live.
  if (state.offsideLine) {
    const ox = state.offsideLine.x;
    line3(ctx, cam, { x: ox, y: -W, z: 0.03 }, { x: ox, y: W, z: 0.03 }, 'rgba(255,196,72,0.7)', 2, [7, 6]);
  }
  void state;
}

function arc(ctx, cam, cx, cy, r, color, a0 = 0, a1 = Math.PI * 2, steps = 40) {
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    const p = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, z: 0 };
    if (prev) {
      const m = cam.project(prev);
      const lw = m ? Math.max(1, Math.min(3.4, 1.7 * (m.s / 18))) : 1;
      line3(ctx, cam, prev, p, color, lw);
    }
    prev = p;
  }
}

export function drawGoalFrames(ctx, cam, state, phase = 'posts') {
  for (const side of [-1, 1]) {
    const gx = side * PITCH.L / 2;
    const back = gx + side * 1.9;
    const hw = PITCH.GOAL_W / 2;
    if (phase === 'net') {
      const netColor = 'rgba(205,235,240,0.20)';
      // Back mesh.
      for (let i = 0; i <= 8; i++) {
        const y = -hw + (i * PITCH.GOAL_W) / 8;
        line3(ctx, cam, { x: back, y, z: 0.05 }, { x: back, y, z: PITCH.GOAL_H }, netColor, 0.8);
      }
      for (let j = 0; j <= 5; j++) {
        const z = (j * PITCH.GOAL_H) / 5;
        line3(ctx, cam, { x: back, y: -hw, z }, { x: back, y: hw, z }, netColor, 0.8);
      }
      // Side mesh.
      for (const sy of [-1, 1]) {
        for (let j = 0; j <= 5; j++) {
          const z = (j * PITCH.GOAL_H) / 5;
          line3(ctx, cam, { x: gx, y: sy * hw, z }, { x: back, y: sy * hw, z }, netColor, 0.7);
        }
        for (let i = 0; i <= 4; i++) {
          const x = gx + side * (i * 1.9) / 4;
          line3(ctx, cam, { x, y: sy * hw, z: 0.05 }, { x, y: sy * hw, z: PITCH.GOAL_H }, netColor, 0.7);
        }
      }
      // Roof mesh.
      for (let i = 0; i <= 8; i++) {
        const y = -hw + (i * PITCH.GOAL_W) / 8;
        line3(ctx, cam, { x: gx, y, z: PITCH.GOAL_H }, { x: back, y, z: PITCH.GOAL_H }, netColor, 0.7);
      }
      if (state.goalNet === side) {
        const c = cam.project({ x: back, y: 0, z: 1.1 });
        if (c) {
          ctx.strokeStyle = 'rgba(240,255,255,0.45)';
          ctx.lineWidth = 1.2;
          for (let r = 1; r <= 4; r++) {
            ctx.beginPath();
            ctx.ellipse(c.x, c.y, c.s * 0.32 * r, c.s * 0.2 * r, 0, Math.PI * 0.1, Math.PI * 1.1);
            ctx.stroke();
          }
        }
      }
    } else {
      // Posts, crossbar, back stanchions.
      const postW = 3.2;
      line3(ctx, cam, { x: gx, y: -hw, z: 0 }, { x: gx, y: -hw, z: PITCH.GOAL_H }, 'rgba(245,252,255,0.98)', postW);
      line3(ctx, cam, { x: gx, y: hw, z: 0 }, { x: gx, y: hw, z: PITCH.GOAL_H }, 'rgba(245,252,255,0.98)', postW);
      line3(ctx, cam, { x: gx, y: -hw, z: PITCH.GOAL_H }, { x: gx, y: hw, z: PITCH.GOAL_H }, 'rgba(245,252,255,0.98)', postW);
      line3(ctx, cam, { x: gx, y: -hw, z: 0 }, { x: back, y: -hw, z: 0.05 }, 'rgba(190,225,235,0.5)', 1.4);
      line3(ctx, cam, { x: gx, y: hw, z: 0 }, { x: back, y: hw, z: 0.05 }, 'rgba(190,225,235,0.5)', 1.4);
      line3(ctx, cam, { x: back, y: -hw, z: 0.05 }, { x: back, y: -hw, z: PITCH.GOAL_H }, 'rgba(190,225,235,0.4)', 1.2);
      line3(ctx, cam, { x: back, y: hw, z: 0.05 }, { x: back, y: hw, z: PITCH.GOAL_H }, 'rgba(190,225,235,0.4)', 1.2);
      // Net shadow on the turf.
      const p0 = cam.project({ x: back, y: -hw, z: 0 }), p1 = cam.project({ x: gx, y: hw, z: 0 });
      if (p0 && p1) {
        ctx.fillStyle = 'rgba(2,14,18,0.13)';
        ctx.fillRect(Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.abs(p1.x - p0.x), Math.max(3, Math.abs(p1.y - p0.y)));
      }
    }
  }
}

export function drawSubBox(ctx, cam, state) {
  // Dugout / technical area on the near touchline; bench lives here visually.
  const y = -PITCH.W / 2 - 5.5;
  for (let i = 0; i < 5; i++) {
    const x = -8 + i * 3.1;
    const p = cam.project({ x, y, z: 0 });
    if (!p) continue;
    const h = Math.max(8, p.s * 1.1);
    ctx.fillStyle = i === 0 ? 'rgba(60,220,200,0.32)' : 'rgba(200,230,240,0.18)';
    ctx.fillRect(p.x - h * 0.4, p.y - h * 0.5, h * 0.8, h * 0.5);
    ctx.fillStyle = 'rgba(10,24,30,0.8)';
    ctx.fillRect(p.x - h * 0.42, p.y - h * 0.12, h * 0.84, h * 0.14);
  }
  void state;
}
