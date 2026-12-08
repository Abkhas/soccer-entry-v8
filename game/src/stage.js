// Authored save states for the four required gallery frames. Every staged
// frame is built from the same match data and the same 2-2 / 3-2 shootout
// story, so the score, scorers, rain, bench and tactics agree across shots.
import { SHOTS, TEAMS, STORY, STATS, SQUADS } from './config.js';
import { createMatch } from './world.js';

const byNo = (state, team, no) => state.players.find((p) => p.team === team && p.no === no);

function put(state, team, no, x, y, extra = {}) {
  const p = byNo(state, team, no);
  if (!p) return null;
  p.pos = { x, y };
  p.home = { x, y };
  p.vel = { x: 0, y: 0 };
  p.onPitch = true;
  Object.assign(p, extra);
  return p;
}

function touchline(state, team, list) {
  for (const [no, x, y] of list) put(state, team, no, x, y);
}

function stadiumBase(seed) {
  const state = createMatch(seed, false);
  state.shotMode = null;
  state.paused = true;
  state.showStamina = false;
  state.showNames = false;
  state.showSelection = true;
  state.staminaNames = null;
  state.staminaRows = null;
  state.displayScore = null;
  state.scoreTag = '';
  state.varCheck = null;
  state.offsideLine = null;
  state.htSwitch = false;
  state.emotion.banner = null;
  state.emotion.confetti = 0;
  state.emotion.flash = 0;
  state.emotion.goal = 0;
  state.goalNet = 0;
  state.ball.owner = null;
  state.ball.trail = [];
  state.ball.vel = { x: 0, y: 0, z: 0 };
  return state;
}

function setWeather(state, minute, rain) {
  state.minute = minute;
  state.rain = rain;
  state.weather = {
    v: rain,
    phase: rain >= 0.9 ? 'DOWNPOUR' : rain >= 0.6 ? 'HEAVY RAIN' : 'LIGHT RAIN',
  };
}

function cover(seed) {
  const state = stadiumBase(seed);
  state.shotMode = 'cover';
  state.phase = 'play';
  state.half = 1;
  setWeather(state, 0, 0.34);
  state.formation = { sw: '4-3-3', nh: '4-4-2' };
  state.tactics = { sw: 'press', nh: 'counter' };
  state.score = [0, 0];
  state.displayScore = [0, 0];
  state.scoreTag = 'KICK-OFF · 0-0';
  state.controlled = state.players.findIndex((p) => p.team === 'sw' && p.no === 9);
  // Kick-off: both shapes in their own halves, Stormwake's striker on the ball.
  touchline(state, 'sw', [
    [1, -49, 0], [2, -35, -24], [5, -36, -8], [4, -36, 8], [3, -35, 24],
    [6, -25, 0], [8, -18, -13], [7, -16, 13],
    [10, -8, -22], [9, -0.7, 0], [11, -8, 22],
  ]);
  touchline(state, 'nh', [
    [1, 49, 0], [2, 38, -24], [5, 39, -8], [6, 39, 8], [3, 38, 24],
    [7, 27, -25], [4, 28, -8], [8, 28, 8], [11, 27, 25],
    [9, 12, -6], [10, 11, 6],
  ]);
  const taker = byNo(state, 'sw', 9);
  if (taker) { taker.selected = true; taker.facing = 0; taker.anim = 0.2; }
  const keeper = byNo(state, 'nh', 1);
  if (keeper) keeper.facing = Math.PI;
  state.ball.pos = { x: 0.15, y: 0, z: 0.12 };
  state.cam = { pos: { x: -47, y: -39, z: 26 }, target: { x: 3, y: 5, z: 0 }, fov: 50 };
  state.crowd = 92;
  state.momentumNow = { value: 0, swing: { note: 'Kick-off', m: 0 } };
  return state;
}

