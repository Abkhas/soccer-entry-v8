// Match simulation. 11-a-side, full pitch, wet-ball physics, offside line,
// fatigue, injuries, bench, tactics and a complete extra-time/shootout path.
import { PITCH, TEAMS, SQUADS, FORMATION_SHAPES, TACTICS, WEATHER, STORY, MOMENTUM, SET_PIECES } from './config.js';
import { makeRng, clamp as cl, lerp } from './rng.js';

const HALF_LEN = 45;
const ET_LEN = 15;

export const attackDir = (team) => (team === 'sw' ? 1 : -1);
export const ownGoalX = (team) => (team === 'sw' ? -PITCH.L / 2 : PITCH.L / 2);
export const targetGoalX = (team) => (team === 'sw' ? PITCH.L / 2 : -PITCH.L / 2);

export function weatherAt(minute) {
  for (let i = 1; i < WEATHER.length; i++) {
    if (minute <= WEATHER[i].m) {
      const a = WEATHER[i - 1], b = WEATHER[i];
      const t = cl((minute - a.m) / Math.max(1, b.m - a.m), 0, 1);
      return {
        v: lerp(a.v, b.v, t),
        label: b.label,
        phase: b.v >= 0.9 ? 'DOWNPOUR' : b.v >= 0.6 ? 'HEAVY RAIN' : 'LIGHT RAIN',
      };
    }
  }
  return { v: 0.86, label: 'HEAVY RAIN', phase: 'HEAVY RAIN' };
}

export function momentumAt(minute) {
  let value = 0, swing = MOMENTUM[0];
  for (const m of MOMENTUM) {
    if (m.m <= minute) { value = m.v; swing = m; }
  }
  return { value, swing };
}

export function createPlayers(team, formation) {
  const squad = SQUADS[team];
  const shape = FORMATION_SHAPES[formation];
  return squad.xi.map((d, i) => {
    const slot = shape[i] || shape[shape.length - 1];
    const home = slotHome(team, slot[1], slot[2]);
    return {
      team, idx: i, no: d.no, name: d.name, role: d.role,
      home, pos: { ...home }, vel: { x: 0, y: 0 },
      facing: attackDir(team) > 0 ? 0 : Math.PI,
      stamina: d.stam62, staminaStart: d.stam62, anim: 0,
      onPitch: true, injured: false, yellow: 0, hasBall: false,
      selected: false, runPhase: i * 0.7, base: d,
    };
  });
}

function slotHome(team, depth, lateral) {
  const x = ownGoalX(team) + attackDir(team) * depth;
  return { x, y: lateral * (team === 'sw' ? 1 : -1) };
}

export function createMatch(seed = 1, story = true) {
  const sw = createPlayers('sw', '4-3-3');
  const nh = createPlayers('nh', '4-4-2');
  const players = [...sw, ...nh];
  const state = {
    seed, rng: makeRng(seed), story,
    players, bench: {
      sw: SQUADS.sw.bench.map((b) => ({ ...b })),
      nh: SQUADS.nh.bench.map((b) => ({ ...b })),
    },
    score: [0, 0], shots: [0, 0], onTarget: [0, 0], saves: [0, 0],
    fouls: [0, 0], corners: [0, 0], offsides: [0, 0], possessionTicks: [1, 1],
    minute: 0, phase: 'kickoff', half: 1, added: 0,
    ball: { pos: { x: 0, y: 0, z: 0.12 }, vel: { x: 0, y: 0, z: 0 }, owner: null, lastTouch: null, cooldown: 0, trail: [], spin: 0 },
    formation: { sw: '4-3-3', nh: '4-4-2' },
    tactics: { sw: 'press', nh: 'counter' },
    setPiece: 0, setPieceState: null, offsideLine: null, offsideFlag: false,
    emotion: { goal: 0, var: 0, injury: 0, halftime: 0, fulltime: 0, confetti: 0, flash: 0, banner: null, bannerTime: 0 },
    cam: { pos: { x: 0, y: -48, z: 25 }, target: { x: 0, y: 0, z: 0 }, fov: 46 },
    controlled: 8, paused: false, speed: 1, storyFired: {},
    events: [], crowd: 82, lastGoalTeam: null,
    result: null, pens: null, seen: {},
    staminaDirty: false, varCheck: null, injuryPrompt: null, subsMade: { sw: 0, nh: 0 },
  };
  state.ball.pos = { x: 0, y: 0, z: 0.12 };
  return state;
}

