export type DashCourseId = 'stereo' | 'neon' | 'void' | 'obsidian';
export type DashMode = 'cube' | 'ship';

export interface DashBlock {
  id: number;
  x: number;
  y: number; // bottom y (0 = ground)
  w: number;
  h: number;
}

export interface DashSpike {
  id: number;
  x: number; // center x
  y: number; // base y (or tip-top y if inverted)
  inverted?: boolean;
}

export interface DashPad {
  id: number;
  x: number;
  y: number;
}

export interface DashOrb {
  id: number;
  x: number;
  y: number; // center y
  triggered: boolean;
}

export interface DashPortal {
  id: number;
  x: number;
  mode: DashMode;
}

export interface DashCoin {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export interface DashCourseMeta {
  id: DashCourseId;
  name: string;
  difficulty: 'Normal' | 'Hard' | 'Insane' | 'Master';
  speed: number;
  length: number;
  accentHex: number;
  secondaryHex: number;
  unlockPoints?: number;
}

export interface DashParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export interface PulseDashInput {
  held: boolean;
  justPressed: boolean;
}

export interface PulseDashEvents {
  jumped: boolean;
  orbTriggered: boolean;
  padTriggered: boolean;
  portalEntered: DashMode | null;
  coinCollected: boolean;
  crashed: boolean;
  completed: boolean;
  beatStep: number | null;
}

export interface PulseDashState {
  course: DashCourseMeta;
  playerX: number;
  playerY: number; // bottom edge of 1x1 cube (0 = ground)
  vy: number;
  mode: DashMode;
  grounded: boolean;
  rotation: number; // radians
  scaleX: number;
  scaleY: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  crashTimer: number;
  crashed: boolean;
  completed: boolean;
  attempt: number;
  bestPercent: number;
  percent: number;
  coinsCollected: number;
  elapsed: number;
  beatIndex: number;
  blocks: DashBlock[];
  spikes: DashSpike[];
  pads: DashPad[];
  orbs: DashOrb[];
  portals: DashPortal[];
  coins: DashCoin[];
  particles: DashParticle[];
}

export const DASH_COURSES: DashCourseMeta[] = [
  {
    id: 'stereo',
    name: 'Stereo Pulse',
    difficulty: 'Normal',
    speed: 10.6,
    length: 215,
    accentHex: 0x06b6d4,
    secondaryHex: 0xec4899,
  },
  {
    id: 'neon',
    name: 'Neon Ridge',
    difficulty: 'Hard',
    speed: 12.0,
    length: 255,
    accentHex: 0x38bdf8,
    secondaryHex: 0xf59e0b,
  },
  {
    id: 'void',
    name: 'Apex Void',
    difficulty: 'Insane',
    speed: 13.4,
    length: 295,
    accentHex: 0xa855f7,
    secondaryHex: 0x22d3ee,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Rift',
    difficulty: 'Master',
    speed: 14.2,
    length: 315,
    accentHex: 0x10b981,
    secondaryHex: 0xf59e0b,
    unlockPoints: 500,
  },
];

const GRAVITY = -58;
const JUMP_VY = 19.6;
const PAD_VY = 26.8;
const ORB_VY = 20.0;
const SHIP_GRAVITY = -28;
const SHIP_THRUST = 68;
const SHIP_MAX_VY = 12.5;
const CEILING_Y = 10.5;
const PARTICLE_POOL_SIZE = 120;

export function getDashCourseMeta(id: DashCourseId): DashCourseMeta {
  return DASH_COURSES.find((c) => c.id === id) ?? DASH_COURSES[0];
}

function buildCourseGeometry(courseId: DashCourseId): {
  blocks: DashBlock[];
  spikes: DashSpike[];
  pads: DashPad[];
  orbs: DashOrb[];
  portals: DashPortal[];
  coins: DashCoin[];
} {
  const blocks: DashBlock[] = [];
  const spikes: DashSpike[] = [];
  const pads: DashPad[] = [];
  const orbs: DashOrb[] = [];
  const portals: DashPortal[] = [];
  const coins: DashCoin[] = [];

  let nextId = 1;
  const addBlock = (x: number, y: number, w: number, h: number) => {
    blocks.push({ id: nextId++, x, y, w, h });
  };
  const addSpike = (x: number, y = 0, inverted = false) => {
    spikes.push({ id: nextId++, x, y, inverted });
  };
  const addSpikes = (startX: number, count: number, y = 0) => {
    for (let i = 0; i < count; i++) addSpike(startX + i * 1.02, y, false);
  };
  const addPad = (x: number, y = 0) => {
    pads.push({ id: nextId++, x, y });
  };
  const addOrb = (x: number, y: number) => {
    orbs.push({ id: nextId++, x, y, triggered: false });
  };
  const addPortal = (x: number, mode: DashMode) => {
    portals.push({ id: nextId++, x, mode });
  };
  const addCoin = (x: number, y: number) => {
    coins.push({ id: nextId++, x, y, collected: false });
  };

  if (courseId === 'stereo') {
    // Opening warm-up spikes
    addSpike(18);
    addSpikes(30, 2);

    // Step-up platforms
    addBlock(44, 0, 5, 1.0);
    addBlock(52, 0, 6, 2.0);
    addCoin(55, 3.1);
    addSpikes(62, 2);

    // Bounce pad over triple spikes
    addPad(74, 0);
    addSpikes(77.5, 4);

    // Elevated skyway + orb gap
    addBlock(88, 1.5, 6, 1.0);
    addOrb(97.5, 2.8);
    addBlock(102, 2.0, 6, 1.0);
    addSpike(105, 3.0);

    // Ship segment
    addPortal(118, 'ship');
    addBlock(128, 0, 5, 2.4);
    addBlock(128, 6.2, 5, 4.3);
    addCoin(136, 4.8);
    addBlock(141, 0, 5, 3.6);
    addBlock(141, 7.6, 5, 2.9);
    addBlock(154, 0, 6, 1.8);
    addBlock(154, 5.8, 6, 4.7);
    addPortal(167, 'cube');

    // Final rhythmic cube sprint
    addSpikes(178, 2);
    addBlock(187, 0, 4.5, 1.2);
    addPad(190.2, 1.2);
    addSpikes(193.5, 3);
    addCoin(195, 5.2);
    addSpikes(203, 2);
  } else if (courseId === 'neon') {
    addSpikes(17, 2);
    addBlock(27, 0, 4, 1.1);
    addSpike(29, 1.1);
    addBlock(36, 0, 5, 2.1);

    // Double orb chasm
    addSpikes(45, 5);
    addOrb(47.2, 2.2);
    addOrb(52.5, 3.2);
    addBlock(57, 2.2, 6, 1.0);
    addCoin(60, 4.2);

    // Pad + staircase
    addPad(69, 0);
    addSpikes(72.5, 4);
    addBlock(81, 0, 5, 1.3);
    addBlock(89, 0, 5, 2.6);
    addSpikes(96, 3);

    // Tighter ship corridor
    addPortal(109, 'ship');
    addBlock(119, 0, 4.5, 2.8);
    addBlock(119, 6.6, 4.5, 3.9);
    addBlock(132, 0, 4.5, 4.1);
    addBlock(132, 8.0, 4.5, 2.5);
    addCoin(139, 5.8);
    addBlock(146, 0, 4.5, 2.2);
    addBlock(146, 6.0, 4.5, 4.5);
    addSpike(155, 0);
    addSpike(157, 0);
    addPortal(164, 'cube');

    // Fast orb & triple spike gauntlet
    addSpikes(174, 3);
    addBlock(184, 1.4, 5, 1.0);
    addPad(187.8, 2.4);
    addSpikes(191.5, 4);
    addOrb(199, 4.4);
    addBlock(204, 2.8, 6, 1.0);
    addCoin(207, 4.7);
    addSpikes(216, 3);
    addPad(227, 0);
    addSpikes(231, 4);
    addSpikes(241, 2);
  } else if (courseId === 'void') {
    // Apex Void (Insane)
    addSpikes(16, 3);
    addPad(25, 0);
    addSpikes(29, 4);
    addOrb(36, 3.4);
    addBlock(41, 2.4, 5, 1.0);
    addSpike(43.5, 3.4);

    // Floating pillars + orbs
    addSpikes(50, 6);
    addOrb(51.8, 2.4);
    addOrb(57.2, 3.6);
    addBlock(62, 2.8, 4.5, 1.0);
    addCoin(64.2, 4.9);

    // High-speed triple & gap hops
    addSpikes(72, 3);
    addBlock(81, 0, 3.5, 1.4);
    addBlock(89, 0, 3.5, 2.7);
    addSpikes(96, 3);

    // Ship tunnel with alternating gates
    addPortal(108, 'ship');
    addBlock(118, 0, 4, 3.2);
    addBlock(118, 6.9, 4, 3.6);
    addBlock(130, 0, 4, 4.6);
    addBlock(130, 8.3, 4, 2.2);
    addCoin(137, 6.2);
    addBlock(143, 0, 4, 2.0);
    addBlock(143, 5.7, 4, 4.8);
    addBlock(156, 0, 4, 3.8);
    addBlock(156, 7.5, 4, 3.0);
    addPortal(167, 'cube');

    // Final precision orb/pad/triple finale
    addSpikes(177, 3);
    addPad(186, 0);
    addSpikes(190, 4);
    addOrb(197.5, 4.1);
    addBlock(203, 3.0, 5, 1.0);
    addPad(207, 4.0);
    addCoin(213, 7.2);
    addSpikes(211, 5);
    addBlock(222, 1.6, 5, 1.0);
    addSpikes(232, 3);
    addOrb(241, 2.3);
    addSpikes(245, 3);
    addBlock(255, 0, 4, 1.5);
    addPad(258, 1.5);
    addSpikes(262, 4);
    addSpikes(275, 3);
  } else if (courseId === 'obsidian') {
    // Master Stage Pack: Obsidian Rift (precision rhythm + twin flight corridors + orb chains)
    addSpikes(16, 3);
    addBlock(23, 0, 3.2, 1.4);
    addPad(25.2, 1.4);
    addSpikes(29, 4);
    addOrb(35.8, 3.6);
    addBlock(41, 2.5, 4.2, 1.0);
    addCoin(43.1, 4.5);
    addSpikes(49, 5);
    addOrb(51.4, 2.5);
    addOrb(56.6, 3.8);
    addBlock(62, 3.0, 4.0, 1.0);
    addSpikes(72, 3);
    addBlock(80, 0, 3.2, 1.8);
    addBlock(87, 0, 3.2, 3.2);
    addPad(89.2, 3.2);
    addSpikes(95, 5);

    // High-velocity flight corridor #1
    addPortal(106, 'ship');
    addBlock(116, 0, 4, 3.0);
    addBlock(116, 6.7, 4, 3.8);
    addBlock(128, 0, 4, 4.8);
    addBlock(128, 8.4, 4, 2.1);
    addCoin(135, 6.5);
    addBlock(141, 0, 4, 2.2);
    addBlock(141, 5.9, 4, 4.6);
    addBlock(154, 0, 4, 4.0);
    addBlock(154, 7.6, 4, 2.9);
    addPortal(165, 'cube');

    // Syncopated rhythm bridge
    addSpikes(175, 3);
    addPad(183, 0);
    addOrb(189.5, 4.2);
    addBlock(195, 3.2, 4.8, 1.0);
    addPad(198.6, 4.2);
    addSpikes(204, 5);
    addBlock(214, 1.8, 4.5, 1.0);
    addSpikes(223, 3);

    // Brief apex ship sprint #2
    addPortal(233, 'ship');
    addBlock(244, 0, 4, 3.4);
    addBlock(244, 7.0, 4, 3.5);
    addCoin(251, 5.2);
    addBlock(258, 0, 4, 4.4);
    addBlock(258, 8.1, 4, 2.4);
    addPortal(269, 'cube');

    // Closing triple cadence
    addSpikes(279, 3);
    addOrb(287, 2.4);
    addSpikes(291, 3);
    addPad(297, 0);
    addSpikes(301, 4);
  }

  return { blocks, spikes, pads, orbs, portals, coins };
}

function createParticlePool(): DashParticle[] {
  return Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.4,
    size: 0.2,
    color: 0x06b6d4,
  }));
}

