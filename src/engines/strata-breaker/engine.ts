/**
 * Pure deterministic engine for Strata Breaker 3D (orbital crystalline block-breaker).
 * Arena coordinates: x in [-8, 8], y in [0, 18]. Paddle sits at y = 1.65.
 */

export const ARENA_HALF_W = 8.0;
export const ARENA_HEIGHT = 18.0;
export const PADDLE_Y = 1.65;
export const PADDLE_BASE_W = 3.0;
export const PADDLE_WIDE_W = 4.6;
export const PADDLE_H = 0.42;
export const BALL_RADIUS = 0.34;
export const BASE_BALL_SPEED = 11.4;
export const MAX_BALL_SPEED = 16.2;
export const SHIELD_Y = 0.52;
export const INITIAL_LIVES = 3;
export const GRID_COLS = 11;
export const BRICK_W = 1.24;
export const BRICK_H = 0.56;
export const BRICK_GAP_X = 0.14;
export const BRICK_GAP_Y = 0.14;
export const GRID_TOP_Y = 15.8;

export type BrickKind = 'glass' | 'alloy' | 'titanium' | 'volatile' | 'pillar';
export type PowerUpKind = 'multi' | 'wide' | 'pierce' | 'laser' | 'slow' | 'shield';

export interface BrickState {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  tint: string;
  alive: boolean;
  hitFlash: number;
}

export interface SphereState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  stuckToPaddle: boolean;
  stuckOffsetX: number;
  trail: Array<{ x: number; y: number }>;
}

export interface PowerUpCapsule {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  vy: number;
  spin: number;
}

export interface LaserBolt {
  id: number;
  x: number;
  y: number;
  vy: number;
}

export type StrataEventType =
  | 'launch'
  | 'paddle_hit'
  | 'wall_hit'
  | 'brick_hit'
  | 'brick_break'
  | 'explosion'
  | 'powerup_drop'
  | 'powerup_pickup'
  | 'laser_fire'
  | 'shield_bounce'
  | 'life_lost'
  | 'stage_clear'
  | 'victory'
  | 'end';

export interface StrataEvent {
  type: StrataEventType;
  x: number;
  y: number;
  color?: string;
  points?: number;
  powerUp?: PowerUpKind;
}

export interface StrataInput {
  targetPaddleX?: number; // direct pointer control
  moveDir?: number; // -1..1 keyboard/stick control
  launchOrFire?: boolean;
}

export interface StageBlueprint {
  name: string;
  rows: string[]; // 11 chars per row: .=empty, g=glass, a=alloy, t=titanium, v=volatile, p=pillar
}

export const STRATA_STAGES: StageBlueprint[] = [
  {
    name: 'SOLAR ARCH',
    rows: [
      '..ggggggg..',
      '.gaaavgaag.',
      'gaag...gaag',
      'gg.ggggg.gg',
      '.g..g.g..g.',
    ],
  },
  {
    name: 'BASTION FORT',
    rows: [
      't.aaaaaaa.t',
      'a.gvgggvg.a',
      'a.ggggggg.a',
      't.aaavaaa.t',
      '.p..ggg..p.',
      '....ggg....',
    ],
  },
  {
    name: 'PRISM DIAMOND',
    rows: [
      '.....t.....',
      '....ava....',
      '...aggga...',
      '..agvvvga..',
      '...aggga...',
      '....ava....',
      '.....g.....',
    ],
  },
  {
    name: 'CASCADE WAVES',
    rows: [
      'ttaa...aatt',
      '.aagg.ggaa.',
      '..ggvvvgg..',
      '.paag.gaap.',
      'gg..ggg..gg',
      '.ggggggggg.',
    ],
  },
  {
    name: 'REACTOR CORE',
    rows: [
      '..pttttttp.',
      '.tagvvvgat.',
      '.tavgvgtat.',
      '.tagvvvgat.',
      '..p.aaa.p..',
      '...ggggg...',
    ],
  },
  {
    name: 'GRAND CITADEL',
    rows: [
      'tvtaaaaatvt',
      't.gaavga.gt',
      'a.gvvtvvg.a',
      'p.aaagaaa.p',
      '.gggaagggg.',
      '.g..vvv..g.',
      '...ggggg...',
    ],
  },
];

