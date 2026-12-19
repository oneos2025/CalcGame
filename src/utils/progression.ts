import { ModuleId, ModuleRecords } from './metrics';

export type StudioThemeId =
  | 'classic-amber'
  | 'cyber-cyan'
  | 'emerald-grid'
  | 'crimson-apex'
  | 'royal-violet'
  | 'obsidian-gold'
  | 'alpine-brass'
  | 'copper-parlor';

export interface CabinetFinish {
  label: string;
  woodBaseHex: string;
  woodStreakHex: string;
  metalHex: number;
  glowHex: number;
  trimTintHex: number;
}

export interface StudioThemeMeta {
  id: StudioThemeId;
  name: string;
  unlockPoints: number;
  accentHex: string;
  hoverHex: string;
  contrastHex: string;
  lightTextHex: string;
  previewDescription: string;
  cabinetFinish: CabinetFinish;
}

export const STUDIO_THEMES: StudioThemeMeta[] = [
  {
    id: 'classic-amber',
    name: 'Amber Foundry',
    unlockPoints: 0,
    accentHex: '#F59E0B',
    hoverHex: '#FBBF24',
    contrastHex: '#0A0D13',
    lightTextHex: '#B45309',
    previewDescription: 'Warm brass instrumentation finish',
    cabinetFinish: {
      label: 'Walnut & Brass',
      woodBaseHex: '#683b1f',
      woodStreakHex: '#361c0d',
      metalHex: 0xe6bc6c,
      glowHex: 0xf59e0b,
      trimTintHex: 0xd8b498,
    },
  },
  {
    id: 'cyber-cyan',
    name: 'Electric Cyan',
    unlockPoints: 150,
    accentHex: '#06B6D4',
    hoverHex: '#22D3EE',
    contrastHex: '#04121A',
    lightTextHex: '#0E7490',
    previewDescription: 'Crisp orbital readout highlights',
    cabinetFinish: {
      label: 'Obsidian Ash & Titanium',
      woodBaseHex: '#28313e',
      woodStreakHex: '#151b24',
      metalHex: 0x94a3b8,
      glowHex: 0x22d3ee,
      trimTintHex: 0x9fb0c7,
    },
  },
  {
    id: 'emerald-grid',
    name: 'Emerald Circuit',
    unlockPoints: 350,
    accentHex: '#10B981',
    hoverHex: '#34D399',
    contrastHex: '#041711',
    lightTextHex: '#047857',
    previewDescription: 'Tactical console accent trim',
    cabinetFinish: {
      label: 'Smoked Cedar & Bronze',
      woodBaseHex: '#243a31',
      woodStreakHex: '#121f1a',
      metalHex: 0xc29a5b,
      glowHex: 0x34d399,
      trimTintHex: 0x8fb5a4,
    },
  },
  {
    id: 'crimson-apex',
    name: 'Crimson Apex',
    unlockPoints: 650,
    accentHex: '#F43F5E',
    hoverHex: '#FB7185',
    contrastHex: '#FFFFFF',
    lightTextHex: '#BE123C',
    previewDescription: 'High-contrast precision trim',
    cabinetFinish: {
      label: 'Rosewood & Copper',
      woodBaseHex: '#5b2226',
      woodStreakHex: '#2d0f12',
      metalHex: 0xd98a6c,
      glowHex: 0xfb7185,
      trimTintHex: 0xd6a0a4,
    },
  },
  {
    id: 'royal-violet',
    name: 'Cobalt Indigo',
    unlockPoints: 1000,
    accentHex: '#6366F1',
    hoverHex: '#818CF8',
    contrastHex: '#FFFFFF',
    lightTextHex: '#4338CA',
    previewDescription: 'Anodized studio lacquer finish',
    cabinetFinish: {
      label: 'Ebonized Oak & Platinum',
      woodBaseHex: '#25263e',
      woodStreakHex: '#131424',
      metalHex: 0xcbd5e1,
      glowHex: 0x818cf8,
      trimTintHex: 0xaab0d6,
    },
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gilded',
    unlockPoints: 1400,
    accentHex: '#EAB308',
    hoverHex: '#FACC15',
    contrastHex: '#0A0D13',
    lightTextHex: '#A16207',
    previewDescription: 'Deep ebony cabinet with gold leaf trim',
    cabinetFinish: {
      label: 'Ebony & 24k Gold',
      woodBaseHex: '#1e1c1a',
      woodStreakHex: '#0d0c0b',
      metalHex: 0xf5cb5c,
      glowHex: 0xfacc15,
      trimTintHex: 0xc8c0b4,
    },
  },
  {
    id: 'alpine-brass',
    name: 'Glacier Brass',
    unlockPoints: 1850,
    accentHex: '#38BDF8',
    hoverHex: '#7DD3FC',
    contrastHex: '#04121A',
    lightTextHex: '#0369A1',
    previewDescription: 'Nordic pale ash with champagne brass',
    cabinetFinish: {
      label: 'Nordic Ash & Champagne',
      woodBaseHex: '#7c6d5c',
      woodStreakHex: '#4b4135',
      metalHex: 0xe6d2a2,
      glowHex: 0x7dd3fc,
      trimTintHex: 0xe0d6c8,
    },
  },
  {
    id: 'copper-parlor',
    name: 'Copper Parlor',
    unlockPoints: 2400,
    accentHex: '#EA580C',
    hoverHex: '#FB923C',
    contrastHex: '#FFFFFF',
    lightTextHex: '#C2410C',
    previewDescription: 'Heirloom cherrywood and burnished copper',
    cabinetFinish: {
      label: 'Cherrywood & Copper',
      woodBaseHex: '#6b301b',
      woodStreakHex: '#381509',
      metalHex: 0xd98456,
      glowHex: 0xfb923c,
      trimTintHex: 0xdfb19b,
    },
  },
];

