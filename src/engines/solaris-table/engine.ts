/**
 * Pure deterministic 2D physics engine for Solaris Table 3D (electromechanical pinball).
 * Coordinate space: x in [-7.2, 7.2], y in [0, 26.4], +y toward the upper arch, gravity pulls down (-y).
 * Shooter lane runs along x in [5.6, 7.2]. Main playfield spans x in [-7.2, 5.6] (center PLAY_CX = -0.8).
 */

export const TABLE_HALF_W = 7.2;
export const TABLE_HEIGHT = 26.4;
export const ARCH_CENTER_Y = 19.2;
export const ARCH_RADIUS = 7.2;
export const SHOOTER_DIVIDER_X = 5.6;
export const SHOOTER_LANE_X = 6.4;
export const SHOOTER_REST_Y = 2.25;
export const PLAY_CX = -0.8;
export const BALL_RADIUS = 0.39;
export const MAX_BALL_SPEED = 36;
export const GRAVITY = -16.8;
export const SUBSTEPS = 8;
export const INITIAL_BALLS = 3;
export const BALL_SAVE_SECONDS = 10;
export const TILT_LIMIT = 100;
export const TILT_HEAT_PER_NUDGE = 38;
export const TILT_DECAY_PER_SEC = 18;
export const NUDGE_COOLDOWN = 0.45;
export const FLIPPER_LEN = 2.04;
export const FLIPPER_BASE_R = 0.31;
export const FLIPPER_TIP_R = 0.21;

export interface Vec2 {
  x: number;
  y: number;
}

export interface PinballBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  inShooterLane: boolean;
  trail: Vec2[];
}

export interface FlipperState {
  side: 'left' | 'right';
  pivot: Vec2;
  length: number;
  angle: number;
  prevAngle: number;
  angularVelocity: number;
  restAngle: number;
  activeAngle: number;
  pressed: boolean;
}

export interface BumperState {
  id: string;
  x: number;
  y: number;
  radius: number;
  kickSpeed: number;
  points: number;
  flash: number;
}

export interface SlingshotState {
  id: 'left' | 'right';
  a: Vec2; // active kicker start
  b: Vec2; // active kicker end
  c: Vec2; // back corner
  normal: Vec2; // outward face normal pointing toward center
  kickSpeed: number;
  points: number;
  flash: number;
}

export interface DropTargetState {
  id: string;
  a: Vec2;
  b: Vec2;
  normal: Vec2;
  dropped: boolean;
  flash: number;
}

export interface RolloverLaneState {
  id: string;
  x: number;
  y: number;
  radius: number;
  lit: boolean;
  inside: boolean;
  flash: number;
}

export interface SpinnerState {
  x: number;
  y: number;
  halfWidth: number;
  angle: number;
  spinSpeed: number;
  accumScore: number;
}

export interface WallSegment {
  a: Vec2;
  b: Vec2;
  restitution?: number;
  oneWayNormal?: Vec2; // if present, only collides when ball approaches opposite this normal
}

export type SolarisEventType =
  | 'launch'
  | 'flipper'
  | 'bumper'
  | 'slingshot'
  | 'drop'
  | 'bank_clear'
  | 'orbit_clear'
  | 'multiball'
  | 'spinner'
  | 'ball_save'
  | 'drain'
  | 'nudge'
  | 'tilt'
  | 'end';

export interface SolarisEvent {
  type: SolarisEventType;
  x: number;
  y: number;
  points?: number;
  intensity?: number;
}

export interface SolarisInput {
  leftFlipper: boolean;
  rightFlipper: boolean;
  plungerHold: boolean;
  nudgeLeft?: boolean;
  nudgeRight?: boolean;
  nudgeUp?: boolean;
}