function spawnParticles(
  state: PulseDashState,
  x: number,
  y: number,
  count: number,
  color: number,
  spread: number,
  life = 0.42,
  size = 0.2
): void {
  let spawned = 0;
  for (let i = 0; i < state.particles.length && spawned < count; i++) {
    const p = state.particles[i];
    if (p.active) continue;
    const angle = (spawned / Math.max(1, count)) * Math.PI * 2 + (state.elapsed * 7) % 1;
    const speed = spread * (0.45 + ((i * 37) % 10) * 0.07);
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = ((i % 5) - 2) * 0.14;
    p.vx = Math.cos(angle) * speed - 2.0;
    p.vy = Math.sin(angle) * speed + 2.2;
    p.vz = (((i * 19) % 7) - 3) * 0.9;
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.color = color;
    spawned++;
  }
}

export function createPulseDashState(
  courseId: DashCourseId = 'stereo',
  attempt = 1,
  bestPercent = 0
): PulseDashState {
  const course = getDashCourseMeta(courseId);
  const geom = buildCourseGeometry(courseId);
  return {
    course,
    playerX: 0,
    playerY: 0,
    vy: 0,
    mode: 'cube',
    grounded: true,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    crashTimer: 0,
    crashed: false,
    completed: false,
    attempt,
    bestPercent,
    percent: 0,
    coinsCollected: 0,
    elapsed: 0,
    beatIndex: -1,
    ...geom,
    particles: createParticlePool(),
  };
}

