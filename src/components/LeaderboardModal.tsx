import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CloudCheck, LogIn, LogOut, RefreshCw, Trophy, X } from 'lucide-react';
import { GAMES_CATALOG } from '../data/gamesCatalog';
import { formatRaceTime } from '../games/apex-circuit/engine';
import { fetchLeaderboardForGame, LeaderboardRow, sanitizePlayerName } from '../utils/cloudSync';
import { GameId, TIME_TRIAL_GAMES } from '../utils/scores';
import { useTheme } from '../utils/theme';

interface LeaderboardContentProps {
  user: User | null;
  selectedGameId: GameId;
  onSelectGameId: (id: GameId) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authBusy?: boolean;
  compact?: boolean;
  darkTheme?: boolean;
}

export function LeaderboardContent({
  user,
  selectedGameId,
  onSelectGameId,
  onSignIn,
  onSignOut,
  authBusy = false,
  compact = false,
  darkTheme,
}: LeaderboardContentProps) {
  const { isDark } = useTheme();
  const useDark = darkTheme ?? isDark;
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRows = useCallback(async () => {
    if (!user) {
      setRows([]);
      setErrorMsg(null);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchLeaderboardForGame(selectedGameId);
      setRows(data);
    } catch {
      setErrorMsg('Unable to load leaderboard right now.');
    } finally {
      setLoading(false);
    }
  }, [user, selectedGameId]);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const cardBg = useDark
    ? 'bg-[#0E1219] border-white/10 text-slate-100'
    : 'bg-[#F6F8FB] border-[#DCE0E8] text-slate-900';
  const mutedText = useDark ? 'text-slate-400' : 'text-slate-500';
  const selectCls = useDark
    ? 'bg-[#0E1219] border-white/15 text-white'
    : 'bg-white border-[#CFD4DF] text-slate-900';
  const rowHover = useDark ? 'border-white/8 hover:bg-white/5' : 'border-[#E5E8EE] hover:bg-slate-50';

  return (
    <div className="flex flex-col gap-3">
      {/* Account Status Bar */}
      <div className={`border rounded-xl p-3 flex items-center justify-between gap-2.5 ${cardBg}`}>
        {user ? (
          <>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-500">
                <CloudCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cloud Progress Synced</span>
              </div>
              <div className="text-xs font-semibold truncate">{sanitizePlayerName(user)}</div>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignOut()}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                useDark
                  ? 'bg-[#1B2230] hover:bg-[#252F42] text-slate-200'
                  : 'bg-white hover:bg-slate-100 border border-[#D5D9E2] text-slate-700'
              }`}
            >
              <LogOut className="w-3 h-3" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </>
        ) : (
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-xs font-semibold">Save Progress &amp; Compete</div>
              <p className={`text-[11px] leading-snug ${mutedText}`}>
                Sign in with email or Google to sync high scores across devices and unlock global leaderboards.
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignIn()}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A0D13] text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Game Selector & Refresh */}
      <div className="flex items-center gap-2">
        <label htmlFor={`lb-game-select-${compact ? 'compact' : 'modal'}`} className="sr-only">
          Select game leaderboard
        </label>
        <select
          id={`lb-game-select-${compact ? 'compact' : 'modal'}`}
          value={selectedGameId}
          onChange={(e) => onSelectGameId(e.target.value as GameId)}
          className={`flex-1 px-3 py-2 rounded-lg border text-xs font-semibold focus:outline-none focus:border-amber-400 ${selectCls}`}
        >
          {GAMES_CATALOG.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title} ({g.category})
            </option>
          ))}
        </select>

        {user && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadRows()}
            aria-label="Refresh leaderboard"
            className={`px-2.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
              useDark
                ? 'bg-[#1B2230] border-white/15 text-slate-200 hover:bg-[#242D40]'
                : 'bg-white border-[#CFD4DF] text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Leaderboard Table */}
      {!user ? (
        <div className={`border rounded-xl px-4 py-8 text-center ${cardBg}`}>
          <Trophy className="w-6 h-6 text-amber-500 mx-auto mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold mb-1">Global Leaderboard Locked</p>
          <p className={`text-[11px] max-w-[30ch] mx-auto ${mutedText}`}>
            Sign in above to view rankings and automatically submit your best scores from every game.
          </p>
        </div>
      ) : errorMsg ? (
        <div className="border border-red-400/30 bg-red-500/10 text-red-500 dark:text-red-400 rounded-xl px-3.5 py-3 text-xs">
          {errorMsg}
        </div>
      ) : loading ? (
        <div className={`border rounded-xl px-4 py-8 text-center text-xs ${cardBg} ${mutedText}`}>
          Loading standings...
        </div>
      ) : rows.length === 0 ? (
        <div className={`border rounded-xl px-4 py-8 text-center ${cardBg}`}>
          <p className="text-xs font-semibold mb-1">No scores posted yet</p>
          <p className={`text-[11px] ${mutedText}`}>
            Finish a round to claim the #1 spot on this board.
          </p>
        </div>
      ) : (
        <div
          className={`border rounded-xl overflow-hidden ${
            useDark ? 'border-white/12 bg-[#0E1219]' : 'border-[#DCE0E8] bg-white'
          } ${compact ? 'max-h-[260px]' : 'max-h-[340px]'} overflow-y-auto`}
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr
                className={`border-b text-[11px] uppercase tracking-wider ${
                  useDark ? 'border-white/10 text-slate-400' : 'border-[#E5E8EE] text-slate-500'
                }`}
              >
                <th className="py-2.5 px-3 w-10">#</th>
                <th className="py-2.5 px-2">Player</th>
                <th className="py-2.5 px-3 text-right">
                  {TIME_TRIAL_GAMES.has(selectedGameId) ? 'Best Time' : 'Best Score'}
                </th>
                <th className="py-2.5 px-3 text-right">Wins</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isMe = row.uid === user.uid;
                const rankBadge =
                  idx === 0
                    ? 'text-amber-400 font-bold'
                    : idx === 1
                    ? 'text-slate-300 font-bold'
                    : idx === 2
                    ? 'text-orange-400 font-bold'
                    : mutedText;
                const primaryMetric =
                  TIME_TRIAL_GAMES.has(selectedGameId)
                    ? row.bestTimeMs > 0
                      ? formatRaceTime(row.bestTimeMs / 1000)
                      : row.bestScore.toLocaleString()
                    : row.bestScore.toLocaleString();

                return (
                  <tr
                    key={row.entryId}
                    className={`border-b last:border-b-0 ${rowHover} ${
                      isMe ? (useDark ? 'bg-amber-500/10' : 'bg-amber-50') : ''
                    }`}
                  >
                    <td className={`py-2.5 px-3 font-mono tabular-nums ${rankBadge}`}>
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-2 font-medium truncate max-w-[140px]">
                      {row.playerName}
                      {isMe && (
                        <span className="ml-1.5 text-[10px] font-semibold text-amber-500">(You)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                      {primaryMetric}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${mutedText}`}>
                      {row.wins}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  initialGameId: GameId;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authBusy?: boolean;
}

export function LeaderboardModal({
  open,
  onClose,
  user,
  initialGameId,
  onSignIn,
  onSignOut,
  authBusy = false,
}: LeaderboardModalProps) {
  const [selectedGameId, setSelectedGameId] = useState<GameId>(initialGameId);

  useEffect(() => {
    if (open) setSelectedGameId(initialGameId);
  }, [open, initialGameId]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
      className="fixed inset-0 z-50 bg-[#07090E]/75 dark:bg-[#07090E]/85 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 text-slate-900 dark:bg-[#151A23] dark:border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl dark:text-slate-100">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            <h2 id="leaderboard-modal-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Global Leaderboard
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close leaderboard"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 dark:bg-[#1E2532] dark:hover:bg-[#2A3346] dark:text-slate-300 dark:hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <LeaderboardContent
          user={user}
          selectedGameId={selectedGameId}
          onSelectGameId={setSelectedGameId}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          authBusy={authBusy}
        />
      </div>
    </div>
  );
}
