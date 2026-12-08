// All authored match data: clubs, squads, the Tempest Cup story, the six
// simulation systems and the four save states used for the gallery shots.
export const PITCH = {
  L: 105, W: 68, RUNOFF: 7,
  GOAL_W: 7.32, GOAL_H: 2.44,
  PEN_DEPTH: 16.5, PEN_WIDTH: 40.32,
  SIX_DEPTH: 5.5, SIX_WIDTH: 18.32,
  CENTER_R: 9.15,
};

export const TEAMS = {
  sw: {
    id: 'sw', name: 'STORMWAKE', short: 'SWK', abbr: 'STO',
    primary: '#1fe6c8', secondary: '#061f2b', accent: '#eafffb',
    shorts: '#07242e', socks: '#13bfa9', keeper: '#ffe14d', keeperShorts: '#3a2f05',
    skin: '#c98f6a', hair: '#20252c', glow: '#51ffe3',
    motto: 'RIDE THE STORM',
  },
  nh: {
    id: 'nh', name: 'NIGHTHOLLOW', short: 'NHW', abbr: 'NIG',
    primary: '#a978ff', secondary: '#120d1d', accent: '#f0e6ff',
    shorts: '#181022', socks: '#7c4fe0', keeper: '#ff7a4d', keeperShorts: '#3a1305',
    skin: '#8d5a3f', hair: '#0d0b10', glow: '#c9a4ff',
    motto: 'OUT OF THE DARK',
  },
};

export const FORMATION_SHAPES = {
  '4-3-3': [
    ['GK', 4, 0], ['RB', 17, -25], ['CB', 16, -8], ['CB', 16, 8], ['LB', 17, 25],
    ['DM', 31, 0], ['CM', 37, -15], ['CM', 37, 15],
    ['RW', 47, -23], ['ST', 50, 0], ['LW', 47, 23],
  ],
  '4-4-2': [
    ['GK', 4, 0], ['RB', 17, -25], ['CB', 16, -8], ['CB', 16, 8], ['LB', 17, 25],
    ['RM', 34, -26], ['CM', 33, -8], ['CM', 33, 8], ['LM', 34, 26],
    ['ST', 49, -7], ['ST', 49, 7],
  ],
  '3-5-2': [
    ['GK', 4, 0], ['CB', 16, -16], ['CB', 15, 0], ['CB', 16, 16],
    ['RWB', 31, -27], ['CM', 32, -9], ['DM', 37, 0], ['CM', 32, 9], ['LWB', 31, 27],
    ['ST', 49, -7], ['ST', 49, 7],
  ],
};

export const TACTICS = {
  press: { id: 'press', name: 'PRESS HIGH', desc: 'Squeeze the first line, win it in their half', press: 1.35, depth: 7, stamina: 1.3 },
  bus: { id: 'bus', name: 'PARK THE BUS', desc: 'Five across the box, deny the near post', press: 0.65, depth: -8, stamina: 0.85 },
  counter: { id: 'counter', name: 'COUNTER', desc: 'Stay compact, break at speed through the wide lanes', press: 0.9, depth: -3, stamina: 1.0 },
};

export const SET_PIECES = [
  { id: 'near', name: 'NEAR-POST FLICK', code: 'R1', desc: 'Rooke flicks at the near post, Ibarra attacks the back post' },
  { id: 'back', name: 'BACK-POST DRIFT', code: 'R2', desc: 'Three runners drift beyond the keeper, late third arrives' },
  { id: 'short', name: 'SHORT CORNER', code: 'R3', desc: 'Quick exchange, low pull-back to the penalty spot' },
];

const p = (role, no, name, stam62) => ({ role, no, name, stam62 });