export function resetPulseDashAttempt(state: PulseDashState): PulseDashState {
  return createPulseDashState(state.course.id, state.attempt + 1, state.bestPercent);
}

export function calculatePulseDashScore(state: PulseDashState): number {
  const diffMul = state.course.difficulty === 'Insane' ? 1.5 : state.course.difficulty === 'Hard' ? 1.25 : 1;
  const pctScore = Math.round(state.bestPercent * 25);
  const coinBonus = state.coinsCollected * 450;
  const completionBonus = state.completed ? Math.max(500, 1500 - (state.attempt - 1) * 80) : 0;
  return Math.round((pctScore + coinBonus + completionBonus) * diffMul);
}

export function stepPulseDash(
  state: PulseDashState,
  rawDt: number,
  input: PulseDashInput
): PulseDashEvents {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: PulseDashEvents = {
    jumped: false,
    orbTriggered: false,
    padTriggered: false,
    portalEntered: null,
    coinCollected: false,
    crashed: false,
    completed: false,
    beatStep: null,
  };

  if (state.completed) return events;

  state.elapsed += dt;

  // Update active particles even during crash slow-beat
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy -= 24 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
  }

  if (state.crashed) {
    state.crashTimer -= dt;
    return events;
  }

  // Beat pulse tracker every ~2.65 units (aligned with tempo)
  const currentBeat = Math.floor(state.playerX / 2.65);
  if (currentBeat > state.beatIndex) {
    state.beatIndex = currentBeat;
    events.beatStep = currentBeat;
  }

  if (input.justPressed) {
    state.jumpBufferTimer = 0.12;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  const prevX = state.playerX;
  const prevY = state.playerY;

  // Advance along track
  state.playerX += state.course.speed * dt;

  // Portal mode transitions
  for (let i = 0; i < state.portals.length; i++) {
    const pt = state.portals[i];
    if (prevX < pt.x && state.playerX >= pt.x && state.mode !== pt.mode) {
      state.mode = pt.mode;
      events.portalEntered = pt.mode;
      spawnParticles(state, state.playerX, state.playerY + 0.5, 16, state.course.secondaryHex, 7.5, 0.45, 0.22);
    }
  }

  // Movement physics
  if (state.mode === 'cube') {
    const canJump = state.grounded || state.coyoteTimer > 0;
    if (canJump && (input.held || state.jumpBufferTimer > 0)) {
      state.vy = JUMP_VY;
      state.grounded = false;
      state.coyoteTimer = 0;
      state.jumpBufferTimer = 0;
      state.scaleX = 0.8;
      state.scaleY = 1.24;
      events.jumped = true;
      spawnParticles(state, state.playerX - 0.35, state.playerY + 0.1, 6, state.course.accentHex, 4.5, 0.28, 0.16);
    }

    // Air Orb interaction
    if (input.justPressed || (input.held && !state.grounded && state.vy < 4)) {
      for (let i = 0; i < state.orbs.length; i++) {
        const orb = state.orbs[i];
        if (orb.triggered) continue;
        const dx = state.playerX - orb.x;
        const dy = state.playerY + 0.5 - orb.y;
        if (dx * dx + dy * dy <= 1.35 * 1.35) {
          orb.triggered = true;
          state.vy = ORB_VY;
          state.grounded = false;
          state.jumpBufferTimer = 0;
          state.scaleX = 0.82;
          state.scaleY = 1.22;
          events.orbTriggered = true;
          spawnParticles(state, orb.x, orb.y, 12, 0x22d3ee, 6.5, 0.36, 0.18);
          break;
        }
      }
    }

    state.vy += GRAVITY * dt;
    state.playerY += state.vy * dt;
  } else {
    // Ship Mode
    const accel = input.held ? SHIP_GRAVITY + SHIP_THRUST : SHIP_GRAVITY;
    state.vy = Math.max(-SHIP_MAX_VY, Math.min(SHIP_MAX_VY, state.vy + accel * dt));
    state.playerY += state.vy * dt;
    if (state.playerY > CEILING_Y) {
      state.playerY = CEILING_Y;
      state.vy = Math.min(0, state.vy);
    }
    if (input.held && Math.floor(state.elapsed * 45) % 2 === 0) {
      spawnParticles(state, state.playerX - 0.65, state.playerY + 0.45, 1, 0xf97316, 2.5, 0.22, 0.15);
    }
  }

  // Ground & Block collision
  const wasGrounded = state.grounded;
  let nowGrounded = false;

  if (state.playerY <= 0) {
    state.playerY = 0;
    if (state.vy < 0) state.vy = 0;
    nowGrounded = true;
  }

  const pLeft = state.playerX - 0.45;
  const pRight = state.playerX + 0.45;
  const pBottom = state.playerY;
  const pTop = state.playerY + 1.0;

  for (let i = 0; i < state.blocks.length; i++) {
    const b = state.blocks[i];
    const bLeft = b.x;
    const bRight = b.x + b.w;
    const bBottom = b.y;
    const bTop = b.y + b.h;

    if (pRight > bLeft + 0.08 && pLeft < bRight - 0.08) {
      // Landing on top of block
      if (prevY >= bTop - 0.36 && pBottom <= bTop && state.vy <= 0.1) {
        state.playerY = bTop;
        state.vy = 0;
        nowGrounded = true;
        continue;
      }
      // Ship grazing underside gently
      if (state.mode === 'ship' && prevY + 1.0 <= bBottom + 0.35 && pTop >= bBottom && state.vy >= 0) {
        state.playerY = bBottom - 1.0;
        state.vy = 0;
        continue;
      }
      // Side or inside impact -> crash!
      if (pTop > bBottom + 0.12 && pBottom < bTop - 0.12) {
        triggerCrash(state, events);
        return events;
      }
    }
  }

  state.grounded = nowGrounded;
  if (nowGrounded) {
    state.coyoteTimer = 0.055;
    if (!wasGrounded) {
      state.scaleX = 1.22;
      state.scaleY = 0.78;
      spawnParticles(state, state.playerX, state.playerY + 0.05, 4, state.course.accentHex, 3.2, 0.22, 0.12);
    }
    if (state.mode === 'cube') {
      const snapTarget = Math.round(state.rotation / (Math.PI * 0.5)) * (Math.PI * 0.5);
      state.rotation += (snapTarget - state.rotation) * Math.min(1, dt * 24);
    } else {
      state.rotation += (0 - state.rotation) * Math.min(1, dt * 16);
    }
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
    if (state.mode === 'cube') {
      state.rotation -= 6.2 * dt;
      // Trail dust
      if (Math.floor(state.elapsed * 30) % 2 === 0) {
        spawnParticles(state, state.playerX - 0.48, state.playerY + 0.35, 1, state.course.accentHex, 1.5, 0.2, 0.11);
      }
    } else {
      const targetTilt = Math.max(-0.55, Math.min(0.55, state.vy * 0.045));
      state.rotation += (targetTilt - state.rotation) * Math.min(1, dt * 14);
    }
  }

  // Ground skid trail while sliding on ground
  if (nowGrounded && state.mode === 'cube' && Math.floor(state.elapsed * 42) % 2 === 0) {
    spawnParticles(state, state.playerX - 0.48, state.playerY + 0.08, 1, state.course.accentHex, 1.8, 0.22, 0.12);
  }

  // Elastic squash recovery
  state.scaleX += (1 - state.scaleX) * Math.min(1, dt * 14);
  state.scaleY += (1 - state.scaleY) * Math.min(1, dt * 14);

  // Bounce Pads
  for (let i = 0; i < state.pads.length; i++) {
    const pad = state.pads[i];
    if (
      Math.abs(state.playerX - pad.x) < 0.72 &&
      state.playerY <= pad.y + 0.42 &&
      state.playerY + 1.0 >= pad.y
    ) {
      state.vy = PAD_VY;
      state.grounded = false;
      state.scaleX = 0.75;
      state.scaleY = 1.3;
      events.padTriggered = true;
      spawnParticles(state, pad.x, pad.y + 0.2, 10, 0xfbbf24, 6.2, 0.35, 0.16);
    }
  }

  // Spike collisions (forgiving GD-style core hitbox)
  const hitLeft = state.playerX - 0.26;
  const hitRight = state.playerX + 0.26;
  const hitBottom = state.playerY + 0.14;
  const hitTop = state.playerY + 0.86;

  for (let i = 0; i < state.spikes.length; i++) {
    const sp = state.spikes[i];
    const sLeft = sp.x - 0.22;
    const sRight = sp.x + 0.22;
    const sBottom = sp.inverted ? sp.y - 0.72 : sp.y + 0.05;
    const sTop = sp.inverted ? sp.y - 0.05 : sp.y + 0.72;
    if (hitRight > sLeft && hitLeft < sRight && hitTop > sBottom && hitBottom < sTop) {
      triggerCrash(state, events);
      return events;
    }
  }

  // Collectible Star Coins
  for (let i = 0; i < state.coins.length; i++) {
    const coin = state.coins[i];
    if (coin.collected) continue;
    const dx = state.playerX - coin.x;
    const dy = state.playerY + 0.5 - coin.y;
    if (dx * dx + dy * dy <= 1.05 * 1.05) {
      coin.collected = true;
      state.coinsCollected++;
      events.coinCollected = true;
      spawnParticles(state, coin.x, coin.y, 16, 0xfacc15, 7.0, 0.45, 0.2);
    }
  }

  // Progress %
  state.percent = Math.min(100, Math.max(0, (state.playerX / state.course.length) * 100));
  if (state.percent > state.bestPercent) {
    state.bestPercent = state.percent;
  }

  if (state.playerX >= state.course.length) {
    state.completed = true;
    state.percent = 100;
    state.bestPercent = 100;
    events.completed = true;
    spawnParticles(state, state.playerX, state.playerY + 0.6, 36, 0x34d399, 10, 0.75, 0.25);
  }

  return events;
}

function triggerCrash(state: PulseDashState, events: PulseDashEvents): void {
  state.crashed = true;
  state.crashTimer = 0.58;
  events.crashed = true;
  spawnParticles(state, state.playerX, state.playerY + 0.5, 34, state.course.secondaryHex, 11.5, 0.55, 0.24);
  spawnParticles(state, state.playerX, state.playerY + 0.5, 22, state.course.accentHex, 8.5, 0.5, 0.18);
}