export function reflowFormation(state, team, formation) {
  state.formation[team] = formation;
  const shape = FORMATION_SHAPES[formation];
  const squad = SQUADS[team];
  const list = state.players.filter((p) => p.team === team && p.onPitch);
  // Keep the goalkeeper in goal; slot everyone else by role affinity, then order.
  const order = squad.xi.filter((d) => list.some((p) => p.no === d.no));
  const active = order.map((d) => list.find((p) => p.no === d.no)).filter(Boolean);
  const benchNames = ['Toma Ives', 'Cas Voss'];
  if (team === 'sw' && formation === '3-5-2') {
    const preferred = ['Orin Vask', 'Ilya Rooke', 'Soren Pike', 'Nils Aro', 'Bram Kestrel', 'Toma Ives', 'Ivo Marchetti', 'Cas Voss', 'Joss Vane', 'Dain Ibarra', 'Milo Stray'];
    active.sort((a, b) => preferred.indexOf(a.name) - preferred.indexOf(b.name));
  }
  active.forEach((p, i) => {
    const slot = shape[i] || shape[shape.length - 1];
    p.home = slotHome(team, slot[1], slot[2]);
  });
  void benchNames;
}

function event(state, minute, team, text, kind = 'info') {
  state.events.unshift({ minute, team, text, kind });
  if (state.events.length > 40) state.events.pop();
}
export { event };

export function setBanner(state, text, sub = '', team = null, seconds = 3.2) {
  state.emotion.banner = { text, sub, team };
  state.emotion.bannerTime = seconds;
}

export function kickoff(state, team = 'sw') {
  state.ball.pos = { x: 0, y: 0, z: 0.12 };
  state.ball.vel = { x: 0, y: 0, z: 0 };
  state.ball.owner = null;
  state.ball.lastTouch = null;
  state.offsideLine = null;
  state.setPieceState = null;
  for (const p of state.players) {
    p.pos = { ...p.home };
    p.vel = { x: 0, y: 0 };
  }
  const taker = state.players.find((p) => p.team === team && p.role === 'ST') || state.players[8];
  if (taker) {
    taker.pos = { x: -attackDir(team) * 0.6, y: 0 };
    state.ball.pos = { x: 0.2 * attackDir(team), y: 0, z: 0.12 };
  }
  state.controlled = state.players.findIndex((p) => p.team === 'sw' && p.role === 'ST');
  state.phase = 'play';
}

