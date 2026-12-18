import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { CalculatorView } from './components/CalculatorView';
import { GameHubView } from './components/GameHubView';
import { GameShell, RunOutcome } from './components/GameShell';
import { ApexCircuitCanvas } from './components/games/ApexCircuitCanvas';
import { BubbleShooterCanvas } from './components/games/BubbleShooterCanvas';
import { CinderLeapCanvas } from './components/games/CinderLeapCanvas';
import { FourLineBoard } from './components/games/FourLineBoard';
import { GrandChessBoard } from './components/games/GrandChessBoard';
import { IronOrbitCanvas } from './components/games/IronOrbitCanvas';
import { PulseDashCanvas } from './components/games/PulseDashCanvas';
import { SerpentCanvas } from './components/games/SerpentCanvas';
import { TilesmithBoard } from './components/games/TilesmithBoard';
import { WordVaultBoard } from './components/games/WordVaultBoard';
import { GAMES_CATALOG, getGameById } from './data/gamesCatalog';
import { auth } from './firebase';
import { formatRaceTime } from './games/apex-circuit/engine';
import {
  resetUserCloudProgress,
  signOutAccount,
  syncGameOutcomeToCloud,
  syncUserProgressOnLogin,
} from './utils/cloudSync';
import { retainGamepadBridge } from './utils/gamepad';
import { parseInviteParams } from './utils/multiplayerLogic';
import { inspectRoomByCode } from './utils/multiplayerService';
import {
  applyArcadeAccentTheme,
  ArcadeThemeId,
  evaluateProgressionRun,
  isThemeUnlocked,
  loadProgression,
  ProgressionState,
  ProgressionUpdateResult,
  saveProgression,
} from './utils/progression';
import {
  ArcadeRecords,
  clearArcadeRecords,
  GameId,
  loadArcadeRecords,
  recordGameOutcome,
  saveArcadeRecords,
  TIME_TRIAL_GAMES,
} from './utils/scores';

const SkyAce3D = lazy(() => import('./components/games/SkyAce3D').then((m) => ({ default: m.SkyAce3D })));
const DuneRally3D = lazy(() => import('./components/games/DuneRally3D').then((m) => ({ default: m.DuneRally3D })));
const VortexCore3D = lazy(() => import('./components/games/VortexCore3D').then((m) => ({ default: m.VortexCore3D })));
const BastionArmor3D = lazy(() => import('./components/games/BastionArmor3D').then((m) => ({ default: m.BastionArmor3D })));
const CitadelSiege3D = lazy(() => import('./components/games/CitadelSiege3D').then((m) => ({ default: m.CitadelSiege3D })));
const FairwayLinks3D = lazy(() => import('./components/games/FairwayLinks3D').then((m) => ({ default: m.FairwayLinks3D })));
const BilliardsClub3D = lazy(() => import('./components/games/BilliardsClub3D').then((m) => ({ default: m.BilliardsClub3D })));
const BowlingAlley3D = lazy(() => import('./components/games/BowlingAlley3D').then((m) => ({ default: m.BowlingAlley3D })));
const GlacierDownhill3D = lazy(() => import('./components/games/GlacierDownhill3D').then((m) => ({ default: m.GlacierDownhill3D })));
const CrimsonWake3D = lazy(() => import('./components/games/CrimsonWake3D').then((m) => ({ default: m.CrimsonWake3D })));
const MechArena3D = lazy(() => import('./components/games/MechArena3D').then((m) => ({ default: m.MechArena3D })));
const HexaStack3D = lazy(() => import('./components/games/HexaStack3D').then((m) => ({ default: m.HexaStack3D })));
const ChronoMarble3D = lazy(() => import('./components/games/ChronoMarble3D').then((m) => ({ default: m.ChronoMarble3D })));
const NovaTrench3D = lazy(() => import('./components/games/NovaTrench3D').then((m) => ({ default: m.NovaTrench3D })));

interface ActiveSession {
  gameId: GameId;
  autostart: boolean;
  roomCode?: string | null;
  duelRoomId?: string | null;
}

function getInitialSessionFromUrl(): ActiveSession | null {
  if (typeof window === 'undefined') return null;
  const { gameId, roomCode, autostart } = parseInviteParams(window.location.search);
  const matched = getGameById(gameId);
  if (matched) {
    const isTurnInvite =
      Boolean(roomCode) &&
      !roomCode!.startsWith('DUEL-') &&
      (matched.id === 'grand-chess' || matched.id === 'four-line');
    return {
      gameId: matched.id,
      autostart: autostart || isTurnInvite,
      roomCode: isTurnInvite ? roomCode : null,
      duelRoomId: roomCode && !isTurnInvite ? roomCode : null,
    };
  }
  if (autostart) {
    return { gameId: GAMES_CATALOG[0].id, autostart: true };
  }
  return null;
}

