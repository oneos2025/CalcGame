import { useEffect, useState } from 'react';

export interface StickVector {
  x: number;
  y: number;
}

export interface GamepadInputState {
  connected: boolean;
  isSwitchPro: boolean;
  index: number;
  name: string;
  mapping: string;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  dpadX: number;
  dpadY: number;
  b: boolean;
  a: boolean;
  y: boolean;
  x: boolean;
  l: boolean;
  r: boolean;
  zl: boolean;
  zr: boolean;
  minus: boolean;
  plus: boolean;
  l3: boolean;
  r3: boolean;
  home: boolean;
}

export interface GamepadSummary {
  connected: boolean;
  isSwitchPro: boolean;
  name: string;
  activeCount: number;
}

export function isSwitchProControllerId(id: string): boolean {
  const lower = id.toLowerCase();
  return (
    lower.includes('pro controller') ||
    lower.includes('nintendo') ||
    lower.includes('057e') ||
    lower.includes('2009')
  );
}

/**
 * Normalizes a 2D analog thumbstick vector with radial deadzone and outer scaling.
 * USB Switch Pro Controllers on Windows/Linux typically top out around 0.80–0.86
 * raw magnitude and exhibit slight resting drift; rescaling [deadzone, outerMax]
 * smoothly to [0, 1] delivers full range without center drift.
 */
export function normalizeStickVector(
  rawX: number,
  rawY: number,
  deadzone = 0.18,
  outerMax = 0.84
): StickVector {
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) {
    return { x: 0, y: 0 };
  }
  const mag = Math.hypot(rawX, rawY);
  if (mag <= deadzone) {
    return { x: 0, y: 0 };
  }
  const span = Math.max(0.05, outerMax - deadzone);
  const scaled = Math.min(1, (mag - deadzone) / span);
  return {
    x: (rawX / mag) * scaled,
    y: (rawY / mag) * scaled,
  };
}

/**
 * Reads D-Pad state from either standard digital buttons [12..15] or raw USB HID hat axis [9].
 */
export function readDPad(gp: Gamepad): { x: number; y: number } {
  const up = Boolean(gp.buttons[12]?.pressed);
  const down = Boolean(gp.buttons[13]?.pressed);
  const left = Boolean(gp.buttons[14]?.pressed);
  const right = Boolean(gp.buttons[15]?.pressed);

  if (up || down || left || right) {
    return {
      x: (right ? 1 : 0) - (left ? 1 : 0),
      y: (down ? 1 : 0) - (up ? 1 : 0),
    };
  }

  // Some non-standard Switch Pro USB HID drivers map D-pad onto axes[9] hat switch
  if (gp.mapping !== 'standard' && gp.axes.length > 9) {
    const hat = gp.axes[9];
    if (Number.isFinite(hat) && hat >= -1.05 && hat <= 1.05) {
      // Standard DirectInput hat encoding in [-1..1] around N=-1, NE=-0.71, E=-0.43, SE=-0.14, S=0.14, SW=0.43, W=0.71, NW=1.0
      if (hat < -0.86) return { x: 0, y: -1 };
      if (hat < -0.57) return { x: 1, y: -1 };
      if (hat < -0.29) return { x: 1, y: 0 };
      if (hat < -0.01) return { x: 1, y: 1 };
      if (hat < 0.29) return { x: 0, y: 1 };
      if (hat < 0.57) return { x: -1, y: 1 };
      if (hat < 0.86) return { x: -1, y: 0 };
      return { x: -1, y: -1 };
    }
  }

  return { x: 0, y: 0 };
}

function btnPressed(gp: Gamepad, idx: number, threshold = 0.25): boolean {
  const b = gp.buttons[idx];
  if (!b) return false;
  return b.pressed || b.value >= threshold;
}