export interface DailyTaskTemplate {
  id: string;
  slot: 0 | 1 | 2;
  moduleId: ModuleId;
  moduleTitle: string;
  title: string;
  description: string;
  targetValue?: number;
  requireClear?: boolean;
  xpReward: number;
}

export interface DailyTaskStatus extends DailyTaskTemplate {
  completed: boolean;
}

export interface MilestoneDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
}

export type StudioModifierId =
  | 'standard'
  | 'overdrive'
  | 'precision'
  | 'high-stakes'
  | 'apex-protocol';

export interface StudioModifierMeta {
  id: StudioModifierId;
  name: string;
  unlockPoints: number;
  scoreMultiplier: number;
  xpMultiplier: number;
  shortDesc: string;
  badgeLabel: string;
}

export const STUDIO_MODIFIERS: StudioModifierMeta[] = [
  {
    id: 'standard',
    name: 'Standard Spec',
    unlockPoints: 0,
    scoreMultiplier: 1.0,
    xpMultiplier: 1.0,
    shortDesc: 'Baseline physics & 1.0× index scaling',
    badgeLabel: '1.0×',
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    unlockPoints: 200,
    scoreMultiplier: 1.2,
    xpMultiplier: 1.25,
    shortDesc: 'Elevated tempo · +20% index · +25% pts',
    badgeLabel: '1.2×',
  },
  {
    id: 'precision',
    name: 'Precision Tier',
    unlockPoints: 450,
    scoreMultiplier: 1.35,
    xpMultiplier: 1.35,
    shortDesc: 'Tighter margins · +35% index & pts',
    badgeLabel: '1.35×',
  },
  {
    id: 'high-stakes',
    name: 'High Stakes',
    unlockPoints: 800,
    scoreMultiplier: 1.5,
    xpMultiplier: 1.5,
    shortDesc: 'Master scoring · +50% index & pts',
    badgeLabel: '1.5×',
  },
  {
    id: 'apex-protocol',
    name: 'Apex Protocol',
    unlockPoints: 1300,
    scoreMultiplier: 1.75,
    xpMultiplier: 1.75,
    shortDesc: 'Peak benchmark tier · +75% index & pts',
    badgeLabel: '1.75×',
  },
];

export interface ProgressionState {
  xp: number;
  selectedThemeId: StudioThemeId;
  selectedModifierId: StudioModifierId;
  unlockedMilestoneIds: string[];
  dailyDateKey: string;
  completedDailyIds: string[];
}

export interface ProgressionUpdateResult {
  nextState: ProgressionState;
  xpGained: number;
  newlyUnlockedMilestones: MilestoneDef[];
  newlyCompletedTasks: DailyTaskTemplate[];
  newlyUnlockedThemes: StudioThemeMeta[];
}

export const PROGRESSION_STORAGE_KEY = 'studio_progression_v1';
const PROGRESSION_EVENT = 'studio-progression-change';

