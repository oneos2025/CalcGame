/**
 * Pure deterministic optical bench & crystal prism puzzle engine for Aether Relay 3D.
 * Additive wavelength mixing: amber (1) + cyan (2) = emerald (3).
 * All 8 handcrafted levels carry canonical solutions verified by unit tests.
 */

export type Dir = 'N' | 'E' | 'S' | 'W';
export type BeamColor = 'amber' | 'cyan' | 'emerald';
export type TargetColor = BeamColor | 'any';
export type OpticAngle = 'slash' | 'backslash'; // '/' or '\'

export type CellKind =
  | 'empty'
  | 'emitter'
  | 'mirror'
  | 'splitter'
  | 'filter'
  | 'portal'
  | 'wall'
  | 'target';

export interface CellDef {
  x: number;
  y: number;
  kind: CellKind;
  rotatable?: boolean;
  dir?: Dir; // for emitter
  color?: BeamColor; // for emitter or filter
  targetColor?: TargetColor; // for target
  angle?: OpticAngle; // for mirror or splitter
  portalId?: string; // paired portal key
}

export interface AetherLevelDef {
  id: number;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  par: number;
  cells: CellDef[];
  solution: Array<{ x: number; y: number; angle: OpticAngle }>;
}

export interface BeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: BeamColor;
}

export interface AetherState {
  levelIndex: number;
  level: AetherLevelDef;
  cells: CellDef[];
  moves: number;
  solved: boolean;
  history: Array<Array<{ x: number; y: number; angle: OpticAngle }>>;
  segments: BeamSegment[];
  targetMasks: Record<string, number>; // key "x,y" -> bitmask received
  litTargetCount: number;
  totalTargetCount: number;
  hintCell: { x: number; y: number } | null;
}

const DIR_DELTA: Record<Dir, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

export function colorToMask(c: BeamColor): number {
  if (c === 'amber') return 1;
  if (c === 'cyan') return 2;
  return 3; // emerald = amber + cyan
}

export function maskToColor(mask: number): BeamColor {
  if ((mask & 3) === 3) return 'emerald';
  if ((mask & 2) === 2) return 'cyan';
  return 'amber';
}

export function reflectDir(dir: Dir, angle: OpticAngle): Dir {
  if (angle === 'slash') {
    // '/' mirror: E->N, N->E, W->S, S->W
    if (dir === 'E') return 'N';
    if (dir === 'N') return 'E';
    if (dir === 'W') return 'S';
    return 'W';
  }
  // '\' mirror: E->S, S->E, W->N, N->W
  if (dir === 'E') return 'S';
  if (dir === 'S') return 'E';
  if (dir === 'W') return 'N';
  return 'W';
}