export function updateMatch(state, dt, controls) {
  if (state.paused || state.phase === 'fulltime' || state.phase === 'proof') return;
  const speed = controls?.speed ?? state.speed;
  const gameDt = dt * speed;
  if (state.phase === 'halftime' || state.phase === 'injury' || state.phase === 'pens' || state.phase === 'var') {
    if (state.phase === 'pens') updatePens(state, dt);
    return;
  }
  const minuteRate = state.phase === 'extra' ? 4.0 : 3.4;
  state.minute += gameDt * minuteRate;
  state.emotion.goal = Math.max(0, state.emotion.goal - dt);
  state.emotion.var = Math.max(0, state.emotion.var - dt);
  state.emotion.injury = Math.max(0, state.emotion.injury - dt);
  state.emotion.flash = Math.max(0, state.emotion.flash - dt * 2.2);
  state.emotion.confetti = Math.max(0, state.emotion.confetti - dt * 0.22);
  if (state.emotion.bannerTime > 0) state.emotion.bannerTime -= dt;
  if (state.emotion.bannerTime <= 0) state.emotion.banner = null;

  // Weather and crowd.
  const w = weatherAt(state.minute);
  state.rain = w.v;
  state.weather = w;
  state.crowd = lerp(state.crowd, 78 + Math.abs(momentumAt(state.minute).value) * 0.22 + state.emotion.goal * 12, dt * 1.5);
  state.momentumNow = momentumAt(state.minute);

  // Story beats.
  if (state.story) tickStory(state);

  // Move players.
  const userTeam = 'sw';
  const owner = state.ball.owner;
  const controlled = state.players[state.controlled];
  for (const p of state.players) {
    if (!p.onPitch) continue;
    const isUser = p === controlled && p.team === userTeam;
    let tx, ty;
    if (isUser && state.phase === 'play') {
      const ax = controls?.x || 0, ay = controls?.y || 0;
      const len = Math.hypot(ax, ay);
      const speedBase = 6.0 + (controls?.sprint ? 2.6 : 0);
      p.vel.x = len > 0.05 ? (ax / len) * speedBase : 0;
      p.vel.y = len > 0.05 ? (ay / len) * speedBase : 0;
      if (len > 0.05) p.facing = Math.atan2(p.vel.y, p.vel.x);
      p.pos.x += p.vel.x * gameDt;
      p.pos.y += p.vel.y * gameDt;
      p.anim += (Math.hypot(p.vel.x, p.vel.y) * gameDt) / 1.35;
      if (controls?.sprint && len > 0.05) p.stamina -= 7 * gameDt;
      p.pos.x = cl(p.pos.x, -PITCH.L / 2 + 1, PITCH.L / 2 - 1);
      p.pos.y = cl(p.pos.y, -PITCH.W / 2 + 1, PITCH.W / 2 - 1);
      continue;
    }
    const tactic = TACTICS[state.tactics[p.team]];
    const dir = attackDir(p.team);
    const teamHasBall = owner && owner.team === p.team;
    const home = p.home;
    let shiftX = 0, shiftY = 0;
    if (teamHasBall) shiftX = dir * tactic.depth;
    else shiftX = -dir * (p.team === 'nh' ? 2 : 1);
    const ball = state.ball.pos;
    const distBall = Math.hypot(ball.x - p.pos.x, ball.y - p.pos.y);
    const chaser = !teamHasBall && distBall < (p.team === 'sw' ? 18 : 22) && distBall < 14;
    if (chaser) {
      tx = ball.x; ty = ball.y;
    } else if (teamHasBall) {
      tx = home.x + shiftX + (ball.x - home.x) * 0.16;
      ty = home.y + shiftY + (ball.y - home.y) * 0.1;
      if (p.role === 'ST' || p.role === 'AM' || p.role === 'RW' || p.role === 'LW') {
        tx += dir * 5.5; ty += (ball.y - p.home.y) * 0.18;
      }
    } else {
      // Defensive block: fall back toward own goal according to tactic.
      tx = home.x - dir * 3 + (ball.x - home.x) * 0.18;
      ty = home.y + (ball.y - home.y) * 0.35;
    }
    if (owner === p) {
      tx = p.pos.x + dir * 8 + (Math.sin(state.minute * 0.2 + p.idx) * 2);
      ty = p.pos.y + Math.sin(state.minute * 0.35 + p.idx) * 4;
    }
    const dx = tx - p.pos.x, dy = ty - p.pos.y;
    const d = Math.hypot(dx, dy);
    const stamFactor = 0.55 + (p.stamina / 100) * 0.45;
    const sp = (owner === p ? 4.8 : 5.9) * stamFactor * (owner && owner.team !== p.team ? tactic.press : 1);
    if (d > 0.25) {
      p.vel.x = (dx / d) * Math.min(sp, d * 2.2);
      p.vel.y = (dy / d) * Math.min(sp, d * 2.2);
      p.pos.x += p.vel.x * gameDt;
      p.pos.y += p.vel.y * gameDt;
      p.facing = Math.atan2(p.vel.y, p.vel.x);
      p.anim += Math.hypot(p.vel.x, p.vel.y) * gameDt / 1.5;
      p.stamina -= 0.8 * gameDt / (state.phase === 'extra' ? 0.7 : 1);
    } else {
      p.vel.x *= 0.8; p.vel.y *= 0.8;
    }
    p.pos.x = cl(p.pos.x, -PITCH.L / 2 - 4, PITCH.L / 2 + 4);
    p.pos.y = cl(p.pos.y, -PITCH.W / 2 - 4, PITCH.W / 2 + 4);
    p.stamina = cl(p.stamina, 8, 100);
  }

  // Ball.
  const ball = state.ball;
  if (ball.owner) {
    const o = ball.owner;
    const ahead = o.facing;
    ball.pos.x = o.pos.x + Math.cos(ahead) * 0.62;
    ball.pos.y = o.pos.y + Math.sin(ahead) * 0.62;
    ball.pos.z = 0.12;
    ball.vel = { x: o.vel.x, y: o.vel.y, z: 0 };
    if (o.stamina < 22) ball.owner = null;
  } else {
    ball.pos.x += ball.vel.x * gameDt;
    ball.pos.y += ball.vel.y * gameDt;
    ball.pos.z += ball.vel.z * gameDt;
    if (ball.pos.z > 0.12) {
      ball.vel.z -= 9.81 * gameDt;
    } else {
      ball.pos.z = 0.12;
      if (Math.abs(ball.vel.z) > 0.4) ball.vel.z = -ball.vel.z * 0.45;
      else ball.vel.z = 0;
      const wet = state.rain > 0.6 ? 0.995 : 0.987;
      ball.vel.x *= Math.pow(wet, gameDt * 60);
      ball.vel.y *= Math.pow(wet, gameDt * 60);
    }
    ball.trail.unshift({ ...ball.pos });
    if (ball.trail.length > 14) ball.trail.pop();
    if (ball.cooldown > 0) ball.cooldown -= gameDt;
    if (ball.cooldown <= 0) {
      let best = null, bestD = 1.6;
      for (const p of state.players) {
        if (!p.onPitch) continue;
        if (ball.lastTouch === p && ball.trail.length > 1) continue;
        const d = Math.hypot(p.pos.x - ball.pos.x, p.pos.y - ball.pos.y);
        if (d < bestD && ball.pos.z < 1.3) { best = p; bestD = d; }
      }
      if (best) takePossession(state, best);
    }
    // goal / out of bounds
    checkBounds(state);
  }

  // Control handoff when the ball is loose.
  if (!ball.owner) {
    let nearest = null, nd = 9;
    for (const p of state.players) {
      if (p.team !== userTeam || !p.onPitch) continue;
      const d = Math.hypot(p.pos.x - ball.pos.x, p.pos.y - ball.pos.y);
      if (d < nd) { nearest = p; nd = d; }
    }
    if (nearest && controls?.switchNow) state.controlled = state.players.indexOf(nearest);
  }

  // AI on the ball and pressure.
  if (ball.owner) {
    const o = ball.owner;
    state.possessionTicks[o.team === 'sw' ? 0 : 1] += gameDt;
    if (o.team === 'nh' || state.phase === 'extra') aiOnBall(state, o, gameDt);
    // pressure / tackles
    for (const p of state.players) {
      if (p.team === o.team || !p.onPitch) continue;
      const d = Math.hypot(p.pos.x - o.pos.x, p.pos.y - o.pos.y);
      if (d < 1.05) {
        const chance = (0.5 + (TACTICS[state.tactics[p.team]].press - 1) * 0.4) * gameDt;
        if (state.rng.next() < chance) {
          if (state.rng.next() < 0.24) {
            state.fouls[p.team === 'sw' ? 0 : 1]++;
            event(state, state.minute, p.team, `Foul — ${p.name} catches ${o.name}`, 'foul');
            if (state.rng.next() < 0.14) {
              p.yellow++;
              event(state, state.minute, p.team, `Yellow card — ${p.name}`, 'card');
            }
            ball.owner = null;
            ball.pos.x = o.pos.x; ball.pos.y = o.pos.y;
            ball.vel = { x: -attackDir(p.team) * 4, y: (state.rng.next() - 0.5) * 4, z: 2.5 };
            ball.cooldown = 0.4;
          } else {
            takePossession(state, p);
            event(state, state.minute, p.team, `Won back — ${p.name}`, 'tackle');
          }
          break;
        }
      }
    }
  }

  // User actions with the ball.
  const user = state.players[state.controlled];
  if (user && ball.owner === user && state.phase === 'play') {
    if (controls?.pass) {
      passBall(state, user, controls.aim, 0.62);
    } else if (controls?.shootReleased) {
      shootBall(state, user, controls.aim, Math.max(0.32, controls.charge));
    }
  }

  // Fatigue injuries.
  if (Math.floor(state.minute) !== state.seen.lastInjuryCheck) {
    state.seen.lastInjuryCheck = Math.floor(state.minute);
    if (state.story && state.minute > 70.5 && state.minute < 72 && !state.storyFired.injury) {
      fireStoryInjury(state);
    } else {
      for (const p of state.players) {
        if (p.onPitch && p.team === 'sw' && p.stamina < 24 && state.rng.next() < 0.02) {
          p.injured = true;
          state.injuryPrompt = p;
          state.paused = true;
          event(state, state.minute, 'sw', `Injury — ${p.name} needs treatment`, 'injury');
          break;
        }
      }
    }
  }

  // Clock checkpoints.
  if (state.phase === 'play' && state.minute >= 45 && !state.seen.ht) {
    state.seen.ht = true;
    state.minute = 45;
    state.phase = 'halftime';
    event(state, 45, null, 'Half time — STORMWAKE 1-1 NIGHTHOLLOW', 'whistle');
    state.emotion.halftime = 4;
  }
  if (state.phase === 'play' && state.minute >= 90 && !state.seen.ft) {
    state.seen.ft = true;
    if (state.score[0] === state.score[1]) {
      state.phase = 'extra';
      state.minute = 90;
      event(state, 90, null, 'Full time 2-2 — extra time', 'whistle');
      setBanner(state, 'EXTRA TIME', 'AET 2-2 · TEMPEST CUP FINAL');
      reflowFormation(state, 'sw', '3-5-2');
      state.tactics.sw = 'press';
    } else {
      endMatch(state);
    }
  }
  if (state.phase === 'extra' && state.minute >= 105 && !state.seen.et1) {
    state.seen.et1 = true;
    state.minute = 105;
    event(state, 105, null, 'Extra time — half one complete', 'whistle');
  }
  if (state.phase === 'extra' && state.minute >= 120 && !state.seen.et2) {
    state.seen.et2 = true;
    state.minute = 120;
    if (state.score[0] === state.score[1]) startPens(state);
    else endMatch(state);
  }

  // Camera follow.
  const bp = ball.pos;
  state.cam.pos.x = lerp(state.cam.pos.x, bp.x * 0.4, dt * 1.2);
  state.cam.pos.y = lerp(state.cam.pos.y, -44, dt * 1.2);
  state.cam.pos.z = 23;
  state.cam.target.x = lerp(state.cam.target.x, bp.x * 0.55, dt * 2);
  state.cam.target.y = bp.y * 0.25;
  state.cam.target.z = 0.5;
  state.cam.fov = 46;
}

