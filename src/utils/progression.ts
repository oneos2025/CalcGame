import { ArcadeRecords, GameId } from './scores';

export type ArcadeThemeId =
  | 'classic-amber'
  | 'cyber-cyan'
  | 'emerald-grid'
  | 'crimson-apex'
  | 'royal-violet';

export interface ArcadeThemeMeta {
  id: ArcadeThemeId;
  name: string;
  unlockXp: number;
  accentHex: string;
  hoverHex: string;
  contrastHex: string;
  lightTextHex: string;
  previewDescription: string;
}

export const ARCADE_THEMES: ArcadeThemeMeta[] = [
  {
    id: 'classic-amber',
    name: 'Amber Foundry',
    unlockXp: 0,
    accentHex: '#F59E0B',
    hoverHex: '#FBBF24',
    contrastHex: '#0A0D13',
    lightTextHex: '#B45309',
    previewDescription: 'Warm brass arcade instrumentation',
  },
  {
    id: 'cyber-cyan',
    name: 'Electric Cyan',
    unlockXp: 150,
    accentHex: '#06B6D4',
    hoverHex: '#22D3EE',
    contrastHex: '#04121A',
    lightTextHex: '#0E7490',
    previewDescription: 'Crisp orbital telemetry highlights',
  },
  {
    id: 'emerald-grid',
    name: 'Emerald Circuit',
    unlockXp: 350,
    accentHex: '#10B981',
    hoverHex: '#34D399',
    contrastHex: '#041711',
    lightTextHex: '#047857',
    previewDescription: 'Tactical command center accents',
  },
  {
    id: 'crimson-apex',
    name: 'Crimson Apex',
    unlockXp: 650,
    accentHex: '#F43F5E',
    hoverHex: '#FB7185',
    contrastHex: '#FFFFFF',
    lightTextHex: '#BE123C',
    previewDescription: 'High-contrast podium racing trim',
  },
  {
    id: 'royal-violet',
    name: 'Cobalt Indigo',
    unlockXp: 1000,
    accentHex: '#6366F1',
    hoverHex: '#818CF8',
    contrastHex: '#FFFFFF',
    lightTextHex: '#4338CA',
    previewDescription: 'Grandmaster cabinet lacquer finish',
  },
];

export interface DailyChallengeTemplate {
  id: string;
  slot: 0 | 1 | 2;
  gameId: GameId;
  gameTitle: string;
  title: string;
  description: string;
  targetScore?: number;
  requireWin?: boolean;
  xpReward: number;
}

export interface DailyChallengeStatus extends DailyChallengeTemplate {
  completed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
}

export interface ProgressionState {
  xp: number;
  selectedThemeId: ArcadeThemeId;
  unlockedAchievementIds: string[];
  dailyDateKey: string;
  completedDailyIds: string[];
}

export interface ProgressionUpdateResult {
  nextState: ProgressionState;
  xpGained: number;
  newlyUnlockedAchievements: AchievementDef[];
  newlyCompletedChallenges: DailyChallengeTemplate[];
  newlyUnlockedThemes: ArcadeThemeMeta[];
}

export const PROGRESSION_STORAGE_KEY = 'pavilion_arcade_progression_v1';
const PROGRESSION_EVENT = 'pavilion-progression-change';

const DAILY_SLOT_0: DailyChallengeTemplate[] = [
  {
    id: 'd0-iron-orbit',
    slot: 0,
    gameId: 'iron-orbit',
    gameTitle: 'Iron Orbit',
    title: 'Orbital Ace',
    description: 'Score 900+ points in Iron Orbit.',
    targetScore: 900,
    xpReward: 120,
  },
  {
    id: 'd0-sky-ace',
    slot: 0,
    gameId: 'sky-ace',
    gameTitle: 'Sky Ace 3D',
    title: 'Interceptor Wing',
    description: 'Score 1,000+ points in Sky Ace 3D.',
    targetScore: 1000,
    xpReward: 120,
  },
  {
    id: 'd0-mech-arena',
    slot: 0,
    gameId: 'mech-arena',
    gameTitle: 'Mech Arena 3D',
    title: 'Reactor Striker',
    description: 'Score 800+ points in Mech Arena 3D.',
    targetScore: 800,
    xpReward: 120,
  },
  {
    id: 'd0-cinder-leap',
    slot: 0,
    gameId: 'cinder-leap',
    gameTitle: 'Cinder Leap',
    title: 'Rooftop Sprinter',
    description: 'Reach 500+ points in Cinder Leap.',
    targetScore: 500,
    xpReward: 120,
  },
];

