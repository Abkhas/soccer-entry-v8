// Keyboard and pointer controls. Match keys stay deliberately blunt: WASD to
// move, E to pass, Space to charge and release a shot, 7/8/9 to call a set
// piece, Tab to cycle the touchline instruction. Menus consume 1-6/Enter.
import { SET_PIECES, TACTICS } from './config.js';
import { reflowFormation, subPlayer, setBanner } from './world.js';

// W/S move toward / away from the attacked goal (world +x); A/D strafe.
const MOVE = {
  KeyW: [1, 0], ArrowUp: [1, 0],
  KeyS: [-1, 0], ArrowDown: [-1, 0],
  KeyA: [0, -1], ArrowLeft: [0, -1],
  KeyD: [0, 1], ArrowRight: [0, 1],
};
const TACTIC_CYCLE = ['press', 'bus', 'counter'];
const FORM_CYCLE = ['4-3-3', '4-4-2', '3-5-2'];

export function createInput(state, canvas, opts = {}) {
  const down = new Set();
  const controls = {
    x: 0, y: 0, sprint: false, pass: false, aim: null,
    charge: 0, charging: false, shootReleased: false, switchNow: false,
  };
  let pointer = { x: 640, y: 360 };
  let shootHeld = false;
  let lastTactic = 0;

  state.htSelection = state.htSelection || { tactic: 'press', formation: '3-5-2' };

  function refreshAxes() {
    let x = 0, y = 0;
    for (const [code, v] of Object.entries(MOVE)) {
      if (down.has(code)) { x += v[0]; y += v[1]; }
    }
    const len = Math.hypot(x, y);
    controls.x = len > 0 ? x / len : 0;
    controls.y = len > 0 ? y / len : 0;
    controls.sprint = down.has('ShiftLeft') || down.has('ShiftRight');
    const bp = state.ball.pos;
    const gx = state.players[state.controlled]?.team === 'sw' ? 52.5 : -52.5;
    controls.aim = {
      x: gx * 0.45 + (pointer.x / 1280 - 0.5) * 34 + bp.x * 0.4,
      y: (pointer.y / 720 - 0.5) * 30 + bp.y * 0.35,
    };
  }

  function menuKey(code) {
    if (state.phase === 'halftime') {
      if (code === 'Digit1') state.htSelection.tactic = 'press';
      if (code === 'Digit2') state.htSelection.tactic = 'bus';
      if (code === 'Digit3') state.htSelection.tactic = 'counter';
      if (code === 'Digit4') state.htSelection.formation = '4-3-3';
      if (code === 'Digit5') state.htSelection.formation = '4-4-2';
      if (code === 'Digit6') state.htSelection.formation = '3-5-2';
      if (code === 'Enter' || code === 'NumpadEnter') {
        state.tactics.sw = state.htSelection.tactic;
        reflowFormation(state, 'sw', state.htSelection.formation);
        state.htSwitch = true;
        state.phase = 'play';
        state.paused = false;
        setBanner(state, 'SECOND HALF', `${TACTICS[state.tactics.sw].name} · ${state.htSelection.formation}`, 'sw', 3);
      }
      return true;
    }
    if (state.phase === 'var') {
      if (code === 'Enter' || code === 'NumpadEnter') {
        state.varCheck = null;
        state.phase = 'play';
        state.paused = false;
      }
      return true;
    }
    if (state.phase === 'injury') {
      if (code === 'Digit1' || code === 'Enter' || code === 'NumpadEnter') {
        subPlayer(state, 'sw', 'Kade Munn', 'Toma Ives');
      }
      return true;
    }
    if (state.phase === 'pens') return true;
    return false;
  }

  function onKeyDown(e) {
    if (e.repeat) {
      if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
      return;
    }
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    down.add(e.code);

    if (state.paused || state.shotMode) {
      if (!menuKey(e.code) && (state.phase === 'halftime' || state.phase === 'var' || state.phase === 'injury')) return;
      refreshAxes();
      return;
    }
    if (menuKey(e.code)) { refreshAxes(); return; }

    if (state.phase === 'play' || state.phase === 'extra') {
      if (e.code === 'KeyE') {
        controls.pass = true;
        setTimeout(() => { controls.pass = false; }, 90);
      }
      if (e.code === 'Space') {
        shootHeld = true;
        controls.charging = true;
        controls.charge = 0.18;
      }
      if (e.code === 'KeyQ') controls.switchNow = true;
      if (e.code === 'KeyR') {
        opts.onRestart?.();
        return;
      }
      const sp = SET_PIECES[Number(e.code.replace('Digit', '')) - 7];
      if (sp) {
        state.setPiece = SET_PIECES.indexOf(sp);
        setBanner(state, `ROUTINE ${sp.code} — ${sp.name}`, sp.desc, 'sw', 3.4);
      }
      if (e.code === 'Tab') {
        lastTactic = (lastTactic + 1) % TACTIC_CYCLE.length;
        state.tactics.sw = TACTIC_CYCLE[lastTactic];
        setBanner(state, TACTICS[state.tactics.sw].name, TACTICS[state.tactics.sw].desc, 'sw', 2.6);
      }
    }
    refreshAxes();
  }

  function onKeyUp(e) {
    down.delete(e.code);
    if (e.code === 'Space' && shootHeld) {
      shootHeld = false;
      controls.charging = false;
      controls.shootReleased = true;
      controls.charge = Math.min(1, Math.max(0.18, controls.charge));
      setTimeout(() => { controls.shootReleased = false; }, 90);
    }
    refreshAxes();
  }

  function onPointerMove(e) {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    refreshAxes();
  }

  function onPointerDown(e) {
    if (state.shotMode) return;
    if (e.button === 0 && (state.phase === 'play' || state.phase === 'extra')) {
      controls.pass = true;
      setTimeout(() => { controls.pass = false; }, 90);
    }
  }

  function onPointerUp() {
    // Shooting is keyboard-driven (hold Space) so a stray click never slices.
  }

  function onContext(e) { e.preventDefault(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContext);

  return {
    controls,
    tick(dt) {
      if (controls.charging) controls.charge = Math.min(1, controls.charge + dt * 0.9);
      if (controls.pass) controls.pass = true;
      refreshAxes();
    },
    release() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContext);
    },
    setSelection(t) { lastTactic = Math.max(0, TACTIC_CYCLE.indexOf(t)); },
    cycleFormation() {
      const i = FORM_CYCLE.indexOf(state.formation.sw);
      reflowFormation(state, 'sw', FORM_CYCLE[(i + 1) % FORM_CYCLE.length]);
    },
  };
}