function tickStory(state) {
  const m = state.minute;
  const fire = (key, fn) => { if (!state.storyFired[key]) { state.storyFired[key] = true; fn(); } };
  if (m >= 18) fire('g18', () => {
    state.score[1] = Math.max(1, state.score[1]);
    event(state, 18, 'nh', 'GOAL — Rurik Vale (A. Grey)', 'goal');
    setBanner(state, "GOAL — NIGHTHOLLOW", "18' RURIK VALE · assist Anselm Grey", 'nh');
    state.emotion.goal = 3.2; state.emotion.flash = 1; state.emotion.confetti = 1;
    kickoff(state, 'sw');
  });
  if (m >= 34) fire('g34', () => {
    state.score[0] = Math.max(1, state.score[0]);
    event(state, 34, 'sw', 'GOAL — Ilya Rooke (R. Quill)', 'goal');
    setBanner(state, 'GOAL — STORMWAKE', "34' Ilya Rooke · assist Rafe Quill", 'sw');
    state.emotion.goal = 3.2; state.emotion.flash = 1; state.emotion.confetti = 1;
    kickoff(state, 'nh');
  });
  if (m >= 46 && !state.storyFired.htSwitch) {
    state.storyFired.htSwitch = true;
    reflowFormation(state, 'sw', '3-5-2');
    state.tactics.sw = 'press';
    event(state, 46, 'sw', 'HT: 4-3-3 to 3-5-2 · PRESS HIGH', 'tactic');
  }
  if (m >= 58) fire('var58', () => {
    state.varCheck = { minute: 58, text: 'VALE GOAL — OFFSIDE', detail: 'Grey played the pass; Vale was beyond the offside line' };
    state.emotion.var = 4;
    state.phase = 'var';
    state.paused = true;
    event(state, 58, 'nh', 'VAR: Vale goal disallowed — offside', 'var');
    setBanner(state, 'VAR — GOAL DISALLOWED', "58' RURIK VALE · OFFSIDE", 'nh', 4);
  });
  if (m >= 62) fire('g62', () => {
    state.score[0] = Math.max(2, state.score[0]);
    state.setPiece = 0;
    event(state, 62, 'sw', 'GOAL — Dain Ibarra (I. Marchetti) — near-post flick', 'goal');
    setBanner(state, 'GOAL — STORMWAKE', "62' DAIN IBARRA · NEAR-POST FLICK", 'sw');
    state.emotion.goal = 3.2; state.emotion.flash = 1; state.emotion.confetti = 1;
    kickoff(state, 'nh');
  });
  if (m >= 71) fire('injury71', () => fireStoryInjury(state));
  if (m >= 74) fire('g74', () => {
    state.score[1] = Math.max(2, state.score[1]);
    event(state, 74, 'nh', 'GOAL — Dmitri Sable (P. Oduya)', 'goal');
    setBanner(state, 'GOAL — NIGHTHOLLOW', "74' DMITRI SABLE · back-post header", 'nh');
    state.emotion.goal = 3.2; state.emotion.flash = 1; state.emotion.confetti = 1;
    kickoff(state, 'sw');
  });
  if (m >= 80) fire('sub80', () => {
    subPlayer(state, 'sw', 'Rafe Quill', 'Cas Voss');
  });
  if (m >= 117) fire('post117', () => {
    event(state, 117, 'sw', 'Joss Vane hits the near post', 'shot');
    setBanner(state, 'OFF THE POST', "117' JOSS VANE · STORMWAKE", 'sw', 2.4);
    state.emotion.flash = 0.6;
  });
}

