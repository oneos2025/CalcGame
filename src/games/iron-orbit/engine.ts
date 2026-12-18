export type EnemyKind = 'swarmer' | 'orbiter' | 'charger' | 'boss';
export type EnemyPhase = 'chase' | 'orbit' | 'telegraph' | 'charge' | 'recover';
export type PickupKind = 'repair' | 'overdrive' | 'shield' | 'nova';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  empCharges: number;
  novaWaveTimer: number;
  invulnTimer: number;
  fireCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  dashBufferTimer: number;
  dashDirX: number;
  dashDirY: number;
  overdriveTimer: number;
  recoil: number;
}

export interface Bullet {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  damage: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  phase: EnemyPhase;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  phaseTimer: number;
  hitFlashTimer: number;
  orbitSign: number;
  targetX: number;
  targetY: number;
  dying: boolean;
  koTimer: number;
  koSpin: number;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  life: number;
  radius: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface IronOrbitEvents {
  shot: boolean;
  dash: boolean;
  hit: boolean;
  kill: boolean;
  playerHurt: boolean;
  pickup: boolean;
  telegraph: boolean;
  nova: boolean;
  bossDefeated: boolean;
  gameOver: boolean;
}

export interface IronOrbitInput {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  fireHeld: boolean;
  dashJustPressed: boolean;
  empJustPressed?: boolean;
}

export interface IronOrbitState {
  width: number;
  height: number;
  elapsed: number;
  wave: number;
  waveTimer: number;
  lastBossWave: number;
  score: number;
  combo: number;
  comboTimer: number;
  kills: number;
  hitstopTimer: number;
  trauma: number;
  nextEntityId: number;
  spawnTimer: number;
  attackTokens: number;
  maxAttackTokens: number;
  gameOver: boolean;
  player: PlayerState;
  enemies: Enemy[];
  bullets: Bullet[];
  pickups: Pickup[];
  particles: Particle[];
  particleCursor: number;
}

export const ARENA_WIDTH = 1200;
export const ARENA_HEIGHT = 760;
const MAX_PARTICLES = 180;
const MAX_BULLETS = 160;

export function createIronOrbitState(width = ARENA_WIDTH, height = ARENA_HEIGHT): IronOrbitState {
  const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 2,
    life: 0,
    maxLife: 0.4,
    color: '#F59E0B',
  }));

  const bullets: Bullet[] = Array.from({ length: MAX_BULLETS }, () => ({
    active: false,
    fromPlayer: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 4,
    life: 0,
    damage: 1,
  }));

  const state: IronOrbitState = {
    width,
    height,
    elapsed: 0,
    wave: 1,
    waveTimer: 0,
    lastBossWave: 0,
    score: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    hitstopTimer: 0,
    trauma: 0,
    nextEntityId: 1,
    spawnTimer: 1.4, // Survive opening seconds comfortably even with zero input
    attackTokens: 3,
    maxAttackTokens: 3,
    gameOver: false,
    player: {
      x: width * 0.5,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: 16,
      hp: 5,
      maxHp: 5,
      shieldCharges: 0,
      empCharges: 1,
      novaWaveTimer: 0,
      invulnTimer: 0,
      fireCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashBufferTimer: 0,
      dashDirX: 1,
      dashDirY: 0,
      overdriveTimer: 0,
      recoil: 0,
    },
    enemies: [],
    bullets,
    pickups: [],
    particles,
    particleCursor: 0,
  };

  // Seed two distant perimeter enemies on wave 1 so canvas immediately looks alive
  spawnEnemyAtEdge(state, 'swarmer', 0.12);
  spawnEnemyAtEdge(state, 'swarmer', 0.62);
  return state;
}

function spawnParticle(
  state: IronOrbitState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string
) {
  const p = state.particles[state.particleCursor];
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.life = maxLife;
  p.maxLife = maxLife;
  p.color = color;
  state.particleCursor = (state.particleCursor + 1) % MAX_PARTICLES;
}

function spawnBurst(
  state: IronOrbitState,
  x: number,
  y: number,
  count: number,
  speedMin: number,
  speedMax: number,
  color: string,
  size = 3.5
) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    spawnParticle(state, x, y, Math.cos(a) * spd, Math.sin(a) * spd, size, 0.25 + Math.random() * 0.25, color);
  }
}