const DAILY_SLOT_1: DailyChallengeTemplate[] = [
  {
    id: 'd1-apex-circuit',
    slot: 1,
    gameId: 'apex-circuit',
    gameTitle: 'Apex Circuit',
    title: 'Track Contender',
    description: 'Finish an Apex Circuit race.',
    requireWin: true,
    xpReward: 130,
  },
  {
    id: 'd1-dune-rally',
    slot: 1,
    gameId: 'dune-rally',
    gameTitle: 'Dune Rally 3D',
    title: 'Canyon Dash',
    description: 'Complete a Dune Rally 3D run.',
    requireWin: true,
    xpReward: 130,
  },
  {
    id: 'd1-alpine-slalom',
    slot: 1,
    gameId: 'alpine-slalom',
    gameTitle: 'Glacier Downhill 3D',
    title: 'Slalom Run',
    description: 'Finish a Glacier Downhill 3D descent.',
    requireWin: true,
    xpReward: 130,
  },
  {
    id: 'd1-harbor-patrol',
    slot: 1,
    gameId: 'harbor-patrol',
    gameTitle: 'Crimson Wake 3D',
    title: 'Open Water Sprint',
    description: 'Complete a Crimson Wake 3D circuit.',
    requireWin: true,
    xpReward: 130,
  },
];

const DAILY_SLOT_2: DailyChallengeTemplate[] = [
  {
    id: 'd2-voxel-tower',
    slot: 2,
    gameId: 'voxel-tower',
    gameTitle: 'Citadel Siege 3D',
    title: 'Hold the Keep',
    description: 'Score 900+ or win in Citadel Siege 3D.',
    targetScore: 900,
    xpReward: 140,
  },
  {
    id: 'd2-grand-chess',
    slot: 2,
    gameId: 'grand-chess',
    gameTitle: 'Grand Chess',
    title: 'Checkmate Line',
    description: 'Win a match in Grand Chess.',
    requireWin: true,
    xpReward: 140,
  },
  {
    id: 'd2-four-line',
    slot: 2,
    gameId: 'four-line',
    gameTitle: 'Four-Line',
    title: 'Diagonal Trap',
    description: 'Win a Four-Line duel.',
    requireWin: true,
    xpReward: 140,
  },
  {
    id: 'd2-tilesmith',
    slot: 2,
    gameId: 'tilesmith',
    gameTitle: '2048',
    title: 'Grid Architect',
    description: 'Score 600+ in 2048.',
    targetScore: 600,
    xpReward: 140,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-run', title: 'Warming Up', description: 'Complete your first arcade session.', xpReward: 50 },
  { id: 'first-win', title: 'Trophy Shelf', description: 'Claim your first game victory.', xpReward: 80 },
  { id: 'hat-trick', title: 'Winning Streak', description: 'Earn 3 total victories across the arcade.', xpReward: 110 },
  { id: 'explorer-5', title: 'Arcade Tourist', description: 'Log sessions in 5 different games.', xpReward: 100 },
  { id: 'explorer-12', title: 'All-Terrain Pilot', description: 'Log sessions in 12 different games.', xpReward: 160 },
  { id: 'orbit-ace', title: 'Orbital Ace', description: 'Score 1,500+ points or win in Iron Orbit.', xpReward: 130 },
  { id: 'apex-podium', title: 'Apex Contender', description: 'Complete a victorious race in Apex Circuit.', xpReward: 130 },
  { id: 'citadel-warden', title: 'Citadel Warden', description: 'Score 1,200+ or defend the keep in Citadel Siege 3D.', xpReward: 130 },
  { id: 'chess-tactician', title: 'Grand Tactician', description: 'Win a match in Grand Chess.', xpReward: 140 },
  { id: 'daily-finisher', title: 'Daily Challenger', description: 'Complete any Daily Challenge.', xpReward: 90 },
  { id: 'daily-sweep', title: 'Daily Clean Sweep', description: 'Complete all 3 Daily Challenges in one day.', xpReward: 180 },
  { id: 'veteran-15', title: 'Arcade Veteran', description: 'Complete 15 total arcade sessions.', xpReward: 150 },
];

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getDailyChallengesForDate(dateKey: string = getTodayDateKey()): DailyChallengeTemplate[] {
  const seed = hashDateKey(dateKey);
  return [
    DAILY_SLOT_0[seed % DAILY_SLOT_0.length],
    DAILY_SLOT_1[Math.floor(seed / 7) % DAILY_SLOT_1.length],
    DAILY_SLOT_2[Math.floor(seed / 31) % DAILY_SLOT_2.length],
  ];
}

export function createInitialProgression(dateKey: string = getTodayDateKey()): ProgressionState {
  return {
    xp: 0,
    selectedThemeId: 'classic-amber',
    unlockedAchievementIds: [],
    dailyDateKey: dateKey,
    completedDailyIds: [],
  };
}

export function normalizeProgressionForDate(
  state: ProgressionState,
  dateKey: string = getTodayDateKey()
): ProgressionState {
  if (state.dailyDateKey === dateKey) return state;
  return {
    ...state,
    dailyDateKey: dateKey,
    completedDailyIds: [],
  };
}

export function loadProgression(dateKey: string = getTodayDateKey()): ProgressionState {
  const fallback = createInitialProgression(dateKey);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProgressionState>;
    const validTheme = ARCADE_THEMES.some((t) => t.id === parsed.selectedThemeId)
      ? (parsed.selectedThemeId as ArcadeThemeId)
      : 'classic-amber';
    const loaded: ProgressionState = {
      xp: Math.max(0, Math.round(Number(parsed.xp) || 0)),
      selectedThemeId: validTheme,
      unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds)
        ? parsed.unlockedAchievementIds.filter((id): id is string => typeof id === 'string')
        : [],
      dailyDateKey: typeof parsed.dailyDateKey === 'string' ? parsed.dailyDateKey : dateKey,
      completedDailyIds: Array.isArray(parsed.completedDailyIds)
        ? parsed.completedDailyIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
    return normalizeProgressionForDate(loaded, dateKey);
  } catch {
    return fallback;
  }
}