export interface SolarisState {
  status: 'playing' | 'ended';
  score: number;
  ballsRemaining: number;
  multiplier: number;
  bankClears: number;
  orbitClears: number;
  multiballActive: boolean;
  ballSaveTimer: number;
  plungerCharge: number; // 0..1
  wasPlungerHeld: boolean;
  tiltHeat: number;
  tilted: boolean;
  nudgeCooldown: number;
  bankResetTimer: number;
  hitstopTimer: number;
  shakeTrauma: number;
  elapsedTime: number;
  nextBallId: number;
  totalBumpers: number;
  totalDrops: number;
  balls: PinballBall[];
  flippers: { left: FlipperState; right: FlipperState };
  bumpers: BumperState[];
  slingshots: SlingshotState[];
  dropTargets: DropTargetState[];
  rollovers: RolloverLaneState[];
  spinner: SpinnerState;
  walls: WallSegment[];
  events: SolarisEvent[];
  lastBanner: string | null;
  lastBannerTimer: number;
}

function normalize(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function closestPointOnSegment(px: number, py: number, a: Vec2, b: Vec2): { x: number; y: number; t: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq <= 1e-8) return { x: a.x, y: a.y, t: 0 };
  const t = clamp(((px - a.x) * abx + (py - a.y) * aby) / abLenSq, 0, 1);
  return { x: a.x + abx * t, y: a.y + aby * t, t };
}

export function buildTableWalls(): WallSegment[] {
  return [
    // Left outer wall
    { a: { x: -TABLE_HALF_W, y: 0 }, b: { x: -TABLE_HALF_W, y: ARCH_CENTER_Y }, restitution: 0.45 },
    // Right outer wall (shooter lane outer side)
    { a: { x: TABLE_HALF_W, y: 0 }, b: { x: TABLE_HALF_W, y: ARCH_CENTER_Y }, restitution: 0.45 },
    // Bottom shooter lane floor
    { a: { x: SHOOTER_DIVIDER_X, y: 0.35 }, b: { x: TABLE_HALF_W, y: 0.35 }, restitution: 0.2 },
    // Shooter lane inner divider
    { a: { x: SHOOTER_DIVIDER_X, y: 0.35 }, b: { x: SHOOTER_DIVIDER_X, y: 18.2 }, restitution: 0.5 },
    // One-way gate at top of shooter lane: lets ball travel LEFT into playfield, blocks returning RIGHT into shooter lane
    {
      a: { x: SHOOTER_DIVIDER_X, y: 18.2 },
      b: { x: 5.25, y: 24.4 },
      restitution: 0.5,
      oneWayNormal: { x: -1, y: 0 },
    },
    // Left & right lower drain aprons
    { a: { x: -TABLE_HALF_W, y: 4.35 }, b: { x: -2.05, y: 0.9 }, restitution: 0.32 },
    { a: { x: SHOOTER_DIVIDER_X, y: 4.35 }, b: { x: 0.45, y: 0.9 }, restitution: 0.32 },
    // Left inlane guide (feeds directly onto left flipper pivot)
    { a: { x: -5.95, y: 7.9 }, b: { x: -5.95, y: 4.7 }, restitution: 0.38 },
    { a: { x: -5.95, y: 4.7 }, b: { x: -3.4, y: 2.75 }, restitution: 0.3 },
    // Right inlane guide (feeds directly onto right flipper pivot)
    { a: { x: 4.35, y: 7.9 }, b: { x: 4.35, y: 4.7 }, restitution: 0.38 },
    { a: { x: 4.35, y: 4.7 }, b: { x: 1.8, y: 2.75 }, restitution: 0.3 },
    // Upper rollover lane divider fins (3 lanes centered at -2.4, -0.8, +0.8)
    { a: { x: -1.6, y: 20.4 }, b: { x: -1.6, y: 22.8 }, restitution: 0.5 },
    { a: { x: 0.0, y: 20.4 }, b: { x: 0.0, y: 22.8 }, restitution: 0.5 },
    // Upper left lane bumper deflector fin
    { a: { x: -7.2, y: 15.8 }, b: { x: -5.75, y: 17.5 }, restitution: 0.5 },
    // Subtle left drop-bank backing rail
    { a: { x: -6.55, y: 10.3 }, b: { x: -6.55, y: 14.3 }, restitution: 0.45 },
    // Upper right orbit guide fin (channels ball smoothly through spinner)
    { a: { x: 2.95, y: 14.2 }, b: { x: 2.95, y: 17.4 }, restitution: 0.45 },
  ];
}

