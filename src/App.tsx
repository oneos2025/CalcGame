import { useCallback, useEffect, useState } from 'react';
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
import {
  ArcadeRecords,
  clearArcadeRecords,
  GameId,
  loadArcadeRecords,
  recordGameOutcome,
  saveArcadeRecords,
} from './utils/scores';

interface ActiveSession {
  gameId: GameId;
  autostart: boolean;
}

function getInitialSessionFromUrl(): ActiveSession | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const gameParam = params.get('game');
  const matched = getGameById(gameParam);
  if (matched) {
    return { gameId: matched.id, autostart };
  }
  if (autostart) {
    return { gameId: GAMES_CATALOG[0].id, autostart: true };
  }
  return null;
}

export default function App() {
  const [records, setRecords] = useState<ArcadeRecords>(() => loadArcadeRecords());
  const [session, setSession] = useState<ActiveSession | null>(() => getInitialSessionFromUrl());
  const [hubOpen, setHubOpen] = useState(false);
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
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
    return unsub;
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
    setSession({ gameId, autostart });
  }, []);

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

  const handleRecordScore = useCallback(
    (gameId: GameId, score: number, won: boolean, timeMs?: number) => {
      const { records: updated, isNewBest } = recordGameOutcome(gameId, score, won, timeMs);
      setRecords(updated);
      if (auth.currentUser) {
        void syncGameOutcomeToCloud(auth.currentUser, gameId, updated).catch(() => {});
      }
      return {
        isNewBest,
        bestScore: updated[gameId].bestScore,
      };
    },
    []
  );

  const activeGame = session ? getGameById(session.gameId) ?? GAMES_CATALOG[0] : null;
  const activeRecord = activeGame ? records[activeGame.id] : null;
  const bestScore = activeRecord ? activeRecord.bestScore : 0;
  const bestLabel =
    activeGame?.id === 'apex-circuit' && activeRecord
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
          user={user}
          authBusy={authBusy}
          authModalOpen={authModalOpen}
          onSignIn={handleOpenSignIn}
          onSignOut={handleSignOut}
          onRecordScore={(score, won, timeMs) => handleRecordScore(activeGame.id, score, won, timeMs)}
          onExit={handleExitToCalculator}
          onOpenHub={handleOpenGameHub}
          renderGame={({ phase, runId, touchControls, onGameOver }: { phase: 'title' | 'playing' | 'paused' | 'gameover'; runId: number; touchControls: boolean; onGameOver: (outcome: RunOutcome) => void }) => {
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
                return <FourLineBoard phase={phase} runId={runId} onGameOver={onGameOver} />;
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
                    onGameOver={onGameOver}
                    onRequestSignIn={handleOpenSignIn}
                  />
                );
            }
          }}
        />
      ) : hubOpen ? (
        <GameHubView
          records={records}
          user={user}
          authBusy={authBusy}
          onSignIn={handleOpenSignIn}
          onSignOut={handleSignOut}
          onLaunchGame={handleLaunchGame}
          onResetRecords={handleResetRecords}
          onBackToCalculator={handleExitToCalculator}
        />
      ) : (
        <CalculatorView
          records={records}
          user={user}
          authBusy={authBusy}
          authModalOpen={authModalOpen}
          onSignIn={handleOpenSignIn}
          onSignOut={handleSignOut}
          onLaunchGame={handleLaunchGame}
          onOpenGameHub={handleOpenGameHub}
          onResetRecords={handleResetRecords}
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
