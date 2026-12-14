import { useCallback, useState } from 'react';
import { CalculatorView } from './components/CalculatorView';
import { GameShell, RunOutcome } from './components/GameShell';
import { ApexCircuitCanvas } from './components/games/ApexCircuitCanvas';
import { BubbleShooterCanvas } from './components/games/BubbleShooterCanvas';
import { CinderLeapCanvas } from './components/games/CinderLeapCanvas';
import { FourLineBoard } from './components/games/FourLineBoard';
import { IronOrbitCanvas } from './components/games/IronOrbitCanvas';
import { SerpentCanvas } from './components/games/SerpentCanvas';
import { TilesmithBoard } from './components/games/TilesmithBoard';
import { WordVaultBoard } from './components/games/WordVaultBoard';
import { GAMES_CATALOG, getGameById } from './data/gamesCatalog';
import { formatRaceTime } from './games/apex-circuit/engine';
import {
  ArcadeRecords,
  clearArcadeRecords,
  GameId,
  loadArcadeRecords,
  recordGameOutcome,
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

  const handleLaunchGame = useCallback((gameId: GameId, autostart = false) => {
    setSession({ gameId, autostart });
  }, []);

  const handleExitGame = useCallback(() => {
    setSession(null);
  }, []);

  const handleResetRecords = useCallback(() => {
    setRecords(clearArcadeRecords());
  }, []);

  const handleRecordScore = useCallback(
    (gameId: GameId, score: number, won: boolean, timeMs?: number) => {
      const { records: updated, isNewBest } = recordGameOutcome(gameId, score, won, timeMs);
      setRecords(updated);
      return {
        isNewBest,
        bestScore: updated[gameId].bestScore,
      };
    },
    []
  );

  if (session) {
    const activeGame = getGameById(session.gameId) ?? GAMES_CATALOG[0];
    const activeRecord = records[activeGame.id];
    const bestScore = activeRecord.bestScore;
    const bestLabel =
      activeGame.id === 'apex-circuit'
        ? activeRecord.bestTimeMs
          ? `Best ${formatRaceTime(activeRecord.bestTimeMs / 1000)}`
          : 'No Time'
        : undefined;

    return (
      <GameShell
        game={activeGame}
        bestScore={bestScore}
        bestLabel={bestLabel}
        initialAutostart={session.autostart}
        onRecordScore={(score, won, timeMs) => handleRecordScore(activeGame.id, score, won, timeMs)}
        onExit={handleExitGame}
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
          }
        }}
      />
    );
  }

  return (
    <CalculatorView
      records={records}
      onLaunchGame={handleLaunchGame}
      onResetRecords={handleResetRecords}
    />
  );
}