function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export const AETHER_LEVELS: AetherLevelDef[] = [
  // 1. First Reflection
  {
    id: 1,
    name: 'FIRST BOUNCE',
    subtitle: 'Align the brass mirror to ignite the resonator.',
    width: 5,
    height: 5,
    par: 2,
    cells: [
      { x: 0, y: 2, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 2, kind: 'mirror', angle: 'backslash', rotatable: true }, // needs 'slash' -> N
      { x: 2, y: 0, kind: 'mirror', angle: 'backslash', rotatable: true }, // needs 'slash' -> E
      { x: 4, y: 0, kind: 'target', targetColor: 'amber' },
    ],
    solution: [
      { x: 2, y: 2, angle: 'slash' },
      { x: 2, y: 0, angle: 'slash' },
    ],
  },

  // 2. Dual Relay
  {
    id: 2,
    name: 'CORNER RELAY',
    subtitle: 'Route the cyan beam around the obsidian pillar.',
    width: 5,
    height: 5,
    par: 3,
    cells: [
      { x: 0, y: 1, kind: 'emitter', dir: 'E', color: 'cyan' },
      { x: 2, y: 1, kind: 'wall' },
      { x: 1, y: 1, kind: 'mirror', angle: 'slash', rotatable: true }, // -> backslash -> S
      { x: 1, y: 3, kind: 'mirror', angle: 'slash', rotatable: true }, // -> backslash -> E
      { x: 4, y: 3, kind: 'mirror', angle: 'backslash', rotatable: true }, // -> slash -> N
      { x: 4, y: 1, kind: 'target', targetColor: 'cyan' },
    ],
    solution: [
      { x: 1, y: 1, angle: 'backslash' },
      { x: 1, y: 3, angle: 'backslash' },
      { x: 4, y: 3, angle: 'slash' },
    ],
  },

  // 3. Beam Splitter Intro
  {
    id: 3,
    name: 'TWIN HARMONIC',
    subtitle: 'Split one amber beam to power both crystal towers.',
    width: 5,
    height: 5,
    par: 2,
    cells: [
      { x: 0, y: 2, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 2, kind: 'splitter', angle: 'backslash', rotatable: true }, // -> slash: straight E + reflect N
      { x: 4, y: 2, kind: 'target', targetColor: 'amber' },
      { x: 2, y: 0, kind: 'mirror', angle: 'backslash', rotatable: true }, // -> slash -> E
      { x: 4, y: 0, kind: 'target', targetColor: 'amber' },
    ],
    solution: [
      { x: 2, y: 2, angle: 'slash' },
      { x: 2, y: 0, angle: 'slash' },
    ],
  },

  // 4. Additive Color Synthesis (Amber + Cyan = Emerald)
  {
    id: 4,
    name: 'EMERALD MERGE',
    subtitle: 'Cross amber and cyan inside the emerald crystal.',
    width: 6,
    height: 5,
    par: 3,
    cells: [
      { x: 0, y: 4, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 4, kind: 'mirror', angle: 'backslash', rotatable: true },
      { x: 2, y: 2, kind: 'mirror', angle: 'backslash', rotatable: true },
      { x: 4, y: 0, kind: 'emitter', dir: 'S', color: 'cyan' },
      { x: 4, y: 2, kind: 'target', targetColor: 'emerald' },
      { x: 4, y: 4, kind: 'target', targetColor: 'cyan' },
      { x: 5, y: 2, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 5, y: 4, kind: 'target', targetColor: 'amber' },
      { x: 3, y: 4, kind: 'wall' },
      { x: 1, y: 1, kind: 'wall' },
    ],
    solution: [
      { x: 2, y: 4, angle: 'slash' },
      { x: 2, y: 2, angle: 'slash' },
      { x: 5, y: 2, angle: 'backslash' },
    ],
  },

  // 5. Color Filter Bench
  {
    id: 5,
    name: 'CHROMATIC LENS',
    subtitle: 'Shift amber into cyan through the sapphire filter.',
    width: 6,
    height: 5,
    par: 3,
    cells: [
      { x: 0, y: 3, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 3, kind: 'mirror', angle: 'backslash', rotatable: true },
      { x: 2, y: 2, kind: 'filter', color: 'cyan' },
      { x: 2, y: 0, kind: 'mirror', angle: 'backslash', rotatable: true },
      { x: 5, y: 0, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 5, y: 3, kind: 'target', targetColor: 'cyan' },
      { x: 3, y: 1, kind: 'wall' },
      { x: 4, y: 2, kind: 'wall' },
    ],
    solution: [
      { x: 2, y: 3, angle: 'slash' },
      { x: 2, y: 0, angle: 'slash' },
      { x: 5, y: 0, angle: 'backslash' },
    ],
  },

  // 6. Quantum Portal Jump
  {
    id: 6,
    name: 'PHASE CONDUIT',
    subtitle: 'Bend light through paired quantum rings across the barrier.',
    width: 6,
    height: 5,
    par: 3,
    cells: [
      { x: 0, y: 1, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 1, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 2, y: 3, kind: 'portal', portalId: 'A' },
      { x: 3, y: 0, kind: 'wall' },
      { x: 3, y: 1, kind: 'wall' },
      { x: 3, y: 2, kind: 'wall' },
      { x: 3, y: 3, kind: 'wall' },
      { x: 3, y: 4, kind: 'wall' },
      { x: 4, y: 0, kind: 'portal', portalId: 'A' },
      { x: 4, y: 2, kind: 'splitter', angle: 'slash', rotatable: true },
      { x: 5, y: 2, kind: 'target', targetColor: 'amber' },
      { x: 4, y: 4, kind: 'target', targetColor: 'amber' },
    ],
    solution: [
      { x: 2, y: 1, angle: 'backslash' },
      { x: 4, y: 2, angle: 'backslash' },
    ],
  },

  // 7. Split & Synthesize
  {
    id: 7,
    name: 'DUAL SPECTRUM',
    subtitle: 'Divide the amber source to energize three harmonic receivers.',
    width: 6,
    height: 6,
    par: 3,
    cells: [
      { x: 0, y: 1, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 1, kind: 'splitter', angle: 'slash', rotatable: true },
      { x: 5, y: 1, kind: 'target', targetColor: 'amber' },
      { x: 2, y: 3, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 4, y: 3, kind: 'target', targetColor: 'emerald' },
      { x: 4, y: 0, kind: 'emitter', dir: 'S', color: 'cyan' },
      { x: 4, y: 5, kind: 'target', targetColor: 'cyan' },
      { x: 5, y: 3, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 5, y: 5, kind: 'target', targetColor: 'amber' },
      { x: 1, y: 3, kind: 'wall' },
      { x: 3, y: 2, kind: 'wall' },
    ],
    solution: [
      { x: 2, y: 1, angle: 'backslash' },
      { x: 2, y: 3, angle: 'backslash' },
      { x: 5, y: 3, angle: 'backslash' },
    ],
  },

  // 8. Grand Optical Chamber
  {
    id: 8,
    name: 'SOLAR PRISM',
    subtitle: 'Synthesize portals, splitters, and filters to ignite every spire.',
    width: 7,
    height: 6,
    par: 4,
    cells: [
      { x: 0, y: 2, kind: 'emitter', dir: 'E', color: 'amber' },
      { x: 2, y: 2, kind: 'splitter', angle: 'slash', rotatable: true },
      { x: 5, y: 2, kind: 'portal', portalId: 'A' },
      { x: 2, y: 0, kind: 'portal', portalId: 'A' },
      { x: 4, y: 0, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 4, y: 2, kind: 'target', targetColor: 'amber' },
      { x: 4, y: 4, kind: 'target', targetColor: 'emerald' },
      { x: 6, y: 0, kind: 'emitter', dir: 'S', color: 'cyan' },
      { x: 6, y: 4, kind: 'mirror', angle: 'backslash', rotatable: true },
      { x: 2, y: 5, kind: 'mirror', angle: 'slash', rotatable: true },
      { x: 5, y: 5, kind: 'filter', color: 'cyan' },
      { x: 6, y: 5, kind: 'target', targetColor: 'cyan' },
      { x: 1, y: 4, kind: 'wall' },
      { x: 3, y: 1, kind: 'wall' },
      { x: 3, y: 3, kind: 'wall' },
      { x: 5, y: 1, kind: 'wall' },
    ],
    solution: [
      { x: 2, y: 2, angle: 'backslash' },
      { x: 4, y: 0, angle: 'backslash' },
      { x: 6, y: 4, angle: 'slash' },
      { x: 2, y: 5, angle: 'backslash' },
    ],
  },
];