const liveState: GamepadInputState = {
  connected: false,
  isSwitchPro: false,
  index: -1,
  name: '',
  mapping: '',
  lx: 0,
  ly: 0,
  rx: 0,
  ry: 0,
  dpadX: 0,
  dpadY: 0,
  b: false,
  a: false,
  y: false,
  x: false,
  l: false,
  r: false,
  zl: false,
  zr: false,
  minus: false,
  plus: false,
  l3: false,
  r3: false,
  home: false,
};

function findPrimaryGamepad(): { gp: Gamepad; activeCount: number } | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;

  let activeCount = 0;
  let preferred: Gamepad | null = null;

  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!p || !p.connected) continue;
    activeCount++;
    if (!preferred) {
      preferred = p;
    } else if (isSwitchProControllerId(p.id) && !isSwitchProControllerId(preferred.id)) {
      preferred = p;
    }
  }

  return preferred ? { gp: preferred, activeCount } : null;
}

/**
 * Allocation-free 60fps gamepad state reader for game animation loops.
 * Returns a shared reusable state object updated in-place.
 */
export function getGamepadInput(): Readonly<GamepadInputState> {
  const found = findPrimaryGamepad();
  if (!found) {
    liveState.connected = false;
    liveState.isSwitchPro = false;
    liveState.index = -1;
    liveState.name = '';
    liveState.mapping = '';
    liveState.lx = 0;
    liveState.ly = 0;
    liveState.rx = 0;
    liveState.ry = 0;
    liveState.dpadX = 0;
    liveState.dpadY = 0;
    liveState.b = false;
    liveState.a = false;
    liveState.y = false;
    liveState.x = false;
    liveState.l = false;
    liveState.r = false;
    liveState.zl = false;
    liveState.zr = false;
    liveState.minus = false;
    liveState.plus = false;
    liveState.l3 = false;
    liveState.r3 = false;
    liveState.home = false;
    return liveState;
  }

  const { gp } = found;
  const switchPro = isSwitchProControllerId(gp.id);
  const outerMax = switchPro ? 0.84 : 0.96;

  const left = normalizeStickVector(gp.axes[0] ?? 0, gp.axes[1] ?? 0, 0.18, outerMax);
  const right = normalizeStickVector(gp.axes[2] ?? 0, gp.axes[3] ?? 0, 0.18, outerMax);
  const dpad = readDPad(gp);

  liveState.connected = true;
  liveState.isSwitchPro = switchPro;
  liveState.index = gp.index;
  liveState.name = gp.id;
  liveState.mapping = gp.mapping || 'raw';
  liveState.lx = left.x;
  liveState.ly = left.y;
  liveState.rx = right.x;
  liveState.ry = right.y;
  liveState.dpadX = dpad.x;
  liveState.dpadY = dpad.y;

  // Nintendo Switch Pro standard Chromium/Firefox USB layout:
  // 0: B (bottom), 1: A (right), 2: Y (left), 3: X (top)
  // 4: L, 5: R, 6: ZL, 7: ZR, 8: Minus, 9: Plus, 10: L3, 11: R3, 12..15: DPad, 16: Home
  liveState.b = btnPressed(gp, 0);
  liveState.a = btnPressed(gp, 1);
  liveState.y = btnPressed(gp, 2);
  liveState.x = btnPressed(gp, 3);
  liveState.l = btnPressed(gp, 4);
  liveState.r = btnPressed(gp, 5);
  liveState.zl = btnPressed(gp, 6);
  liveState.zr = btnPressed(gp, 7);
  liveState.minus = btnPressed(gp, 8);
  liveState.plus = btnPressed(gp, 9);
  liveState.l3 = btnPressed(gp, 10);
  liveState.r3 = btnPressed(gp, 11);
  liveState.home = btnPressed(gp, 16);

  return liveState;
}

export function getGamepadSummary(): GamepadSummary {
  const found = findPrimaryGamepad();
  if (!found) {
    return {
      connected: false,
      isSwitchPro: false,
      name: '',
      activeCount: 0,
    };
  }
  return {
    connected: true,
    isSwitchPro: isSwitchProControllerId(found.gp.id),
    name: found.gp.id,
    activeCount: found.activeCount,
  };
}

