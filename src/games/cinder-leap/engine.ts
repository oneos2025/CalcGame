export interface Platform {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hasChimney?: boolean;
  chimneyX?: number;
}

export interface Ember {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}

export interface RunnerParticle {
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

export interface CinderInput {
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  dashJustPressed: boolean;
}

export interface CinderEvents {
  jumped: boolean;
  landed: boolean;
  dashed: boolean;
  emberCollected: boolean;
  hurt: boolean;
  gameOver: boolean;
}

export interface CinderLeapState {
  width: number;
  height: number;
  elapsed: number;
  scrollSpeed: number;
  distance: number;
  score: number;
  embersCount: number;
  combo: number;
  comboTimer: number;
  hearts: number;
  maxHearts: number;
  invulnTimer: number;
  hitstopTimer: number;
  trauma: number;
  gameOver: boolean;
  nextId: number;
  player: {
    x: number;
    y: number;
    vy: number;
    width: number;
    height: number;
    grounded: boolean;
    coyoteTimer: number;
    jumpBufferTimer: number;
    canAirDash: boolean;
    dashTimer: number;
    scaleX: number;
    scaleY: number;
    gaitPhase: number;
  };
  platforms: Platform[];
  embers: Ember[];
  particles: RunnerParticle[];
  particleCursor: number;
}

export const CINDER_WIDTH = 1200;
export const CINDER_HEIGHT = 720;
const GRAVITY = 2150;
const JUMP_VEL = -790;
const MAX_PARTICLES = 120;

export function createCinderLeapState(width = CINDER_WIDTH, height = CINDER_HEIGHT): CinderLeapState {
  const particles: RunnerParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 3,
    life: 0,
    maxLife: 0.4,
    color: '#F59E0B',
  }));

  const state: CinderLeapState = {
    width,
    height,
    elapsed: 0,
    scrollSpeed: 310,
    distance: 0,
    score: 0,
    embersCount: 0,
    combo: 1,
    comboTimer: 0,
    hearts: 3,
    maxHearts: 3,
    invulnTimer: 0,
    hitstopTimer: 0,
    trauma: 0,
    gameOver: false,
    nextId: 1,
    player: {
      x: 240,
      y: height - 220,
      vy: 0,
      width: 34,
      height: 48,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      canAirDash: true,
      dashTimer: 0,
      scaleX: 1,
      scaleY: 1,
      gaitPhase: 0,
    },
    platforms: [],
    embers: [],
    particles,
    particleCursor: 0,
  };

  // Long safe starting rooftop so player survives >4s without input
  state.platforms.push({
    id: state.nextId++,
    x: 0,
    y: height - 172,
    width: 1480,
    height: 220,
    hasChimney: false,
  });
  state.embers.push({ id: state.nextId++, x: 640, y: height - 225, collected: false, bobOffset: 0 });
  state.embers.push({ id: state.nextId++, x: 940, y: height - 265, collected: false, bobOffset: 1.5 });

  generatePlatformsAhead(state);
  return state;
}