const DAILY_SLOT_0: DailyTaskTemplate[] = [
  {
    id: 'd0-iron-orbit',
    slot: 0,
    moduleId: 'iron-orbit',
    moduleTitle: 'Iron Orbit',
    title: 'Orbital Drift',
    description: 'Reach 900+ index in Iron Orbit.',
    targetValue: 900,
    xpReward: 120,
  },
  {
    id: 'd0-sky-ace',
    slot: 0,
    moduleId: 'sky-ace',
    moduleTitle: 'Sky Vector 3D',
    title: 'Airspace Sweep',
    description: 'Reach 1,000+ index in Sky Vector 3D.',
    targetValue: 1000,
    xpReward: 120,
  },
  {
    id: 'd0-mech-arena',
    slot: 0,
    moduleId: 'mech-arena',
    moduleTitle: 'Titanium Vanguard 3D',
    title: 'Foundry Output',
    description: 'Reach 800+ index in Titanium Vanguard 3D.',
    targetValue: 800,
    xpReward: 120,
  },
  {
    id: 'd0-cinder-leap',
    slot: 0,
    moduleId: 'cinder-leap',
    moduleTitle: 'Cinder Leap',
    title: 'Roofline Stride',
    description: 'Reach 500+ index in Cinder Leap.',
    targetValue: 500,
    xpReward: 120,
  },
];

const DAILY_SLOT_1: DailyTaskTemplate[] = [
  {
    id: 'd1-apex-circuit',
    slot: 1,
    moduleId: 'apex-circuit',
    moduleTitle: 'Apex Circuit',
    title: 'Track Pass',
    description: 'Complete an Apex Circuit run.',
    requireClear: true,
    xpReward: 130,
  },
  {
    id: 'd1-dune-rally',
    slot: 1,
    moduleId: 'dune-rally',
    moduleTitle: 'Dune Circuit 3D',
    title: 'Canyon Pass',
    description: 'Complete a Dune Circuit 3D run.',
    requireClear: true,
    xpReward: 130,
  },
  {
    id: 'd1-alpine-slalom',
    slot: 1,
    moduleId: 'alpine-slalom',
    moduleTitle: 'Glacier Descent 3D',
    title: 'Slope Run',
    description: 'Finish a Glacier Descent 3D pass.',
    requireClear: true,
    xpReward: 130,
  },
  {
    id: 'd1-harbor-patrol',
    slot: 1,
    moduleId: 'harbor-patrol',
    moduleTitle: 'Crimson Wake 3D',
    title: 'Harbor Sprint',
    description: 'Complete a Crimson Wake 3D loop.',
    requireClear: true,
    xpReward: 130,
  },
];

const DAILY_SLOT_2: DailyTaskTemplate[] = [
  {
    id: 'd2-voxel-tower',
    slot: 2,
    moduleId: 'voxel-tower',
    moduleTitle: 'Citadel Array 3D',
    title: 'Perimeter Hold',
    description: 'Reach 900+ or clear Citadel Array 3D.',
    targetValue: 900,
    xpReward: 140,
  },
  {
    id: 'd2-grand-chess',
    slot: 2,
    moduleId: 'grand-chess',
    moduleTitle: 'Grand Board',
    title: 'Final Sequence',
    description: 'Complete a clear in Grand Board.',
    requireClear: true,
    xpReward: 140,
  },
  {
    id: 'd2-four-line',
    slot: 2,
    moduleId: 'four-line',
    moduleTitle: 'Four-Line',
    title: 'Diagonal Link',
    description: 'Clear a Four-Line session.',
    requireClear: true,
    xpReward: 140,
  },
  {
    id: 'd2-tilesmith',
    slot: 2,
    moduleId: 'tilesmith',
    moduleTitle: '2048 Matrix',
    title: 'Grid Architect',
    description: 'Reach 600+ in 2048 Matrix.',
    targetValue: 600,
    xpReward: 140,
  },
];

export const MILESTONES: MilestoneDef[] = [
  { id: 'first-run', title: 'Initial Calibration', description: 'Complete your first studio session.', xpReward: 50 },
  { id: 'first-clear', title: 'Clean Pass', description: 'Record your first module clear.', xpReward: 80 },
  { id: 'triple-clear', title: 'Consistent Run', description: 'Record 3 total clears across the studio.', xpReward: 110 },
  { id: 'explorer-5', title: 'Multi-Unit Check', description: 'Log sessions in 5 different modules.', xpReward: 100 },
  { id: 'explorer-12', title: 'Full Sweep', description: 'Log sessions in 12 different modules.', xpReward: 160 },
  { id: 'orbit-ace', title: 'Orbital Drift', description: 'Reach 1,500+ index or clear Iron Orbit.', xpReward: 130 },
  { id: 'apex-podium', title: 'Apex Pace', description: 'Complete a clear run in Apex Circuit.', xpReward: 130 },
  { id: 'citadel-warden', title: 'Array Warden', description: 'Reach 1,200+ or clear Citadel Array 3D.', xpReward: 130 },
  { id: 'board-tactician', title: 'Board Tactician', description: 'Clear a session in Grand Board.', xpReward: 140 },
  { id: 'daily-finisher', title: 'Daily Check', description: 'Complete any Daily Brief task.', xpReward: 90 },
  { id: 'daily-sweep', title: 'Full Brief', description: 'Complete all 3 Daily Brief tasks in one day.', xpReward: 180 },
  { id: 'veteran-15', title: 'Senior Operator', description: 'Complete 15 total studio sessions.', xpReward: 150 },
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

export function getDailyTasksForDate(dateKey: string = getTodayDateKey()): DailyTaskTemplate[] {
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
    selectedModifierId: 'standard',
    unlockedMilestoneIds: [],
    dailyDateKey: dateKey,
    completedDailyIds: [],
  };
}