function takePossession(state, p) {
  if (state.phase !== 'play' && state.phase !== 'extra') return;
  state.ball.owner = p;
  state.ball.lastTouch = p;
  if (state.offsidePlayer && state.offsidePlayer !== p) {
    state.offsideFlag = false;
    state.offsideLine = null;
    state.offsidePlayer = null;
  }
  state.ball.trail = [];
  p.hasBall = true;
  for (const q of state.players) if (q !== p) q.hasBall = false;
  if (p.team === 'sw') state.controlled = state.players.indexOf(p);
}

export function passBall(state, p, aim, power = 0.6) {
  const dir = attackDir(p.team);
  let best = null, score = -1;
  for (const q of state.players) {
    if (q.team !== p.team || q === p || !q.onPitch) continue;
    const dx = q.pos.x - p.pos.x, dy = q.pos.y - p.pos.y;
    const d = Math.hypot(dx, dy);
    if (d < 4 || d > 46) continue;
    const forward = dx * dir;
    let s = forward * 1.2 - d * 0.2;
    if (aim) {
      const ad = Math.hypot(aim.x - q.pos.x, aim.y - q.pos.y);
      s -= ad * 0.8;
    }
    s += (q.role === 'ST' ? 8 : 0);
    if (s > score) { best = q; score = s; }
  }
  if (!best) best = state.players.find((q) => q.team === p.team && q !== p && q.onPitch);
  if (!best) return;
  const dx = best.pos.x - p.pos.x, dy = best.pos.y - p.pos.y;
  const d = Math.hypot(dx, dy) || 1;
  const kick = 12 + power * 15;
  state.ball.owner = null;
  state.ball.lastTouch = p;
  state.ball.cooldown = 0.16;
  state.ball.pos = { x: p.pos.x + (dx / d) * 0.5, y: p.pos.y + (dy / d) * 0.5, z: 0.2 };
  state.ball.vel = { x: (dx / d) * kick, y: (dy / d) * kick, z: 0.5 + power * 1.2 };
  state.ball.trail = [];
  state.lastPass = { from: p.name, to: best.name, minute: state.minute };
  // Offside check at the moment of release.
  if (best.pos.x * dir > 0 && best.pos.x * dir > PITCH.L / 2 * 0) {
    const defenders = state.players.filter((q) => q.team !== p.team && q.onPitch && !(q.role === 'GK')).map((q) => q.pos.x * dir).sort((a, b) => b - a);
    const secondLast = defenders[1] ?? defenders[0] ?? 0;
    if (best.pos.x * dir > secondLast + 0.2) {
      state.offsideFlag = true;
      state.offsidePlayer = best;
      state.offsideLine = { x: secondLast * dir, team: p.team };
      state.offsides[p.team === 'sw' ? 0 : 1]++;
      event(state, state.minute, p.team, `Offside — ${best.name}`, 'offside');
    } else {
      state.offsideFlag = false;
      state.offsideLine = null;
      state.offsidePlayer = null;
    }
  }
}

