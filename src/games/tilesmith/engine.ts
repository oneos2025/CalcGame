export type SlideDirection = 'up' | 'down' | 'left' | 'right';

export interface TileCell {
  id: number;
  value: number;
  merged?: boolean;
  spawned?: boolean;
  fromRow?: number;
  fromCol?: number;
  mergedFrom?: { id: number; value: number; fromRow: number; fromCol: number }[];
}

export type TileGrid = (TileCell | null)[][];

export interface TilesmithSnapshot {
  grid: TileGrid;
  score: number;
  moves: number;
}

export interface TilesmithState {
  grid: TileGrid;
  score: number;
  moves: number;
  highestTile: number;
  won: boolean;
  keepPlaying: boolean;
  gameOver: boolean;
  nextTileId: number;
  history: TilesmithSnapshot[];
}

const GRID_SIZE = 4;

export function cloneGrid(grid: TileGrid): TileGrid {
  return grid.map((row) => row.map((cell) => (cell ? { id: cell.id, value: cell.value } : null)));
}

export function createEmptyGrid(): TileGrid {
  return Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => null));
}

export function spawnRandomTile(
  grid: TileGrid,
  nextId: number,
  rng: () => number = Math.random
): { spawned: boolean; nextId: number } {
  const empties: { r: number; c: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c]) empties.push({ r, c });
    }
  }
  if (empties.length === 0) return { spawned: false, nextId };
  const pick = empties[Math.floor(rng() * empties.length)];
  grid[pick.r][pick.c] = {
    id: nextId,
    value: rng() < 0.9 ? 2 : 4,
    spawned: true,
    fromRow: pick.r,
    fromCol: pick.c,
  };
  return { spawned: true, nextId: nextId + 1 };
}

export function createTilesmithState(rng: () => number = Math.random): TilesmithState {
  const grid = createEmptyGrid();
  let nextTileId = 1;
  nextTileId = spawnRandomTile(grid, nextTileId, rng).nextId;
  nextTileId = spawnRandomTile(grid, nextTileId, rng).nextId;
  const highestTile = getMaxTile(grid);

  return {
    grid,
    score: 0,
    moves: 0,
    highestTile,
    won: false,
    keepPlaying: false,
    gameOver: false,
    nextTileId,
    history: [],
  };
}

export function getMaxTile(grid: TileGrid): number {
  let max = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c]?.value ?? 0;
      if (val > max) max = val;
    }
  }
  return max;
}

export function canMoveGrid(grid: TileGrid): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cur = grid[r][c];
      if (!cur) return true;
      if (r + 1 < GRID_SIZE && grid[r + 1][c]?.value === cur.value) return true;
      if (c + 1 < GRID_SIZE && grid[r][c + 1]?.value === cur.value) return true;
    }
  }
  return false;
}

interface IndexedTile {
  id: number;
  value: number;
  origRow: number;
  origCol: number;
}

function slideLineLeft(
  line: ({ cell: TileCell; origRow: number; origCol: number } | null)[],
  nextIdRef: { id: number }
): { result: (TileCell | null)[]; scoreDelta: number; moved: boolean; mergedCount: number } {
  const nonNull: IndexedTile[] = [];
  for (let i = 0; i < line.length; i++) {
    const entry = line[i];
    if (entry) {
      nonNull.push({
        id: entry.cell.id,
        value: entry.cell.value,
        origRow: entry.origRow,
        origCol: entry.origCol,
      });
    }
  }

  const out: (TileCell | null)[] = [];
  let scoreDelta = 0;
  let mergedCount = 0;

  let i = 0;
  while (i < nonNull.length) {
    const a = nonNull[i];
    const b = i + 1 < nonNull.length ? nonNull[i + 1] : null;
    if (b && a.value === b.value) {
      const mergedVal = a.value * 2;
      out.push({
        id: nextIdRef.id++,
        value: mergedVal,
        merged: true,
        mergedFrom: [
          { id: a.id, value: a.value, fromRow: a.origRow, fromCol: a.origCol },
          { id: b.id, value: b.value, fromRow: b.origRow, fromCol: b.origCol },
        ],
      });
      scoreDelta += mergedVal;
      mergedCount += 1;
      i += 2;
    } else {
      out.push({
        id: a.id,
        value: a.value,
        fromRow: a.origRow,
        fromCol: a.origCol,
      });
      i += 1;
    }
  }

  while (out.length < GRID_SIZE) {
    out.push(null);
  }

  let moved = false;
  for (let idx = 0; idx < GRID_SIZE; idx++) {
    const prev = line[idx]?.cell ?? null;
    const next = out[idx];
    if ((prev === null) !== (next === null) || (prev && next && prev.value !== next.value)) {
      moved = true;
      break;
    }
  }

  return { result: out, scoreDelta, moved, mergedCount };
}

export function applyTilesmithMove(
  state: TilesmithState,
  dir: SlideDirection,
  rng: () => number = Math.random
): { state: TilesmithState; moved: boolean; mergedCount: number; scoreDelta: number } {
  if (state.gameOver) return { state, moved: false, mergedCount: 0, scoreDelta: 0 };

  const snapshot: TilesmithSnapshot = {
    grid: cloneGrid(state.grid),
    score: state.score,
    moves: state.moves,
  };

  const working = cloneGrid(state.grid);
  const nextIdRef = { id: state.nextTileId };
  let totalScoreDelta = 0;
  let anyMoved = false;
  let totalMerged = 0;

  for (let i = 0; i < GRID_SIZE; i++) {
    const line: ({ cell: TileCell; origRow: number; origCol: number } | null)[] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      const r = dir === 'left' || dir === 'right' ? i : dir === 'up' ? j : GRID_SIZE - 1 - j;
      const c = dir === 'left' ? j : dir === 'right' ? GRID_SIZE - 1 - j : i;
      const cell = working[r][c];
      line.push(cell ? { cell, origRow: r, origCol: c } : null);
    }

    const { result, scoreDelta, moved, mergedCount } = slideLineLeft(line, nextIdRef);
    if (moved) anyMoved = true;
    totalScoreDelta += scoreDelta;
    totalMerged += mergedCount;

    for (let j = 0; j < GRID_SIZE; j++) {
      const r = dir === 'left' || dir === 'right' ? i : dir === 'up' ? j : GRID_SIZE - 1 - j;
      const c = dir === 'left' ? j : dir === 'right' ? GRID_SIZE - 1 - j : i;
      working[r][c] = result[j];
    }
  }

  if (!anyMoved) {
    return { state, moved: false, mergedCount: 0, scoreDelta: 0 };
  }

  const spawn = spawnRandomTile(working, nextIdRef.id, rng);
  const highestTile = getMaxTile(working);
  const won = state.won || highestTile >= 2048;
  const gameOver = !canMoveGrid(working);
  const nextHistory = [...state.history.slice(-9), snapshot];

  return {
    moved: true,
    mergedCount: totalMerged,
    scoreDelta: totalScoreDelta,
    state: {
      grid: working,
      score: state.score + totalScoreDelta,
      moves: state.moves + 1,
      highestTile,
      won,
      keepPlaying: state.keepPlaying,
      gameOver,
      nextTileId: spawn.nextId,
      history: nextHistory,
    },
  };
}

export function undoTilesmithMove(state: TilesmithState): TilesmithState {
  if (state.history.length === 0) return state;
  const prev = state.history[state.history.length - 1];
  const highestTile = getMaxTile(prev.grid);
  return {
    ...state,
    grid: cloneGrid(prev.grid),
    score: prev.score,
    moves: prev.moves,
    highestTile,
    gameOver: false,
    history: state.history.slice(0, -1),
  };
}