function spawnBullet(
  state: IronOrbitState,
  fromPlayer: boolean,
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius: number,
  damage: number
) {
  for (let i = 0; i < state.bullets.length; i++) {
    const b = state.bullets[i];
    if (!b.active) {
      b.active = true;
      b.fromPlayer = fromPlayer;
      b.x = x;
      b.y = y;
      b.vx = vx;
      b.vy = vy;
      b.radius = radius;
      b.life = 2.4;
      b.damage = damage;
      return;
    }
  }
}

export function spawnEnemyAtEdge(state: IronOrbitState, kind: EnemyKind, edgeUnit = Math.random()): Enemy {
  const perimeter = 2 * (state.width + state.height);
  const d = ((edgeUnit % 1) + 1) % 1 * perimeter;
  let x = 0;
  let y = 0;
  if (d < state.width) {
    x = d;
    y = -28;
  } else if (d < state.width + state.height) {
    x = state.width + 28;
    y = d - state.width;
  } else if (d < 2 * state.width + state.height) {
    x = state.width - (d - state.width - state.height);
    y = state.height + 28;
  } else {
    x = -28;
    y = state.height - (d - 2 * state.width - state.height);
  }

  const waveSpeedMult = 1 + Math.min(0.65, (state.wave - 1) * 0.07);
  const hpBonus = state.wave >= 4 ? 1 : 0;

  const base = {
    swarmer: { hp: 2 + hpBonus, speed: 128 * waveSpeedMult, radius: 14, phase: 'chase' as EnemyPhase },
    orbiter: { hp: 3 + hpBonus, speed: 108 * waveSpeedMult, radius: 16, phase: 'orbit' as EnemyPhase },
    charger: { hp: 4 + hpBonus, speed: 88 * waveSpeedMult, radius: 19, phase: 'chase' as EnemyPhase },
    boss: {
      hp: 24 + Math.floor(state.wave / 3) * 10,
      speed: 82 * Math.min(1.35, waveSpeedMult),
      radius: 32,
      phase: 'orbit' as EnemyPhase,
    },
  }[kind];

  const enemy: Enemy = {
    id: state.nextEntityId++,
    kind,
    phase: base.phase,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: Math.atan2(state.player.y - y, state.player.x - x),
    radius: base.radius,
    hp: base.hp,
    maxHp: base.hp,
    speed: base.speed,
    phaseTimer: kind === 'orbiter' ? 1.4 + Math.random() * 0.8 : 1.1 + Math.random() * 0.6,
    hitFlashTimer: 0,
    orbitSign: Math.random() < 0.5 ? 1 : -1,
    targetX: state.player.x,
    targetY: state.player.y,
    dying: false,
    koTimer: 0,
    koSpin: (Math.random() < 0.5 ? -1 : 1) * 9,
  };

  state.enemies.push(enemy);
  return enemy;
}

function chooseWaveEnemyKind(wave: number): EnemyKind {
  const r = Math.random();
  if (wave === 1) return r < 0.78 ? 'swarmer' : 'orbiter';
  if (wave === 2) return r < 0.5 ? 'swarmer' : r < 0.82 ? 'orbiter' : 'charger';
  return r < 0.42 ? 'swarmer' : r < 0.74 ? 'orbiter' : 'charger';
}

export function triggerEmpNova(state: IronOrbitState, events?: IronOrbitEvents): void {
  const p = state.player;
  p.novaWaveTimer = 0.55;
  p.invulnTimer = Math.max(p.invulnTimer, 0.45);
  state.trauma = Math.min(1, state.trauma + 0.55);
  spawnBurst(state, p.x, p.y, 28, 120, 420, '#38BDF8', 4.5);

  for (let i = 0; i < state.bullets.length; i++) {
    if (!state.bullets[i].fromPlayer) {
      state.bullets[i].active = false;
    }
  }

  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.dying) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist <= 340) {
      e.hp -= e.kind === 'boss' ? 5 : 4;
      e.hitFlashTimer = 0.14;
      e.x += (dx / dist) * (e.kind === 'boss' ? 18 : 48);
      e.y += (dy / dist) * (e.kind === 'boss' ? 18 : 48);
      if (e.hp <= 0) {
        defeatEnemy(state, e, dx / dist, dy / dist, events);
      }
    }
  }
  if (events) events.nova = true;
}

