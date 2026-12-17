import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CloudCheck,
  Gamepad2,
  LogIn,
  LogOut,
  Moon,
  Play,
  RotateCcw,
  Search,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { GAMES_CATALOG, GameCategory, GameMeta, HERO_KEYART_IMAGE } from '../data/gamesCatalog';
import { formatRaceTime } from '../games/apex-circuit/engine';
import { sanitizePlayerName } from '../utils/cloudSync';
import { subscribeGamepadActions, useGamepadStatus } from '../utils/gamepad';
import { ArcadeRecords, GameId, TIME_TRIAL_GAMES } from '../utils/scores';
import { useTheme } from '../utils/theme';
import { ControllerModal } from './ControllerModal';
import { GameCoverArt } from './GameCoverArt';
import { LeaderboardContent, LeaderboardModal } from './LeaderboardModal';

interface GameHubViewProps {
  records: ArcadeRecords;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLaunchGame: (gameId: GameId, autostart?: boolean) => void;
  onResetRecords: () => void;
  onBackToCalculator: () => void;
}

const CATEGORIES: ('All' | GameCategory)[] = [
  'All',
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
  user,
  authBusy,
  onSignIn,
  onSignOut,
  onLaunchGame,
  onResetRecords,
  onBackToCalculator,
}: GameHubViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaderboardGameId, setLeaderboardGameId] = useState<GameId>('pulse-dash');
  const [modalGameId, setModalGameId] = useState<GameId | null>(null);
  const [controllerModalOpen, setControllerModalOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [gpNavActive, setGpNavActive] = useState(false);

  const { isDark, toggleTheme } = useTheme();
  const gpSummary = useGamepadStatus();
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  const featuredGame: GameMeta =
    GAMES_CATALOG.find((g) => g.id === 'pulse-dash') ?? GAMES_CATALOG[0];

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      const catMatch = selectedCategory === 'All' || g.category === selectedCategory;
      const textMatch =
        q === '' ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q);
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
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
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
                  Twenty-four games, including sixteen 3D worlds.
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-[54ch] mb-6">
                  Dogfight in Sky Ace 3D, drift canyons in Dune Rally 3D, defend towers in Citadel Siege 3D, play online Grand Chess, or plug in a Switch Pro Controller via USB.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onLaunchGame(featuredGame.id, false)}
                    className="px-6 py-3 min-h-[44px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-sm font-bold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Play {featuredGame.title}</span>
                  </button>
                  <a
                    href="#hub-leaderboards"
                    className="px-5 py-3 min-h-[44px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 dark:bg-[#151A23] dark:hover:bg-[#1E2532] dark:border-white/15 dark:text-slate-200 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                    <span>Global Rankings</span>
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
                          ? 'bg-amber-500 text-[#0A0D13]'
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
                          className="flex-1 py-2.5 px-4 min-h-[40px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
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