function snapshotAngles(cells: CellDef[]): Array<{ x: number; y: number; angle: OpticAngle }> {
  return cells
    .filter((c) => c.rotatable && (c.kind === 'mirror' || c.kind === 'splitter') && c.angle)
    .map((c) => ({ x: c.x, y: c.y, angle: c.angle! }));
}

export function traceBeams(state: AetherState): void {
  const { width, height } = state.level;
  const map = new Map<string, CellDef>();
  const portals = new Map<string, CellDef[]>();
  for (const c of state.cells) {
    map.set(cellKey(c.x, c.y), c);
    if (c.kind === 'portal' && c.portalId) {
      const list = portals.get(c.portalId) ?? [];
      list.push(c);
      portals.set(c.portalId, list);
    }
  }

  const segments: BeamSegment[] = [];
  const targetMasks: Record<string, number> = {};
  const visited = new Set<string>();
  const queue: Array<{ x: number; y: number; dir: Dir; color: BeamColor; depth: number }> = [];

  for (const c of state.cells) {
    if (c.kind === 'emitter' && c.dir && c.color) {
      queue.push({ x: c.x, y: c.y, dir: c.dir, color: c.color, depth: 0 });
    }
  }

  const MAX_SEGMENTS = 160;
  let guard = 0;

  while (queue.length > 0 && segments.length < MAX_SEGMENTS && guard++ < 400) {
    const ray = queue.shift()!;
    const visitKey = `${ray.x},${ray.y},${ray.dir},${ray.color}`;
    if (visited.has(visitKey)) continue;
    visited.add(visitKey);

    const { dx, dy } = DIR_DELTA[ray.dir];
    let cx = ray.x;
    let cy = ray.y;
    let color = ray.color;

    while (guard++ < 1200) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
        // Beam exits slightly past grid edge for clean visual termination
        segments.push({ x1: cx, y1: cy, x2: cx + dx * 0.65, y2: cy + dy * 0.65, color });
        break;
      }

      segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, color });
      cx = nx;
      cy = ny;

      const cell = map.get(cellKey(cx, cy));
      if (!cell || cell.kind === 'empty') continue;

      if (cell.kind === 'wall' || cell.kind === 'emitter') {
        break;
      }

      if (cell.kind === 'target') {
        const key = cellKey(cx, cy);
        targetMasks[key] = (targetMasks[key] ?? 0) | colorToMask(color);
        continue; // crystal resonator is translucent so beams can merge & pass through
      }

      if (cell.kind === 'filter' && cell.color) {
        color = cell.color;
        continue;
      }

      if (cell.kind === 'mirror' && cell.angle) {
        const nextDir = reflectDir(ray.dir, cell.angle);
        queue.push({ x: cx, y: cy, dir: nextDir, color, depth: ray.depth + 1 });
        break;
      }

      if (cell.kind === 'splitter' && cell.angle) {
        const reflDir = reflectDir(ray.dir, cell.angle);
        queue.push({ x: cx, y: cy, dir: reflDir, color, depth: ray.depth + 1 });
        queue.push({ x: cx, y: cy, dir: ray.dir, color, depth: ray.depth + 1 });
        break;
      }

      if (cell.kind === 'portal' && cell.portalId) {
        const pair = portals.get(cell.portalId);
        const dest = pair?.find((p) => p.x !== cx || p.y !== cy);
        if (dest) {
          queue.push({ x: dest.x, y: dest.y, dir: ray.dir, color, depth: ray.depth + 1 });
        }
        break;
      }
    }
  }

  // Merge target masks visually so emerald displays when amber + cyan cross
  let litCount = 0;
  let totalCount = 0;
  for (const c of state.cells) {
    if (c.kind !== 'target') continue;
    totalCount++;
    const mask = targetMasks[cellKey(c.x, c.y)] ?? 0;
    const req = c.targetColor ?? 'any';
    const ok =
      req === 'any'
        ? mask > 0
        : req === 'emerald'
          ? (mask & 3) === 3
          : (mask & 3) === colorToMask(req);
    if (ok) litCount++;
  }

  state.segments = segments;
  state.targetMasks = targetMasks;
  state.litTargetCount = litCount;
  state.totalTargetCount = totalCount;
  state.solved = totalCount > 0 && litCount === totalCount;
}