function emitParticle(
  state: CinderLeapState,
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

function generatePlatformsAhead(state: CinderLeapState) {
  if (state.platforms.length === 0) return;
  while (true) {
    const last = state.platforms[state.platforms.length - 1];
    if (!last || last.x + last.width > state.width + 600) break;

    const gap = 115 + Math.random() * Math.min(110, 45 + state.elapsed * 2.2);
    const nextWidth = 260 + Math.random() * 340;
    const prevY = last.y;
    const minY = state.height - 340;
    const maxY = state.height - 125;
    const deltaY = (Math.random() - 0.5) * 140;
    const nextY = Math.max(minY, Math.min(maxY, prevY + deltaY));
    const nextX = last.x + last.width + gap;

    const addChimney = nextWidth > 360 && Math.random() < 0.55;
    const chimneyX = nextX + nextWidth * (0.45 + Math.random() * 0.25);

    state.platforms.push({
      id: state.nextId++,
      x: nextX,
      y: nextY,
      width: nextWidth,
      height: state.height - nextY + 80,
      hasChimney: addChimney,
      chimneyX,
    });

    // Place lantern ember over gap or rooftop
    if (Math.random() < 0.85) {
      state.embers.push({
        id: state.nextId++,
        x: nextX - gap * 0.5,
        y: Math.min(prevY, nextY) - 72,
        collected: false,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
    if (nextWidth > 320 && Math.random() < 0.6) {
      state.embers.push({
        id: state.nextId++,
        x: nextX + nextWidth * 0.3,
        y: nextY - 48,
        collected: false,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
  }
}

export function stepCinderLeap(state: CinderLeapState, rawDt: number, input: CinderInput): CinderEvents {
  const events: CinderEvents = {
    jumped: false,
    landed: false,
    dashed: false,
    emberCollected: false,
    hurt: false,
    gameOver: false,
  };

  if (state.gameOver) return events;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.trauma = Math.max(0, state.trauma - dt * 2.2);

  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) p.active = false;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  state.elapsed += dt;
  state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  const pl = state.player;
  // Recover squash-and-stretch exponentially toward 1
  pl.scaleX += (1 - pl.scaleX) * Math.min(1, dt * 14);
  pl.scaleY += (1 - pl.scaleY) * Math.min(1, dt * 14);

  // Ramp scroll speed smoothly
  const targetSpeed = Math.min(540, 310 + state.elapsed * 4.5);
  state.scrollSpeed += (targetSpeed - state.scrollSpeed) * Math.min(1, dt * 2);

  const effectiveScroll = pl.dashTimer > 0 ? state.scrollSpeed * 1.9 : state.scrollSpeed;
  const dxScroll = effectiveScroll * dt;
  state.distance += dxScroll * 0.05;
  state.score = Math.max(state.score, Math.floor(state.distance * 4 + state.embersCount * 50));

  // Move world left
  for (let i = state.platforms.length - 1; i >= 0; i--) {
    const pf = state.platforms[i];
    pf.x -= dxScroll;
    if (pf.chimneyX !== undefined) pf.chimneyX -= dxScroll;
    if (pf.x + pf.width < -160) {
      state.platforms.splice(i, 1);
    }
  }
  for (let i = state.embers.length - 1; i >= 0; i--) {
    const em = state.embers[i];
    em.x -= dxScroll;
    if (em.x < -80 || em.collected) {
      if (em.x < -80) state.embers.splice(i, 1);
    }
  }
  generatePlatformsAhead(state);

  // Coyote time & jump buffer
  if (pl.grounded) {
    pl.coyoteTimer = 0.1;
    pl.canAirDash = true;
    pl.gaitPhase += dxScroll * 0.04;
  } else {
    pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    pl.jumpBufferTimer = 0.12;
  } else {
    pl.jumpBufferTimer = Math.max(0, pl.jumpBufferTimer - dt);
  }

  // Trigger jump
  if (pl.jumpBufferTimer > 0 && pl.coyoteTimer > 0) {
    pl.jumpBufferTimer = 0;
    pl.coyoteTimer = 0;
    pl.grounded = false;
    pl.vy = JUMP_VEL;
    pl.scaleX = 0.82;
    pl.scaleY = 1.22;
    for (let i = 0; i < 6; i++) {
      emitParticle(state, pl.x, pl.y + pl.height, -40 - Math.random() * 80, -20 - Math.random() * 70, 3.2, 0.3, '#CBD5E1');
    }
    events.jumped = true;
  }

  // Variable jump height cut
  if (input.jumpJustReleased && pl.vy < -180) {
    pl.vy *= 0.45;
  }

  // Air dash
  if (input.dashJustPressed && pl.canAirDash && pl.dashTimer <= 0) {
    pl.canAirDash = false;
    pl.dashTimer = 0.18;
    pl.vy = -40;
    pl.scaleX = 1.28;
    pl.scaleY = 0.78;
    for (let i = 0; i < 8; i++) {
      emitParticle(state, pl.x, pl.y + pl.height * 0.5, -140 - Math.random() * 90, (Math.random() - 0.5) * 90, 3.5, 0.25, '#FB923C');
    }
    events.dashed = true;
  }

  if (pl.dashTimer > 0) {
    pl.dashTimer = Math.max(0, pl.dashTimer - dt);
    emitParticle(state, pl.x, pl.y + pl.height * 0.5, -120, (Math.random() - 0.5) * 30, 3, 0.18, '#FDBA74');
  } else {
    pl.vy += GRAVITY * dt;
  }

  const prevBottom = pl.y + pl.height;
  pl.y += pl.vy * dt;
  const newBottom = pl.y + pl.height;

  const wasGrounded = pl.grounded;
  pl.grounded = false;

  // Platform top collision
  const plLeft = pl.x - pl.width * 0.42;
  const plRight = pl.x + pl.width * 0.42;

  for (let i = 0; i < state.platforms.length; i++) {
    const pf = state.platforms[i];
    if (plRight > pf.x && plLeft < pf.x + pf.width) {
      if (pl.vy >= 0 && prevBottom <= pf.y + 16 && newBottom >= pf.y) {
        pl.y = pf.y - pl.height;
        pl.vy = 0;
        pl.grounded = true;
        if (!wasGrounded) {
          pl.scaleX = 1.22;
          pl.scaleY = 0.78;
          for (let j = 0; j < 5; j++) {
            emitParticle(state, pl.x + (Math.random() - 0.5) * 18, pf.y, (Math.random() - 0.5) * 110, -30 - Math.random() * 50, 2.8, 0.25, '#94A3B8');
          }
          events.landed = true;
        }
      }
    }

    // Chimney obstacle collision
    if (pf.hasChimney && pf.chimneyX !== undefined && state.invulnTimer <= 0 && pl.dashTimer <= 0) {
      const chLeft = pf.chimneyX - 15;
      const chRight = pf.chimneyX + 15;
      const chTop = pf.y - 42;
      if (plRight > chLeft && plLeft < chRight && newBottom > chTop + 6 && pl.y < pf.y) {
        state.hearts = Math.max(0, state.hearts - 1);
        state.invulnTimer = 1.1;
        state.combo = 1;
        state.hitstopTimer = 0.05;
        state.trauma = 0.45;
        pl.vy = -420;
        for (let k = 0; k < 14; k++) {
          emitParticle(state, pl.x, pl.y + 20, (Math.random() - 0.5) * 240, -80 - Math.random() * 180, 3.6, 0.35, '#EF4444');
        }
        events.hurt = true;
        if (state.hearts <= 0) {
          state.gameOver = true;
          events.gameOver = true;
          return events;
        }
      }
    }
  }

  // Collect lantern embers (restores air dash!)
  for (let i = 0; i < state.embers.length; i++) {
    const em = state.embers[i];
    if (em.collected) continue;
    const dist = Math.hypot(pl.x - em.x, pl.y + pl.height * 0.5 - em.y);
    if (dist < 36) {
      em.collected = true;
      pl.canAirDash = true;
      state.embersCount += 1;
      state.combo = Math.min(6, state.combo + 1);
      state.comboTimer = 3.5;
      state.score += 50 * state.combo;
      for (let k = 0; k < 10; k++) {
        emitParticle(state, em.x, em.y, (Math.random() - 0.5) * 190, (Math.random() - 0.5) * 190, 3.4, 0.35, '#FBBF24');
      }
      events.emberCollected = true;
    }
  }

  // Fall into chasm
  if (pl.y > state.height + 60) {
    state.hearts = 0;
    state.gameOver = true;
    state.trauma = 0.55;
    events.hurt = true;
    events.gameOver = true;
  }

  return events;
}