function defeatEnemy(
  state: IronOrbitState,
  e: Enemy,
  knockX: number,
  knockY: number,
  events?: IronOrbitEvents
) {
  const p = state.player;
  e.dying = true;
  e.koTimer = e.kind === 'boss' ? 0.52 : 0.28;
  e.vx = knockX * (e.kind === 'boss' ? 80 : 190);
  e.vy = knockY * (e.kind === 'boss' ? 80 : 190);
  state.kills += 1;
  if (state.kills % 12 === 0 && p.empCharges < 2) {
    p.empCharges += 1;
  }
  state.combo = Math.min(8, state.combo + 1);
  state.comboTimer = 3.2;
  const basePts =
    e.kind === 'boss' ? 800 : e.kind === 'charger' ? 140 : e.kind === 'orbiter' ? 110 : 80;
  state.score += basePts * state.combo;
  state.hitstopTimer = e.kind === 'boss' ? 0.08 : 0.035;
  state.trauma = Math.min(1, state.trauma + (e.kind === 'boss' ? 0.72 : 0.24));
  spawnBurst(
    state,
    e.x,
    e.y,
    e.kind === 'boss' ? 32 : 16,
    70,
    e.kind === 'boss' ? 360 : 260,
    e.kind === 'boss'
      ? '#C084FC'
      : e.kind === 'charger'
      ? '#FB7185'
      : e.kind === 'orbiter'
      ? '#38BDF8'
      : '#F59E0B',
    e.kind === 'boss' ? 5 : 3.8
  );

  if (e.kind === 'boss') {
    state.pickups.push(
      { id: state.nextEntityId++, kind: 'repair', x: e.x - 18, y: e.y, life: 12, radius: 12 },
      { id: state.nextEntityId++, kind: 'shield', x: e.x + 18, y: e.y, life: 12, radius: 12 }
    );
    if (events) events.bossDefeated = true;
  } else if (Math.random() < 0.26) {
    const roll = Math.random();
    let kind: PickupKind = 'overdrive';
    if (p.hp < p.maxHp && roll < 0.36) kind = 'repair';
    else if (p.shieldCharges < 2 && roll < 0.58) kind = 'shield';
    else if (roll < 0.78) kind = 'nova';
    state.pickups.push({
      id: state.nextEntityId++,
      kind,
      x: e.x,
      y: e.y,
      life: 10,
      radius: 12,
    });
  }
  if (events) events.kill = true;
}