export const SQUADS = {
  sw: {
    formation: '4-3-3',
    xi: [
      p('GK', 1, 'Orin Vask', 91),
      p('RB', 2, 'Bram Kestrel', 84),
      p('CB', 5, 'Ilya Rooke', 86),
      p('CB', 4, 'Soren Pike', 82),
      p('LB', 3, 'Nils Aro', 80),
      p('DM', 6, 'Kade Munn', 63),
      p('CM', 8, 'Ivo Marchetti', 78),
      p('RW', 10, 'Rafe Quill', 71),
      p('ST', 9, 'Dain Ibarra', 80),
      p('LW', 11, 'Milo Stray', 76),
      p('AM', 7, 'Joss Vane', 75),
    ],
    bench: [
      { no: 12, name: 'Toma Ives', role: 'CM', stam: 100, used: '72\'' },
      { no: 13, name: 'Pekka Lund', role: 'GK', stam: 100, used: null },
      { no: 14, name: 'Cas Voss', role: 'FW', stam: 100, used: '80\'' },
      { no: 15, name: 'Ari Beck', role: 'DF', stam: 100, used: null },
      { no: 16, name: 'Oren Tace', role: 'MF', stam: 100, used: null },
    ],
  },
  nh: {
    formation: '4-4-2',
    xi: [
      p('GK', 1, 'Marek Hul', 89),
      p('RB', 2, 'Ossian Krell', 78),
      p('CB', 5, 'Dmitri Sable', 73),
      p('CB', 6, 'Ewan Cray', 76),
      p('LB', 3, 'Lucien Fen', 68),
      p('RM', 7, 'Pavel Oduya', 74),
      p('CM', 4, 'Jonas Rask', 66),
      p('CM', 8, 'Emre Sol', 70),
      p('LM', 11, 'Teo Marsh', 69),
      p('ST', 9, 'Rurik Vale', 77),
      p('ST', 10, 'Anselm Grey', 72),
    ],
    bench: [
      { no: 12, name: 'Nemo Pike', role: 'MF', stam: 100, used: null },
      { no: 13, name: 'Ivo Skarn', role: 'GK', stam: 100, used: null },
      { no: 14, name: 'Jonas Wren', role: 'FW', stam: 100, used: null },
      { no: 15, name: 'Silas Orr', role: 'DF', stam: 100, used: null },
      { no: 16, name: 'Mads Koi', role: 'MF', stam: 100, used: null },
    ],
  },
};

// Stamina by the 120th minute for the players who finished the match.
export const STAM_120 = {
  sw: {
    'Orin Vask': 88, 'Bram Kestrel': 71, 'Ilya Rooke': 74, 'Soren Pike': 69, 'Nils Aro': 66,
    'Toma Ives': 83, 'Ivo Marchetti': 62, 'Cas Voss': 79, 'Joss Vane': 64, 'Dain Ibarra': 69, 'Milo Stray': 61,
  },
  nh: {
    'Marek Hul': 86, 'Ossian Krell': 70, 'Dmitri Sable': 72, 'Ewan Cray': 66, 'Lucien Fen': 58,
    'Pavel Oduya': 63, 'Jonas Rask': 59, 'Emre Sol': 67, 'Teo Marsh': 65, 'Rurik Vale': 71, 'Anselm Grey': 64,
  },
};
export const STAM_OFF = { 'Kade Munn': 41, 'Rafe Quill': 54 };

export const WEATHER = [
  { m: 0, v: 0.34, label: 'LIGHT RAIN' },
  { m: 24, v: 0.36, label: 'LIGHT RAIN' },
  { m: 30, v: 0.72, label: 'HEAVY RAIN' },
  { m: 64, v: 0.74, label: 'HEAVY RAIN' },
  { m: 70, v: 1.0, label: 'DOWNPOUR' },
  { m: 90, v: 1.0, label: 'DOWNPOUR' },
  { m: 120, v: 0.86, label: 'HEAVY RAIN' },
];

export const STORY = {
  goals: [
    { m: 18, team: 'nh', scorer: 'Rurik Vale', no: 9, assist: 'Anselm Grey', type: 'Open play, low drive across the keeper', shot: { x: 39, y: -6 } },
    { m: 34, team: 'sw', scorer: 'Ilya Rooke', no: 5, assist: 'Rafe Quill', type: 'Header from the right channel', shot: { x: 44, y: 4 } },
    { m: 62, team: 'sw', scorer: 'Dain Ibarra', no: 9, assist: 'Ivo Marchetti', type: 'Corner — NEAR-POST FLICK', shot: { x: 50, y: 7 } },
    { m: 74, team: 'nh', scorer: 'Dmitri Sable', no: 5, assist: 'Pavel Oduya', type: 'Back-post header from the left', shot: { x: 43, y: -9 } },
  ],
  disallowed: { m: 58, team: 'nh', scorer: 'Rurik Vale', no: 9, reason: 'OFFSIDE', detail: 'Vale half a stride beyond the offside line when Grey played the pass' },
  injury: { m: 71, team: 'sw', off: 'Kade Munn', no: 6, on: 'Toma Ives', onNo: 12, detail: 'Right hamstring, cannot continue' },
  tacticalSub: { m: 80, team: 'sw', off: 'Rafe Quill', no: 10, on: 'Cas Voss', onNo: 14 },
  woodwork: { m: 117, team: 'sw', player: 'Joss Vane', detail: 'Left-footed drive off the near post' },
  halftime: { m: 46, score: [1, 1], formation: ['4-3-3', '3-5-2'], tactic: 'press' },
  end90: { m: 90, score: [2, 2] },
  extra: { start: 91, end: 120 },
  pens: {
    teamOrder: ['sw', 'nh'],
    kicks: [
      { team: 'sw', player: 'Ilya Rooke', no: 5, scored: true, note: 'bottom-left, sent Hul the wrong way' },
      { team: 'nh', player: 'Rurik Vale', no: 9, scored: true, note: 'cool, high into the roof' },
      { team: 'sw', player: 'Dain Ibarra', no: 9, scored: false, note: 'saved — Hul strong to his right' },
      { team: 'nh', player: 'Dmitri Sable', no: 5, scored: false, note: 'saved — Vask reads it late' },
      { team: 'sw', player: 'Toma Ives', no: 12, scored: true, note: 'low, hard, inside the post' },
      { team: 'nh', player: 'Ossian Krell', no: 2, scored: true, note: 'straight down the middle' },
      { team: 'sw', player: 'Cas Voss', no: 14, scored: false, note: 'over the bar — too much height' },
      { team: 'nh', player: 'Pavel Oduya', no: 7, scored: false, note: 'Vask parries onto the post' },
      { team: 'sw', player: 'Ivo Marchetti', no: 8, scored: true, note: 'waited, rolled it into the corner' },
      { team: 'nh', player: 'Lucien Fen', no: 3, scored: false, note: 'saved — Vask guesses right' },
    ],
    final: [3, 2],
  },
};

