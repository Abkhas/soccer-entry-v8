// Minimal 3D maths and a perspective camera. The game projects its own
// stadium geometry into the 2D canvas; no external engine or assets.
import { clamp } from './rng.js';

export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export const norm = (a) => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

export class Camera {
  constructor() {
    this.pos = v3(0, -55, 30);
    this.target = v3(0, 0, 0);
    this.fov = 48;
    this.w = 1280;
    this.h = 720;
    this.scaleBase = this.h / 2 / Math.tan((this.fov * Math.PI) / 360);
    this.set(this.pos, this.target, this.fov);
  }
  set(pos, target, fov = this.fov) {
    this.pos = { ...pos };
    this.target = { ...target };
    this.fov = fov;
    this.forward = norm(sub(this.target, this.pos));
    this.right = norm(cross(this.forward, v3(0, 0, 1)));
    this.up = cross(this.right, this.forward);
    this.scaleBase = this.h / 2 / Math.tan((this.fov * Math.PI) / 360);
    this.focal = this.scaleBase;
    return this;
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.scaleBase = this.h / 2 / Math.tan((this.fov * Math.PI) / 360);
    this.focal = this.scaleBase;
  }
  // Projects a world point. Returns screen x/y, camera-space depth and the
  // number of pixels one world metre covers at that depth.
  project(p) {
    const rx = p.x - this.pos.x, ry = p.y - this.pos.y, rz = p.z - this.pos.z;
    const depth = rx * this.forward.x + ry * this.forward.y + rz * this.forward.z;
    if (depth < 0.35) return null;
    const sx = rx * this.right.x + ry * this.right.y + rz * this.right.z;
    const sy = rx * this.up.x + ry * this.up.y + rz * this.up.z;
    const s = this.scaleBase / depth;
    return {
      x: this.w / 2 + sx * s,
      y: this.h / 2 - sy * s,
      depth,
      s,
      px: s,
    };
  }
  projectRay(p) {
    return this.project(p);
  }
  groundAt(sx, sy) {
    // Intersect a screen ray with the z=0 plane (used for mouse aiming).
    const nx = (sx - this.w / 2) / this.scaleBase;
    const ny = -(sy - this.h / 2) / this.scaleBase;
    const dir = norm(add(add(mul(this.right, nx), mul(this.up, ny)), this.forward));
    if (dir.z >= -0.001) return null;
    const t = -this.pos.z / dir.z;
    return { x: this.pos.x + dir.x * t, y: this.pos.y + dir.y * t };
  }
}

export function projectPoly(ctx, cam, points, fill, stroke, lineWidth = 1) {
  const pts = [];
  for (const p of points) {
    const q = cam.project(p);
    if (!q) return;
    pts.push(q);
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

export function line3(ctx, cam, a, b, color, width = 1, dash = null) {
  const p = cam.project(a), q = cam.project(b);
  if (!p || !q) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(q.x, q.y);
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

export const clampWorld = (p) => {
  p.x = clamp(p.x, -56.5, 56.5);
  p.y = clamp(p.y, -37, 37);
  return p;
};
