import { useEffect, useState } from 'react';
import { Gamepad2, Usb, Vibrate, X } from 'lucide-react';
import {
  triggerGamepadRumble,
  useGamepadLiveTelemetry,
  useRumblePreference,
} from '../utils/gamepad';

interface ControllerModalProps {
  open: boolean;
  onClose: () => void;
}

const MAPPINGS: { input: string; action: string }[] = [
  { input: 'Left Stick / D-Pad', action: 'Steer, Move, Tilt, Aim Pitch/Roll, Navigate Hub' },
  { input: 'Right Stick', action: 'Manual Turret / Crosshair Aim (Tanks, Mechs, Orbit)' },
  { input: 'ZR / A Button', action: 'Throttle / Fire / Jump / Putt / Drop / Launch Game' },
  { input: 'ZL / B Button', action: 'Brake / Air Dash / Boost / Barrel Roll / Back' },
  { input: 'Y / X Buttons', action: '3D Rotate / Undo / Secondary Fire / Game Ranks' },
  { input: 'L / R Bumpers', action: 'Spin Hook / Orbit Camera / Cycle Hub Category' },
  { input: '+ (Plus) / - (Minus)', action: 'Pause / Resume (+) · Restart Run (-)' },
];

export function ControllerModal({ open, onClose }: ControllerModalProps) {
  const gp = useGamepadLiveTelemetry(open);
  const [rumbleEnabled, setRumbleEnabled] = useRumblePreference();
  const [rumblePulseNote, setRumblePulseNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeBadges = [
    { label: 'B', on: gp.b },
    { label: 'A', on: gp.a },
    { label: 'Y', on: gp.y },
    { label: 'X', on: gp.x },
    { label: 'L', on: gp.l },
    { label: 'R', on: gp.r },
    { label: 'ZL', on: gp.zl },
    { label: 'ZR', on: gp.zr },
    { label: '-', on: gp.minus },
    { label: '+', on: gp.plus },
    { label: 'L3', on: gp.l3 },
    { label: 'R3', on: gp.r3 },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="controller-modal-title"
      className="fixed inset-0 z-50 bg-[#07090E]/75 dark:bg-[#07090E]/85 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 text-slate-900 dark:bg-[#151A23] dark:border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl dark:text-slate-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <h2 id="controller-modal-title" className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Nintendo Switch Pro Controller
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                USB PC Plug-and-Play Calibration &amp; Button Guide
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close controller setup"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 dark:bg-[#1E2532] dark:hover:bg-[#2A3346] dark:text-slate-300 dark:hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Live Connection Status */}
        <div
          className={`rounded-xl border p-3.5 mb-4 flex items-center justify-between gap-3 ${
            gp.connected
              ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-400/30'
              : 'bg-slate-50 border-slate-200 dark:bg-[#0E1219] dark:border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Usb
              className={`w-4 h-4 shrink-0 ${
                gp.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {gp.connected
                  ? gp.isSwitchPro
                    ? 'Switch Pro Controller Connected (USB)'
                    : 'USB Controller Connected'
                  : 'Waiting for USB Controller...'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {gp.connected
                  ? gp.name
                  : 'Plug in via USB-C cable and press any button (A, B, L, R) to wake.'}
              </div>
            </div>
          </div>

          <span
            className={`text-[11px] font-mono font-semibold shrink-0 ${
              gp.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {gp.connected ? 'ACTIVE' : 'STANDBY'}
          </span>
        </div>

        {/* Haptic Dual-Rumble Settings */}
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E1219] px-3.5 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Vibrate className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Dual-Rumble Feedback
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {rumblePulseNote ?? 'Tactile feedback for hits, boosts, crashes & captures'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRumbleEnabled(!rumbleEnabled);
                setRumblePulseNote(!rumbleEnabled ? 'Rumble enabled' : 'Rumble muted');
                window.setTimeout(() => setRumblePulseNote(null), 1400);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                rumbleEnabled
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-300'
                  : 'bg-white border-slate-200 text-slate-600 dark:bg-[#151A23] dark:border-white/15 dark:text-slate-400'
              }`}
            >
              {rumbleEnabled ? 'Rumble On' : 'Rumble Off'}
            </button>
            <button
              type="button"
              disabled={!rumbleEnabled}
              onClick={() => {
                const sent = triggerGamepadRumble('explosion');
                setRumblePulseNote(
                  sent ? 'Pulse sent to controller!' : 'No active rumble actuator detected (connect via USB Chrome)'
                );
                window.setTimeout(() => setRumblePulseNote(null), 1800);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#0A0D13] transition-colors cursor-pointer"
            >
              Test Rumble
            </button>
          </div>
        </div>

        {/* Live Dual Stick & Button Visualizer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 bg-slate-50 dark:bg-[#0E1219] border border-slate-200 dark:border-white/10 rounded-xl p-3.5">
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#151A23] shrink-0">
              <div
                className="w-4 h-4 rounded-full bg-amber-500 absolute left-1/2 top-1/2 -ml-2 -mt-2 transition-transform duration-75"
                style={{
                  transform: `translate(${gp.lx * 18}px, ${gp.ly * 18}px)`,
                }}
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums">
              <div className="font-semibold text-slate-800 dark:text-slate-200">L Stick</div>
              <div className="text-slate-500 dark:text-slate-400">
                X {gp.lx.toFixed(2)}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Y {gp.ly.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#151A23] shrink-0">
              <div
                className="w-4 h-4 rounded-full bg-sky-500 absolute left-1/2 top-1/2 -ml-2 -mt-2 transition-transform duration-75"
                style={{
                  transform: `translate(${gp.rx * 18}px, ${gp.ry * 18}px)`,
                }}
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums">
              <div className="font-semibold text-slate-800 dark:text-slate-200">R Stick</div>
              <div className="text-slate-500 dark:text-slate-400">
                X {gp.rx.toFixed(2)}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Y {gp.ry.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 items-center">
            {activeBadges.map((b) => (
              <div
                key={b.label}
                className={`h-6 rounded text-[10px] font-mono font-bold flex items-center justify-center border transition-colors ${
                  b.on
                    ? 'bg-amber-500 border-amber-500 text-[#0A0D13]'
                    : 'bg-white border-slate-200 text-slate-500 dark:bg-[#151A23] dark:border-white/10 dark:text-slate-400'
                }`}
              >
                {b.label}
              </div>
            ))}
          </div>
        </div>

        {/* Button Mapping Reference */}
        <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#0E1219] border-b border-slate-200 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                <th className="py-2 px-3">Switch Pro Input</th>
                <th className="py-2 px-3">Game &amp; Hub Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/8">
              {MAPPINGS.map((m) => (
                <tr key={m.input}>
                  <td className="py-2 px-3 font-mono font-semibold text-slate-800 dark:text-amber-300 whitespace-nowrap">
                    {m.input}
                  </td>
                  <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{m.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