export function normalizeProgressionForDate(
  state: ProgressionState,
  dateKey: string = getTodayDateKey()
): ProgressionState {
  const safeModifier: StudioModifierId = STUDIO_MODIFIERS.some((m) => m.id === state.selectedModifierId)
    ? state.selectedModifierId
    : 'standard';
  if (state.dailyDateKey === dateKey && state.selectedModifierId === safeModifier) return state;
  return {
    ...state,
    selectedModifierId: safeModifier,
    dailyDateKey: dateKey,
    completedDailyIds: state.dailyDateKey === dateKey ? state.completedDailyIds : [],
  };
}

export function loadProgression(dateKey: string = getTodayDateKey()): ProgressionState {
  const fallback = createInitialProgression(dateKey);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProgressionState>;
    const validTheme = STUDIO_THEMES.some((t) => t.id === parsed.selectedThemeId)
      ? (parsed.selectedThemeId as StudioThemeId)
      : 'classic-amber';
    const validModifier = STUDIO_MODIFIERS.some((m) => m.id === parsed.selectedModifierId)
      ? (parsed.selectedModifierId as StudioModifierId)
      : 'standard';
    const loaded: ProgressionState = {
      xp: Math.max(0, Math.round(Number(parsed.xp) || 0)),
      selectedThemeId: validTheme,
      selectedModifierId: validModifier,
      unlockedMilestoneIds: Array.isArray(parsed.unlockedMilestoneIds)
        ? parsed.unlockedMilestoneIds.filter((id): id is string => typeof id === 'string')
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

export function isThemeUnlocked(themeId: StudioThemeId, xp: number): boolean {
  const found = STUDIO_THEMES.find((t) => t.id === themeId);
  if (!found) return false;
  return xp >= found.unlockPoints;
}

export function getUnlockedThemes(xp: number): StudioThemeMeta[] {
  return STUDIO_THEMES.filter((t) => xp >= t.unlockPoints);
}

export function getStudioThemeById(themeId: StudioThemeId): StudioThemeMeta {
  return STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
}

export function getCabinetFinish(themeId: StudioThemeId): CabinetFinish {
  return getStudioThemeById(themeId).cabinetFinish;
}

export function isModifierUnlocked(modifierId: StudioModifierId, xp: number): boolean {
  const found = STUDIO_MODIFIERS.find((m) => m.id === modifierId);
  if (!found) return false;
  return xp >= found.unlockPoints;
}

export function getStudioModifierById(modifierId: StudioModifierId): StudioModifierMeta {
  return STUDIO_MODIFIERS.find((m) => m.id === modifierId) ?? STUDIO_MODIFIERS[0];
}

export function getUnlockedModifiers(xp: number): StudioModifierMeta[] {
  return STUDIO_MODIFIERS.filter((m) => xp >= m.unlockPoints);
}

export function getTierForPoints(xp: number): { level: number; title: string; nextLevelXp: number | null } {
  if (xp >= 1200) return { level: 6, title: 'Principal', nextLevelXp: null };
  if (xp >= 800) return { level: 5, title: 'Fellow', nextLevelXp: 1200 };
  if (xp >= 500) return { level: 4, title: 'Lead', nextLevelXp: 800 };
  if (xp >= 280) return { level: 3, title: 'Specialist', nextLevelXp: 500 };
  if (xp >= 120) return { level: 2, title: 'Associate', nextLevelXp: 280 };
  return { level: 1, title: 'Apprentice', nextLevelXp: 120 };
}

export function applyStudioAccentTheme(themeId: StudioThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = getStudioThemeById(themeId);
  const root = document.documentElement;
  root.style.setProperty('--studio-accent', theme.accentHex);
  root.style.setProperty('--studio-accent-hover', theme.hoverHex);
  root.style.setProperty('--studio-accent-contrast', theme.contrastHex);
  root.style.setProperty('--studio-accent-text-light', theme.lightTextHex);
}

export function evaluateProgressionRun(
  prevRaw: ProgressionState,
  records: ModuleRecords,
  run: { moduleId: ModuleId; value: number; cleared: boolean },
  dateKey: string = getTodayDateKey()
): ProgressionUpdateResult {
  const prev = normalizeProgressionForDate(prevRaw, dateKey);
  const prevThemes = new Set(getUnlockedThemes(prev.xp).map((t) => t.id));
  const unlockedSet = new Set(prev.unlockedMilestoneIds);
  const dailyDoneSet = new Set(prev.completedDailyIds);

  let xpGained = run.cleared ? 85 : 40;
  const newlyCompletedTasks: DailyTaskTemplate[] = [];
  const newlyUnlockedMilestones: MilestoneDef[] = [];

  const todaysTasks = getDailyTasksForDate(dateKey);
  for (const ch of todaysTasks) {
    if (dailyDoneSet.has(ch.id)) continue;
    if (ch.moduleId !== run.moduleId) continue;
    const valueHit = ch.targetValue !== undefined && run.value >= ch.targetValue;
    const clearHit = ch.requireClear === true && run.cleared;
    if (valueHit || clearHit || (ch.targetValue !== undefined && run.cleared && run.value > 0)) {
      dailyDoneSet.add(ch.id);
      newlyCompletedTasks.push(ch);
      xpGained += ch.xpReward;
    }
  }

  let totalRuns = 0;
  let totalClears = 0;
  let distinctModulesRun = 0;
  for (const r of Object.values(records)) {
    totalRuns += r.runs;
    totalClears += r.clears;
    if (r.runs > 0) distinctModulesRun++;
  }

  const checkMilestone = (id: string, condition: boolean) => {
    if (!condition || unlockedSet.has(id)) return;
    const def = MILESTONES.find((a) => a.id === id);
    if (!def) return;
    unlockedSet.add(id);
    newlyUnlockedMilestones.push(def);
    xpGained += def.xpReward;
  };

  checkMilestone('first-run', totalRuns >= 1);
  checkMilestone('first-clear', totalClears >= 1);
  checkMilestone('triple-clear', totalClears >= 3);
  checkMilestone('explorer-5', distinctModulesRun >= 5);
  checkMilestone('explorer-12', distinctModulesRun >= 12);
  checkMilestone(
    'orbit-ace',
    (run.moduleId === 'iron-orbit' && (run.value >= 1500 || run.cleared)) ||
      records['iron-orbit'].bestValue >= 1500 ||
      records['iron-orbit'].clears >= 1
  );
  checkMilestone(
    'apex-podium',
    (run.moduleId === 'apex-circuit' && run.cleared) || records['apex-circuit'].clears >= 1
  );
  checkMilestone(
    'citadel-warden',
    (run.moduleId === 'voxel-tower' && (run.value >= 1200 || run.cleared)) ||
      records['voxel-tower'].bestValue >= 1200 ||
      records['voxel-tower'].clears >= 1
  );
  checkMilestone(
    'board-tactician',
    (run.moduleId === 'grand-chess' && run.cleared) || records['grand-chess'].clears >= 1
  );
  checkMilestone('daily-finisher', dailyDoneSet.size >= 1);
  checkMilestone('daily-sweep', dailyDoneSet.size >= 3);
  checkMilestone('veteran-15', totalRuns >= 15);

  const activeMod = isModifierUnlocked(prev.selectedModifierId, prev.xp)
    ? getStudioModifierById(prev.selectedModifierId)
    : STUDIO_MODIFIERS[0];
  xpGained = Math.round(xpGained * activeMod.xpMultiplier);

  const nextXp = prev.xp + xpGained;
  const nextState: ProgressionState = {
    xp: nextXp,
    selectedThemeId: isThemeUnlocked(prev.selectedThemeId, nextXp) ? prev.selectedThemeId : 'classic-amber',
    selectedModifierId: isModifierUnlocked(prev.selectedModifierId, nextXp) ? prev.selectedModifierId : 'standard',
    unlockedMilestoneIds: Array.from(unlockedSet),
    dailyDateKey: dateKey,
    completedDailyIds: Array.from(dailyDoneSet),
  };

  const newlyUnlockedThemes = getUnlockedThemes(nextXp).filter((t) => !prevThemes.has(t.id));

  return {
    nextState,
    xpGained,
    newlyUnlockedMilestones,
    newlyCompletedTasks,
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