const GLASS_PALETTE = ['#38bdf8', '#22d3ee', '#34d399', '#60a5fa'];
const POWERUP_POOL: PowerUpKind[] = ['multi', 'wide', 'pierce', 'laser', 'slow', 'shield'];

export interface StrataState {
  status: 'playing' | 'won' | 'ended';
  stageIndex: number; // 0..5
  stageName: string;
  score: number;
  lives: number;
  combo: number;
  maxCombo: number;
  bricksBroken: number;
  paddleX: number;
  paddlePrevX: number;
  paddleWidth: number;
  wideTimer: number;
  pierceTimer: number;
  laserTimer: number;
  laserCooldown: number;
  slowTimer: number;
  shieldTimer: number;
  shieldHitsLeft: number;
  hitstopTimer: number;
  shakeTrauma: number;
  stageTransitionTimer: number;
  nextId: number;
  elapsedTime: number;
  rngState: number;
  bricks: BrickState[];
  spheres: SphereState[];
  capsules: PowerUpCapsule[];
  lasers: LaserBolt[];
  events: StrataEvent[];
}

function nextRand(state: StrataState): number {
  // Deterministic LCG
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 0x100000000;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function buildStageBricks(stageIndex: number, startId = 1): BrickState[] {
  const stage = STRATA_STAGES[clamp(stageIndex, 0, STRATA_STAGES.length - 1)];
  const totalW = GRID_COLS * BRICK_W + (GRID_COLS - 1) * BRICK_GAP_X;
  const startX = -totalW * 0.5 + BRICK_W * 0.5;
  const bricks: BrickState[] = [];
  let id = startId;

  for (let row = 0; row < stage.rows.length; row++) {
    const line = stage.rows[row];
    for (let col = 0; col < GRID_COLS; col++) {
      const ch = line[col] ?? '.';
      if (ch === '.') continue;
      let kind: BrickKind = 'glass';
      let hp = 1;
      let tint = GLASS_PALETTE[(row + col) % GLASS_PALETTE.length];
      if (ch === 'a') {
        kind = 'alloy';
        hp = 2;
        tint = '#94a3b8';
      } else if (ch === 't') {
        kind = 'titanium';
        hp = 3;
        tint = '#475569';
      } else if (ch === 'v') {
        kind = 'volatile';
        hp = 1;
        tint = '#f59e0b';
      } else if (ch === 'p') {
        kind = 'pillar';
        hp = 999;
        tint = '#d4a353';
      }
      bricks.push({
        id: id++,
        col,
        row,
        x: startX + col * (BRICK_W + BRICK_GAP_X),
        y: GRID_TOP_Y - row * (BRICK_H + BRICK_GAP_Y),
        w: BRICK_W,
        h: BRICK_H,
        kind,
        hp,
        maxHp: hp,
        tint,
        alive: true,
        hitFlash: 0,
      });
    }
  }
  return bricks;
}

function makeDockedSphere(id: number, paddleX: number): SphereState {
  return {
    id,
    x: paddleX,
    y: PADDLE_Y + PADDLE_H * 0.5 + BALL_RADIUS + 0.04,
    vx: 0,
    vy: 0,
    stuckToPaddle: true,
    stuckOffsetX: 0,
    trail: [],
  };
}

export function createStrataState(stageIndex = 0, seed = 424242): StrataState {
  const safeIdx = clamp(stageIndex, 0, STRATA_STAGES.length - 1);
  const bricks = buildStageBricks(safeIdx, 1);
  const state: StrataState = {
    status: 'playing',
    stageIndex: safeIdx,
    stageName: STRATA_STAGES[safeIdx].name,
    score: 0,
    lives: INITIAL_LIVES,
    combo: 0,
    maxCombo: 0,
    bricksBroken: 0,
    paddleX: 0,
    paddlePrevX: 0,
    paddleWidth: PADDLE_BASE_W,
    wideTimer: 0,
    pierceTimer: 0,
    laserTimer: 0,
    laserCooldown: 0,
    slowTimer: 0,
    shieldTimer: 0,
    shieldHitsLeft: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    stageTransitionTimer: 0,
    nextId: bricks.length + 10,
    elapsedTime: 0,
    rngState: seed >>> 0,
    bricks,
    spheres: [],
    capsules: [],
    lasers: [],
    events: [],
  };
  state.spheres.push(makeDockedSphere(state.nextId++, 0));
  return state;
}

export function loadStrataStage(state: StrataState, stageIndex: number): void {
  const safeIdx = clamp(stageIndex, 0, STRATA_STAGES.length - 1);
  state.stageIndex = safeIdx;
  state.stageName = STRATA_STAGES[safeIdx].name;
  state.bricks = buildStageBricks(safeIdx, state.nextId);
  state.nextId += state.bricks.length + 20;
  state.capsules = [];
  state.lasers = [];
  state.combo = 0;
  state.wideTimer = 0;
  state.pierceTimer = 0;
  state.laserTimer = 0;
  state.slowTimer = 0;
  state.paddleWidth = PADDLE_BASE_W;
  state.spheres = [makeDockedSphere(state.nextId++, state.paddleX)];
}

export function applyPowerUp(state: StrataState, kind: PowerUpKind): void {
  state.score += 120;
  if (kind === 'multi') {
    const active = state.spheres.filter((s) => !s.stuckToPaddle);
    const source = active[0] ?? state.spheres[0];
    if (source) {
      if (source.stuckToPaddle) launchDockedSpheres(state);
      const speed = Math.max(BASE_BALL_SPEED, Math.hypot(source.vx, source.vy));
      const baseAngle = Math.atan2(source.vy || speed, source.vx || 0.2);
      const needed = Math.max(0, 3 - state.spheres.length);
      for (let i = 0; i < needed; i++) {
        const offset = i === 0 ? 0.34 : -0.34;
        state.spheres.push({
          id: state.nextId++,
          x: source.x,
          y: source.y,
          vx: Math.cos(baseAngle + offset) * speed,
          vy: Math.sin(baseAngle + offset) * speed,
          stuckToPaddle: false,
          stuckOffsetX: 0,
          trail: [],
        });
      }
    }
  } else if (kind === 'wide') {
    state.wideTimer = 12.0;
    state.paddleWidth = PADDLE_WIDE_W;
  } else if (kind === 'pierce') {
    state.pierceTimer = 9.0;
  } else if (kind === 'laser') {
    state.laserTimer = 10.0;
  } else if (kind === 'slow') {
    state.slowTimer = 9.0;
  } else if (kind === 'shield') {
    state.shieldTimer = 12.0;
    state.shieldHitsLeft = 3;
  }
  state.events.push({ type: 'powerup_pickup', x: state.paddleX, y: PADDLE_Y, powerUp: kind, points: 120 });
}

export function launchDockedSpheres(state: StrataState): boolean {
  let launched = false;
  for (const s of state.spheres) {
    if (s.stuckToPaddle) {
      s.stuckToPaddle = false;
      const offsetNorm = clamp(s.stuckOffsetX / (state.paddleWidth * 0.5), -0.6, 0.6);
      const angle = Math.PI * 0.5 - offsetNorm * 0.45;
      const speed = BASE_BALL_SPEED * (state.slowTimer > 0 ? 0.72 : 1) + state.stageIndex * 0.42;
      s.vx = Math.cos(angle) * speed;
      s.vy = Math.sin(angle) * speed;
      if (Math.abs(s.vx) < 1.2) s.vx = 1.6 * (s.id % 2 === 0 ? 1 : -1);
      launched = true;
      state.events.push({ type: 'launch', x: s.x, y: s.y });
    }
  }
  return launched;
}

function maybeDropPowerUp(state: StrataState, x: number, y: number): void {
  if (nextRand(state) > 0.24) return;
  const kind = POWERUP_POOL[Math.floor(nextRand(state) * POWERUP_POOL.length)];
  state.capsules.push({
    id: state.nextId++,
    kind,
    x,
    y,
    vy: -4.2,
    spin: 0,
  });
  state.events.push({ type: 'powerup_drop', x, y, powerUp: kind });
}

function damageBrick(state: StrataState, brick: BrickState, dmg: number, fromExplosion = false): void {
  if (!brick.alive || brick.kind === 'pillar') return;
  brick.hp -= dmg;
  brick.hitFlash = 1;

  if (brick.hp > 0) {
    state.events.push({ type: 'brick_hit', x: brick.x, y: brick.y, color: brick.tint });
    return;
  }

  brick.alive = false;
  state.bricksBroken++;
  state.combo = Math.min(8, state.combo + 1);
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  const basePts =
    brick.kind === 'titanium' ? 240 : brick.kind === 'alloy' ? 140 : brick.kind === 'volatile' ? 200 : 100;
  const pts = basePts * state.combo;
  state.score += pts;
  state.shakeTrauma = Math.min(1, state.shakeTrauma + (brick.kind === 'volatile' ? 0.55 : 0.14));
  state.events.push({ type: 'brick_break', x: brick.x, y: brick.y, color: brick.tint, points: pts });

  if (!fromExplosion) {
    maybeDropPowerUp(state, brick.x, brick.y);
  }

  // Chain detonation for volatile amber bricks
  if (brick.kind === 'volatile') {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.04);
    state.events.push({ type: 'explosion', x: brick.x, y: brick.y, color: '#f59e0b' });
    for (const neighbor of state.bricks) {
      if (!neighbor.alive || neighbor.id === brick.id || neighbor.kind === 'pillar') continue;
      if (Math.abs(neighbor.col - brick.col) <= 1 && Math.abs(neighbor.row - brick.row) <= 1) {
        damageBrick(state, neighbor, 2, true);
      }
    }
  }
}

