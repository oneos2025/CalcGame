import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CloudCheck,
  Gamepad2,
  LayoutGrid,
  LogIn,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameMeta } from '../data/gamesCatalog';
import { soundEngine } from '../utils/audio';
import { sanitizePlayerName } from '../utils/cloudSync';
import { useGamepadStatus } from '../utils/gamepad';
import { useTouchControlsState } from '../utils/useTouchControls';
import { ControllerModal } from './ControllerModal';
import { GameCoverArt } from './GameCoverArt';
import { GameSvgEmblem } from './GameSvgEmblem';
import { LeaderboardModal } from './LeaderboardModal';

export type ShellPhase = 'title' | 'playing' | 'paused' | 'gameover';

export interface RunOutcome {
  score: number;
  won: boolean;
  timeMs?: number;
  summaryLabel: string;
  metrics: { label: string; value: string }[];
}

interface GameShellProps {
  game: GameMeta;
  bestScore: number;
  bestLabel?: string;
  initialAutostart?: boolean;
  user: User | null;
  authBusy: boolean;
  authModalOpen?: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRecordScore: (score: number, won: boolean, timeMs?: number) => { isNewBest: boolean; bestScore: number };
  onExit: () => void;
  onOpenHub?: () => void;
  renderGame: (helpers: {
    phase: ShellPhase;
    runId: number;
    touchControls: boolean;
    onGameOver: (outcome: RunOutcome) => void;
  }) => React.ReactNode;
}