export function shootBall(state, p, aim, power = 0.7) {
  const gx = targetGoalX(p.team);
  const gy = aim ? cl(aim.y, -3.4, 3.4) : (state.rng.next() - 0.5) * 5;
  const dz = aim ? Math.hypot(aim.x - p.pos.x, aim.y - p.pos.y) : Math.abs(gx - p.pos.x);
  const dx = gx - p.pos.x, dy = gy - p.pos.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = 24 + power * 16;
  state.ball.owner = null;
  state.ball.lastTouch = p;
  state.ball.cooldown = 0.08;
  state.ball.pos = { x: p.pos.x + (dx / d) * 0.5, y: p.pos.y + (dy / d) * 0.5, z: 0.28 };
  state.ball.vel = { x: (dx / d) * speed, y: (dy / d) * speed, z: 1.2 + power * 2.4 + Math.min(3.4, d * 0.018) };
  state.ball.trail = [];
  state.shots[p.team === 'sw' ? 0 : 1]++;
  state.lastShot = { team: p.team, player: p.name, minute: state.minute, power };
  state.emotion.flash = Math.max(state.emotion.flash, 0.35);
}

function aiOnBall(state, p, dt) {
  state.aiCooldown = (state.aiCooldown || 0) - dt;
  if (state.aiCooldown > 0) return;
  state.aiCooldown = 0.9 + state.rng.next() * 0.9;
  const gx = targetGoalX(p.team);
  const dg = Math.abs(gx - p.pos.x);
  if (dg < 27 && state.rng.next() < 0.62) {
    shootBall(state, p, { x: gx, y: (state.rng.next() - 0.5) * 6 }, 0.55 + state.rng.next() * 0.4);
  } else {
    passBall(state, p, null, 0.4 + state.rng.next() * 0.5);
  }
}