export function saveProgression(state: ProgressionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<ProgressionState>(PROGRESSION_EVENT, { detail: state }));
}

export function isThemeUnlocked(themeId: ArcadeThemeId, xp: number): boolean {
  const found = ARCADE_THEMES.find((t) => t.id === themeId);
  if (!found) return false;
  return xp >= found.unlockXp;
}

export function getUnlockedThemes(xp: number): ArcadeThemeMeta[] {
  return ARCADE_THEMES.filter((t) => xp >= t.unlockXp);
}

export function getArcadeThemeById(themeId: ArcadeThemeId): ArcadeThemeMeta {
  return ARCADE_THEMES.find((t) => t.id === themeId) ?? ARCADE_THEMES[0];
}

export function getRankForXp(xp: number): { level: number; title: string; nextLevelXp: number | null } {
  if (xp >= 1200) return { level: 6, title: 'Arcade Legend', nextLevelXp: null };
  if (xp >= 800) return { level: 5, title: 'Grandmaster', nextLevelXp: 1200 };
  if (xp >= 500) return { level: 4, title: 'Veteran Ace', nextLevelXp: 800 };
  if (xp >= 280) return { level: 3, title: 'Challenger', nextLevelXp: 500 };
  if (xp >= 120) return { level: 2, title: 'Contender', nextLevelXp: 280 };
  return { level: 1, title: 'Rookie', nextLevelXp: 120 };
}

export function applyArcadeAccentTheme(themeId: ArcadeThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = getArcadeThemeById(themeId);
  const root = document.documentElement;
  root.style.setProperty('--arcade-accent', theme.accentHex);
  root.style.setProperty('--arcade-accent-hover', theme.hoverHex);
  root.style.setProperty('--arcade-accent-contrast', theme.contrastHex);
  root.style.setProperty('--arcade-accent-text-light', theme.lightTextHex);
}