export function GameShell({
  game,
  bestScore,
  bestLabel,
  initialAutostart = false,
  user,
  authBusy,
  authModalOpen = false,
  onSignIn,
  onSignOut,
  onRecordScore,
  onExit,
  onOpenHub,
  renderGame,
}: GameShellProps) {
  const [phase, setPhase] = useState<ShellPhase>(initialAutostart ? 'playing' : 'title');
  const [runId, setRunId] = useState(1);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [touchControls, toggleTouchControls] = useTouchControlsState();
  const [outcome, setOutcome] = useState<(RunOutcome & { isNewBest: boolean; best: number }) | null>(null);
  const [titleImgError, setTitleImgError] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [controllerModalOpen, setControllerModalOpen] = useState(false);
  const gpSummary = useGamepadStatus();

  const supportsVirtualPad =
    game.id === 'apex-circuit' ||
    game.id === 'iron-orbit' ||
    game.id === 'cinder-leap' ||
    game.id === 'serpent' ||
    game.id === 'pulse-dash' ||
    game.id === 'sky-ace' ||
    game.id === 'dune-rally' ||
    game.id === 'tunnel-rush-3d' ||
    game.id === 'tank-bastion' ||
    game.id === 'alpine-slalom' ||
    game.id === 'harbor-patrol' ||
    game.id === 'mech-arena' ||
    game.id === 'marble-labyrinth' ||
    game.id === 'star-trench';

  const phaseRef = useRef<ShellPhase>(phase);
  phaseRef.current = phase;
  const leaderboardOpenRef = useRef(leaderboardOpen);
  leaderboardOpenRef.current = leaderboardOpen;
  const controllerModalOpenRef = useRef(controllerModalOpen);
  controllerModalOpenRef.current = controllerModalOpen;
  const authModalOpenRef = useRef(authModalOpen);
  authModalOpenRef.current = authModalOpen;

  useEffect(() => {
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const startGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.play('click');
    setOutcome(null);
    setRunId((r) => r + 1);
    setPhase('playing');
  }, []);

  const restartGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.play('click');
    setOutcome(null);
    setRunId((r) => r + 1);
    setPhase('playing');
  }, []);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  const toggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setMuted(next);
  }, []);

  const handleGameOver = useCallback(
    (rawOutcome: RunOutcome) => {
      if (phaseRef.current === 'gameover') return;
      const recorded = onRecordScore(rawOutcome.score, rawOutcome.won, rawOutcome.timeMs);
      soundEngine.play(rawOutcome.won ? 'win' : 'gameover');
      setOutcome({
        ...rawOutcome,
        isNewBest: recorded.isNewBest,
        best: recorded.bestScore,
      });
      setPhase('gameover');
    },
    [onRecordScore]
  );

  // Global keyboard shortcuts for Title -> Start, Pause (Esc / P), Mute (M), Restart (R)
  useEffect(() => {
    const isTypingGamePlaying = () => game.id === 'word-vault' && phaseRef.current === 'playing';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (authModalOpenRef.current) return;
      if (controllerModalOpenRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setControllerModalOpen(false);
        }
        return;
      }
      if (leaderboardOpenRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setLeaderboardOpen(false);
        }
        return;
      }

      const key = e.key.toLowerCase();

      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }

      if (e.key === 'Escape' && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        togglePause();
        return;
      }

      if (isTypingGamePlaying()) return;

      if (key === 'p' && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        togglePause();
        return;
      }

      if (key === 'm') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (key === 'r' && (phaseRef.current === 'playing' || phaseRef.current === 'paused' || phaseRef.current === 'gameover')) {
        e.preventDefault();
        restartGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game.id, startGame, togglePause, toggleMute, restartGame]);

  return (
    <div className="fixed inset-0 bg-[#0A0D13] text-[#F3F4F6] overflow-hidden overscroll-none select-none touch-manipulation">
      {/* Live Game Stage */}
      <div className="absolute inset-0">
        {renderGame({ phase, runId, touchControls, onGameOver: handleGameOver })}
      </div>

      {/* Top-Right Utility Controls (active during playing/paused) */}
      {phase !== 'title' && (
        <div className="fixed inset-0 pointer-events-none z-20">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Back to Calculator"
              onClick={(e) => {
                e.currentTarget.blur();
                onExit();
              }}
              className="h-10 px-3 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Calculator</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Leaderboard"
              title="Leaderboard"
              onClick={(e) => {
                e.currentTarget.blur();
                setLeaderboardOpen(true);
              }}
              className="w-10 h-10 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-amber-400 inline-flex items-center justify-center cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
            </button>

            {supportsVirtualPad && (
              <button
                type="button"
                tabIndex={-1}
                aria-label={touchControls ? 'Hide Touch Controls' : 'Show Touch Controls'}
                title={touchControls ? 'Hide Touch Controls' : 'Show Touch Controls'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleTouchControls();
                }}
                className="w-10 h-10 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <Gamepad2
                  className={`w-4 h-4 ${touchControls ? 'text-amber-400' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
              title={muted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMute();
              }}
              className="w-10 h-10 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-amber-400" aria-hidden="true" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart Game [R]"
              title="Restart (R)"
              onClick={(e) => {
                e.currentTarget.blur();
                restartGame();
              }}
              className="w-10 h-10 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={phase === 'paused' ? 'Resume Game [P]' : 'Pause Game [P]'}
              title="Pause (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="w-10 h-10 bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              {phase === 'paused' ? <Play className="w-4 h-4 text-amber-400" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      )}

      {/* Title Screen Overlay */}
      {phase === 'title' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0A0D13]">
          {/* Key-art backdrop */}
          <div className="absolute inset-0 pointer-events-none">
            {game.image && !titleImgError ? (
              <img
                src={game.image}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setTitleImgError(true)}
                className="w-full h-full object-cover opacity-55"
              />
            ) : (
              <GameCoverArt
                gameId={game.id}
                accentHex={game.accentHex}
                className="w-full h-full opacity-75"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A0D13] via-[#0A0D13]/88 to-[#0A0D13]/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D13] via-transparent to-[#0A0D13]/70" />
          </div>

          <div className="relative z-10 px-6 sm:px-12 pt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-xs font-medium text-slate-200 inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Calculator</span>
              </button>
              {onOpenHub && (
                <button
                  type="button"
                  onClick={onOpenHub}
                  className="px-3.5 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>Game Hub</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs text-slate-300 tabular-nums mr-1">
                {bestLabel ?? `Best ${bestScore.toLocaleString()}`}
              </span>

              <button
                type="button"
                onClick={() => setControllerModalOpen(true)}
                className={`px-3 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  gpSummary.connected
                    ? 'border-emerald-400/40 text-emerald-300'
                    : 'border-white/15 text-slate-300'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{gpSummary.connected ? 'Pro Controller' : 'Controller'}</span>
              </button>

              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="px-3 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border border-white/15 rounded-lg text-xs font-medium text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Leaderboard</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(true)}
                  className="px-3 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border border-emerald-400/30 rounded-lg text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer max-w-[180px]"
                >
                  <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{sanitizePlayerName(user)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignIn()}
                  className="px-3.5 py-2 min-h-[40px] bg-[#151A23]/95 hover:bg-[#1E2532] border border-amber-400/40 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  <span>{authBusy ? 'Signing in...' : 'Sign in to Save'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="relative z-10 px-6 sm:px-12 max-w-2xl my-auto">
            <div className="mb-5">
              <GameSvgEmblem gameId={game.id} className="w-16 h-16" />
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white mb-4 [text-wrap:balance]">
              {game.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
              {game.description}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="px-7 py-3.5 min-h-[48px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-base font-bold rounded-lg transition-colors inline-flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 focus-visible:outline-offset-2"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>Start Game</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 px-6 sm:px-12 pb-6 text-xs sm:text-sm text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>{game.controlsSummary}</span>
            {gpSummary.connected && (
              <span className="text-emerald-300 font-medium">
                {gpSummary.isSwitchPro ? 'Switch Pro USB Active' : 'USB Controller Active'} · A Start · + Pause
              </span>
            )}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 z-40 bg-[#07090E]/80 flex items-center justify-center p-6"
        >
          <div className="w-full max-w-sm bg-[#151A23] border border-white/15 rounded-xl p-7 shadow-2xl">
            <p className="text-xs font-medium text-amber-400 mb-1">{game.title}</p>
            <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-white mb-2">
              Paused
            </h2>
            <p className="text-xs text-slate-400 mb-6">{game.controlsSummary}</p>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-3 px-4 min-h-[44px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={restartGame}
                className="w-full py-3 px-4 min-h-[44px] bg-[#1E2532] hover:bg-[#273041] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Restart Run
              </button>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="w-full py-3 px-4 min-h-[44px] bg-[#1E2532] hover:bg-[#273041] text-amber-300 text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>Leaderboard &amp; Account</span>
              </button>
              <button
                type="button"
                onClick={() => setControllerModalOpen(true)}
                className="w-full py-3 px-4 min-h-[44px] bg-[#1E2532] hover:bg-[#273041] text-slate-200 text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Controller Mapping</span>
              </button>
              {onOpenHub && (
                <button
                  type="button"
                  onClick={onOpenHub}
                  className="w-full py-3 px-4 min-h-[44px] bg-[#1E2532] hover:bg-[#273041] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LayoutGrid className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span>Game Hub</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="w-full py-3 px-4 min-h-[44px] border border-white/15 hover:border-white/30 text-slate-300 hover:text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Back to Calculator
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {phase === 'gameover' && outcome && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-modal-title"
          className="fixed inset-0 z-40 bg-[#07090E]/85 flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md bg-[#151A23] border border-white/15 rounded-xl p-7 shadow-2xl">
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-xs font-medium text-amber-400">{game.title}</p>
              {outcome.isNewBest && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                  New Best
                </span>
              )}
            </div>
            <h2 id="outcome-modal-title" className="font-display text-3xl font-bold text-white mb-1">
              {outcome.won ? 'Victory' : 'Run Complete'}
            </h2>
            <p className="text-sm text-slate-400 mb-5">{outcome.summaryLabel}</p>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {outcome.metrics.slice(0, 3).map((m) => (
                <div key={m.label} className="bg-[#0E1219] border border-white/10 rounded-lg p-3">
                  <div className="text-[11px] text-slate-400 mb-1">{m.label}</div>
                  <div className="font-mono text-lg font-bold text-white tabular-nums truncate">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            {user ? (
              <div className="mb-5 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-between text-xs text-emerald-300">
                <span className="inline-flex items-center gap-1.5">
                  <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Synced to {sanitizePlayerName(user)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(true)}
                  className="font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                >
                  Rankings
                </button>
              </div>
            ) : (
              <div className="mb-5 px-3 py-2.5 rounded-lg bg-[#0E1219] border border-amber-400/30 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-300">
                  Sign in to save progress &amp; post to leaderboard
                </span>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignIn()}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-md inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <LogIn className="w-3 h-3" aria-hidden="true" />
                  <span>{authBusy ? '...' : 'Sign in'}</span>
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="flex-1 py-3 px-4 min-h-[44px] bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="py-3 px-4 min-h-[44px] bg-[#1E2532] hover:bg-[#273041] text-amber-300 text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-4 h-4" aria-hidden="true" />
                <span>Ranks</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex-1 py-3 px-4 min-h-[44px] border border-white/15 hover:border-white/30 text-slate-200 hover:text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Back to Calculator
              </button>
            </div>
          </div>
        </div>
      )}

      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        user={user}
        initialGameId={game.id}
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
