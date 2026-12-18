import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  Check,
  CloudCheck,
  Gamepad2,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Music,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  Swords,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  GAMES_CATALOG,
  GameCategory,
  GameMeta,
  getGameById,
  HERO_KEYART_IMAGE,
  MULTIPLAYER_GAME_IDS,
} from '../data/gamesCatalog';
import { formatRaceTime } from '../games/apex-circuit/engine';
import { soundEngine } from '../utils/audio';
import { sanitizePlayerName } from '../utils/cloudSync';
import { subscribeGamepadActions, useGamepadStatus } from '../utils/gamepad';
import { buildRoomInviteUrl } from '../utils/multiplayerLogic';
import {
  createChessLobbyMatch,
  createMultiplayerRoom,
  fetchUnifiedMultiplayerLobby,
  inspectRoomByCode,
  UnifiedLobbyItem,
} from '../utils/multiplayerService';
import {
  ACHIEVEMENTS,
  ARCADE_THEMES,
  ArcadeThemeId,
  getDailyChallengesForDate,
  getRankForXp,
  isThemeUnlocked,
  ProgressionState,
} from '../utils/progression';
import { ArcadeRecords, GameId, TIME_TRIAL_GAMES } from '../utils/scores';
import { useTheme } from '../utils/theme';
import { ControllerModal } from './ControllerModal';
import { GameCoverArt } from './GameCoverArt';
import { LeaderboardContent, LeaderboardModal } from './LeaderboardModal';

interface GameHubViewProps {
  records: ArcadeRecords;
  progression: ProgressionState;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLaunchGame: (gameId: GameId, autostart?: boolean) => void;
  onLaunchMultiplayerRoom: (
    gameId: GameId,
    roomCode: string,
    mode: 'chess' | 'turn_2p' | 'score_duel'
  ) => void;
  onSelectTheme: (themeId: ArcadeThemeId) => void;
  onResetRecords: () => void;
  onBackToCalculator: () => void;
}

const CATEGORIES: ('All' | 'Multiplayer' | GameCategory)[] = [
  'All',
  'Multiplayer',
  'Action',
  'Arcade',
  'Puzzle',
  'Strategy',
  'Racing',
];