function makeDropTargets(): DropTargetState[] {
  const specs: Array<{ id: string; x1: number; y1: number; x2: number; y2: number }> = [
    { id: 'd1', x1: -5.85, y1: 13.7, x2: -5.68, y2: 12.75 },
    { id: 'd2', x1: -5.58, y1: 12.45, x2: -5.41, y2: 11.5 },
    { id: 'd3', x1: -5.31, y1: 11.2, x2: -5.14, y2: 10.25 },
  ];
  return specs.map((s) => {
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    // Normal pointing right/up toward center PLAY_CX
    const n = normalize(-dy, dx);
    const oriented = n.x > 0 ? n : { x: -n.x, y: -n.y };
    return {
      id: s.id,
      a: { x: s.x1, y: s.y1 },
      b: { x: s.x2, y: s.y2 },
      normal: oriented,
      dropped: false,
      flash: 0,
    };
  });
}

function makeShooterBall(id: number): PinballBall {
  return {
    id,
    x: SHOOTER_LANE_X,
    y: SHOOTER_REST_Y,
    vx: 0,
    vy: 0,
    inShooterLane: true,
    trail: [],
  };
}

export function createSolarisState(): SolarisState {
  const leftRest = (-28 * Math.PI) / 180;
  const leftActive = (31 * Math.PI) / 180;
  const rightRest = (208 * Math.PI) / 180;
  const rightActive = (149 * Math.PI) / 180;

  return {
    status: 'playing',
    score: 0,
    ballsRemaining: INITIAL_BALLS,
    multiplier: 1,
    bankClears: 0,
    orbitClears: 0,
    multiballActive: false,
    ballSaveTimer: 0,
    plungerCharge: 0,
    wasPlungerHeld: false,
    tiltHeat: 0,
    tilted: false,
    nudgeCooldown: 0,
    bankResetTimer: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    elapsedTime: 0,
    nextBallId: 2,
    totalBumpers: 0,
    totalDrops: 0,
    balls: [makeShooterBall(1)],
    flippers: {
      left: {
        side: 'left',
        pivot: { x: -3.4, y: 2.75 },
        length: FLIPPER_LEN,
        angle: leftRest,
        prevAngle: leftRest,
        angularVelocity: 0,
        restAngle: leftRest,
        activeAngle: leftActive,
        pressed: false,
      },
      right: {
        side: 'right',
        pivot: { x: 1.8, y: 2.75 },
        length: FLIPPER_LEN,
        angle: rightRest,
        prevAngle: rightRest,
        angularVelocity: 0,
        restAngle: rightRest,
        activeAngle: rightActive,
        pressed: false,
      },
    },
    bumpers: [
      { id: 'b-top-l', x: -2.65, y: 17.55, radius: 0.96, kickSpeed: 18.5, points: 150, flash: 0 },
      { id: 'b-top-r', x: 1.05, y: 17.55, radius: 0.96, kickSpeed: 18.5, points: 150, flash: 0 },
      { id: 'b-low', x: -0.8, y: 14.35, radius: 0.96, kickSpeed: 19.5, points: 200, flash: 0 },
    ],
    slingshots: [
      {
        id: 'left',
        a: { x: -4.85, y: 7.55 },
        b: { x: -3.15, y: 4.15 },
        c: { x: -4.85, y: 4.8 },
        normal: normalize(3.4, 1.7),
        kickSpeed: 16.5,
        points: 100,
        flash: 0,
      },
      {
        id: 'right',
        a: { x: 3.25, y: 7.55 },
        b: { x: 1.55, y: 4.15 },
        c: { x: 3.25, y: 4.8 },
        normal: normalize(-3.4, 1.7),
        kickSpeed: 16.5,
        points: 100,
        flash: 0,
      },
    ],
    dropTargets: makeDropTargets(),
    rollovers: [
      { id: 'r1', x: -2.4, y: 21.8, radius: 0.56, lit: false, inside: false, flash: 0 },
      { id: 'r2', x: -0.8, y: 21.8, radius: 0.56, lit: false, inside: false, flash: 0 },
      { id: 'r3', x: 0.8, y: 21.8, radius: 0.56, lit: false, inside: false, flash: 0 },
    ],
    spinner: {
      x: 4.28,
      y: 15.8,
      halfWidth: 1.28,
      angle: 0,
      spinSpeed: 0,
      accumScore: 0,
    },
    walls: buildTableWalls(),
    events: [],
    lastBanner: null,
    lastBannerTimer: 0,
  };
}