export const MOMENTUM = [
  { m: 0, v: 0, note: 'Kick-off' },
  { m: 18, v: -44, note: 'VALE GOAL — NIGHTHOLLOW' },
  { m: 34, v: 12, note: 'ROOKE HEADER — LEVEL' },
  { m: 46, v: 38, note: 'HT: 3-5-2 + PRESS HIGH' },
  { m: 58, v: 31, note: 'VAR — VALE GOAL DISALLOWED' },
  { m: 62, v: 82, note: 'IBARRA GOAL — NEAR-POST FLICK' },
  { m: 71, v: 49, note: 'MUNN INJURY — IVES ON' },
  { m: 74, v: -26, note: 'SABLE HEADER — LEVEL' },
  { m: 90, v: -8, note: 'FULL TIME 2-2 — EXTRA TIME' },
  { m: 105, v: 14, note: 'ET: STORMWAKE ON TOP' },
  { m: 117, v: 36, note: 'VANE HITS THE POST' },
  { m: 120, v: 42, note: 'ET ENDS — PENALTIES' },
];

export const STATS = {
  shots: [17, 11], onTarget: [8, 5], saves: [3, 6], fouls: [9, 14],
  possession: [57, 43], corners: [7, 3], offsides: [2, 3],
  xg: [2.14, 1.37], passes: [512, 388], passAcc: [86, 79],
  tackles: [21, 27], yellow: [1, 3], red: [0, 0], woodwork: [1, 0],
  crowdPeak: 104,
};

export const SHOT_MAP = [
  { m: 7, team: 'sw', x: 34, y: -12, goal: false },
  { m: 12, team: 'nh', x: -30, y: 8, goal: false },
  { m: 18, team: 'nh', x: 39, y: -6, goal: true },
  { m: 23, team: 'sw', x: 30, y: 16, goal: false },
  { m: 34, team: 'sw', x: 44, y: 4, goal: true },
  { m: 41, team: 'nh', x: -37, y: -9, goal: false },
  { m: 58, team: 'nh', x: 46, y: 8, goal: false, disallowed: true },
  { m: 62, team: 'sw', x: 50, y: 7, goal: true },
  { m: 69, team: 'sw', x: 38, y: -4, goal: false },
  { m: 74, team: 'nh', x: 43, y: -9, goal: true },
  { m: 84, team: 'sw', x: 35, y: 18, goal: false },
  { m: 96, team: 'nh', x: -39, y: 2, goal: false },
  { m: 108, team: 'sw', x: 41, y: -13, goal: false },
  { m: 117, team: 'sw', x: 47, y: 11, goal: false, woodwork: true },
];

export const SHOT_INFO = [
  { shots: 12, on: 6 },
  { shots: 8, on: 3 },
];

export const SHOTS = {
  cover: { file: '01-cover.jpg', minute: 0, score: [0, 0], label: 'KICK-OFF — 0-0' },
  press: { file: '02-press.jpg', minute: 62.2, score: [2, 1], label: '62\' — IBARRA GOAL' },
  proof: { file: '03-proof.jpg', minute: 120, score: [2, 2], label: 'AET 2-2 — PENS 3-2' },
  fulltime: { file: '04-fulltime.jpg', minute: 120, score: [3, 2], label: 'STORMWAKE WIN THE TEMPEST CUP' },
};

export const BALL = { r: 0.11 };
export const matchTimeLabel = (m) => {
  if (m <= 45) return `${Math.max(0, Math.floor(m))}'`;
  if (m <= 90) return `${Math.min(90, Math.floor(m))}'`;
  if (m <= 105) return `${Math.floor(m)}'`;
  return `${Math.min(120, Math.floor(m))}'`;
};
