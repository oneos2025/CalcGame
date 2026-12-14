export type BubbleColor = 'amber' | 'cyan' | 'emerald' | 'crimson' | 'violet';

export const BUBBLE_COLORS: BubbleColor[] = ['amber', 'cyan', 'emerald', 'crimson', 'violet'];

export const BOARD_WIDTH = 520;
export const BOARD_HEIGHT = 720;
export const WALL_LEFT = 18;
export const WALL_RIGHT = 502;
export const TOP_MARGIN = 22;
export const BUBBLE_RADIUS = 22;
export const ROW_STEP = BUBBLE_RADIUS * Math.sqrt(3);
export const BASE_COLS = 11;
export const MAX_ROWS = 13;
export const DANGER_Y = TOP_MARGIN + BUBBLE_RADIUS + (MAX_ROWS - 1) * ROW_STEP + BUBBLE_RADIUS * 0.4;
export const LAUNCHER_X = BOARD_WIDTH * 0.5;
export const LAUNCHER_Y = 648;
export const PROJECTILE_SPEED = 940;
export const SHOTS_PER_CEILING_DROP = 6;

export interface GridCell {
  row: number;
  col: number;
}

export interface ProjectileBubble {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
}

export interface FallingBubble {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColor;
}

export interface PopParticle {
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

export interface BubbleShooterEvents {
  shot: boolean;
  bounced: boolean;
  snapped: boolean;
  poppedCount: number;
  droppedCount: number;
  ceilingDropped: boolean;
  gameOver: boolean;
  won: boolean;
}

export interface BubbleShooterState {
  width: number;
  height: number;
  topParity: 0 | 1;
  grid: (BubbleColor | null)[][];
  aimAngle: number;
  activeColor: BubbleColor;
  nextColor: BubbleColor;
  projectile: ProjectileBubble;
  score: number;
  poppedTotal: number;
  droppedTotal: number;
  shotsTaken: number;
  combo: number;
  shotsUntilDrop: number;
  gameOver: boolean;
  won: boolean;
  trauma: number;
  falling: FallingBubble[];
  particles: PopParticle[];
  particleCursor: number;
}

export const BUBBLE_HEX: Record<BubbleColor, { fill: string; rim: string; glow: string }> = {
  amber: { fill: '#F59E0B', rim: '#FDE68A', glow: '#FBBF24' },
  cyan: { fill: '#0EA5E9', rim: '#BAE6FD', glow: '#38BDF8' },
  emerald: { fill: '#10B981', rim: '#A7F3D0', glow: '#34D399' },
  crimson: { fill: '#E11D48', rim: '#FECDD3', glow: '#FB7185' },
  violet: { fill: '#8B5CF6', rim: '#DDD6FE', glow: '#A78BFA' },
};

export function isRowStaggered(row: number, topParity: 0 | 1): boolean {
  return (row + topParity) % 2 === 1;
}

export function getRowCols(row: number, topParity: 0 | 1): number {
  return isRowStaggered(row, topParity) ? BASE_COLS - 1 : BASE_COLS;
}

export function getCellCenter(row: number, col: number, topParity: 0 | 1): { x: number; y: number } {
  const staggered = isRowStaggered(row, topParity);
  return {
    x: WALL_LEFT + BUBBLE_RADIUS + (staggered ? BUBBLE_RADIUS : 0) + col * (BUBBLE_RADIUS * 2),
    y: TOP_MARGIN + BUBBLE_RADIUS + row * ROW_STEP,
  };
}

export function getHexNeighbors(row: number, col: number, topParity: 0 | 1): GridCell[] {
  const staggered = isRowStaggered(row, topParity);
  const candidates: GridCell[] = [
    { row, col: col - 1 },
    { row, col: col + 1 },
    { row: row - 1, col: staggered ? col : col - 1 },
    { row: row - 1, col: staggered ? col + 1 : col },
    { row: row + 1, col: staggered ? col : col - 1 },
    { row: row + 1, col: staggered ? col + 1 : col },
  ];
  return candidates.filter((cell) => {
    if (cell.row < 0 || cell.row >= MAX_ROWS) return false;
    const cols = getRowCols(cell.row, topParity);
    return cell.col >= 0 && cell.col < cols;
  });
}

export function createEmptyGrid(topParity: 0 | 1): (BubbleColor | null)[][] {
  return Array.from({ length: MAX_ROWS }, (_, r) =>
    Array.from({ length: getRowCols(r, topParity) }, () => null)
  );
}

export function getRemainingColors(grid: (BubbleColor | null)[][]): BubbleColor[] {
  const present = new Set<BubbleColor>();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const color = grid[r][c];
      if (color) present.add(color);
    }
  }
  return present.size > 0 ? Array.from(present) : [...BUBBLE_COLORS];
}

