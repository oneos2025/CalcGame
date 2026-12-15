import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { CloudCheck, Delete, LayoutGrid, LogIn, LogOut, Play, RotateCcw, Trash2, Trophy } from 'lucide-react';
import { GAMES_CATALOG } from '../data/gamesCatalog';
import {
  BinaryOperator,
  CalculatorState,
  createCalculatorState,
  inputBackspace,
  inputClearAll,
  inputClearEntry,
  inputDecimal,
  inputDigit,
  inputEquals,
  inputOperator,
  inputPi,
  inputUnary,
  memoryOp,
} from '../utils/calculator';
import { sanitizePlayerName } from '../utils/cloudSync';
import { ArcadeRecords, GameId } from '../utils/scores';
import { LeaderboardContent } from './LeaderboardModal';

interface CalculatorViewProps {
  records: ArcadeRecords;
  user: User | null;
  authBusy: boolean;
  authModalOpen?: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLaunchGame: (gameId: GameId, autostart?: boolean) => void;
  onOpenGameHub: () => void;
  onResetRecords: () => void;
}

type CalcMode = 'standard' | 'scientific';
type SidePanelTab = 'tape' | 'modules';
type ModulesSubTab = 'games' | 'leaderboard';

export function CalculatorView({
  records,
  user,
  authBusy,
  authModalOpen = false,
  onSignIn,
  onSignOut,
  onLaunchGame,
  onOpenGameHub,
  onResetRecords,
}: CalculatorViewProps) {
  const [calc, setCalc] = useState<CalculatorState>(() => createCalculatorState());
  const [mode, setMode] = useState<CalcMode>('standard');
  const [sideTab, setSideTab] = useState<SidePanelTab>('tape');
  const [modulesView, setModulesView] = useState<ModulesSubTab>('games');
  const [leaderboardGameId, setLeaderboardGameId] = useState<GameId>('pulse-dash');
  const [confirmReset, setConfirmReset] = useState(false);
  const lastHandledUnlockRef = useRef(0);

  useEffect(() => {
    if (calc.unlockTriggerCount > lastHandledUnlockRef.current) {
      lastHandledUnlockRef.current = calc.unlockTriggerCount;
      onOpenGameHub();
    }
  }, [calc.unlockTriggerCount, onOpenGameHub]);

  const applyCalc = useCallback((updater: (prev: CalculatorState) => CalculatorState) => {
    setCalc((prev) => updater(prev));
  }, []);

  const handleDigit = useCallback((d: string) => applyCalc((s) => inputDigit(s, d)), [applyCalc]);
  const handleOp = useCallback((op: BinaryOperator) => applyCalc((s) => inputOperator(s, op)), [applyCalc]);
  const handleEquals = useCallback(() => applyCalc((s) => inputEquals(s)), [applyCalc]);

  // Full keyboard support for calculator operations
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (authModalOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        applyCalc(inputDecimal);
      } else if (e.key === '+') {
        e.preventDefault();
        handleOp('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOp('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOp('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOp('÷');
      } else if (e.key === '%') {
        e.preventDefault();
        applyCalc((s) => inputUnary(s, 'pct'));
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        applyCalc(inputBackspace);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        applyCalc(inputClearAll);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyCalc, authModalOpen, handleDigit, handleEquals, handleOp]);

  const clearTapeOnly = () => {
    setCalc((prev) => ({ ...prev, tape: [], nextTapeId: 1 }));
  };

  return (
    <div className="min-h-screen bg-[#EEF0F4] text-[#181B20] flex flex-col touch-manipulation">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-[#D5D9E2] bg-white/95 sticky top-0 z-20">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-[#181B20] whitespace-nowrap shrink-0"
          >
            Calculator
          </a>

          <nav aria-label="Calculator Navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setMode('standard')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'standard' ? 'text-slate-950 underline underline-offset-4' : ''
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => setMode('scientific')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'scientific' ? 'text-slate-950 underline underline-offset-4' : ''
              }`}
            >
              Scientific
            </button>
            <button
              type="button"
              onClick={() => setSideTab('tape')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sideTab === 'tape' ? 'text-slate-950 underline underline-offset-4' : ''
              }`}
            >
              Tape
            </button>
            <button
              type="button"
              onClick={() => setSideTab('modules')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sideTab === 'modules' ? 'text-slate-950 underline underline-offset-4' : ''
              }`}
            >
              Modules
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSideTab((prev) => (prev === 'modules' ? 'tape' : 'modules'));
              }}
              className="md:hidden px-3 py-2 min-h-[38px] bg-[#F1F3F6] hover:bg-[#E4E7EE] text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sideTab === 'modules' ? 'Tape' : 'Modules'}
            </button>
            <button
              type="button"
              onClick={() => applyCalc(inputClearAll)}
              className="px-3.5 sm:px-4 py-2 min-h-[38px] sm:min-h-[40px] bg-[#1D222B] hover:bg-[#2A313E] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset AC
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Calculator Bench */}
      <main id="top" className="flex-1 w-full max-w-[1040px] mx-auto px-3 sm:px-6 py-4 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          {/* Left Column: Tactile Precision Calculator Instrument */}
          <section
            aria-label="Calculator Keypad"
            className="lg:col-span-7 bg-white border border-[#D5D9E2] rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col"
          >
            {/* Mode Header */}
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] border border-[#DFE3EB] rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('standard')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'standard' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setMode('scientific')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'scientific' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Scientific
                </button>
              </div>

              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {calc.memory !== 0 ? `M = ${calc.memory}` : 'DEG · DEC'}
              </span>
            </div>

            {/* Recessed LCD Readout */}
            <div className="bg-[#1B2028] border border-[#11151B] rounded-xl px-5 py-4 mb-5 text-right shadow-inner">
              <div className="min-h-[20px] flex items-center justify-between gap-3 text-xs font-mono text-slate-400 mb-1">
                <span className="font-semibold text-orange-400">{calc.memory !== 0 ? 'M' : ''}</span>
                <span data-testid="calc-expression" className="truncate tabular-nums">
                  {calc.expression || '\u00A0'}
                </span>
              </div>
              <output
                data-testid="calc-display"
                aria-live="polite"
                className="block font-mono text-4xl sm:text-5xl font-semibold text-[#F8FAFC] tabular-nums tracking-tight overflow-x-auto whitespace-nowrap"
              >
                {calc.display}
              </output>
            </div>

            {/* Memory Register Row */}
            <div className="grid grid-cols-5 gap-2 mb-2.5">
              {(['MC', 'MR', 'M+', 'M-'] as const).map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => applyCalc((s) => memoryOp(s, mKey))}
                  className="h-10 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-lg font-mono text-xs font-semibold text-slate-700 transition-all cursor-pointer"
                >
                  {mKey}
                </button>
              ))}
              <button
                type="button"
                aria-label="Clear Entry"
                onClick={() => applyCalc(inputClearEntry)}
                className="h-10 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-lg font-mono text-xs font-semibold text-slate-700 transition-all cursor-pointer"
              >
                CE
              </button>
            </div>

            {/* Optional Scientific Row */}
            {mode === 'scientific' && (
              <div className="grid grid-cols-4 gap-2.5 mb-2.5">
                <button
                  type="button"
                  aria-label="Square Root"
                  onClick={() => applyCalc((s) => inputUnary(s, 'sqrt'))}
                  className="h-12 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-sm font-medium text-slate-800 transition-all cursor-pointer"
                >
                  √x
                </button>
                <button
                  type="button"
                  aria-label="Square"
                  onClick={() => applyCalc((s) => inputUnary(s, 'sq'))}
                  className="h-12 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-sm font-medium text-slate-800 transition-all cursor-pointer"
                >
                  x²
                </button>
                <button
                  type="button"
                  aria-label="Reciprocal"
                  onClick={() => applyCalc((s) => inputUnary(s, 'inv'))}
                  className="h-12 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-sm font-medium text-slate-800 transition-all cursor-pointer"
                >
                  1/x
                </button>
                <button
                  type="button"
                  aria-label="Pi"
                  onClick={() => applyCalc(inputPi)}
                  className="h-12 bg-[#F4F6F9] hover:bg-[#E7EBF1] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-sm font-medium text-slate-800 transition-all cursor-pointer"
                >
                  π
                </button>
              </div>
            )}

            {/* Main 4x5 Arithmetic Keypad */}
            <div className="grid grid-cols-4 gap-2.5 flex-1">
              <button
                type="button"
                aria-label="All Clear"
                onClick={() => applyCalc(inputClearAll)}
                className="h-14 bg-[#E6E9EF] hover:bg-[#DADEE7] active:scale-[0.98] border border-[#CFD4DF] rounded-xl text-base font-semibold text-slate-800 transition-all cursor-pointer"
              >
                AC
              </button>
              <button
                type="button"
                aria-label="Backspace"
                onClick={() => applyCalc(inputBackspace)}
                className="h-14 bg-[#E6E9EF] hover:bg-[#DADEE7] active:scale-[0.98] border border-[#CFD4DF] rounded-xl text-base font-semibold text-slate-800 flex items-center justify-center transition-all cursor-pointer"
              >
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Percent"
                onClick={() => applyCalc((s) => inputUnary(s, 'pct'))}
                className="h-14 bg-[#E6E9EF] hover:bg-[#DADEE7] active:scale-[0.98] border border-[#CFD4DF] rounded-xl font-mono text-lg font-semibold text-slate-800 transition-all cursor-pointer"
              >
                %
              </button>
              <OperatorButton op="÷" active={calc.pendingOp === '÷' && calc.overwriteDisplay} onClick={() => handleOp('÷')} />

              {['7', '8', '9'].map((d) => (
                <DigitButton key={d} digit={d} onClick={() => handleDigit(d)} />
              ))}
              <OperatorButton op="×" active={calc.pendingOp === '×' && calc.overwriteDisplay} onClick={() => handleOp('×')} />

              {['4', '5', '6'].map((d) => (
                <DigitButton key={d} digit={d} onClick={() => handleDigit(d)} />
              ))}
              <OperatorButton op="-" active={calc.pendingOp === '-' && calc.overwriteDisplay} onClick={() => handleOp('-')} />

              {['1', '2', '3'].map((d) => (
                <DigitButton key={d} digit={d} onClick={() => handleDigit(d)} />
              ))}
              <OperatorButton op="+" active={calc.pendingOp === '+' && calc.overwriteDisplay} onClick={() => handleOp('+')} />

              <button
                type="button"
                aria-label="Toggle Sign"
                onClick={() => applyCalc((s) => inputUnary(s, 'neg'))}
                className="h-14 bg-[#F9FAFB] hover:bg-[#EEF1F5] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-lg font-medium text-slate-800 transition-all cursor-pointer"
              >
                ±
              </button>
              <DigitButton digit="0" onClick={() => handleDigit('0')} />
              <button
                type="button"
                aria-label="Decimal Point"
                onClick={() => applyCalc(inputDecimal)}
                className="h-14 bg-[#F9FAFB] hover:bg-[#EEF1F5] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-xl font-semibold text-slate-900 transition-all cursor-pointer"
              >
                .
              </button>
              <button
                type="button"
                aria-label="Equals"
                onClick={handleEquals}
                className="h-14 bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white rounded-xl font-mono text-2xl font-semibold shadow-sm transition-all cursor-pointer"
              >
                =
              </button>
            </div>
          </section>

          {/* Right Column: Calculation Tape & Built-In Modules */}
          <aside className="lg:col-span-5 bg-white border border-[#D5D9E2] rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col min-h-[460px]">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5E8EE] mb-4">
              <div
                role="tablist"
                aria-label="Calculator side panel"
                className="flex items-center gap-1 p-1 bg-[#F1F3F6] border border-[#DFE3EB] rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'tape'}
                  onClick={() => setSideTab('tape')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    sideTab === 'tape' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tape
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'modules'}
                  onClick={() => setSideTab('modules')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    sideTab === 'modules' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Modules
                </button>
              </div>

              {sideTab === 'tape' ? (
                <button
                  type="button"
                  onClick={clearTapeOnly}
                  disabled={calc.tape.length === 0}
                  aria-label="Clear calculation tape"
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              ) : confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetRecords();
                      setConfirmReset(false);
                    }}
                    className="px-2.5 py-1 bg-red-600 text-white text-xs font-medium rounded cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 border border-slate-300 text-slate-700 text-xs rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Scores</span>
                </button>
              )}
            </div>

            {sideTab === 'tape' ? (
              <div className="flex-1 flex flex-col">
                {calc.tape.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-10">
                    <p className="text-sm font-medium text-slate-700 mb-1">Calculation tape is empty</p>
                    <p className="text-xs text-slate-500 max-w-[28ch] leading-relaxed">
                      Use the keypad or keyboard to compute values. Previous results appear here for quick recall.
                    </p>
                  </div>
                ) : (
                  <ul data-testid="calc-tape" className="divide-y divide-[#ECEFF4] overflow-y-auto max-h-[360px] flex-1">
                    {calc.tape.map((entry) => (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setCalc((prev) => ({
                              ...prev,
                              display: entry.result,
                              overwriteDisplay: true,
                              hasError: false,
                            }))
                          }
                          className="w-full py-2.5 px-2 text-right hover:bg-[#F6F8FB] rounded transition-colors cursor-pointer"
                        >
                          <div className="font-mono text-xs text-slate-500 tabular-nums">{entry.expression} =</div>
                          <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                            {entry.result}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-3 mt-3 border-t border-[#E5E8EE] flex items-center justify-between text-[11px] text-slate-400">
                  <span>Keyboard: 0–9, + - * /, Enter, Esc</span>
                  <button
                    type="button"
                    onClick={onOpenGameHub}
                    className="text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
                  >
                    2048 =
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onOpenGameHub}
                  className="w-full py-2 px-3 bg-[#1D222B] hover:bg-orange-600 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Full Game Hub</span>
                </button>

                {/* Modules Sub-Navigation & Account Sync */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] border border-[#DFE3EB] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setModulesView('games')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        modulesView === 'games'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Games
                    </button>
                    <button
                      type="button"
                      onClick={() => setModulesView('leaderboard')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer ${
                        modulesView === 'leaderboard'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Trophy className="w-3 h-3 text-amber-600" aria-hidden="true" />
                      <span>Leaderboard</span>
                    </button>
                  </div>

                  {user ? (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 truncate max-w-[115px]">
                        <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{sanitizePlayerName(user)}</span>
                      </span>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void onSignOut()}
                        title="Sign out"
                        aria-label="Sign out"
                        className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onSignIn()}
                      className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#0A0D13] text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <LogIn className="w-3 h-3" aria-hidden="true" />
                      <span>{authBusy ? '...' : 'Sign in'}</span>
                    </button>
                  )}
                </div>

                {modulesView === 'games' ? (
                  <div className="divide-y divide-[#ECEFF4] flex-1 overflow-y-auto max-h-[355px] pr-1">
                    {GAMES_CATALOG.map((game) => {
                      const stat = records[game.id];
                      const statLabel =
                        game.id === 'apex-circuit'
                          ? stat.bestTimeMs
                            ? `Best ${(stat.bestTimeMs / 1000).toFixed(2)}s`
                            : 'No Time'
                          : `Best ${stat.bestScore.toLocaleString()}`;
                      return (
                        <div key={game.id} className="py-3 flex items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-0.5">
                              <span>{game.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{statLabel}</span>
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 truncate">{game.title}</h3>
                            <p className="text-xs text-slate-500 truncate">{game.tagline}</p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              aria-label={`${game.title} leaderboard`}
                              title="View Leaderboard"
                              onClick={() => {
                                setLeaderboardGameId(game.id);
                                setModulesView('leaderboard');
                              }}
                              className="p-2 min-h-[38px] bg-[#F4F6F9] hover:bg-[#E7EBF1] border border-[#DCE0E8] text-amber-600 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onLaunchGame(game.id, false)}
                              className="px-3.5 py-2 min-h-[38px] bg-[#1D222B] hover:bg-orange-600 text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>Play</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <LeaderboardContent
                    user={user}
                    selectedGameId={leaderboardGameId}
                    onSelectGameId={setLeaderboardGameId}
                    onSignIn={onSignIn}
                    onSignOut={onSignOut}
                    authBusy={authBusy}
                    compact
                  />
                )}
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

function DigitButton({ digit, onClick }: { digit: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-14 bg-[#F9FAFB] hover:bg-[#EEF1F5] active:scale-[0.98] border border-[#DCE0E8] rounded-xl font-mono text-xl font-semibold text-slate-900 transition-all cursor-pointer"
    >
      {digit}
    </button>
  );
}

function OperatorButton({
  op,
  active,
  onClick,
}: {
  op: BinaryOperator;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-14 active:scale-[0.98] border rounded-xl font-mono text-xl font-semibold transition-all cursor-pointer ${
        active
          ? 'bg-orange-600 text-white border-orange-600'
          : 'bg-[#F0F2F6] hover:bg-[#E3E7EE] text-orange-600 border-[#D6DBE5]'
      }`}
    >
      {op}
    </button>
  );
}
