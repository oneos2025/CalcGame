import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CloudCheck, LogIn, LogOut, RefreshCw, Trophy, X } from 'lucide-react';
import { MODULES_CATALOG } from '../data/modulesCatalog';
import { formatRaceTime } from '../engines/apex-circuit/engine';
import { BenchmarkRow, fetchBenchmarksForModule, sanitizeOperatorName } from '../utils/cloudSync';
import { ModuleId, TIMED_MODULES } from '../utils/metrics';
import { useTheme } from '../utils/theme';

interface BenchmarksContentProps {
  user: User | null;
  selectedModuleId: ModuleId;
  onSelectModuleId: (id: ModuleId) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authBusy?: boolean;
  compact?: boolean;
  darkTheme?: boolean;
}

export function BenchmarksContent({
  user,
  selectedModuleId,
  onSelectModuleId,
  onSignIn,
  onSignOut,
  authBusy = false,
  compact = false,
  darkTheme,
}: BenchmarksContentProps) {
  const { isDark } = useTheme();
  const useDark = darkTheme ?? isDark;
  const [rows, setRows] = useState<BenchmarkRow[]>([]);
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
      const data = await fetchBenchmarksForModule(selectedModuleId);
      setRows(data);
    } catch {
      setErrorMsg('Unable to load benchmarks right now.');
    } finally {
      setLoading(false);
    }
  }, [user, selectedModuleId]);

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
              <div className="text-xs font-semibold truncate">{sanitizeOperatorName(user)}</div>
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
              <div className="text-xs font-semibold">Sync Progress &amp; Benchmarks</div>
              <p className={`text-[11px] leading-snug ${mutedText}`}>
                Sign in with email or Google to sync records across devices and unlock global benchmarks.
              </p>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignIn()}
              className="px-3 py-2 studio-accent-btn disabled:opacity-50 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Module Selector & Refresh */}
      <div className="flex items-center gap-2">
        <label htmlFor={`bm-module-select-${compact ? 'compact' : 'modal'}`} className="sr-only">
          Select module benchmarks
        </label>
        <select
          id={`bm-module-select-${compact ? 'compact' : 'modal'}`}
          value={selectedModuleId}
          onChange={(e) => onSelectModuleId(e.target.value as ModuleId)}
          className={`flex-1 px-3 py-2 rounded-lg border text-xs font-semibold focus:outline-none focus:border-amber-400 ${selectCls}`}
        >
          {MODULES_CATALOG.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({m.category})
            </option>
          ))}
        </select>

        {user && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadRows()}
            aria-label="Refresh benchmarks"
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

      {/* Benchmarks Table */}
      {!user ? (
        <div className={`border rounded-xl px-4 py-8 text-center ${cardBg}`}>
          <Trophy className="w-6 h-6 studio-accent-text mx-auto mb-2" aria-hidden="true" />
          <p className="text-xs font-semibold mb-1">Global Benchmarks Locked</p>
          <p className={`text-[11px] max-w-[30ch] mx-auto ${mutedText}`}>
            Sign in above to view standings and automatically record your best results across every module.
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
          <p className="text-xs font-semibold mb-1">No entries logged yet</p>
          <p className={`text-[11px] ${mutedText}`}>
            Complete a run to set the #1 benchmark for this module.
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
                <th className="py-2.5 px-2">Operator</th>
                <th className="py-2.5 px-3 text-right">
                  {TIMED_MODULES.has(selectedModuleId) ? 'Best Time' : 'Peak Index'}
                </th>
                <th className="py-2.5 px-3 text-right">Clears</th>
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
                  TIMED_MODULES.has(selectedModuleId)
                    ? row.bestTimeMs > 0
                      ? formatRaceTime(row.bestTimeMs / 1000)
                      : row.bestValue.toLocaleString()
                    : row.bestValue.toLocaleString();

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
                      {row.memberName}
                      {isMe && (
                        <span className="ml-1.5 text-[10px] font-semibold studio-accent-text">(You)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                      {primaryMetric}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${mutedText}`}>
                      {row.clears}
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

interface BenchmarksModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  initialModuleId: ModuleId;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authBusy?: boolean;
}

export function BenchmarksModal({
  open,
  onClose,
  user,
  initialModuleId,
  onSignIn,
  onSignOut,
  authBusy = false,
}: BenchmarksModalProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<ModuleId>(initialModuleId);

  useEffect(() => {
    if (open) setSelectedModuleId(initialModuleId);
  }, [open, initialModuleId]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="benchmarks-modal-title"
      className="fixed inset-0 z-50 bg-[#07090E]/75 dark:bg-[#07090E]/85 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 text-slate-900 dark:bg-[#151A23] dark:border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl dark:text-slate-100">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 studio-accent-text" aria-hidden="true" />
            <h2 id="benchmarks-modal-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Global Benchmarks
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close benchmarks"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 dark:bg-[#1E2532] dark:hover:bg-[#2A3346] dark:text-slate-300 dark:hover:text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <BenchmarksContent
          user={user}
          selectedModuleId={selectedModuleId}
          onSelectModuleId={setSelectedModuleId}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
          authBusy={authBusy}
        />
      </div>
    </div>
  );
}