export function countBubbles(grid: (BubbleColor | null)[][]): number {
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== null) count++;
    }
  }
  return count;
}

function pickColorFromGrid(grid: (BubbleColor | null)[][]): BubbleColor {
  const pool = getRemainingColors(grid);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createBubbleShooterState(): BubbleShooterState {
  const topParity: 0 | 1 = 0;
  const grid = createEmptyGrid(topParity);

  // Populate initial 5 clustered rows with readable color pockets
  for (let r = 0; r < 5; r++) {
    const cols = getRowCols(r, topParity);
    for (let c = 0; c < cols; c++) {
      // Cluster neighbors cleanly so opening shots feel rewarding
      const clusterSeed = Math.floor(c / 2) + r * 2;
      if (Math.random() < 0.55 && c > 0 && grid[r][c - 1]) {
        grid[r][c] = grid[r][c - 1];
      } else {
        grid[r][c] = BUBBLE_COLORS[(clusterSeed + Math.floor(Math.random() * 2)) % BUBBLE_COLORS.length];
      }
    }
  }

  return {
    width: BOARD_WIDTH,
    height: BOARD_HEIGHT,
    topParity,
    grid,
    aimAngle: -Math.PI / 2,
    activeColor: pickColorFromGrid(grid),
    nextColor: pickColorFromGrid(grid),
    projectile: {
      active: false,
      x: LAUNCHER_X,
      y: LAUNCHER_Y,
      vx: 0,
      vy: 0,
      color: 'amber',
    },
    score: 0,
    poppedTotal: 0,
    droppedTotal: 0,
    shotsTaken: 0,
    combo: 0,
    shotsUntilDrop: SHOTS_PER_CEILING_DROP,
    gameOver: false,
    won: false,
    trauma: 0,
    falling: Array.from({ length: 48 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      color: 'amber',
    })),
    particles: Array.from({ length: 160 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 0.35,
      color: '#F59E0B',
    })),
    particleCursor: 0,
  };
}

export function clampAimAngle(angle: number): number {
  const minAngle = -Math.PI + 0.18;
  const maxAngle = -0.18;
  return Math.max(minAngle, Math.min(maxAngle, angle));
}

export function setAimTowardPoint(state: BubbleShooterState, targetX: number, targetY: number): void {
  const dx = targetX - LAUNCHER_X;
  const dy = Math.min(-18, targetY - LAUNCHER_Y);
  state.aimAngle = clampAimAngle(Math.atan2(dy, dx));
}

export function swapShooterBubble(state: BubbleShooterState): boolean {
  if (state.gameOver || state.projectile.active) return false;
  const temp = state.activeColor;
  state.activeColor = state.nextColor;
  state.nextColor = temp;
  return true;
}

export function fireBubble(state: BubbleShooterState): boolean {
  if (state.gameOver || state.projectile.active) return false;
  const angle = clampAimAngle(state.aimAngle);
  state.projectile = {
    active: true,
    x: LAUNCHER_X + Math.cos(angle) * 24,
    y: LAUNCHER_Y + Math.sin(angle) * 24,
    vx: Math.cos(angle) * PROJECTILE_SPEED,
    vy: Math.sin(angle) * PROJECTILE_SPEED,
    color: state.activeColor,
  };
  state.shotsTaken += 1;

  // Prepare next color in chamber
  state.activeColor = state.nextColor;
  state.nextColor = pickColorFromGrid(state.grid);
  return true;
}