export type RumblePreset = 'light' | 'hit' | 'explosion' | 'boost' | 'damage' | 'win';

export interface RumbleEffectParams {
  duration: number;
  strongMagnitude: number;
  weakMagnitude: number;
}

const RUMBLE_STORAGE_KEY = 'pavilion_arcade_rumble_v1';
const RUMBLE_EVENT = 'pavilion-rumble-change';
let lastRumbleTimestamp = 0;

export function computeRumbleParams(preset: RumblePreset): RumbleEffectParams {
  switch (preset) {
    case 'light':
      return { duration: 48, strongMagnitude: 0.08, weakMagnitude: 0.26 };
    case 'hit':
      return { duration: 85, strongMagnitude: 0.34, weakMagnitude: 0.48 };
    case 'explosion':
      return { duration: 220, strongMagnitude: 0.85, weakMagnitude: 0.65 };
    case 'boost':
      return { duration: 145, strongMagnitude: 0.24, weakMagnitude: 0.72 };
    case 'damage':
      return { duration: 270, strongMagnitude: 0.92, weakMagnitude: 0.52 };
    case 'win':
      return { duration: 210, strongMagnitude: 0.44, weakMagnitude: 0.76 };
  }
}

export function isRumbleEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(RUMBLE_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setRumbleEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RUMBLE_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(RUMBLE_EVENT, { detail: enabled }));
}

export function useRumblePreference(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabledState] = useState<boolean>(() => isRumbleEnabled());

  useEffect(() => {
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail;
      if (typeof next === 'boolean') setEnabledState(next);
    };
    window.addEventListener(RUMBLE_EVENT, onChange);
    return () => window.removeEventListener(RUMBLE_EVENT, onChange);
  }, []);

  const update = (next: boolean) => {
    setRumbleEnabled(next);
    setEnabledState(next);
  };

  return [enabled, update];
}

export function triggerGamepadRumble(preset: RumblePreset): boolean {
  if (typeof window === 'undefined' || !isRumbleEnabled()) return false;
  const now = performance.now();
  const minCooldown = preset === 'damage' || preset === 'explosion' || preset === 'win' ? 35 : 55;
  if (now - lastRumbleTimestamp < minCooldown) return false;

  const found = findPrimaryGamepad();
  if (!found) return false;
  const gp = found.gp;
  const params = computeRumbleParams(preset);
  lastRumbleTimestamp = now;

  try {
    const actuator = (gp as unknown as {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          opts: { startDelay: number; duration: number; strongMagnitude: number; weakMagnitude: number }
        ) => Promise<string> | void;
      };
      hapticActuators?: Array<{ pulse?: (value: number, duration: number) => Promise<boolean> | void }>;
    }).vibrationActuator;

    if (actuator && typeof actuator.playEffect === 'function') {
      void Promise.resolve(
        actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: params.duration,
          strongMagnitude: params.strongMagnitude,
          weakMagnitude: params.weakMagnitude,
        })
      ).catch(() => {});
      return true;
    }

    const haptics = (gp as unknown as {
      hapticActuators?: Array<{ pulse?: (value: number, duration: number) => Promise<boolean> | void }>;
    }).hapticActuators;
    if (haptics?.[0] && typeof haptics[0].pulse === 'function') {
      void Promise.resolve(haptics[0].pulse(Math.max(params.strongMagnitude, params.weakMagnitude), params.duration)).catch(() => {});
      return true;
    }
  } catch {
    // Ignore unsupported HID rumble environments
  }

  return false;
}