function checkBounds(state) {
  const b = state.ball;
  const dir = b.vel.x >= 0 ? 1 : -1;
  const goalX = dir > 0 ? PITCH.L / 2 : -PITCH.L / 2;
  if (Math.abs(b.pos.x) > PITCH.L / 2) {
    if (Math.abs(b.pos.y) < PITCH.GOAL_W / 2 + 0.15 && b.pos.z < PITCH.GOAL_H) {
      const scoringTeam = dir > 0 ? 'sw' : 'nh';
      if (state.offsideFlag && scoringTeam === (state.offsideLine?.team || null) && (!state.offsidePlayer || b.lastTouch === state.offsidePlayer)) {
        event(state, state.minute, scoringTeam, 'Goal disallowed — offside', 'var');
        state.varCheck = { minute: state.minute, text: 'GOAL DISALLOWED', detail: 'Offside in the build-up' };
        state.emotion.var = 4;
        state.offsideFlag = false;
        state.offsideLine = null;
        state.offsidePlayer = null;
        kickoff(state, scoringTeam === 'sw' ? 'nh' : 'sw');
        return;
      }
      const scorer = b.lastTouch || state.players.find((p) => p.team === scoringTeam);
      state.score[scoringTeam === 'sw' ? 0 : 1]++;
      state.onTarget[scoringTeam === 'sw' ? 0 : 1]++;
      state.emotion.goal = 3.4;
      state.emotion.flash = 1;
      state.emotion.confetti = 1;
      state.lastGoalTeam = scoringTeam;
      event(state, state.minute, scoringTeam, `GOAL — ${scorer.name}`, 'goal');
      setBanner(state, 'GOAL — ' + TEAMS[scoringTeam].name, `${Math.floor(state.minute)}' ${scorer.name.toUpperCase()}`, scoringTeam);
      kickoff(state, scoringTeam === 'sw' ? 'nh' : 'sw');
      void goalX;
      return;
    }
    // Goal kick / corner: last touch decides.
    const attacking = dir > 0 ? 'sw' : 'nh';
    const last = b.lastTouch;
    if (last && last.team === attacking) {
      // keeper restart
      b.pos = { x: goalX - dir * 5.5, y: 0, z: 0.2 };
      b.vel = { x: 0, y: 0, z: 0 };
      b.owner = null;
      b.cooldown = 0.6;
    } else {
      state.corners[attacking === 'sw' ? 0 : 1]++;
      b.pos = { x: goalX - dir * 0.4, y: b.pos.y > 0 ? PITCH.W / 2 - 0.5 : -PITCH.W / 2 + 0.5, z: 0.12 };
      b.vel = { x: 0, y: 0, z: 0 };
      b.owner = null; b.cooldown = 0.5;
      state.setPieceState = { team: attacking, minute: state.minute, routine: state.setPiece };
      event(state, state.minute, attacking, 'Corner — set-piece routine', 'corner');
      setBanner(state, 'SET-PIECE — ' + SETPIECE_NAME(state.setPiece), 'Corner · choose routine 7 / 8 / 9', attacking, 2.6);
    }
    return;
  }
  if (Math.abs(b.pos.y) > PITCH.W / 2) {
    b.pos.y = Math.sign(b.pos.y) * (PITCH.W / 2 - 0.4);
    b.vel = { x: 0, y: 0, z: 0 };
    b.owner = null; b.cooldown = 0.55;
    event(state, state.minute, null, 'Throw-in', 'restart');
  }
}
const SETPIECE_NAME = (i) => SET_PIECES[i % SET_PIECES.length].name;