export function computeAimRay(state: BubbleShooterState, maxSteps = 220): { x: number; y: number }[] {
  const angle = clampAimAngle(state.aimAngle);
  let x = LAUNCHER_X + Math.cos(angle) * 24;
  let y = LAUNCHER_Y + Math.sin(angle) * 24;
  let vx = Math.cos(angle);
  let vy = Math.sin(angle);

  const pts: { x: number; y: number }[] = [{ x: LAUNCHER_X, y: LAUNCHER_Y }];
  const stepSize = 7;

  for (let i = 0; i < maxSteps; i++) {
    x += vx * stepSize;
    y += vy * stepSize;

    if (x <= WALL_LEFT + BUBBLE_RADIUS) {
      x = WALL_LEFT + BUBBLE_RADIUS;
      vx = Math.abs(vx);
      pts.push({ x, y });
    } else if (x >= WALL_RIGHT - BUBBLE_RADIUS) {
      x = WALL_RIGHT - BUBBLE_RADIUS;
      vx = -Math.abs(vx);
      pts.push({ x, y });
    }

    if (y <= TOP_MARGIN + BUBBLE_RADIUS) {
      pts.push({ x, y: TOP_MARGIN + BUBBLE_RADIUS });
      return pts;
    }

    // Check collision against existing bubbles
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        if (!state.grid[r][c]) continue;
        const center = getCellCenter(r, c, state.topParity);
        if (Math.hypot(x - center.x, y - center.y) <= BUBBLE_RADIUS * 1.9) {
          pts.push({ x, y });
          return pts;
        }
      }
    }
  }

  pts.push({ x, y });
  return pts;
}

function emitPopParticles(state: BubbleShooterState, x: number, y: number, colorHex: string, count = 8) {
  for (let i = 0; i < count; i++) {
    const pt = state.particles[state.particleCursor];
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const spd = 75 + Math.random() * 165;
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.vx = Math.cos(ang) * spd;
    pt.vy = Math.sin(ang) * spd;
    pt.size = 2.5 + Math.random() * 2.5;
    pt.maxLife = 0.28 + Math.random() * 0.16;
    pt.life = pt.maxLife;
    pt.color = colorHex;
    state.particleCursor = (state.particleCursor + 1) % state.particles.length;
  }
}

function spawnFallingBubble(state: BubbleShooterState, x: number, y: number, color: BubbleColor) {
  for (let i = 0; i < state.falling.length; i++) {
    if (!state.falling[i].active) {
      state.falling[i] = {
        active: true,
        x,
        y,
        vx: (Math.random() - 0.5) * 140,
        vy: -60 - Math.random() * 80,
        color,
      };
      return;
    }
  }
}

function findBestSnapCell(state: BubbleShooterState, x: number, y: number): GridCell {
  let bestCell: GridCell = { row: 0, col: 0 };
  let bestDist = Infinity;

  for (let r = 0; r < MAX_ROWS; r++) {
    const cols = getRowCols(r, state.topParity);
    for (let c = 0; c < cols; c++) {
      if (state.grid[r][c] !== null) continue;
      // Valid snap cell must be row 0 or adjacent to at least one occupied bubble
      const neighbors = getHexNeighbors(r, c, state.topParity);
      const hasSupport = r === 0 || neighbors.some((n) => state.grid[n.row][n.col] !== null);
      if (!hasSupport) continue;

      const center = getCellCenter(r, c, state.topParity);
      const d = Math.hypot(x - center.x, y - center.y);
      if (d < bestDist) {
        bestDist = d;
        bestCell = { row: r, col: c };
      }
    }
  }

  return bestCell;
}

function collectSameColorCluster(state: BubbleShooterState, start: GridCell, color: BubbleColor): GridCell[] {
  const visited = new Set<string>();
  const queue: GridCell[] = [start];
  const group: GridCell[] = [];
  visited.add(`${start.row},${start.col}`);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    group.push(cur);
    const neighbors = getHexNeighbors(cur.row, cur.col, state.topParity);
    for (let i = 0; i < neighbors.length; i++) {
      const n = neighbors[i];
      const key = `${n.row},${n.col}`;
      if (visited.has(key)) continue;
      if (state.grid[n.row][n.col] === color) {
        visited.add(key);
        queue.push(n);
      }
    }
  }
  return group;
}