function ResilientArtwork({
  src,
  alt,
  gameId,
  accentHex = '#F59E0B',
  className = '',
}: {
  src: string;
  alt: string;
  gameId: GameId;
  accentHex?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <GameCoverArt gameId={gameId} accentHex={accentHex} className={className} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function getBestMetricText(gameId: GameId, records: ArcadeRecords): string {
  const stat = records[gameId];
  if (TIME_TRIAL_GAMES.has(gameId)) {
    return stat.bestTimeMs ? `Best ${formatRaceTime(stat.bestTimeMs / 1000)}` : 'No Time';
  }
  return `Best ${stat.bestScore.toLocaleString()}`;
}

export function GameHubView({
  records,
  progression,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  onLaunchGame,
  onLaunchMultiplayerRoom,
  onSelectTheme,
  onResetRecords,
  onBackToCalculator,
}: GameHubViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Multiplayer' | GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaderboardGameId, setLeaderboardGameId] = useState<GameId>('pulse-dash');
  const [modalGameId, setModalGameId] = useState<GameId | null>(null);
  const [controllerModalOpen, setControllerModalOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [gpNavActive, setGpNavActive] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(() => soundEngine.isMusicEnabled());
  const [showAchievements, setShowAchievements] = useState(false);

  // Multiplayer Lounge state
  const [lobbyRooms, setLobbyRooms] = useState<UnifiedLobbyItem[]>([]);
  const [lobbyBusy, setLobbyBusy] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [hostGameId, setHostGameId] = useState<GameId>('four-line');
  const [hostMode, setHostMode] = useState<'turn_2p' | 'score_duel'>('turn_2p');
  const [joinRoomInput, setJoinRoomInput] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState<string | null>(null);

  const { isDark, toggleTheme } = useTheme();
  const gpSummary = useGamepadStatus();
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    soundEngine.setMusicState('hub', 0.3);
    return () => {
      soundEngine.setMusicState(null);
    };
  }, []);

  const loadLobby = async () => {
    if (!user) {
      setLobbyRooms([]);
      return;
    }
    setLobbyBusy(true);
    setLobbyError(null);
    try {
      const list = await fetchUnifiedMultiplayerLobby(user);
      setLobbyRooms(list);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to load multiplayer rooms.');
    } finally {
      setLobbyBusy(false);
    }
  };

  useEffect(() => {
    void loadLobby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (hostGameId !== 'grand-chess' && hostGameId !== 'four-line') {
      setHostMode('score_duel');
    } else {
      setHostMode('turn_2p');
    }
  }, [hostGameId]);

  const handleHostFromLounge = async () => {
    if (!user) {
      await onSignIn();
      return;
    }
    setLobbyBusy(true);
    setLobbyError(null);
    try {
      if (hostGameId === 'grand-chess' && hostMode === 'turn_2p') {
        const roomCode = await createChessLobbyMatch(user);
        onLaunchMultiplayerRoom('grand-chess', roomCode, 'chess');
        return;
      }
      const mode = hostGameId === 'four-line' && hostMode === 'turn_2p' ? 'turn_2p' : 'score_duel';
      const created = await createMultiplayerRoom({
        gameId: hostGameId,
        mode,
        user,
      });
      onLaunchMultiplayerRoom(created.gameId, created.roomCode, mode);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Failed to create multiplayer room.');
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleJoinFromLounge = async (rawCode: string) => {
    if (!user) {
      await onSignIn();
      return;
    }
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setLobbyBusy(true);
    setLobbyError(null);
    try {
      const found = await inspectRoomByCode(clean);
      if (!found) {
        setLobbyError(`No multiplayer room found with code ${clean}.`);
        return;
      }
      const mode =
        found.kind === 'chess'
          ? 'chess'
          : found.gameId === 'four-line' && found.roomCode.startsWith('LINE-')
          ? 'turn_2p'
          : 'score_duel';
      onLaunchMultiplayerRoom(found.gameId, found.roomCode, mode);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to look up room code.');
    } finally {
      setLobbyBusy(false);
    }
  };

  const dailyChallenges = useMemo(() => getDailyChallengesForDate(), []);
  const rankInfo = useMemo(() => getRankForXp(progression.xp), [progression.xp]);
  const unlockedAchievementSet = useMemo(
    () => new Set(progression.unlockedAchievementIds),
    [progression.unlockedAchievementIds]
  );

  const featuredGame: GameMeta =
    GAMES_CATALOG.find((g) => g.id === 'pulse-dash') ?? GAMES_CATALOG[0];

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      const catMatch =
        selectedCategory === 'All'
          ? true
          : selectedCategory === 'Multiplayer'
          ? MULTIPLAYER_GAME_IDS.has(g.id)
          : g.category === selectedCategory;
      const textMatch =
        q === '' ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.players.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, searchQuery]);

  // Keep focused index in bounds when filtering
  useEffect(() => {
    setFocusedIndex((prev) =>
      filteredGames.length === 0 ? 0 : Math.min(prev, filteredGames.length - 1)
    );
  }, [filteredGames.length]);

  // Nintendo Switch Pro Controller navigation across Game Hub cards
  useEffect(() => {
    const unsub = subscribeGamepadActions((action) => {
      if (modalGameId !== null || controllerModalOpen) {
        if (action === 'back') {
          setModalGameId(null);
          setControllerModalOpen(false);
        }
        return;
      }

      if (action === 'home') {
        setControllerModalOpen(true);
        return;
      }

      if (action === 'l' || action === 'r') {
        setSelectedCategory((prev) => {
          const idx = CATEGORIES.indexOf(prev);
          const step = action === 'r' ? 1 : -1;
          return CATEGORIES[(idx + step + CATEGORIES.length) % CATEGORIES.length];
        });
        setFocusedIndex(0);
        setGpNavActive(true);
        return;
      }

      if (filteredGames.length === 0) return;

      const cols =
        typeof window !== 'undefined' && window.innerWidth >= 1024
          ? 3
          : typeof window !== 'undefined' && window.innerWidth >= 768
          ? 2
          : 1;

      if (
        action === 'nav-left' ||
        action === 'nav-right' ||
        action === 'nav-up' ||
        action === 'nav-down'
      ) {
        setGpNavActive(true);
        setFocusedIndex((prev) => {
          let next = prev;
          if (action === 'nav-left') next = Math.max(0, prev - 1);
          else if (action === 'nav-right') next = Math.min(filteredGames.length - 1, prev + 1);
          else if (action === 'nav-up') next = Math.max(0, prev - cols);
          else if (action === 'nav-down') next = Math.min(filteredGames.length - 1, prev + cols);

          const el = cardRefs.current[next];
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
          return next;
        });
        return;
      }

      if (!gpNavActive && !gpSummary.connected) return;
      const target = filteredGames[focusedIndex];
      if (!target) return;

      if (action === 'confirm') {
        onLaunchGame(target.id, false);
      } else if (action === 'ranks') {
        setModalGameId(target.id);
      }
    });

    return unsub;
  }, [
    controllerModalOpen,
    filteredGames,
    focusedIndex,
    gpNavActive,
    gpSummary.connected,
    modalGameId,
    onLaunchGame,
  ]);

  const { totalPlays, totalWins } = useMemo(() => {
    let plays = 0;
    let wins = 0;
    for (const r of Object.values(records)) {
      plays += r.plays;
      wins += r.wins;
    }
    return { totalPlays: plays, totalWins: wins };
  }, [records]);

  return (
    <div className="min-h-screen bg-[#F3F5F9] text-[#181B20] dark:bg-[#0A0D13] dark:text-[#F3F4F6] flex flex-col transition-colors">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white/95 dark:border-white/10 dark:bg-[#0A0D13]/95 sticky top-0 z-30 transition-colors">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#hub-top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Game Hub
          </a>

          <nav
            aria-label="Game Hub Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#hub-multiplayer"
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Multiplayer
            </a>
            <a
              href="#hub-progression"
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Challenges
            </a>
            <a
              href="#hub-catalog"
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              All Games
            </a>
            <a
              href="#hub-leaderboards"
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Leaderboards
            </a>
            <a
              href="#hub-records"
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Your Records
            </a>
            <button
              type="button"
              onClick={onBackToCalculator}
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Calculator</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToCalculator}
              className="md:hidden px-3 py-2 min-h-[38px] bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Calculator</span>
            </button>

            <button
              type="button"
              onClick={() => setControllerModalOpen(true)}
              aria-label={
                gpSummary.connected
                  ? 'Nintendo Switch Pro Controller connected — open controls'
                  : 'USB Controller Setup & Guide'
              }
              title={
                gpSummary.connected
                  ? `${gpSummary.isSwitchPro ? 'Switch Pro Controller' : 'USB Controller'} Active`
                  : 'USB Controller Guide'
              }
              data-testid="hub-controller-btn"
              className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-lg border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                gpSummary.connected
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:border-emerald-400/40 dark:text-emerald-300'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-300'
              }`}
            >
              <Gamepad2 className="w-4 h-4" aria-hidden="true" />
              {gpSummary.connected && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0A0D13]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMusicEnabled(soundEngine.toggleMusic())}
              aria-label={musicEnabled ? 'Disable arcade music' : 'Enable arcade music'}
              title={musicEnabled ? 'Music On' : 'Music Off'}
              data-testid="hub-music-toggle"
              className={`w-9 h-9 sm:w-10 sm:h-10 border rounded-lg inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                musicEnabled
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 arcade-accent-text dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-400 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-500'
              }`}
            >
              <Music className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light Mode' : 'Dark Mode'}
              data-testid="hub-theme-toggle"
              className="w-9 h-9 sm:w-10 sm:h-10 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-amber-300 rounded-lg inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>

            {user ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignOut()}
                title="Sign out"
                className="px-3.5 py-2 min-h-[38px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-emerald-400/30 dark:text-emerald-300 text-xs font-semibold rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer max-w-[190px]"
              >
                <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{sanitizePlayerName(user)}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignIn()}
                className="px-4 py-2 min-h-[38px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="hub-top" className="flex-1">
        {/* Hero Spotlight */}
        <section className="border-b border-slate-200 dark:border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-3">
                  Featured · {featuredGame.category} · {featuredGame.players}
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] [text-wrap:balance] mb-4">
                  Twenty-four games, online rooms, and 2P couch play.
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-[54ch] mb-6">
                  Challenge friends in online Grand Chess and Four-Line rooms, play 2P Pass &amp; Play in Billiards, Golf, and Bowling, launch Score Duels across all 24 games, or plug in a Switch Pro Controller via USB.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onLaunchGame(featuredGame.id, false)}
                    className="px-6 py-3 min-h-[44px] arcade-accent-btn text-sm font-bold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Play {featuredGame.title}</span>
                  </button>
                  <a
                    href="#hub-multiplayer"
                    className="px-5 py-3 min-h-[44px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-200 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Users className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                    <span>Multiplayer Lounge</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#131822] min-h-[240px] sm:min-h-[300px] relative shadow-sm">
                <ResilientArtwork
                  src={HERO_KEYART_IMAGE}
                  alt="Game Hub featured collection artwork"
                  gameId={featuredGame.id}
                  className="w-full h-full lg:h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D13]/90 via-[#0A0D13]/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-amber-400 font-medium">Full Collection Unlocked</div>
                    <div className="text-sm sm:text-base font-bold text-white">
                      Action · Arcade · Puzzle · Strategy · Racing
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchGame('grand-chess', false)}
                    className="px-3.5 py-2 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/20 text-xs font-semibold text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Grand Chess
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Column Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
              <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl px-4 py-3.5 shadow-2xs">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Games Available</div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {GAMES_CATALOG.length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl px-4 py-3.5 shadow-2xs">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total Sessions</div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {totalPlays.toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl px-4 py-3.5 shadow-2xs">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total Victories</div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {totalWins.toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl px-4 py-3.5 flex items-center justify-between gap-2 shadow-2xs">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Cloud Save</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {user ? sanitizePlayerName(user) : 'Local Browser'}
                  </div>
                </div>
                {!user && (
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-md shrink-0 cursor-pointer"
                  >
                    Sync
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Daily Challenges, Unlockable Themes & Achievements */}
        <section
          id="hub-progression"
          className="scroll-mt-20 border-b border-slate-200 dark:border-white/10 bg-[#EAEFF6]/65 dark:bg-[#0D1119]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold arcade-accent-text mb-1 tabular-nums">
                  Level {rankInfo.level} · {rankInfo.title} · {progression.xp.toLocaleString()} XP
                  {rankInfo.nextLevelXp ? ` (Next rank at ${rankInfo.nextLevelXp.toLocaleString()} XP)` : ''}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Daily Challenges &amp; Themes
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowAchievements((v) => !v)}
                className="px-4 py-2 min-h-[40px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-100 text-xs font-semibold rounded-lg inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <Award className="w-4 h-4 arcade-accent-text" aria-hidden="true" />
                <span>
                  Achievements ({progression.unlockedAchievementIds.length}/{ACHIEVEMENTS.length})
                </span>
              </button>
            </div>

            {/* 3-Card Daily Challenges Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {dailyChallenges.map((ch) => {
                const done = progression.completedDailyIds.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      done
                        ? 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-400/30'
                        : 'bg-white border-slate-200 dark:bg-[#131822] dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5 tabular-nums">
                        <span className="font-medium text-slate-500 dark:text-slate-400">
                          {ch.gameTitle} · +{ch.xpReward} XP
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            done
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'arcade-accent-text'
                          }`}
                        >
                          {done ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Cleared</span>
                            </>
                          ) : (
                            <>
                              <Target className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Active</span>
                            </>
                          )}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                        {ch.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{ch.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLaunchGame(ch.gameId, false)}
                      className={`w-full py-2 px-3 min-h-[38px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                        done
                          ? 'bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:bg-[#151A23] dark:border-emerald-400/30 dark:text-emerald-300'
                          : 'arcade-accent-btn'
                      }`}
                    >
                      {done ? `Replay ${ch.gameTitle}` : `Play ${ch.gameTitle}`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Unlockable Arcade Accent Themes */}
            <div className="rounded-xl bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Palette className="w-4 h-4 arcade-accent-text" aria-hidden="true" />
                  <span>Unlockable Arcade Themes</span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Earn XP from sessions &amp; daily challenges to unlock new accent palettes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ARCADE_THEMES.map((theme) => {
                  const unlocked = isThemeUnlocked(theme.id, progression.xp);
                  const active = progression.selectedThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectTheme(theme.id)}
                      className={`text-left rounded-lg border px-3 py-2.5 transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-[#1B2230]'
                          : unlocked
                          ? 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.04] cursor-pointer'
                          : 'border-slate-200/70 dark:border-white/5 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {theme.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {unlocked ? (active ? 'Equipped' : 'Unlocked') : `${theme.unlockXp} XP`}
                          </div>
                        </div>
                      </div>
                      {active ? (
                        <Check className="w-3.5 h-3.5 arcade-accent-text shrink-0" aria-hidden="true" />
                      ) : !unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expandable Achievements Grid */}
            {showAchievements && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = unlockedAchievementSet.has(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-xl border p-3.5 ${
                        unlocked
                          ? 'bg-white border-emerald-300 dark:bg-[#131822] dark:border-emerald-400/35'
                          : 'bg-white/60 border-slate-200 dark:bg-[#131822]/60 dark:border-white/10 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] mb-1 tabular-nums">
                        <span
                          className={`font-semibold ${
                            unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {unlocked ? 'Unlocked' : 'Locked'}
                        </span>
                        <span className="font-mono font-bold text-slate-500 dark:text-slate-400">
                          +{ach.xpReward} XP
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mb-0.5">
                        {ach.title}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {ach.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Multiplayer Lounge */}
        <section
          id="hub-multiplayer"
          className="scroll-mt-20 border-b border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#0B0F17]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold arcade-accent-text mb-1">
                  Online 2P Rooms · Score Duels · 2P Couch Play
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Multiplayer Lounge
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Host a live room for Grand Chess or Four-Line, start a head-to-head Score Duel on any of the 24 games, or launch 2P Pass &amp; Play locally.
                </p>
              </div>

              {user && (
                <button
                  type="button"
                  disabled={lobbyBusy}
                  onClick={() => void loadLobby()}
                  className="px-4 py-2 min-h-[40px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-100 text-xs font-semibold rounded-lg inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lobbyBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Refresh Rooms</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Host & Join Controls */}
              <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 p-5 space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 inline-flex items-center gap-2">
                    <Swords className="w-4 h-4 arcade-accent-text" aria-hidden="true" />
                    <span>Host Multiplayer Room</span>
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="lounge-host-game" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Select Game
                      </label>
                      <select
                        id="lounge-host-game"
                        value={hostGameId}
                        onChange={(e) => setHostGameId(e.target.value as GameId)}
                        className="w-full px-3 py-2 min-h-[40px] bg-slate-50 border border-slate-300 text-slate-900 dark:bg-[#0D121B] dark:border-white/15 dark:text-white rounded-lg text-xs font-medium focus:outline-none focus:border-amber-500"
                      >
                        {GAMES_CATALOG.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.title} ({g.players})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="lounge-host-mode" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Room Mode
                      </label>
                      <select
                        id="lounge-host-mode"
                        value={hostMode}
                        onChange={(e) => setHostMode(e.target.value as 'turn_2p' | 'score_duel')}
                        className="w-full px-3 py-2 min-h-[40px] bg-slate-50 border border-slate-300 text-slate-900 dark:bg-[#0D121B] dark:border-white/15 dark:text-white rounded-lg text-xs font-medium focus:outline-none focus:border-amber-500"
                      >
                        {(hostGameId === 'grand-chess' || hostGameId === 'four-line') && (
                          <option value="turn_2p">
                            {hostGameId === 'grand-chess'
                              ? 'Online 2P Turn Match (Chess)'
                              : 'Online 2P Turn Match (Four-Line)'}
                          </option>
                        )}
                        <option value="score_duel">Head-to-Head Score Duel (Shareable Link)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={lobbyBusy}
                      onClick={() => void handleHostFromLounge()}
                      className="w-full py-2.5 px-4 min-h-[42px] arcade-accent-btn text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {user ? 'Create Room & Launch' : 'Sign in to Host Room'}
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-white/10">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                    Join by Room Code
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleJoinFromLounge(joinRoomInput);
                    }}
                    className="flex items-center gap-2"
                  >
                    <label htmlFor="lounge-join-code" className="sr-only">
                      Room Code
                    </label>
                    <input
                      id="lounge-join-code"
                      type="text"
                      value={joinRoomInput}
                      onChange={(e) => setJoinRoomInput(e.target.value.toUpperCase())}
                      placeholder="CHESS- / LINE- / DUEL-XXXX"
                      className="flex-1 px-3 py-2 min-h-[40px] bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 dark:bg-[#0D121B] dark:border-white/15 dark:text-white dark:placeholder:text-slate-500 rounded-lg text-xs font-mono uppercase focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      disabled={lobbyBusy || !joinRoomInput.trim()}
                      className="px-4 py-2 min-h-[40px] bg-slate-900 hover:bg-slate-800 text-white dark:bg-[#1E2532] dark:hover:bg-[#273041] disabled:opacity-45 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Join
                    </button>
                  </form>
                  {lobbyError && (
                    <p className="mt-2 text-xs text-rose-600 dark:text-rose-300">{lobbyError}</p>
                  )}
                </div>
              </div>

              {/* Active & Waiting Rooms */}
              <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Open &amp; Active Rooms
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {user ? `${lobbyRooms.length} room${lobbyRooms.length === 1 ? '' : 's'}` : 'Sign in required'}
                  </span>
                </div>

                {!user ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg bg-slate-50 dark:bg-[#0D121B] border border-slate-200/80 dark:border-white/10">
                    <Users className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                      Sign in for Live Online Rooms &amp; Score Duels
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mb-4">
                      Play Chess or Four-Line online against friends, or duel for the highest score on any of the 24 games. Local 2P Pass &amp; Play works anytime without an account.
                    </p>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onSignIn()}
                      className="px-4 py-2 min-h-[38px] arcade-accent-btn text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{authBusy ? 'Signing in...' : 'Sign in'}</span>
                    </button>
                  </div>
                ) : lobbyRooms.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg bg-slate-50 dark:bg-[#0D121B] border border-slate-200/80 dark:border-white/10">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                      No open rooms right now
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm">
                      Create a Chess, Four-Line, or Score Duel room on the left and copy the invite link to challenge a friend.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 overflow-y-auto max-h-[330px] pr-1">
                    {lobbyRooms.map((item) => {
                      const gameMeta = getGameById(item.gameId);
                      const inviteUrl = buildRoomInviteUrl(
                        typeof window !== 'undefined' ? window.location.origin : 'https://localhost',
                        item.gameId,
                        item.roomCode
                      );
                      return (
                        <div
                          key={`${item.kind}:${item.id}`}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0D121B] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-0.5 tabular-nums">
                              <span className="font-mono font-bold text-slate-900 dark:text-amber-300">
                                {item.roomCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.modeLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="uppercase">{item.status}</span>
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {gameMeta?.title ?? item.gameId}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                              {item.hostName} vs {item.guestName || 'Open Slot'}
                              {item.resultReason ? ` · ${item.resultReason}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Copy invite link for room ${item.roomCode}`}
                              onClick={() => {
                                void navigator.clipboard?.writeText(inviteUrl).then(() => {
                                  setCopiedRoomCode(item.roomCode);
                                  window.setTimeout(() => setCopiedRoomCode(null), 1800);
                                });
                              }}
                              className="px-2.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-200 text-xs font-medium rounded-md inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedRoomCode === item.roomCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                              ) : (
                                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{copiedRoomCode === item.roomCode ? 'Copied' : 'Invite'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onLaunchMultiplayerRoom(
                                  item.gameId,
                                  item.roomCode,
                                  item.kind === 'chess'
                                    ? 'chess'
                                    : item.modeLabel === 'Live 2P Match'
                                    ? 'turn_2p'
                                    : 'score_duel'
                                )
                              }
                              className="px-3.5 py-2 arcade-accent-btn text-xs font-bold rounded-md cursor-pointer"
                            >
                              {item.isMine ? 'Resume' : 'Join'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* All Games Catalog */}
        <section id="hub-catalog" className="scroll-mt-20 max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
                All Games
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Choose any title to launch full-screen, or navigate with D-Pad / Left Stick and press A.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Category Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter games by category"
                className="flex items-center gap-1 p-1 bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-lg overflow-x-auto"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setGpNavActive(false);
                      }}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'arcade-accent-btn'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Search */}
              <div className="relative">
                <label htmlFor="hub-game-search" className="sr-only">
                  Search games
                </label>
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hub-game-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setGpNavActive(false);
                  }}
                  placeholder="Search games..."
                  className="w-full sm:w-52 pl-9 pr-8 py-2 min-h-[40px] bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 dark:bg-[#131822] dark:border-white/15 rounded-lg text-xs dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredGames.length === 0 ? (
            <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl px-6 py-14 text-center">
              <p className="text-base font-semibold text-slate-900 dark:text-white mb-1">
                No games match "{searchQuery}"
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                Clear the search or reset the category filter to view all {GAMES_CATALOG.length} games.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-lg cursor-pointer"
              >
                Show All Games
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGames.map((game, idx) => {
                const bestLabel = getBestMetricText(game.id, records);
                const plays = records[game.id].plays;
                const isGpFocused = gpNavActive && idx === focusedIndex;
                return (
                  <article
                    key={game.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    onMouseEnter={() => {
                      setFocusedIndex(idx);
                      if (gpNavActive) setGpNavActive(false);
                    }}
                    className={`group bg-white border dark:bg-[#131822] rounded-xl overflow-hidden flex flex-col shadow-xs transition-all ${
                      isGpFocused
                        ? 'border-amber-500 ring-2 ring-amber-400/60 dark:border-amber-400'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E131D] relative">
                      <ResilientArtwork
                        src={game.image}
                        alt={`${game.title} game artwork`}
                        gameId={game.id}
                        accentHex={game.accentHex}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                        <span>{game.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{game.players}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">{bestLabel}</span>
                      </div>

                      <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-1.5">
                        {game.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5 flex-1">
                        {game.tagline}
                      </p>

                      <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => onLaunchGame(game.id, false)}
                          className="flex-1 py-2.5 px-4 min-h-[40px] arcade-accent-btn text-xs font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Play {game.title}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`${game.title} leaderboard`}
                          title="Leaderboard"
                          onClick={() => setModalGameId(game.id)}
                          className="py-2.5 px-3 min-h-[40px] bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 dark:bg-[#1B2230] dark:hover:bg-[#252E40] dark:border-white/10 dark:text-amber-300 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" aria-hidden="true" />
                          <span>Ranks</span>
                        </button>
                      </div>

                      <div className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {plays} {plays === 1 ? 'session' : 'sessions'} logged
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Global Leaderboards */}
        <section id="hub-leaderboards" className="scroll-mt-20 border-t border-slate-200 bg-[#EAEFF6] dark:border-white/10 dark:bg-[#0E1219] transition-colors">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
                Global Leaderboards
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Compare top scores and fastest race times across all {GAMES_CATALOG.length} games.
              </p>
            </div>

            <div className="bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl p-4 sm:p-6 shadow-xs">
              <LeaderboardContent
                user={user}
                selectedGameId={leaderboardGameId}
                onSelectGameId={setLeaderboardGameId}
                onSignIn={onSignIn}
                onSignOut={onSignOut}
                authBusy={authBusy}
                darkTheme={isDark}
              />
            </div>
          </div>
        </section>

        {/* Your Records Table */}
        <section id="hub-records" className="scroll-mt-20 border-t border-slate-200 dark:border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
                  Your Records
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {user
                    ? `Synced to ${sanitizePlayerName(user)} and cached locally.`
                    : 'Stored locally in this browser. Sign in to back up to the cloud.'}
                </p>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetRecords();
                      setConfirmReset(false);
                    }}
                    className="px-3.5 py-2 min-h-[38px] bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 min-h-[38px] border border-slate-300 text-slate-700 hover:text-slate-950 dark:border-white/15 dark:text-slate-300 dark:hover:text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 min-h-[38px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 hover:text-slate-950 dark:bg-[#131822] dark:hover:bg-[#1B2230] dark:border-white/15 dark:text-slate-300 dark:hover:text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Scores</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto bg-white border border-slate-200 dark:bg-[#131822] dark:border-white/10 rounded-xl shadow-xs">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Game</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Best Mark</th>
                    <th className="py-3.5 px-4 text-right">Plays</th>
                    <th className="py-3.5 px-4 text-right">Wins</th>
                    <th className="py-3.5 px-4 text-right">Launch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/8">
                  {GAMES_CATALOG.map((g) => {
                    const r = records[g.id];
                    return (
                      <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{g.title}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{g.category}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {getBestMetricText(g.id, records)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {r.plays}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {r.wins}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onLaunchGame(g.id, false)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-amber-500 text-slate-800 hover:text-[#0A0D13] dark:bg-[#1B2230] dark:hover:bg-amber-500 dark:text-slate-200 dark:hover:text-[#0A0D13] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                          >
                            Play
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <LeaderboardModal
        open={modalGameId !== null}
        onClose={() => setModalGameId(null)}
        user={user}
        initialGameId={modalGameId ?? 'pulse-dash'}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        authBusy={authBusy}
      />

      <ControllerModal
        open={controllerModalOpen}
        onClose={() => setControllerModalOpen(false)}
      />
    </div>
  );
}