export function fireStoryInjury(state) {
  if (state.storyFired.injured) return;
  state.storyFired.injured = true;
  const off = state.players.find((p) => p.team === 'sw' && p.name === 'Kade Munn');
  if (off) { off.injured = true; off.stamina = 41; }
  state.injuryPrompt = off || null;
  state.phase = 'injury';
  state.paused = true;
  state.emotion.injury = 4;
  event(state, 71, 'sw', 'INJURY — Kade Munn (hamstring) — forced sub', 'injury');
  setBanner(state, 'FORCED SUBSTITUTION', "71' KADE MUNN · HAMSTRING — TOMA IVES ON", 'sw', 5);
}

export function subPlayer(state, team, offName, onName) {
  const off = state.players.find((p) => p.team === team && p.name === offName);
  const bench = state.bench[team].find((b) => b.name === onName);
  if (!off || !bench) return false;
  off.onPitch = false;
  off.stamina = Math.max(12, off.stamina);
  const slot = off.home;
  const on = {
    team, idx: off.idx, no: bench.no, name: bench.name, role: bench.role,
    home: { ...slot }, pos: { ...slot }, vel: { x: 0, y: 0 },
    facing: off.facing, stamina: 96, staminaStart: 96, anim: 0,
    onPitch: true, injured: false, yellow: 0, hasBall: false, selected: false,
    runPhase: off.runPhase, base: bench, subbedOn: Math.floor(state.minute),
  };
  state.players[state.players.indexOf(off)] = on;
  bench.used = `${Math.floor(state.minute)}'`;
  state.subsMade[team]++;
  event(state, state.minute, team, `SUB — ${offName} off, ${onName} on`, 'sub');
  setBanner(state, 'SUBSTITUTION', `${Math.floor(state.minute)}' ${offName.toUpperCase()} → ${onName.toUpperCase()}`, team, 3);
  if (offName === 'Kade Munn') {
    const ives = state.bench.sw.find((b) => b.name === 'Toma Ives');
    if (ives) ives.used = '72\'';
  }
  state.injuryPrompt = null;
  state.paused = false;
  state.phase = state.minute >= 90 ? 'extra' : 'play';
  return true;
}

export function startPens(state) {
  state.phase = 'pens';
  state.pens = { index: 0, timer: 1.2, shots: [], result: null };
  state.emotion.flash = 0.6;
  event(state, 120, null, 'Extra time ends 2-2 — penalty shootout', 'whistle');
  setBanner(state, 'PENALTY SHOOTOUT', 'STORMWAKE vs NIGHTHOLLOW · 5 KICKS EACH', null, 3.5);
}

function updatePens(state, dt) {
  if (!state.pens || state.pens.result) return;
  state.pens.timer -= dt;
  if (state.pens.timer > 0) return;
  const kick = STORY.pens.kicks[state.pens.index];
  if (!kick) {
    const sw = state.pens.shots.filter((k) => k.team === 'sw' && k.scored).length;
    const nh = state.pens.shots.filter((k) => k.team === 'nh' && k.scored).length;
    state.pens.result = [sw, nh];
    state.score = [sw, nh];
    state.phase = 'fulltime';
    state.result = sw > nh ? 'sw' : nh > sw ? 'nh' : 'sw';
    event(state, 120, null, `PENALTIES: STORMWAKE ${sw}-${nh} NIGHTHOLLOW`, 'whistle');
    return;
  }
  state.pens.shots.push(kick);
  state.pens.index++;
  state.pens.timer = 1.1;
  state.emotion.flash = 0.5;
  event(state, 120, kick.team, `PEN ${kick.scored ? 'SCORED' : 'MISSED'} — ${kick.player}`, 'pen');
}

export function endMatch(state) {
  state.phase = 'fulltime';
  state.result = state.score[0] > state.score[1] ? 'sw' : state.score[1] > state.score[0] ? 'nh' : 'draw';
  event(state, state.minute, null, `FULL TIME — STORMWAKE ${state.score[0]}-${state.score[1]} NIGHTHOLLOW`, 'whistle');
  state.emotion.flash = 1;
}