function dropFloatingClusters(state: BubbleShooterState): number {
  const anchored = new Set<string>();
  const queue: GridCell[] = [];

  for (let c = 0; c < getRowCols(0, state.topParity); c++) {
    if (state.grid[0][c] !== null) {
      anchored.add(`0,${c}`);
      queue.push({ row: 0, col: c });
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = getHexNeighbors(cur.row, cur.col, state.topParity);
    for (let i = 0; i < neighbors.length; i++) {
      const n = neighbors[i];
      const key = `${n.row},${n.col}`;
      if (!anchored.has(key) && state.grid[n.row][n.col] !== null) {
        anchored.add(key);
        queue.push(n);
      }
    }
  }

  let dropped = 0;
  for (let r = 0; r < MAX_ROWS; r++) {
    for (let c = 0; c < state.grid[r].length; c++) {
      const color = state.grid[r][c];
      if (color !== null && !anchored.has(`${r},${c}`)) {
        state.grid[r][c] = null;
        const pos = getCellCenter(r, c, state.topParity);
        spawnFallingBubble(state, pos.x, pos.y, color);
        dropped++;
      }
    }
  }
  return dropped;
}

export function pushCeilingRow(state: BubbleShooterState): void {
  const nextParity: 0 | 1 = state.topParity === 0 ? 1 : 0;
  const nextGrid = createEmptyGrid(nextParity);

  // Shift existing rows down by 1 (rows preserve their column counts because parity flipped too)
  for (let r = MAX_ROWS - 1; r >= 1; r--) {
    const prevRow = state.grid[r - 1];
    for (let c = 0; c < Math.min(prevRow.length, nextGrid[r].length); c++) {
      nextGrid[r][c] = prevRow[c];
    }
  }

  // Generate new top row using remaining colors so it stays solvable
  const pool = getRemainingColors(state.grid);
  const cols = getRowCols(0, nextParity);
  for (let c = 0; c < cols; c++) {
    if (Math.random() < 0.5 && c > 0 && nextGrid[0][c - 1]) {
      nextGrid[0][c] = nextGrid[0][c - 1];
    } else {
      nextGrid[0][c] = pool[Math.floor(Math.random() * pool.length)];
    }
  }

  state.topParity = nextParity;
  state.grid = nextGrid;
}

function checkDangerLineReached(grid: (BubbleColor | null)[][]): boolean {
  const dangerRow = MAX_ROWS - 1;
  for (let c = 0; c < grid[dangerRow].length; c++) {
    if (grid[dangerRow][c] !== null) return true;
  }
  return false;
}

function snapAndResolveProjectile(state: BubbleShooterState, events: BubbleShooterEvents): void {
  const proj = state.projectile;
  const cell = findBestSnapCell(state, proj.x, proj.y);
  state.grid[cell.row][cell.col] = proj.color;
  proj.active = false;
  events.snapped = true;

  const cluster = collectSameColorCluster(state, cell, proj.color);
  if (cluster.length >= 3) {
    state.combo += 1;
    const multiplier = Math.min(4, state.combo);
    for (let i = 0; i < cluster.length; i++) {
      const target = cluster[i];
      const removedColor = state.grid[target.row][target.col];
      state.grid[target.row][target.col] = null;
      if (removedColor) {
        const pos = getCellCenter(target.row, target.col, state.topParity);
        emitPopParticles(state, pos.x, pos.y, BUBBLE_HEX[removedColor].glow, 9);
      }
    }
    const popped = cluster.length;
    const dropped = dropFloatingClusters(state);
    events.poppedCount = popped;
    events.droppedCount = dropped;
    state.poppedTotal += popped;
    state.droppedTotal += dropped;
    state.score += (popped * 15 + dropped * 30) * multiplier;
    if (popped + dropped >= 5) {
      state.trauma = Math.min(0.7, state.trauma + 0.35);
    }
  } else {
    state.combo = 0;
    state.shotsUntilDrop -= 1;
    if (state.shotsUntilDrop <= 0) {
      state.shotsUntilDrop = SHOTS_PER_CEILING_DROP;
      pushCeilingRow(state);
      state.trauma = Math.min(0.45, state.trauma + 0.22);
      events.ceilingDropped = true;
    }
  }

  // Ensure chamber colors match remaining colors on board
  const remaining = getRemainingColors(state.grid);
  if (!remaining.includes(state.activeColor)) {
    state.activeColor = remaining[Math.floor(Math.random() * remaining.length)];
  }
  if (!remaining.includes(state.nextColor)) {
    state.nextColor = remaining[Math.floor(Math.random() * remaining.length)];
  }

  // Check victory (board cleared) or defeat (danger row occupied)
  if (countBubbles(state.grid) === 0) {
    state.score += 1500;
    state.won = true;
    state.gameOver = true;
    events.won = true;
    events.gameOver = true;
  } else if (checkDangerLineReached(state.grid)) {
    state.won = false;
    state.gameOver = true;
    events.won = false;
    events.gameOver = true;
  }
}

export function stepBubbleShooter(state: BubbleShooterState, rawDt: number): BubbleShooterEvents {
  const events: BubbleShooterEvents = {
    shot: false,
    bounced: false,
    snapped: false,
    poppedCount: 0,
    droppedCount: 0,
    ceilingDropped: false,
    gameOver: false,
    won: false,
  };

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.trauma = Math.max(0, state.trauma - dt * 2.4);

  // Update pop particles
  for (let i = 0; i < state.particles.length; i++) {
    const pt = state.particles[i];
    if (!pt.active) continue;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 240 * dt;
    pt.life -= dt;
    if (pt.life <= 0) pt.active = false;
  }

  // Update falling detached bubbles
  for (let i = 0; i < state.falling.length; i++) {
    const fb = state.falling[i];
    if (!fb.active) continue;
    fb.x += fb.vx * dt;
    fb.y += fb.vy * dt;
    fb.vy += 680 * dt;
    if (fb.y > BOARD_HEIGHT + BUBBLE_RADIUS * 2) {
      fb.active = false;
    }
  }

  if (state.gameOver || !state.projectile.active) {
    return events;
  }

  // Sub-step projectile movement to prevent tunneling
  const proj = state.projectile;
  const totalDist = Math.hypot(proj.vx * dt, proj.vy * dt);
  const substeps = Math.max(1, Math.ceil(totalDist / 6));
  const subDt = dt / substeps;

  for (let step = 0; step < substeps; step++) {
    if (!proj.active) break;
    proj.x += proj.vx * subDt;
    proj.y += proj.vy * subDt;

    if (proj.x <= WALL_LEFT + BUBBLE_RADIUS) {
      proj.x = WALL_LEFT + BUBBLE_RADIUS;
      proj.vx = Math.abs(proj.vx);
      events.bounced = true;
    } else if (proj.x >= WALL_RIGHT - BUBBLE_RADIUS) {
      proj.x = WALL_RIGHT - BUBBLE_RADIUS;
      proj.vx = -Math.abs(proj.vx);
      events.bounced = true;
    }

    if (proj.y <= TOP_MARGIN + BUBBLE_RADIUS) {
      proj.y = TOP_MARGIN + BUBBLE_RADIUS;
      snapAndResolveProjectile(state, events);
      break;
    }

    // Check bubble-to-bubble impact
    let collided = false;
    for (let r = 0; r < MAX_ROWS && !collided; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        if (state.grid[r][c] === null) continue;
        const center = getCellCenter(r, c, state.topParity);
        if (Math.hypot(proj.x - center.x, proj.y - center.y) <= BUBBLE_RADIUS * 1.88) {
          collided = true;
          break;
        }
      }
    }

    if (collided) {
      snapAndResolveProjectile(state, events);
      break;
    }
  }

  return events;
}