function checkStageClear(state: StrataState): void {
  const remainingBreakable = state.bricks.some((b) => b.alive && b.kind !== 'pillar');
  if (remainingBreakable) return;
  const bonus = 1000 + state.stageIndex * 400;
  state.score += bonus;
  if (state.stageIndex + 1 >= STRATA_STAGES.length) {
    state.status = 'won';
    state.events.push({ type: 'victory', x: 0, y: 9, points: bonus });
  } else {
    state.events.push({ type: 'stage_clear', x: 0, y: 9, points: bonus });
    state.stageTransitionTimer = 1.15;
  }
}

export function stepStrata(state: StrataState, rawDt: number, input: StrataInput): void {
  state.events.length = 0;
  if (state.status !== 'playing') return;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.elapsedTime += dt;
  state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.5);
  for (const b of state.bricks) b.hitFlash = Math.max(0, b.hitFlash - dt * 6);

  if (state.stageTransitionTimer > 0) {
    state.stageTransitionTimer -= dt;
    if (state.stageTransitionTimer <= 0) {
      loadStrataStage(state, state.stageIndex + 1);
    }
    return;
  }

  // Power-up timers
  if (state.wideTimer > 0) {
    state.wideTimer = Math.max(0, state.wideTimer - dt);
    if (state.wideTimer === 0) state.paddleWidth = PADDLE_BASE_W;
  }
  if (state.pierceTimer > 0) state.pierceTimer = Math.max(0, state.pierceTimer - dt);
  if (state.laserTimer > 0) state.laserTimer = Math.max(0, state.laserTimer - dt);
  if (state.laserCooldown > 0) state.laserCooldown = Math.max(0, state.laserCooldown - dt);
  if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
  if (state.shieldTimer > 0) {
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
    if (state.shieldTimer === 0) state.shieldHitsLeft = 0;
  }

  // Paddle movement
  state.paddlePrevX = state.paddleX;
  const maxPaddleX = ARENA_HALF_W - state.paddleWidth * 0.5 - 0.12;
  if (typeof input.targetPaddleX === 'number' && Number.isFinite(input.targetPaddleX)) {
    const diff = clamp(input.targetPaddleX, -maxPaddleX, maxPaddleX) - state.paddleX;
    state.paddleX += diff * Math.min(1, dt * 22);
  } else if (input.moveDir) {
    state.paddleX = clamp(state.paddleX + input.moveDir * 15.5 * dt, -maxPaddleX, maxPaddleX);
  }
  const paddleVx = dt > 1e-5 ? (state.paddleX - state.paddlePrevX) / dt : 0;

  // Launch or fire lasers
  if (input.launchOrFire) {
    const didLaunch = launchDockedSpheres(state);
    if (!didLaunch && state.laserTimer > 0 && state.laserCooldown <= 0) {
      state.laserCooldown = 0.28;
      const wing = state.paddleWidth * 0.36;
      state.lasers.push(
        { id: state.nextId++, x: state.paddleX - wing, y: PADDLE_Y + 0.48, vy: 22.0 },
        { id: state.nextId++, x: state.paddleX + wing, y: PADDLE_Y + 0.48, vy: 22.0 },
      );
      state.events.push({ type: 'laser_fire', x: state.paddleX, y: PADDLE_Y + 0.5 });
    }
  }

  // Hitstop pause
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  // Laser bolts
  const nextLasers: LaserBolt[] = [];
  for (const bolt of state.lasers) {
    bolt.y += bolt.vy * dt;
    if (bolt.y > ARENA_HEIGHT) continue;
    let hit = false;
    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      if (
        Math.abs(bolt.x - brick.x) <= brick.w * 0.5 + 0.14 &&
        Math.abs(bolt.y - brick.y) <= brick.h * 0.5 + 0.25
      ) {
        damageBrick(state, brick, 1);
        hit = true;
        break;
      }
    }
    if (!hit) nextLasers.push(bolt);
  }
  state.lasers = nextLasers;

  // Falling power-up capsules
  const nextCapsules: PowerUpCapsule[] = [];
  for (const cap of state.capsules) {
    cap.y += cap.vy * dt;
    cap.spin += dt * 3.8;
    if (cap.y < -0.6) continue;
    if (
      Math.abs(cap.y - PADDLE_Y) < PADDLE_H * 0.5 + 0.42 &&
      Math.abs(cap.x - state.paddleX) < state.paddleWidth * 0.5 + 0.42
    ) {
      applyPowerUp(state, cap.kind);
      continue;
    }
    nextCapsules.push(cap);
  }
  state.capsules = nextCapsules;

  // Sphere substeps
  const speedScale = state.slowTimer > 0 ? 0.72 : 1.0;
  const substeps = 4;
  const subDt = (dt * speedScale) / substeps;
  const piercing = state.pierceTimer > 0;

  for (let step = 0; step < substeps; step++) {
    for (const s of state.spheres) {
      if (s.stuckToPaddle) {
        s.x = clamp(state.paddleX + s.stuckOffsetX, -maxPaddleX, maxPaddleX);
        s.y = PADDLE_Y + PADDLE_H * 0.5 + BALL_RADIUS + 0.04;
        continue;
      }

      s.x += s.vx * subDt;
      s.y += s.vy * subDt;

      // Side walls
      if (s.x - BALL_RADIUS < -ARENA_HALF_W) {
        s.x = -ARENA_HALF_W + BALL_RADIUS;
        s.vx = Math.abs(s.vx);
        state.events.push({ type: 'wall_hit', x: s.x, y: s.y });
      } else if (s.x + BALL_RADIUS > ARENA_HALF_W) {
        s.x = ARENA_HALF_W - BALL_RADIUS;
        s.vx = -Math.abs(s.vx);
        state.events.push({ type: 'wall_hit', x: s.x, y: s.y });
      }
      // Top wall
      if (s.y + BALL_RADIUS > ARENA_HEIGHT) {
        s.y = ARENA_HEIGHT - BALL_RADIUS;
        s.vy = -Math.abs(s.vy);
        state.events.push({ type: 'wall_hit', x: s.x, y: s.y });
      }

      // Shield barrier
      if (state.shieldTimer > 0 && state.shieldHitsLeft > 0 && s.vy < 0 && s.y - BALL_RADIUS <= SHIELD_Y) {
        s.y = SHIELD_Y + BALL_RADIUS;
        s.vy = Math.abs(s.vy);
        state.shieldHitsLeft--;
        if (state.shieldHitsLeft <= 0) state.shieldTimer = 0;
        state.events.push({ type: 'shield_bounce', x: s.x, y: SHIELD_Y });
      }

      // Paddle collision
      const halfPW = state.paddleWidth * 0.5;
      const halfPH = PADDLE_H * 0.5;
      if (
        s.vy < 0 &&
        s.y - BALL_RADIUS <= PADDLE_Y + halfPH &&
        s.y + BALL_RADIUS >= PADDLE_Y - halfPH &&
        Math.abs(s.x - state.paddleX) <= halfPW + BALL_RADIUS * 0.85
      ) {
        s.y = PADDLE_Y + halfPH + BALL_RADIUS;
        const speed = clamp(Math.hypot(s.vx, s.vy) * 1.015, BASE_BALL_SPEED, MAX_BALL_SPEED);
        const u = clamp((s.x - state.paddleX) / halfPW, -1, 1);
        const bounceAngle = u * (62 * Math.PI) / 180;
        s.vx = Math.sin(bounceAngle) * speed + clamp(paddleVx * 0.14, -2.1, 2.1);
        s.vy = Math.max(Math.cos(bounceAngle) * speed, speed * 0.42);
        // Renormalize to target speed
        const curSpd = Math.hypot(s.vx, s.vy) || 1;
        s.vx = (s.vx / curSpd) * speed;
        s.vy = (s.vy / curSpd) * speed;
        state.combo = 0;
        state.events.push({ type: 'paddle_hit', x: s.x, y: PADDLE_Y + halfPH });
      }

      // Brick collisions
      for (const brick of state.bricks) {
        if (!brick.alive) continue;
        const hw = brick.w * 0.5;
        const hh = brick.h * 0.5;
        const closestX = clamp(s.x, brick.x - hw, brick.x + hw);
        const closestY = clamp(s.y, brick.y - hh, brick.y + hh);
        const dx = s.x - closestX;
        const dy = s.y - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq >= BALL_RADIUS * BALL_RADIUS) continue;

        const isPillar = brick.kind === 'pillar';
        if (!piercing || isPillar) {
          const overlapX = hw + BALL_RADIUS - Math.abs(s.x - brick.x);
          const overlapY = hh + BALL_RADIUS - Math.abs(s.y - brick.y);
          if (overlapX < overlapY) {
            s.x += s.x < brick.x ? -overlapX : overlapX;
            s.vx = s.x < brick.x ? -Math.abs(s.vx) : Math.abs(s.vx);
          } else {
            s.y += s.y < brick.y ? -overlapY : overlapY;
            s.vy = s.y < brick.y ? -Math.abs(s.vy) : Math.abs(s.vy);
          }
        }

        if (isPillar) {
          state.events.push({ type: 'wall_hit', x: closestX, y: closestY });
        } else {
          damageBrick(state, brick, piercing ? 3 : 1);
        }

        if (!piercing || isPillar) break;
      }

      // Keep vertical velocity bounded away from flat horizontal loops
      const curSpeed = Math.hypot(s.vx, s.vy);
      if (curSpeed > 0.1 && Math.abs(s.vy) < curSpeed * 0.18) {
        const signY = s.vy >= 0 ? 1 : -1;
        s.vy = signY * curSpeed * 0.22;
        const remX = Math.sqrt(Math.max(0, curSpeed * curSpeed - s.vy * s.vy));
        s.vx = (s.vx >= 0 ? 1 : -1) * remX;
      }
    }
  }

  // Record trails
  for (const s of state.spheres) {
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > 8) s.trail.pop();
  }

  // Remove drained spheres
  state.spheres = state.spheres.filter((s) => s.y > -0.45);
  if (state.spheres.length === 0) {
    state.lives--;
    state.combo = 0;
    state.events.push({ type: 'life_lost', x: state.paddleX, y: 0 });
    if (state.lives <= 0) {
      state.status = 'ended';
      state.events.push({ type: 'end', x: 0, y: 0 });
      return;
    }
    state.wideTimer = 0;
    state.pierceTimer = 0;
    state.laserTimer = 0;
    state.slowTimer = 0;
    state.paddleWidth = PADDLE_BASE_W;
    state.spheres.push(makeDockedSphere(state.nextId++, state.paddleX));
  }

  checkStageClear(state);
}
