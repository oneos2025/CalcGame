export type GameId =
  | 'iron-orbit'
  | 'cinder-leap'
  | 'tilesmith'
  | 'four-line'
  | 'apex-circuit'
  | 'prism-pop'
  | 'serpent'
  | 'word-vault'
  | 'pulse-dash'
  | 'grand-chess'
  | 'sky-ace'
  | 'dune-rally'
  | 'tunnel-rush-3d'
  | 'tank-bastion'
  | 'voxel-tower'
  | 'golf-links'
  | 'billiards-club'
  | 'bowling-alley'
  | 'alpine-slalom'
  | 'harbor-patrol'
  | 'mech-arena'
  | 'cube-cascade'
  | 'marble-labyrinth'
  | 'star-trench';

export const TIME_TRIAL_GAMES: ReadonlySet<GameId> = new Set<GameId>([
  'apex-circuit',
  'dune-rally',
  'alpine-slalom',
  'harbor-patrol',
]);

export interface GameRecord {
  bestScore: number;
  bestTimeMs?: number | null;
  plays: number;
  wins: number;
  lastPlayedAt: string | null;
}

export type ArcadeRecords = Record<GameId, GameRecord>;

const STORAGE_KEY = 'pavilion_arcade_records_v1';

export function createEmptyRecords(): ArcadeRecords {
  return {
    'iron-orbit': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'cinder-leap': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'tilesmith': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'four-line': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'apex-circuit': { bestScore: 0, bestTimeMs: null, plays: 0, wins: 0, lastPlayedAt: null },
    'prism-pop': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'serpent': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'word-vault': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'pulse-dash': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'grand-chess': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'sky-ace': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'dune-rally': { bestScore: 0, bestTimeMs: null, plays: 0, wins: 0, lastPlayedAt: null },
    'tunnel-rush-3d': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'tank-bastion': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'voxel-tower': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'golf-links': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'billiards-club': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'bowling-alley': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'alpine-slalom': { bestScore: 0, bestTimeMs: null, plays: 0, wins: 0, lastPlayedAt: null },
    'harbor-patrol': { bestScore: 0, bestTimeMs: null, plays: 0, wins: 0, lastPlayedAt: null },
    'mech-arena': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'cube-cascade': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'marble-labyrinth': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
    'star-trench': { bestScore: 0, plays: 0, wins: 0, lastPlayedAt: null },
  };
}

export function loadArcadeRecords(): ArcadeRecords {
  const base = createEmptyRecords();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<ArcadeRecords>;
    (Object.keys(base) as GameId[]).forEach((id) => {
      if (parsed[id] && typeof parsed[id] === 'object') {
        const rawBestTime = parsed[id]?.bestTimeMs;
        base[id] = {
          bestScore: Number(parsed[id]?.bestScore) || 0,
          bestTimeMs:
            typeof rawBestTime === 'number' && Number.isFinite(rawBestTime) && rawBestTime > 0
              ? rawBestTime
              : null,
          plays: Number(parsed[id]?.plays) || 0,
          wins: Number(parsed[id]?.wins) || 0,
          lastPlayedAt: parsed[id]?.lastPlayedAt ?? null,
        };
      }
    });
  } catch {
    // Ignore invalid storage
  }
  return base;
}

export function recordGameOutcome(
  gameId: GameId,
  score: number,
  won: boolean = false,
  timeMs?: number
): { records: ArcadeRecords; isNewBest: boolean } {
  const records = loadArcadeRecords();
  const prev = records[gameId];
  const roundedScore = Math.max(0, Math.round(score));
  const validTimeMs =
    typeof timeMs === 'number' && Number.isFinite(timeMs) && timeMs > 0
      ? Math.round(timeMs)
      : null;

  let nextBestTime = prev.bestTimeMs ?? null;
  let isNewBestTime = false;
  if (validTimeMs !== null && (nextBestTime === null || validTimeMs < nextBestTime)) {
    nextBestTime = validTimeMs;
    isNewBestTime = true;
  }

  const isNewBest = validTimeMs !== null ? isNewBestTime : roundedScore > prev.bestScore;

  records[gameId] = {
    bestScore: Math.max(prev.bestScore, roundedScore),
    bestTimeMs: nextBestTime,
    plays: prev.plays + 1,
    wins: prev.wins + (won ? 1 : 0),
    lastPlayedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage error
    }
  }
  return { records, isNewBest };
}

export function saveArcadeRecords(records: ArcadeRecords): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage error
    }
  }
}

export function clearArcadeRecords(): ArcadeRecords {
  const fresh = createEmptyRecords();
  saveArcadeRecords(fresh);
  return fresh;
}