function press(seed) {
  const state = stadiumBase(seed);
  state.shotMode = 'press';
  state.phase = 'play';
  state.half = 2;
  setWeather(state, 62.2, 0.74);
  state.formation = { sw: '3-5-2', nh: '4-4-2' };
  state.tactics = { sw: 'press', nh: 'counter' };
  state.htSwitch = true;
  state.score = [2, 1];
  state.displayScore = [2, 1];
  state.scoreTag = "62' · IBARRA";
  state.goalNet = 1;
  state.controlled = state.players.findIndex((p) => p.team === 'sw' && p.no === 9);

  // The near-post flick is already in the net; the box is still reacting.
  touchline(state, 'sw', [
    [1, 0, 0], [5, 46.2, -1.8], [4, 47.4, 3.9], [3, 44.0, -11.5],
    [2, 43.2, -6.2], [6, 40.0, 1.2], [8, 44.8, -4.2], [7, 45.6, 9.8],
    [9, 48.4, 7.6], [10, 43.8, 12.4], [11, 35.2, -3.4],
  ]);
  touchline(state, 'nh', [
    [1, 51.6, 2.7], [2, 46.3, -12.4], [5, 49.6, -2.2], [6, 50.3, 5.1],
    [3, 44.7, 13.2], [7, 42.2, 6.2], [4, 41.4, -8.4], [8, 40.2, -1.2],
    [11, 39.0, 10.8], [9, 30.4, -4.6], [10, 27.8, 5.6],
  ]);

  const scorer = byNo(state, 'sw', 9);
  if (scorer) { scorer.selected = true; scorer.facing = Math.PI * 1.15; scorer.anim = 0.55; }
  const keeper = byNo(state, 'nh', 1);
  if (keeper) { keeper.pose = 'dive'; keeper.diveDir = 1; keeper.lift = 0.35; }
  const nearPost = byNo(state, 'sw', 5);
  if (nearPost) nearPost.facing = 0.4;
  const taker = byNo(state, 'sw', 8);
  if (taker) taker.facing = Math.PI * 0.7;

  // Ball resting inside the far side netting.
  state.ball.pos = { x: 53.7, y: 6.9, z: 0.55 };
  state.ball.lastTouch = scorer || null;
  state.emotion.goal = 1;
  state.emotion.flash = 0.38;
  state.emotion.confetti = 0.22;
  state.emotion.banner = {
    text: 'GOAL — STORMWAKE',
    sub: "62' DAIN IBARRA · NEAR-POST FLICK · 2–1",
    team: 'sw',
  };
  state.emotion.bannerTime = 8;
  state.momentumNow = { value: 82, swing: { note: 'IBARRA GOAL — NEAR-POST FLICK', m: 62 } };
  state.varCheck = null;
  state.showStamina = true;
  state.showSelection = true;
  state.staminaNames = ['Dain Ibarra', 'Kade Munn', 'Ilya Rooke', 'Ivo Marchetti'];
  state.staminaRows = [
    { name: 'Dain Ibarra', v: 81 },
    { name: 'Kade Munn', v: 58 },
    { name: 'Ilya Rooke', v: 77 },
    { name: 'Ivo Marchetti', v: 74 },
  ];
  state.crowd = 104;
  state.cam = { pos: { x: 43.4, y: -9.6, z: 6.8 }, target: { x: 54.2, y: 3.2, z: 1.15 }, fov: 58 };
  return state;
}

function celebration(seed, mode) {
  const state = stadiumBase(seed);
  state.shotMode = mode;
  state.phase = mode === 'fulltime' ? 'fulltime' : 'proof';
  state.half = 2;
  setWeather(state, 120, mode === 'fulltime' ? 0.9 : 0.86);
  state.formation = { sw: '3-5-2', nh: '4-4-2' };
  state.tactics = { sw: 'press', nh: 'counter' };
  state.htSwitch = true;
  state.score = [2, 2];
  state.displayScore = mode === 'fulltime' ? [3, 2] : [2, 2];
  state.scoreTag = mode === 'fulltime' ? 'PENS 3–2 · STORMWAKE' : 'AET 2–2 · PENS 3–2';
  state.goalNet = 0;

  // Stormwake's squad together inside the centre circle; Nightfollow scattered.
  const swRing = [
    [1, -39, -1], [2, 4.5, -3.2], [3, 2.4, 4.1], [4, -5.2, 2.8], [5, -3.8, -4.6],
    [6, -9.5, 0.6], [7, 0.2, -7.0], [8, 7.6, 1.2], [9, 1.4, 2.2], [10, -6.8, 6.4], [11, 5.2, 6.1],
  ];
  touchline(state, 'sw', swRing.map(([no, x, y]) => [no, x, y]));
  touchline(state, 'nh', [
    [1, 51.0, 0], [2, 21.0, -17], [3, 20.0, 15], [4, 16.0, -8], [5, 13.0, 4],
    [6, 18.0, 9], [7, 10.0, -15], [8, 8.0, -6], [9, 6.0, 11], [10, 24.0, 6], [11, 22.0, -3],
  ]);

  // Captains and keeper are foreground readable; everyone faces the camera.
  for (const p of state.players.filter((q) => q.team === 'sw')) p.facing = Math.PI / 2;
  const cap = byNo(state, 'sw', 5);
  if (cap) cap.selected = true;
  const keeper = byNo(state, 'sw', 1);
  if (keeper) keeper.selected = false;

  state.ball.pos = { x: 0, y: 0, z: 0.12 };
  state.emotion.goal = 0;
  state.emotion.confetti = mode === 'fulltime' ? 1 : 0.68;
  state.emotion.flash = 0.2;
  state.momentumNow = { value: 42, swing: { note: 'ET ENDS — PENALTIES', m: 120 } };
  state.crowd = 104;
  state.cam = mode === 'fulltime'
    ? { pos: { x: 0, y: -43, z: 19 }, target: { x: 1, y: 2.4, z: 1.0 }, fov: 50 }
    : { pos: { x: -15, y: -48, z: 27 }, target: { x: 1, y: 1.2, z: 0.8 }, fov: 49 };
  return state;
}

export function buildStage(mode, seed = 1) {
  if (!SHOTS[mode]) return null;
  if (mode === 'cover') return cover(seed);
  if (mode === 'press') return press(seed);
  return celebration(seed, mode);
}

// Numbers shown on the proof screen are the single source of truth; these
// helpers keep the staged HUD and the proof arithmetic reconciled.
export const STAGE_FACTS = {
  scoreAet: [2, 2],
  scorePens: STORY.pens.final,
  shots: STATS.shots,
  onTarget: STATS.onTarget,
  goals: [4, 5],
  bench: SQUADS.sw.bench.length,
  cards: { sw: STATS.yellow[0], nh: STATS.yellow[1] },
  teams: [TEAMS.sw.name, TEAMS.nh.name],
};