function addScore(state: SolarisState, basePoints: number): number {
  const pts = Math.round(basePoints * state.multiplier);
  state.score += pts;
  return pts;
}

function setBanner(state: SolarisState, text: string, duration = 2.1): void {
  state.lastBanner = text;
  state.lastBannerTimer = duration;
}

function collideBallWithSegment(
  ball: PinballBall,
  a: Vec2,
  b: Vec2,
  restitution: number,
  oneWayNormal?: Vec2,
): boolean {
  const cp = closestPointOnSegment(ball.x, ball.y, a, b);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= BALL_RADIUS * BALL_RADIUS) return false;

  const dist = Math.sqrt(distSq);
  let nx: number;
  let ny: number;
  if (dist > 1e-6) {
    nx = dx / dist;
    ny = dy / dist;
  } else {
    const segN = normalize(-(b.y - a.y), b.x - a.x);
    nx = segN.x;
    ny = segN.y;
  }

  if (oneWayNormal) {
    // Only block balls traveling INTO the wall against oneWayNormal
    const dot = ball.vx * oneWayNormal.x + ball.vy * oneWayNormal.y;
    if (dot >= -0.05 && dx * oneWayNormal.x + dy * oneWayNormal.y <= 0.12) {
      return false;
    }
    if (nx * oneWayNormal.x + ny * oneWayNormal.y < 0) {
      return false;
    }
  }

  const overlap = BALL_RADIUS - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    return true;
  }
  return false;
}

function collideBallWithFlipper(
  ball: PinballBall,
  flipper: FlipperState,
  state: SolarisState,
): void {
  const tipX = flipper.pivot.x + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.pivot.y + Math.sin(flipper.angle) * flipper.length;
  const cp = closestPointOnSegment(ball.x, ball.y, flipper.pivot, { x: tipX, y: tipY });
  const localR = FLIPPER_BASE_R + (FLIPPER_TIP_R - FLIPPER_BASE_R) * cp.t;
  const sumR = BALL_RADIUS + localR;

  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= sumR * sumR) return;

  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : 0;
  const ny = dist > 1e-6 ? dy / dist : 1;

  const overlap = sumR - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  // Point velocity of flipper contact point: v = omega x r
  const rx = cp.x - flipper.pivot.x;
  const ry = cp.y - flipper.pivot.y;
  const fvx = -flipper.angularVelocity * ry;
  const fvy = flipper.angularVelocity * rx;

  const rvx = ball.vx - fvx;
  const rvy = ball.vy - fvy;
  const vn = rvx * nx + rvy * ny;

  if (vn < 0) {
    const activeSwingUp =
      (flipper.side === 'left' && flipper.angularVelocity > 0.5) ||
      (flipper.side === 'right' && flipper.angularVelocity < -0.5);
    const restitution = activeSwingUp ? 0.55 : 0.34;
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;

    // Extra crisp mechanical upward impulse when actively swinging up
    if (activeSwingUp && ny > 0.15) {
      const leverage = 0.45 + 0.55 * cp.t;
      ball.vx += fvx * 0.42 * leverage;
      ball.vy += Math.max(0, fvy * 0.58 * leverage);
      state.events.push({
        type: 'flipper',
        x: cp.x,
        y: cp.y,
        intensity: clamp(Math.abs(flipper.angularVelocity) / 20, 0.3, 1),
      });
    }
  }
}