export function evaluateProgressionRun(
  prevRaw: ProgressionState,
  records: ArcadeRecords,
  run: { gameId: GameId; score: number; won: boolean },
  dateKey: string = getTodayDateKey()
): ProgressionUpdateResult {
  const prev = normalizeProgressionForDate(prevRaw, dateKey);
  const prevThemes = new Set(getUnlockedThemes(prev.xp).map((t) => t.id));
  const unlockedSet = new Set(prev.unlockedAchievementIds);
  const dailyDoneSet = new Set(prev.completedDailyIds);

  let xpGained = run.won ? 85 : 40;
  const newlyCompletedChallenges: DailyChallengeTemplate[] = [];
  const newlyUnlockedAchievements: AchievementDef[] = [];

  const todaysChallenges = getDailyChallengesForDate(dateKey);
  for (const ch of todaysChallenges) {
    if (dailyDoneSet.has(ch.id)) continue;
    if (ch.gameId !== run.gameId) continue;
    const scoreHit = ch.targetScore !== undefined && run.score >= ch.targetScore;
    const winHit = ch.requireWin === true && run.won;
    if (scoreHit || winHit || (ch.targetScore !== undefined && run.won && run.score > 0)) {
      dailyDoneSet.add(ch.id);
      newlyCompletedChallenges.push(ch);
      xpGained += ch.xpReward;
    }
  }

  let totalPlays = 0;
  let totalWins = 0;
  let distinctGamesPlayed = 0;
  for (const r of Object.values(records)) {
    totalPlays += r.plays;
    totalWins += r.wins;
    if (r.plays > 0) distinctGamesPlayed++;
  }

  const checkAchievement = (id: string, condition: boolean) => {
    if (!condition || unlockedSet.has(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    unlockedSet.add(id);
    newlyUnlockedAchievements.push(def);
    xpGained += def.xpReward;
  };

  checkAchievement('first-run', totalPlays >= 1);
  checkAchievement('first-win', totalWins >= 1);
  checkAchievement('hat-trick', totalWins >= 3);
  checkAchievement('explorer-5', distinctGamesPlayed >= 5);
  checkAchievement('explorer-12', distinctGamesPlayed >= 12);
  checkAchievement(
    'orbit-ace',
    (run.gameId === 'iron-orbit' && (run.score >= 1500 || run.won)) ||
      records['iron-orbit'].bestScore >= 1500 ||
      records['iron-orbit'].wins >= 1
  );
  checkAchievement(
    'apex-podium',
    (run.gameId === 'apex-circuit' && run.won) || records['apex-circuit'].wins >= 1
  );
  checkAchievement(
    'citadel-warden',
    (run.gameId === 'voxel-tower' && (run.score >= 1200 || run.won)) ||
      records['voxel-tower'].bestScore >= 1200 ||
      records['voxel-tower'].wins >= 1
  );
  checkAchievement(
    'chess-tactician',
    (run.gameId === 'grand-chess' && run.won) || records['grand-chess'].wins >= 1
  );
  checkAchievement('daily-finisher', dailyDoneSet.size >= 1);
  checkAchievement('daily-sweep', dailyDoneSet.size >= 3);
  checkAchievement('veteran-15', totalPlays >= 15);

  const nextXp = prev.xp + xpGained;
  const nextState: ProgressionState = {
    xp: nextXp,
    selectedThemeId: isThemeUnlocked(prev.selectedThemeId, nextXp) ? prev.selectedThemeId : 'classic-amber',
    unlockedAchievementIds: Array.from(unlockedSet),
    dailyDateKey: dateKey,
    completedDailyIds: Array.from(dailyDoneSet),
  };

  const newlyUnlockedThemes = getUnlockedThemes(nextXp).filter((t) => !prevThemes.has(t.id));

  return {
    nextState,
    xpGained,
    newlyUnlockedAchievements,
    newlyCompletedChallenges,
    newlyUnlockedThemes,
  };
}

export function subscribeProgression(cb: (state: ProgressionState) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<ProgressionState>).detail;
    if (detail) cb(detail);
  };
  window.addEventListener(PROGRESSION_EVENT, handler);
  return () => window.removeEventListener(PROGRESSION_EVENT, handler);
}