export function useGamepadStatus(): GamepadSummary {
  const [summary, setSummary] = useState<GamepadSummary>(() => getGamepadSummary());

  useEffect(() => {
    const refresh = () => {
      const next = getGamepadSummary();
      setSummary((prev) =>
        prev.connected === next.connected &&
        prev.isSwitchPro === next.isSwitchPro &&
        prev.name === next.name &&
        prev.activeCount === next.activeCount
          ? prev
          : next
      );
    };

    refresh();
    window.addEventListener('gamepadconnected', refresh);
    window.addEventListener('gamepaddisconnected', refresh);
    const id = window.setInterval(refresh, 750);
    return () => {
      window.removeEventListener('gamepadconnected', refresh);
      window.removeEventListener('gamepaddisconnected', refresh);
      window.clearInterval(id);
    };
  }, []);

  return summary;
}

export function useGamepadLiveTelemetry(enabled: boolean): GamepadInputState {
  const [snap, setSnap] = useState<GamepadInputState>(() => ({ ...getGamepadInput() }));

  useEffect(() => {
    if (!enabled) return;
    let rafId = 0;
    const tick = () => {
      setSnap({ ...getGamepadInput() });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [enabled]);

  return snap;
}

// Track edge transitions for synthetic keyboard bridging + UI actions
type VirtualKeyBinding = {
  id: string;
  key: string;
  code: string;
};

const BINDINGS: Record<string, VirtualKeyBinding> = {
  left: { id: 'left', key: 'ArrowLeft', code: 'ArrowLeft' },
  right: { id: 'right', key: 'ArrowRight', code: 'ArrowRight' },
  up: { id: 'up', key: 'ArrowUp', code: 'ArrowUp' },
  down: { id: 'down', key: 'ArrowDown', code: 'ArrowDown' },
  space: { id: 'space', key: ' ', code: 'Space' },
  enter: { id: 'enter', key: 'Enter', code: 'Enter' },
  shift: { id: 'shift', key: 'Shift', code: 'ShiftLeft' },
  z: { id: 'z', key: 'z', code: 'KeyZ' },
  x: { id: 'x', key: 'x', code: 'KeyX' },
  q: { id: 'q', key: 'q', code: 'KeyQ' },
  e: { id: 'e', key: 'e', code: 'KeyE' },
  p: { id: 'p', key: 'p', code: 'KeyP' },
  r: { id: 'r', key: 'r', code: 'KeyR' },
};

function isTypingTargetActive(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function dispatchKey(binding: VirtualKeyBinding, type: 'keydown' | 'keyup') {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      key: binding.key,
      code: binding.code,
      bubbles: true,
      cancelable: true,
    })
  );
}

export type GamepadButtonAction =
  | 'nav-left'
  | 'nav-right'
  | 'nav-up'
  | 'nav-down'
  | 'confirm'
  | 'back'
  | 'ranks'
  | 'l'
  | 'r'
  | 'home';

const actionListeners = new Set<(action: GamepadButtonAction) => void>();

export function subscribeGamepadActions(cb: (action: GamepadButtonAction) => void): () => void {
  actionListeners.add(cb);
  return () => actionListeners.delete(cb);
}

function emitAction(action: GamepadButtonAction) {
  actionListeners.forEach((cb) => cb(action));
}

let bridgeStopFn: (() => void) | null = null;
let bridgeConsumerCount = 0;

/**
 * Starts the global Nintendo Switch Pro / USB controller bridge.
 * Emits debounced navigation actions for Game Hub & dispatches synthetic KeyboardEvents
 * during gameplay so every 2D and 3D game works out of the box.
 */