export function stepIronOrbit(state: IronOrbitState, rawDt: number, input: IronOrbitInput): IronOrbitEvents {
  const events: IronOrbitEvents = {
    shot: false,
    dash: false,
    hit: false,
    kill: false,
    playerHurt: false,
    pickup: false,
    telegraph: false,
    nova: false,
    bossDefeated: false,
    gameOver: false,
  };

  if (state.gameOver) return events;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  // Real-time visual timers tick even during hitstop
  state.trauma = Math.max(0, state.trauma - dt * 2.1);
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    if (p.life <= 0) p.active = false;
  }
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  state.elapsed += dt;
  state.waveTimer += dt;
  if (state.waveTimer >= 16) {
    state.waveTimer -= 16;
    state.wave += 1;
    state.maxAttackTokens = Math.min(5, 3 + Math.floor((state.wave - 1) / 2));
    state.attackTokens = state.maxAttackTokens;
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  // Player timers
  const p = state.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.overdriveTimer = Math.max(0, p.overdriveTimer - dt);
  p.novaWaveTimer = Math.max(0, p.novaWaveTimer - dt);
  p.recoil = Math.max(0, p.recoil - dt * 8);

  if (input.empJustPressed && p.empCharges > 0) {
    p.empCharges -= 1;
    triggerEmpNova(state, events);
  }

  if (input.dashJustPressed) {
    p.dashBufferTimer = 0.12;
  } else {
    p.dashBufferTimer = Math.max(0, p.dashBufferTimer - dt);
  }

  // Normalize movement vector
  const moveLen = Math.hypot(input.moveX, input.moveY);
  const mx = moveLen > 0 ? input.moveX / moveLen : 0;
  const my = moveLen > 0 ? input.moveY / moveLen : 0;

  // Aim angle
  p.angle = Math.atan2(input.aimY - p.y, input.aimX - p.x);

  // Dash initiation (with input buffering)
  if (p.dashBufferTimer > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashBufferTimer = 0;
    p.dashTimer = 0.16;
    p.dashCooldown = 1.05;
    p.invulnTimer = Math.max(p.invulnTimer, 0.22);
    if (moveLen > 0) {
      p.dashDirX = mx;
      p.dashDirY = my;
    } else {
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
    }
    spawnBurst(state, p.x, p.y, 10, 80, 210, '#F59E0B', 3);
    events.dash = true;
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.vx = p.dashDirX * 620;
    p.vy = p.dashDirY * 620;
    spawnParticle(
      state,
      p.x - p.dashDirX * 10,
      p.y - p.dashDirY * 10,
      -p.dashDirX * 60 + (Math.random() - 0.5) * 40,
      -p.dashDirY * 60 + (Math.random() - 0.5) * 40,
      3.5,
      0.18,
      '#FBBF24'
    );
  } else {
    const maxSpeed = 275;
    const accel = 1850;
    const targetVx = mx * maxSpeed;
    const targetVy = my * maxSpeed;
    p.vx += Math.max(-accel * dt, Math.min(accel * dt, targetVx - p.vx));
    p.vy += Math.max(-accel * dt, Math.min(accel * dt, targetVy - p.vy));
  }

  p.x = Math.max(p.radius + 16, Math.min(state.width - p.radius - 16, p.x + p.vx * dt));
  p.y = Math.max(p.radius + 16, Math.min(state.height - p.radius - 16, p.y + p.vy * dt));

  // Player firing
  if (input.fireHeld && p.fireCooldown <= 0) {
    const rapid = p.overdriveTimer > 0;
    p.fireCooldown = rapid ? 0.085 : 0.145;
    p.recoil = 1;
    const muzzleX = p.x + Math.cos(p.angle) * 20;
    const muzzleY = p.y + Math.sin(p.angle) * 20;
    const bulletSpeed = 690;
    spawnBullet(
      state,
      true,
      muzzleX,
      muzzleY,
      Math.cos(p.angle) * bulletSpeed,
      Math.sin(p.angle) * bulletSpeed,
      rapid ? 5 : 4,
      1
    );
    if (rapid) {
      const spread = 0.14;
      spawnBullet(
        state,
        true,
        muzzleX,
        muzzleY,
        Math.cos(p.angle + spread) * bulletSpeed,
        Math.sin(p.angle + spread) * bulletSpeed,
        4,
        1
      );
      spawnBullet(
        state,
        true,
        muzzleX,
        muzzleY,
        Math.cos(p.angle - spread) * bulletSpeed,
        Math.sin(p.angle - spread) * bulletSpeed,
        4,
        1
      );
    }
    spawnBurst(state, muzzleX, muzzleY, 3, 40, 120, '#FDE68A', 2.2);
    events.shot = true;
  }

  // Spawn Dreadnought mini-boss every 3rd wave
  const hasActiveBoss = state.enemies.some((e) => !e.dying && e.kind === 'boss');
  if (state.wave >= 3 && state.wave % 3 === 0 && state.lastBossWave !== state.wave && !hasActiveBoss) {
    state.lastBossWave = state.wave;
    spawnEnemyAtEdge(state, 'boss', 0.12);
  }

  // Spawn pacing (multi-knob ramp: interval, max active count, enemy tier)
  const spawnCap = Math.min(18, 5 + state.wave * 2);
  const spawnInterval = Math.max(0.55, 1.85 - (state.wave - 1) * 0.16);
  state.spawnTimer -= dt;
  const aliveCount = state.enemies.filter((e) => !e.dying).length;
  if (state.spawnTimer <= 0 && aliveCount < spawnCap) {
    state.spawnTimer = spawnInterval;
    spawnEnemyAtEdge(state, chooseWaveEnemyKind(state.wave));
  }

  // Update enemies
  let activeTokenUsers = 0;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (!e.dying && (e.phase === 'telegraph' || e.phase === 'charge')) {
      activeTokenUsers += 1;
    }
  }
  state.attackTokens = Math.max(0, state.maxAttackTokens - activeTokenUsers);

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.dying) {
      e.koTimer -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= 0.9;
      e.vy *= 0.9;
      e.angle += e.koSpin * dt;
      if (e.koTimer <= 0) {
        state.enemies.splice(i, 1);
      }
      continue;
    }

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    if (e.kind === 'swarmer') {
      // Fast angular chaser with slight weave
      const weave = Math.sin(state.elapsed * 4.2 + e.id) * 0.28;
      const moveAngle = Math.atan2(ny, nx) + weave;
      e.vx = Math.cos(moveAngle) * e.speed;
      e.vy = Math.sin(moveAngle) * e.speed;
      e.angle = Math.atan2(e.vy, e.vx);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    } else if (e.kind === 'orbiter') {
      // Keeps 210px orbit distance and telegraphs radial plasma bolt
      const idealDist = 215;
      const radialPush = Math.max(-1, Math.min(1, (dist - idealDist) / 70));
      const tangX = -ny * e.orbitSign;
      const tangY = nx * e.orbitSign;
      if (e.phase === 'orbit') {
        e.vx = (nx * radialPush * 0.7 + tangX * 0.85) * e.speed;
        e.vy = (ny * radialPush * 0.7 + tangY * 0.85) * e.speed;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle = Math.atan2(ny, nx);
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0 && dist < 440 && state.attackTokens > 0) {
          e.phase = 'telegraph';
          e.phaseTimer = 0.5;
          e.targetX = p.x;
          e.targetY = p.y;
          state.attackTokens -= 1;
          events.telegraph = true;
        }
      } else if (e.phase === 'telegraph') {
        e.vx *= 0.86;
        e.vy *= 0.86;
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          const aimA = Math.atan2(p.y - e.y, p.x - e.x);
          spawnBullet(state, false, e.x + Math.cos(aimA) * 18, e.y + Math.sin(aimA) * 18, Math.cos(aimA) * 280, Math.sin(aimA) * 280, 5.5, 1);
          e.phase = 'orbit';
          e.phaseTimer = 2.0 + Math.random() * 0.9;
        }
      }
    } else if (e.kind === 'charger') {
      // Approaches into sight-line, locks aim with 0.65s telegraph, then lunges
      if (e.phase === 'chase') {
        e.vx = nx * e.speed;
        e.vy = ny * e.speed;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle = Math.atan2(ny, nx);
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0 && dist < 380 && state.attackTokens > 0) {
          e.phase = 'telegraph';
          e.phaseTimer = 0.65;
          e.targetX = p.x;
          e.targetY = p.y;
          e.angle = Math.atan2(e.targetY - e.y, e.targetX - e.x);
          state.attackTokens -= 1;
          events.telegraph = true;
        }
      } else if (e.phase === 'telegraph') {
        e.vx = 0;
        e.vy = 0;
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'charge';
          e.phaseTimer = 0.45;
          const lungeSpeed = 520;
          e.vx = Math.cos(e.angle) * lungeSpeed;
          e.vy = Math.sin(e.angle) * lungeSpeed;
        }
      } else if (e.phase === 'charge') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 0.55;
        }
      } else if (e.phase === 'recover') {
        e.vx *= 0.85;
        e.vy *= 0.85;
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'chase';
          e.phaseTimer = 1.4 + Math.random() * 0.7;
        }
      }
    } else if (e.kind === 'boss') {
      // Dreadnought cruiser orbits perimeter and telegraphs 7-bolt radial plasma volleys
      const idealDist = 250;
      const radialPush = Math.max(-1, Math.min(1, (dist - idealDist) / 90));
      const tangX = -ny * e.orbitSign;
      const tangY = nx * e.orbitSign;
      if (e.phase === 'orbit') {
        e.vx = (nx * radialPush * 0.65 + tangX * 0.9) * e.speed;
        e.vy = (ny * radialPush * 0.65 + tangY * 0.9) * e.speed;
        e.x = Math.max(48, Math.min(state.width - 48, e.x + e.vx * dt));
        e.y = Math.max(48, Math.min(state.height - 48, e.y + e.vy * dt));
        e.angle = Math.atan2(ny, nx);
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'telegraph';
          e.phaseTimer = 0.62;
          events.telegraph = true;
        }
      } else if (e.phase === 'telegraph') {
        e.vx *= 0.84;
        e.vy *= 0.84;
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          const baseA = Math.atan2(p.y - e.y, p.x - e.x);
          for (let k = -3; k <= 3; k++) {
            const shotA = baseA + k * 0.22;
            spawnBullet(
              state,
              false,
              e.x + Math.cos(shotA) * 28,
              e.y + Math.sin(shotA) * 28,
              Math.cos(shotA) * 270,
              Math.sin(shotA) * 270,
              6,
              1
            );
          }
          e.phase = 'orbit';
          e.phaseTimer = 1.65;
        }
      }
    }

    // Enemy-player collision
    const hitDist = e.radius + p.radius - 3;
    if (Math.hypot(p.x - e.x, p.y - e.y) < hitDist && p.invulnTimer <= 0) {
      damagePlayer(state, e.x, e.y, events);
    }
  }

  // Update bullets & resolve collisions
  for (let i = 0; i < state.bullets.length; i++) {
    const b = state.bullets[i];
    if (!b.active) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -40 || b.x > state.width + 40 || b.y < -40 || b.y > state.height + 40) {
      b.active = false;
      continue;
    }

    if (b.fromPlayer) {
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dying) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
          b.active = false;
          e.hp -= b.damage;
          e.hitFlashTimer = 0.055;
          const knockX = b.vx / (Math.hypot(b.vx, b.vy) || 1);
          const knockY = b.vy / (Math.hypot(b.vx, b.vy) || 1);
          e.x += knockX * 8;
          e.y += knockY * 8;
          spawnBurst(state, b.x, b.y, 5, 60, 160, '#FDBA74', 2.5);
          events.hit = true;

          if (e.hp <= 0) {
            defeatEnemy(state, e, knockX, knockY, events);
          }
          break;
        }
      }
    } else {
      if (p.invulnTimer <= 0 && Math.hypot(b.x - p.x, b.y - p.y) <= b.radius + p.radius - 2) {
        b.active = false;
        damagePlayer(state, b.x, b.y, events);
      }
    }
  }

  // Pickups
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (Math.hypot(p.x - pk.x, p.y - pk.y) <= p.radius + pk.radius + 4) {
      if (pk.kind === 'repair') {
        p.hp = Math.min(p.maxHp, p.hp + 1);
      } else if (pk.kind === 'shield') {
        p.shieldCharges = Math.min(2, p.shieldCharges + 1);
      } else if (pk.kind === 'nova') {
        p.empCharges = Math.min(2, p.empCharges + 1);
        triggerEmpNova(state, events);
      } else {
        p.overdriveTimer = 5.5;
      }
      state.score += 50;
      const burstCol =
        pk.kind === 'repair'
          ? '#10B981'
          : pk.kind === 'shield'
          ? '#A855F7'
          : pk.kind === 'nova'
          ? '#FDE047'
          : '#38BDF8';
      spawnBurst(state, pk.x, pk.y, 12, 50, 170, burstCol, 3);
      state.pickups.splice(i, 1);
      events.pickup = true;
    }
  }

  return events;
}

function damagePlayer(state: IronOrbitState, srcX: number, srcY: number, events: IronOrbitEvents) {
  const p = state.player;
  if (p.shieldCharges > 0) {
    p.shieldCharges -= 1;
    p.invulnTimer = 0.85;
    state.trauma = Math.min(1, state.trauma + 0.3);
    spawnBurst(state, p.x, p.y, 16, 90, 240, '#C084FC', 3.4);
    events.hit = true;
    return;
  }

  p.hp = Math.max(0, p.hp - 1);
  p.invulnTimer = 1.05;
  state.combo = 1;
  state.hitstopTimer = 0.055;
  state.trauma = Math.min(1, state.trauma + 0.52);
  const dx = p.x - srcX;
  const dy = p.y - srcY;
  const d = Math.hypot(dx, dy) || 1;
  p.vx = (dx / d) * 310;
  p.vy = (dy / d) * 310;
  spawnBurst(state, p.x, p.y, 18, 80, 260, '#EF4444', 3.5);
  events.playerHurt = true;
  if (p.hp <= 0) {
    state.gameOver = true;
    events.gameOver = true;
  }
}