export function createAetherState(levelIndex = 0): AetherState {
  const safeIdx = Math.max(0, Math.min(AETHER_LEVELS.length - 1, levelIndex));
  const level = AETHER_LEVELS[safeIdx];
  const state: AetherState = {
    levelIndex: safeIdx,
    level,
    cells: level.cells.map((c) => ({ ...c })),
    moves: 0,
    solved: false,
    history: [],
    segments: [],
    targetMasks: {},
    litTargetCount: 0,
    totalTargetCount: 0,
    hintCell: null,
  };
  traceBeams(state);
  return state;
}

export function rotateOptic(state: AetherState, x: number, y: number): boolean {
  const cell = state.cells.find((c) => c.x === x && c.y === y);
  if (!cell || !cell.rotatable || (cell.kind !== 'mirror' && cell.kind !== 'splitter')) {
    return false;
  }
  state.history.push(snapshotAngles(state.cells));
  cell.angle = cell.angle === 'slash' ? 'backslash' : 'slash';
  state.moves++;
  state.hintCell = null;
  traceBeams(state);
  return true;
}

export function undoAetherMove(state: AetherState): boolean {
  const prev = state.history.pop();
  if (!prev) return false;
  for (const snap of prev) {
    const cell = state.cells.find((c) => c.x === snap.x && c.y === snap.y);
    if (cell) cell.angle = snap.angle;
  }
  state.moves = Math.max(0, state.moves - 1);
  state.hintCell = null;
  traceBeams(state);
  return true;
}

export function findAetherHint(state: AetherState): { x: number; y: number } | null {
  for (const sol of state.level.solution) {
    const cell = state.cells.find((c) => c.x === sol.x && c.y === sol.y);
    if (cell && cell.angle !== sol.angle) {
      state.hintCell = { x: sol.x, y: sol.y };
      return state.hintCell;
    }
  }
  state.hintCell = null;
  return null;
}

export function getParStars(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}