export function retainGamepadBridge(): () => void {
  bridgeConsumerCount++;
  if (!bridgeStopFn && typeof window !== 'undefined') {
    const heldKeys = new Set<string>();
    const prevEdges: Record<string, boolean> = {};
    let navCooldown = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const syncVirtualKey = (binding: VirtualKeyBinding, active: boolean) => {
      const wasActive = heldKeys.has(binding.id);
      if (active && !wasActive) {
        heldKeys.add(binding.id);
        dispatchKey(binding, 'keydown');
      } else if (!active && wasActive) {
        heldKeys.delete(binding.id);
        dispatchKey(binding, 'keyup');
      }
    };

    const edge = (name: string, pressed: boolean): boolean => {
      const rising = pressed && !prevEdges[name];
      prevEdges[name] = pressed;
      return rising;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      navCooldown = Math.max(0, navCooldown - dt);

      const gp = getGamepadInput();
      if (!gp.connected || isTypingTargetActive()) {
        if (heldKeys.size > 0) {
          for (const id of Array.from(heldKeys)) {
            const b = BINDINGS[id];
            if (b) dispatchKey(b, 'keyup');
          }
          heldKeys.clear();
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const stagePhase = document.body.dataset.state; // 'title' | 'playing' | 'paused' | 'gameover' | undefined
      const inPlaying = stagePhase === 'playing';

      const dirLeft = gp.dpadX < 0 || gp.lx < -0.45;
      const dirRight = gp.dpadX > 0 || gp.lx > 0.45;
      const dirUp = gp.dpadY < 0 || gp.ly < -0.45;
      const dirDown = gp.dpadY > 0 || gp.ly > 0.45;

      // Menu / Hub navigation actions with smooth auto-repeat
      if (!inPlaying) {
        const anyDir = dirLeft || dirRight || dirUp || dirDown;
        if (!anyDir) {
          navCooldown = 0;
        } else if (navCooldown <= 0) {
          if (dirLeft) emitAction('nav-left');
          else if (dirRight) emitAction('nav-right');
          if (dirUp) emitAction('nav-up');
          else if (dirDown) emitAction('nav-down');
          navCooldown = 0.2;
        }
      }

      if (edge('confirm', gp.a)) emitAction('confirm');
      if (edge('back', gp.b)) emitAction('back');
      if (edge('ranks', gp.x)) emitAction('ranks');
      if (edge('l', gp.l)) emitAction('l');
      if (edge('r', gp.r)) emitAction('r');
      if (edge('home', gp.home)) emitAction('home');

      // During gameplay or game title screen, bridge controller buttons to keyboard bindings
      if (stagePhase) {
        syncVirtualKey(BINDINGS.left, dirLeft);
        syncVirtualKey(BINDINGS.right, dirRight);
        syncVirtualKey(BINDINGS.up, dirUp);
        syncVirtualKey(BINDINGS.down, dirDown);

        if (stagePhase === 'title') {
          syncVirtualKey(BINDINGS.enter, gp.a || gp.plus);
          syncVirtualKey(BINDINGS.space, false);
        } else {
          syncVirtualKey(BINDINGS.enter, false);
          syncVirtualKey(BINDINGS.space, gp.a);
        }

        syncVirtualKey(BINDINGS.shift, gp.b);
        syncVirtualKey(BINDINGS.z, gp.y);
        syncVirtualKey(BINDINGS.x, gp.x);
        syncVirtualKey(BINDINGS.q, gp.l);
        syncVirtualKey(BINDINGS.e, gp.r);
        syncVirtualKey(BINDINGS.p, inPlaying || stagePhase === 'paused' ? gp.plus : false);
        syncVirtualKey(BINDINGS.r, gp.minus);
      } else if (heldKeys.size > 0) {
        for (const id of Array.from(heldKeys)) {
          const b = BINDINGS[id];
          if (b) dispatchKey(b, 'keyup');
        }
        heldKeys.clear();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    bridgeStopFn = () => {
      window.cancelAnimationFrame(rafId);
      for (const id of Array.from(heldKeys)) {
        const b = BINDINGS[id];
        if (b) dispatchKey(b, 'keyup');
      }
      heldKeys.clear();
    };
  }

  return () => {
    bridgeConsumerCount = Math.max(0, bridgeConsumerCount - 1);
    if (bridgeConsumerCount === 0 && bridgeStopFn) {
      bridgeStopFn();
      bridgeStopFn = null;
    }
  };
}
