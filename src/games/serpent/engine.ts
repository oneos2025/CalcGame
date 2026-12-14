export type SerpentDir = 'up' | 'down' | 'left' | 'right';

export interface GridPoint {
  x: number;
  y: number;
}

export interface BonusFood {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface SerpentParticle {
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

export interface SerpentEvents {
  ateApple: boolean;
  ateBonus: boolean;
  died: boolean;
  stepped: boolean;
}

export interface SerpentState {
  gridSize: number;
  snake: GridPoint[];
  prevSnake: GridPoint[];
  dir: SerpentDir;
  dirQueue: SerpentDir[];
  food: GridPoint;
  bonusFood: BonusFood | null;
  wrapWalls: boolean;
  started: boolean;
  gameOver: boolean;
  score: number;
  applesEaten: number;
  stepTimer: number;
  stepInterval: number;
  trauma: number;
  particles: SerpentParticle[];
  particleCursor: number;
}

export const SERPENT_GRID_SIZE = 20;

const OPPOSITE_DIR: Record<SerpentDir, SerpentDir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const DIR_DELTA: Record<SerpentDir, GridPoint> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function spawnFreeCell(
  gridSize: number,
  occupied: GridPoint[],
  rng: () => number = Math.random
): GridPoint {
  const blocked = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const free: GridPoint[] = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!blocked.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(rng() * free.length)];
}

export function createSerpentState(wrapWalls = false, rng: () => number = Math.random): SerpentState {
  const mid = Math.floor(SERPENT_GRID_SIZE / 2);
  const snake: GridPoint[] = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];

  return {
    gridSize: SERPENT_GRID_SIZE,
    snake,
    prevSnake: snake.map((p) => ({ ...p })),
    dir: 'right',
    dirQueue: [],
    food: spawnFreeCell(SERPENT_GRID_SIZE, snake, rng),
    bonusFood: null,
    wrapWalls,
    started: false,
    gameOver: false,
    score: 0,
    applesEaten: 0,
    stepTimer: 0,
    stepInterval: 0.145,
    trauma: 0,
    particles: Array.from({ length: 80 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2.5,
      life: 0,
      maxLife: 0.3,
      color: '#10B981',
    })),
    particleCursor: 0,
  };
}

export function queueSerpentDirection(state: SerpentState, nextDir: SerpentDir): boolean {
  if (state.gameOver) return false;
  const lastPlanned = state.dirQueue.length > 0 ? state.dirQueue[state.dirQueue.length - 1] : state.dir;

  // Prevent reversing into body on initial start (pointing left into segment 1)
  if (!state.started && nextDir === 'left') {
    return false;
  }

  if (nextDir === lastPlanned || OPPOSITE_DIR[lastPlanned] === nextDir) {
    return false;
  }

  if (state.dirQueue.length < 2) {
    state.dirQueue.push(nextDir);
  }
  if (!state.started) {
    state.started = true;
    state.stepTimer = state.stepInterval; // step right away on first input
  }
  return true;
}

function emitSerpentBurst(state: SerpentState, gx: number, gy: number, color: string, count = 10) {
  for (let i = 0; i < count; i++) {
    const p = state.particles[state.particleCursor];
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = 2.5 + Math.random() * 5.5;
    p.active = true;
    p.x = gx + 0.5;
    p.y = gy + 0.5;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.size = 2.5 + Math.random() * 2;
    p.maxLife = 0.25 + Math.random() * 0.18;
    p.life = p.maxLife;
    p.color = color;
    state.particleCursor = (state.particleCursor + 1) % state.particles.length;
  }
}

export function stepSerpent(
  state: SerpentState,
  rawDt: number,
  rng: () => number = Math.random
): SerpentEvents {
  const events: SerpentEvents = {
    ateApple: false,
    ateBonus: false,
    died: false,
    stepped: false,
  };

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.trauma = Math.max(0, state.trauma - dt * 2.5);

  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) p.active = false;
  }

  if (!state.started || state.gameOver) return events;

  if (state.bonusFood) {
    state.bonusFood.timer -= dt;
    if (state.bonusFood.timer <= 0) state.bonusFood = null;
  }

  state.stepTimer += dt;
  while (state.stepTimer >= state.stepInterval && !state.gameOver) {
    state.stepTimer -= state.stepInterval;
    events.stepped = true;

    if (state.dirQueue.length > 0) {
      state.dir = state.dirQueue.shift()!;
    }

    state.prevSnake = state.snake.map((p) => ({ ...p }));

    const delta = DIR_DELTA[state.dir];
    let nx = state.snake[0].x + delta.x;
    let ny = state.snake[0].y + delta.y;

    if (state.wrapWalls) {
      nx = (nx + state.gridSize) % state.gridSize;
      ny = (ny + state.gridSize) % state.gridSize;
    } else if (nx < 0 || nx >= state.gridSize || ny < 0 || ny >= state.gridSize) {
      state.gameOver = true;
      state.trauma = 0.65;
      events.died = true;
      break;
    }

    const willEatApple = nx === state.food.x && ny === state.food.y;
    const willEatBonus = state.bonusFood !== null && nx === state.bonusFood.x && ny === state.bonusFood.y;

    // Self-collision check (tail vacates unless growing)
    const bodyLimit = willEatApple || willEatBonus ? state.snake.length : state.snake.length - 1;
    let hitSelf = false;
    for (let i = 0; i < bodyLimit; i++) {
      if (state.snake[i].x === nx && state.snake[i].y === ny) {
        hitSelf = true;
        break;
      }
    }

    if (hitSelf) {
      state.gameOver = true;
      state.trauma = 0.65;
      events.died = true;
      break;
    }

    state.snake.unshift({ x: nx, y: ny });
    if (!willEatApple && !willEatBonus) {
      state.snake.pop();
    }

    if (willEatApple) {
      state.score += 10;
      state.applesEaten += 1;
      events.ateApple = true;
      emitSerpentBurst(state, nx, ny, '#FB7185', 10);
      const occupied = state.bonusFood ? [...state.snake, { x: state.bonusFood.x, y: state.bonusFood.y }] : state.snake;
      state.food = spawnFreeCell(state.gridSize, occupied, rng);
      state.stepInterval = Math.max(0.075, 0.145 - state.applesEaten * 0.0022);

      // Every 5th apple spawns a timed bonus golden star
      if (state.applesEaten % 5 === 0 && !state.bonusFood) {
        const bPos = spawnFreeCell(state.gridSize, [...state.snake, state.food], rng);
        state.bonusFood = { x: bPos.x, y: bPos.y, timer: 8.5, maxTimer: 8.5 };
      }
    }

    if (willEatBonus) {
      state.score += 35;
      state.bonusFood = null;
      events.ateBonus = true;
      emitSerpentBurst(state, nx, ny, '#FBBF24', 14);
    }
  }

  return events;
}