export function launchPlungerBall(state: SolarisState, charge: number): boolean {
  const shooterBall = state.balls.find((b) => b.inShooterLane && b.y < 5.0);
  if (!shooterBall) return false;
  const power = clamp(charge, 0.25, 1);
  // Calibrated launch velocity to clear the upper right arch reliably into the main playfield
  shooterBall.vy = 23.8 + power * 10.2;
  shooterBall.vx = -0.35 * power;
  state.plungerCharge = 0;
  if (state.ballSaveTimer <= 0 && state.ballsRemaining >= 1) {
    state.ballSaveTimer = BALL_SAVE_SECONDS;
  }
  state.events.push({ type: 'launch', x: shooterBall.x, y: shooterBall.y, intensity: power });
  return true;
}

export function stepSolaris(state: SolarisState, rawDt: number, input: SolarisInput): void {
  state.events.length = 0;
  if (state.status !== 'playing') return;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.elapsedTime += dt;

  // Decay visual timers
  state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.2);
  if (state.lastBannerTimer > 0) {
    state.lastBannerTimer = Math.max(0, state.lastBannerTimer - dt);
    if (state.lastBannerTimer === 0) state.lastBanner = null;
  }
  if (state.nudgeCooldown > 0) state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);
  if (state.tiltHeat > 0 && !state.tilted) {
    state.tiltHeat = Math.max(0, state.tiltHeat - TILT_DECAY_PER_SEC * dt);
  }
  for (const b of state.bumpers) b.flash = Math.max(0, b.flash - dt * 5.2);
  for (const s of state.slingshots) s.flash = Math.max(0, s.flash - dt * 5.5);
  for (const d of state.dropTargets) d.flash = Math.max(0, d.flash - dt * 4.5);
  for (const r of state.rollovers) r.flash = Math.max(0, r.flash - dt * 4.0);

  // Drop bank auto-reset timer after bank clear
  if (state.bankResetTimer > 0) {
    state.bankResetTimer -= dt;
    if (state.bankResetTimer <= 0) {
      for (const d of state.dropTargets) d.dropped = false;
    }
  }

  // Spinner inertia
  if (Math.abs(state.spinner.spinSpeed) > 0.05) {
    const prevRevs = Math.floor(state.spinner.angle / Math.PI);
    state.spinner.angle += state.spinner.spinSpeed * dt;
    state.spinner.spinSpeed *= Math.pow(0.28, dt);
    const nextRevs = Math.floor(state.spinner.angle / Math.PI);
    const revs = Math.abs(nextRevs - prevRevs);
    if (revs > 0) {
      const pts = addScore(state, revs * 50);
      state.spinner.accumScore += pts;
      state.events.push({ type: 'spinner', x: state.spinner.x, y: state.spinner.y, points: pts });
    }
  } else {
    state.spinner.spinSpeed = 0;
  }

  // Ball save timer ticks only once a ball has exited the shooter lane
  const anyBallInPlay = state.balls.some((b) => !b.inShooterLane);
  if (anyBallInPlay && state.ballSaveTimer > 0) {
    state.ballSaveTimer = Math.max(0, state.ballSaveTimer - dt);
  }

  // Plunger charge / release handling
  const ballOnPlunger = state.balls.find((b) => b.inShooterLane && b.y < 5.0 && b.vy < 3.0);
  if (ballOnPlunger) {
    if (input.plungerHold) {
      state.plungerCharge = clamp(state.plungerCharge + dt * 1.35, 0, 1);
      const plungerTop = SHOOTER_REST_Y - BALL_RADIUS - state.plungerCharge * 1.15;
      ballOnPlunger.y = plungerTop + BALL_RADIUS;
      ballOnPlunger.vy = 0;
    } else if (state.wasPlungerHeld && state.plungerCharge > 0.08) {
      launchPlungerBall(state, state.plungerCharge);
    }
  } else {
    state.plungerCharge = Math.max(0, state.plungerCharge - dt * 6);
  }
  state.wasPlungerHeld = input.plungerHold;

  // Nudge & Tilt
  const wantNudge = input.nudgeLeft || input.nudgeRight || input.nudgeUp;
  if (wantNudge && !state.tilted && state.nudgeCooldown <= 0 && anyBallInPlay) {
    state.nudgeCooldown = NUDGE_COOLDOWN;
    state.tiltHeat = Math.min(TILT_LIMIT + 10, state.tiltHeat + TILT_HEAT_PER_NUDGE);
    state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.55);
    const ix = input.nudgeLeft ? -3.4 : input.nudgeRight ? 3.4 : 0;
    const iy = input.nudgeUp ? 2.8 : 0.9;
    for (const ball of state.balls) {
      if (!ball.inShooterLane) {
        ball.vx += ix;
        ball.vy += iy;
      }
    }
    if (state.tiltHeat >= TILT_LIMIT) {
      state.tilted = true;
      setBanner(state, 'TILT — FLIPPERS LOCKED', 2.8);
      state.events.push({ type: 'tilt', x: PLAY_CX, y: 10, intensity: 1 });
    } else {
      state.events.push({ type: 'nudge', x: PLAY_CX, y: 10, intensity: 0.6 });
    }
  }

  // Brief impact hitstop for heavy hits
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  const subDt = dt / SUBSTEPS;
  const flipUpSpeed = 24.0;
  const flipDownSpeed = 14.5;

  const updateFlipper = (f: FlipperState, pressedRaw: boolean) => {
    const pressed = state.tilted ? false : pressedRaw;
    f.pressed = pressed;
    f.prevAngle = f.angle;
    const target = pressed ? f.activeAngle : f.restAngle;
    const speed = pressed ? flipUpSpeed : flipDownSpeed;
    const diff = target - f.angle;
    const maxStep = speed * subDt;
    if (Math.abs(diff) <= maxStep) {
      f.angle = target;
    } else {
      f.angle += Math.sign(diff) * maxStep;
    }
    f.angularVelocity = (f.angle - f.prevAngle) / subDt;
  };

  for (let s = 0; s < SUBSTEPS; s++) {
    updateFlipper(state.flippers.left, input.leftFlipper);
    updateFlipper(state.flippers.right, input.rightFlipper);

    for (const ball of state.balls) {
      ball.vy += GRAVITY * subDt;
      // Subtle table rolling drag
      const drag = Math.pow(0.96, subDt);
      ball.vx *= drag;
      ball.vy *= drag;

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Update shooter lane membership
      if (ball.inShooterLane && ball.x < SHOOTER_DIVIDER_X - BALL_RADIUS * 0.4) {
        ball.inShooterLane = false;
      }

      // Top semicircular arch collision
      if (ball.y > ARCH_CENTER_Y) {
        const dx = ball.x;
        const dy = ball.y - ARCH_CENTER_Y;
        const dist = Math.hypot(dx, dy);
        const maxR = ARCH_RADIUS - BALL_RADIUS;
        if (dist > maxR && dist > 1e-6) {
          const nx = -dx / dist;
          const ny = -dy / dist;
          ball.x = (dx / dist) * maxR;
          ball.y = ARCH_CENTER_Y + (dy / dist) * maxR;
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.48 * vn * nx;
            ball.vy -= 1.48 * vn * ny;
          }
        }
      }

      // Static wall segments
      for (const wall of state.walls) {
        collideBallWithSegment(ball, wall.a, wall.b, wall.restitution ?? 0.45, wall.oneWayNormal);
      }

      // Keep ball seated cleanly on plunger face when in shooter lane
      if (ball.inShooterLane) {
        const plungerTop = SHOOTER_REST_Y - BALL_RADIUS - state.plungerCharge * 1.15;
        if (ball.y - BALL_RADIUS < plungerTop) {
          ball.y = plungerTop + BALL_RADIUS;
          if (ball.vy < 0) ball.vy = 0;
        }
      }

      // Flippers
      collideBallWithFlipper(ball, state.flippers.left, state);
      collideBallWithFlipper(ball, state.flippers.right, state);

      // Pop bumpers
      for (const bumper of state.bumpers) {
        const dx = ball.x - bumper.x;
        const dy = ball.y - bumper.y;
        const sumR = BALL_RADIUS + bumper.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < sumR * sumR) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = bumper.x + nx * (sumR + 0.01);
          ball.y = bumper.y + ny * (sumR + 0.01);
          if (!state.tilted) {
            ball.vx = nx * bumper.kickSpeed;
            ball.vy = ny * bumper.kickSpeed;
            bumper.flash = 1;
            state.totalBumpers++;
            const pts = addScore(state, bumper.points);
            state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.24);
            state.events.push({ type: 'bumper', x: bumper.x, y: bumper.y, points: pts, intensity: 0.75 });
          } else {
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) {
              ball.vx -= 1.35 * vn * nx;
              ball.vy -= 1.35 * vn * ny;
            }
          }
        }
      }

      // Slingshots (active diagonal face + passive back faces)
      for (const sling of state.slingshots) {
        // Check active kicker edge a -> b first
        const cp = closestPointOnSegment(ball.x, ball.y, sling.a, sling.b);
        const dx = ball.x - cp.x;
        const dy = ball.y - cp.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < BALL_RADIUS * BALL_RADIUS) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x += nx * (BALL_RADIUS - dist + 0.01);
          ball.y += ny * (BALL_RADIUS - dist + 0.01);
          const facingKicker = nx * sling.normal.x + ny * sling.normal.y > 0.25;
          if (facingKicker && !state.tilted) {
            ball.vx = sling.normal.x * sling.kickSpeed;
            ball.vy = sling.normal.y * sling.kickSpeed;
            sling.flash = 1;
            const pts = addScore(state, sling.points);
            state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.2);
            state.events.push({ type: 'slingshot', x: cp.x, y: cp.y, points: pts, intensity: 0.65 });
          } else {
            const vn = ball.vx * nx + ball.vy * ny;
            if (vn < 0) {
              ball.vx -= 1.45 * vn * nx;
              ball.vy -= 1.45 * vn * ny;
            }
          }
        }
        // Passive back sides
        collideBallWithSegment(ball, sling.a, sling.c, 0.42);
        collideBallWithSegment(ball, sling.b, sling.c, 0.42);
      }

      // Drop targets
      for (const dtgt of state.dropTargets) {
        if (dtgt.dropped) continue;
        const hit = collideBallWithSegment(ball, dtgt.a, dtgt.b, 0.65);
        if (hit && !state.tilted) {
          dtgt.dropped = true;
          dtgt.flash = 1;
          state.totalDrops++;
          const pts = addScore(state, 350);
          state.events.push({ type: 'drop', x: (dtgt.a.x + dtgt.b.x) * 0.5, y: (dtgt.a.y + dtgt.b.y) * 0.5, points: pts });

          if (state.dropTargets.every((t) => t.dropped)) {
            state.bankClears++;
            state.multiplier = Math.min(5, state.multiplier + 1);
            const bonus = addScore(state, 1500);
            state.bankResetTimer = 1.05;
            state.hitstopTimer = 0.035;
            state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.5);
            state.events.push({
              type: 'bank_clear',
              x: -5.4,
              y: 12.0,
              points: bonus,
              intensity: 1,
            });
            // Trigger 2-ball Multiball if fewer than 2 active balls
            if (state.balls.length < 2) {
              state.multiballActive = true;
              state.balls.push({
                id: state.nextBallId++,
                x: PLAY_CX,
                y: 22.8,
                vx: -4.2,
                vy: -6.5,
                inShooterLane: false,
                trail: [],
              });
              state.ballSaveTimer = Math.max(state.ballSaveTimer, 6.0);
              setBanner(state, `${state.multiplier}× MULTIPLIER · MULTIBALL`, 2.6);
              state.events.push({ type: 'multiball', x: PLAY_CX, y: 22.8, intensity: 1 });
            } else {
              setBanner(state, `BANK CLEAR · ${state.multiplier}× MULTIPLIER`, 2.2);
            }
          }
        }
      }

      // Upper rollover lanes (sensor triggers)
      for (const r of state.rollovers) {
        const d = Math.hypot(ball.x - r.x, ball.y - r.y);
        if (d < r.radius + BALL_RADIUS * 0.55) {
          if (!r.inside && !state.tilted) {
            r.inside = true;
            r.flash = 1;
            const wasLit = r.lit;
            r.lit = true;
            if (!wasLit) {
              addScore(state, 250);
              if (state.rollovers.every((lane) => lane.lit)) {
                state.orbitClears++;
                const bonus = addScore(state, 2000);
                state.ballSaveTimer = Math.max(state.ballSaveTimer, 5.0);
                for (const lane of state.rollovers) {
                  lane.lit = false;
                  lane.flash = 1;
                }
                setBanner(state, 'ORBIT COMPLETE · SAVE EXTENDED', 2.2);
                state.events.push({ type: 'orbit_clear', x: PLAY_CX, y: 21.8, points: bonus, intensity: 0.9 });
              }
            }
          }
        } else {
          r.inside = false;
        }
      }

      // Spinner gate sensor
      if (
        !ball.inShooterLane &&
        Math.abs(ball.x - state.spinner.x) < state.spinner.halfWidth &&
        Math.abs(ball.y - state.spinner.y) < 0.36 &&
        Math.abs(ball.vy) > 1.8
      ) {
        state.spinner.spinSpeed += ball.vy * 0.52;
      }

      // Speed cap to prevent tunneling
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd > MAX_BALL_SPEED) {
        const sFactor = MAX_BALL_SPEED / spd;
        ball.vx *= sFactor;
        ball.vy *= sFactor;
      }
    }

    // Ball-to-ball collisions during multiball
    for (let i = 0; i < state.balls.length; i++) {
      for (let j = i + 1; j < state.balls.length; j++) {
        const a = state.balls[i];
        const b = state.balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = BALL_RADIUS * 2;
        const distSq = dx * dx + dy * dy;
        if (distSq > 1e-6 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const dvx = b.vx - a.vx;
          const dvy = b.vy - a.vy;
          const vn = dvx * nx + dvy * ny;
          if (vn < 0) {
            const imp = -0.92 * vn;
            a.vx -= imp * nx;
            a.vy -= imp * ny;
            b.vx += imp * nx;
            b.vy += imp * ny;
          }
        }
      }
    }
  }

  // Record smooth trails for rendering
  for (const ball of state.balls) {
    ball.trail.unshift({ x: ball.x, y: ball.y });
    if (ball.trail.length > 9) ball.trail.pop();
  }

  // Drain handling
  const survivors: PinballBall[] = [];
  for (const ball of state.balls) {
    if (ball.y < 0.45 && !ball.inShooterLane) {
      if (state.ballSaveTimer > 0 && survivors.length === 0) {
        // Ball Save auto-relaunch
        setBanner(state, 'BALL SAVED', 1.8);
        state.events.push({ type: 'ball_save', x: PLAY_CX, y: 1.2, intensity: 0.7 });
        survivors.push(makeShooterBall(state.nextBallId++));
        state.ballSaveTimer = 0;
        state.tilted = false;
        state.tiltHeat = 0;
      } else {
        state.events.push({ type: 'drain', x: ball.x, y: 0.5, intensity: 0.9 });
      }
    } else {
      survivors.push(ball);
    }
  }
  state.balls = survivors;

  if (state.balls.length <= 1) {
    state.multiballActive = false;
  }

  if (state.balls.length === 0) {
    state.ballsRemaining--;
    state.tilted = false;
    state.tiltHeat = 0;
    if (state.ballsRemaining <= 0) {
      state.status = 'ended';
      state.events.push({ type: 'end', x: PLAY_CX, y: 10, intensity: 1 });
    } else {
      state.multiplier = 1;
      state.balls.push(makeShooterBall(state.nextBallId++));
      setBanner(state, `BALL ${INITIAL_BALLS - state.ballsRemaining + 1} READY`, 2.0);
    }
  }
}