export default function App() {
  const [records, setRecords] = useState<ArcadeRecords>(() => loadArcadeRecords());
  const [progression, setProgression] = useState<ProgressionState>(() => loadProgression());
  const [session, setSession] = useState<ActiveSession | null>(() => getInitialSessionFromUrl());
  const [hubOpen, setHubOpen] = useState(false);
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    applyArcadeAccentTheme(progression.selectedThemeId);
  }, [progression.selectedThemeId]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        void syncUserProgressOnLogin(nextUser, loadArcadeRecords())
          .then((merged) => {
            saveArcadeRecords(merged);
            setRecords(merged);
          })
          .catch(() => {
            // Keep local records if sync encounters a transient failure
          });
      }
    });
    const releaseGamepad = retainGamepadBridge();
    return () => {
      unsubAuth();
      releaseGamepad();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { gameId, roomCode } = parseInviteParams(window.location.search);
    if (!roomCode || gameId) return;
    let cancelled = false;
    void inspectRoomByCode(roomCode).then((found) => {
      if (cancelled || !found) return;
      const isTurnInvite =
        found.kind === 'chess' ||
        (found.gameId === 'four-line' && found.roomCode.startsWith('LINE-'));
      setSession({
        gameId: found.gameId,
        autostart: isTurnInvite,
        roomCode: isTurnInvite ? found.roomCode : null,
        duelRoomId: isTurnInvite ? null : found.roomCode,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenSignIn = useCallback(async () => {
    setAuthModalOpen(true);
  }, []);

  const handleAuthenticated = useCallback(async (signedInUser: User) => {
    setUser(signedInUser);
    try {
      const merged = await syncUserProgressOnLogin(signedInUser, loadArcadeRecords());
      saveArcadeRecords(merged);
      setRecords(merged);
    } catch {
      // Keep local records if sync encounters a transient failure
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleLaunchGame = useCallback((gameId: GameId, autostart = false) => {
    setSession({ gameId, autostart, roomCode: null, duelRoomId: null });
  }, []);

  const handleLaunchMultiplayerRoom = useCallback(
    (gameId: GameId, roomCode: string, mode: 'chess' | 'turn_2p' | 'score_duel') => {
      if (mode === 'chess' || mode === 'turn_2p') {
        setSession({ gameId, autostart: true, roomCode, duelRoomId: null });
      } else {
        setSession({ gameId, autostart: false, roomCode: null, duelRoomId: roomCode });
      }
    },
    []
  );

  const handleOpenGameHub = useCallback(() => {
    setSession(null);
    setHubOpen(true);
  }, []);

  const handleExitToCalculator = useCallback(() => {
    setSession(null);
    setHubOpen(false);
  }, []);

  const handleResetRecords = useCallback(() => {
    setRecords(clearArcadeRecords());
    if (auth.currentUser) {
      void resetUserCloudProgress(auth.currentUser).catch(() => {});
    }
  }, []);

  const handleSelectArcadeTheme = useCallback((themeId: ArcadeThemeId) => {
    setProgression((prev) => {
      if (!isThemeUnlocked(themeId, prev.xp)) return prev;
      const next: ProgressionState = { ...prev, selectedThemeId: themeId };
      saveProgression(next);
      return next;
    });
  }, []);

  const handleRecordScore = useCallback(
    (
      gameId: GameId,
      score: number,
      won: boolean,
      timeMs?: number
    ): { isNewBest: boolean; bestScore: number; progressionUpdate: ProgressionUpdateResult } => {
      const { records: updated, isNewBest } = recordGameOutcome(gameId, score, won, timeMs);
      setRecords(updated);
      const currentProg = loadProgression();
      const progressionUpdate = evaluateProgressionRun(currentProg, updated, {
        gameId,
        score,
        won,
      });
      saveProgression(progressionUpdate.nextState);
      setProgression(progressionUpdate.nextState);
      if (auth.currentUser) {
        void syncGameOutcomeToCloud(auth.currentUser, gameId, updated).catch(() => {});
      }
      return {
        isNewBest,
        bestScore: updated[gameId].bestScore,
        progressionUpdate,
      };
    },
    []
  );

  const activeGame = session ? getGameById(session.gameId) ?? GAMES_CATALOG[0] : null;
  const activeRecord = activeGame ? records[activeGame.id] : null;
  const bestScore = activeRecord ? activeRecord.bestScore : 0;
  const bestLabel =
    activeGame && TIME_TRIAL_GAMES.has(activeGame.id) && activeRecord
      ? activeRecord.bestTimeMs
        ? `Best ${formatRaceTime(activeRecord.bestTimeMs / 1000)}`
        : 'No Time'
      : undefined;

  return (
    <>
      {session && activeGame ? (
        <GameShell
          game={activeGame}
          bestScore={bestScore}
          bestLabel={bestLabel}
          initialAutostart={session.autostart}
          activeDuelRoomId={session.duelRoomId ?? null}
          onAttachDuelRoom={(roomId) =>
            setSession((prev) => (prev ? { ...prev, duelRoomId: roomId } : prev))
          }
          user={user}
          authBusy={authBusy}
          authModalOpen={authModalOpen}
          onSignIn={handleOpenSignIn}
          onSignOut={handleSignOut}
          onRecordScore={(score, won, timeMs) => handleRecordScore(activeGame.id, score, won, timeMs)}
          onExit={handleExitToCalculator}
          onOpenHub={handleOpenGameHub}
          renderGame={({ phase, runId, touchControls, onGameOver }: { phase: 'title' | 'playing' | 'paused' | 'gameover'; runId: number; touchControls: boolean; onGameOver: (outcome: RunOutcome) => void }) => {
            const lazyFallback = (
              <div className="w-full h-full flex items-center justify-center bg-[#0A0D13] text-xs font-medium text-slate-400">
                Loading 3D engine...
              </div>
            );
            switch (activeGame.id) {
              case 'iron-orbit':
                return <IronOrbitCanvas phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />;
              case 'cinder-leap':
                return <CinderLeapCanvas phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />;
              case 'tilesmith':
                return (
                  <TilesmithBoard
                    phase={phase}
                    runId={runId}
                    bestScore={bestScore}
                    onGameOver={onGameOver}
                  />
                );
              case 'four-line':
                return (
                  <FourLineBoard
                    phase={phase}
                    runId={runId}
                    initialRoomCode={session.roomCode}
                    onGameOver={onGameOver}
                    onRequestSignIn={handleOpenSignIn}
                  />
                );
              case 'apex-circuit':
                return <ApexCircuitCanvas phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />;
              case 'prism-pop':
                return <BubbleShooterCanvas phase={phase} runId={runId} onGameOver={onGameOver} />;
              case 'serpent':
                return <SerpentCanvas phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />;
              case 'word-vault':
                return <WordVaultBoard phase={phase} runId={runId} onGameOver={onGameOver} />;
              case 'pulse-dash':
                return <PulseDashCanvas phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />;
              case 'grand-chess':
                return (
                  <GrandChessBoard
                    phase={phase}
                    runId={runId}
                    initialRoomCode={session.roomCode}
                    onGameOver={onGameOver}
                    onRequestSignIn={handleOpenSignIn}
                  />
                );
              case 'sky-ace':
                return (
                  <Suspense fallback={lazyFallback}>
                    <SkyAce3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'dune-rally':
                return (
                  <Suspense fallback={lazyFallback}>
                    <DuneRally3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'tunnel-rush-3d':
                return (
                  <Suspense fallback={lazyFallback}>
                    <VortexCore3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'tank-bastion':
                return (
                  <Suspense fallback={lazyFallback}>
                    <BastionArmor3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'voxel-tower':
                return (
                  <Suspense fallback={lazyFallback}>
                    <CitadelSiege3D phase={phase} runId={runId} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'golf-links':
                return (
                  <Suspense fallback={lazyFallback}>
                    <FairwayLinks3D phase={phase} runId={runId} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'billiards-club':
                return (
                  <Suspense fallback={lazyFallback}>
                    <BilliardsClub3D phase={phase} runId={runId} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'bowling-alley':
                return (
                  <Suspense fallback={lazyFallback}>
                    <BowlingAlley3D phase={phase} runId={runId} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'alpine-slalom':
                return (
                  <Suspense fallback={lazyFallback}>
                    <GlacierDownhill3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'harbor-patrol':
                return (
                  <Suspense fallback={lazyFallback}>
                    <CrimsonWake3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'mech-arena':
                return (
                  <Suspense fallback={lazyFallback}>
                    <MechArena3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'cube-cascade':
                return (
                  <Suspense fallback={lazyFallback}>
                    <HexaStack3D phase={phase} runId={runId} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'marble-labyrinth':
                return (
                  <Suspense fallback={lazyFallback}>
                    <ChronoMarble3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
              case 'star-trench':
                return (
                  <Suspense fallback={lazyFallback}>
                    <NovaTrench3D phase={phase} runId={runId} touchControls={touchControls} onGameOver={onGameOver} />
                  </Suspense>
                );
            }
          }}
        />
      ) : hubOpen ? (
        <GameHubView
          records={records}
          progression={progression}
          user={user}
          authBusy={authBusy}
          onSignIn={handleOpenSignIn}
          onSignOut={handleSignOut}
          onLaunchGame={handleLaunchGame}
          onLaunchMultiplayerRoom={handleLaunchMultiplayerRoom}
          onSelectTheme={handleSelectArcadeTheme}
          onResetRecords={handleResetRecords}
          onBackToCalculator={handleExitToCalculator}
        />
      ) : (
        <CalculatorView
          authModalOpen={authModalOpen}
          onOpenGameHub={handleOpenGameHub}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </>
  );
}
