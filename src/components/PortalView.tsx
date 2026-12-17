import { useMemo, useState } from 'react';
import { ArrowUpRight, RotateCcw, Search, X } from 'lucide-react';
import { GAMES_CATALOG, GameCategory, GameMeta } from '../data/gamesCatalog';
import { ArcadeRecords, GameId } from '../utils/scores';
import { GameCoverArt } from './GameCoverArt';

interface PortalViewProps {
  records: ArcadeRecords;
  onLaunchGame: (gameId: GameId, autostart?: boolean) => void;
  onResetRecords: () => void;
}

const CATEGORIES: { id: 'All' | GameCategory; label: string }[] = [
  { id: 'All', label: 'All Plates' },
  { id: 'Action', label: 'Kinetics' },
  { id: 'Arcade', label: 'Spatial' },
  { id: 'Puzzle', label: 'Combinatorics' },
  { id: 'Strategy', label: 'Game Theory' },
  { id: 'Racing', label: 'Time Trial' },
];

const DISCIPLINE_LABEL: Record<GameCategory, string> = {
  Action: 'Kinetics',
  Arcade: 'Spatial Traversal',
  Puzzle: 'Combinatorics',
  Strategy: 'Game Theory',
  Racing: 'Circuit Telemetry',
};

const PLATE_CAPTION: Record<GameId, string> = {
  'iron-orbit': 'Plate I — Orbital vector field and reactive trajectory simulation.',
  'cinder-leap': 'Plate II — Elevation study across segmented masonry silhouettes.',
  tilesmith: 'Plate III — Weighted brass and anodized aluminum 4x4 grid study.',
  'four-line': 'Plate IV — Walnut vertical matrix with alternating decision heuristics.',
  'apex-circuit': 'Plate V — Three-lap tarmac circuit time trial with lateral drift dynamics.',
  'prism-pop': 'Plate VI — Hexagonal prismatic lattice with reflective trajectory geometry.',
  serpent: 'Plate VII — Discrete 20x20 grid traversal with wrap-topology toggle.',
  'word-vault': 'Plate VIII — Five-letter lexical deduction matrix.',
  'pulse-dash': 'Plate IX — Synchronous velocity traversal across polyhedral hazard courses.',
  'grand-chess': 'Plate X — Staunton timber and brass tournament board with networked state.',
  'sky-ace': 'Plate XI — Twin-boom aviation dogfight telemetry across volcanic archipelago.',
  'dune-rally': 'Plate XII — Desert off-road suspension rally across sweeping red canyon dunes.',
  'tunnel-rush-3d': 'Plate XIII — High-velocity cylindrical hyper-core phase alignment study.',
  'tank-bastion': 'Plate XIV — Heavy armored turret trajectory and destructible fortress ballistics.',
  'voxel-tower': 'Plate XV — Tactile bastion turret defense across dual-lane terraced citadel.',
  'golf-links': 'Plate XVI — Elevated fairway putting and drive arc mechanics over timbered greens.',
  'billiards-club': 'Plate XVII — Eight-ball felt conservation of momentum and English cushion bank study.',
  'bowling-alley': 'Plate XVIII — Ten-pin hardwood lane rotation and rigid-body scatter physics.',
  'alpine-slalom': 'Plate XIX — Giant slalom edge carving down pine-lined glacier switchbacks.',
  'harbor-patrol': 'Plate XX — Naval hydrofoil wake patrol through floating coastal buoy slalom.',
  'mech-arena': 'Plate XXI — Articulated heavy bipedal combat chassis arena escalation.',
  'cube-cascade': 'Plate XXII — Three-dimensional falling polycube elevation and planar clearing.',
  'marble-labyrinth': 'Plate XXIII — Gimbaled hardwood labyrinth balancing torque and pitfall inertia.',
  'star-trench': 'Plate XXIV — Orbital trench interceptor gauntlet with deflector turret fire.',
};

function ResilientPlate({
  src,
  alt,
  gameId,
  className = '',
}: {
  src: string;
  alt: string;
  gameId: GameId;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <GameCoverArt gameId={gameId} className={className} />;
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

export function PortalView({ records, onLaunchGame, onResetRecords }: PortalViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Use the minimalist brass/walnut study as the lead editorial photograph so the page reads as a design journal
  const leadStudy = GAMES_CATALOG.find((g) => g.id === 'tilesmith') ?? GAMES_CATALOG[0];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      const catMatch = selectedCategory === 'All' || g.category === selectedCategory;
      const discipline = DISCIPLINE_LABEL[g.category].toLowerCase();
      const textMatch =
        q === '' ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        discipline.includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, searchQuery]);

  const totalSessions = Object.values(records).reduce((acc, r) => acc + r.plays, 0);
  const topRecordItem = (Object.keys(records) as GameId[]).reduce<GameMeta | null>((best, id) => {
    const g = GAMES_CATALOG.find((item) => item.id === id);
    if (!g || records[id].bestScore === 0) return best;
    if (!best || records[id].bestScore > records[best.id].bestScore) return g;
    return best;
  }, null);

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-stone-200 bg-[#FBF9F5]/95 sticky top-0 z-30">
        <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-stone-700 focus-visible:outline-offset-4 rounded"
          >
            Pavilion
          </a>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8 text-sm text-stone-600">
            <a
              href="#monograph"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Monograph
            </a>
            <a
              href="#archive"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Archive
            </a>
            <a
              href="#ledger"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Session Ledger
            </a>
            <a
              href="#colophon"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Colophon
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLaunchGame(leadStudy.id, true)}
              className="px-4 py-2 min-h-[40px] bg-stone-900 hover:bg-stone-800 text-[#FBF9F5] text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-stone-700 focus-visible:outline-offset-2"
            >
              <span>Open Folio</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Hero Monograph */}
        <section id="monograph" className="border-b border-stone-200">
          <div className="max-w-[1160px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs tracking-wide text-stone-500 mb-4">
                Vol. XIV · Design &amp; Systems Monograph · Winter 2026
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-stone-900 leading-[1.1] [text-wrap:balance] mb-5">
                Studies in spatial movement, proportion, and quiet logic.
              </h1>
              <p className="text-base text-stone-600 leading-relaxed max-w-[54ch] mb-8">
                An interactive publication examining four distinct mechanical systems: orbital kinematics, continuous traversal, sliding powers of two, and two-player positional heuristics.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onLaunchGame(leadStudy.id, false)}
                  className="px-6 py-3 min-h-[44px] bg-stone-900 hover:bg-stone-800 text-[#FBF9F5] text-sm font-medium rounded transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-stone-700 focus-visible:outline-offset-2"
                >
                  <span>Inspect {leadStudy.title}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#archive"
                  className="px-5 py-3 min-h-[44px] border border-stone-300 hover:border-stone-500 text-stone-800 text-sm font-medium rounded transition-colors inline-flex items-center whitespace-nowrap shrink-0"
                >
                  View Index
                </a>
              </div>

              <div className="mt-9 pt-6 border-t border-stone-200 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-500 tabular-nums">
                <span>Four Plates</span>
                <span>
                  · {totalSessions} {totalSessions === 1 ? 'Session' : 'Sessions'} Logged
                </span>
                {topRecordItem && (
                  <span>
                    · Peak Reading: {records[topRecordItem.id].bestScore.toLocaleString()} ({topRecordItem.title})
                  </span>
                )}
              </div>
            </div>

            <figure className="lg:col-span-6 flex flex-col bg-[#F3EFE8] border border-stone-200 p-4 sm:p-5 rounded-sm">
              <div className="flex-1 overflow-hidden bg-stone-200 min-h-[260px] sm:min-h-[340px]">
                <ResilientPlate
                  src={leadStudy.image}
                  alt="Overhead studio view of brushed brass and anodized charcoal sliding square tiles in a walnut tray"
                  gameId={leadStudy.id}
                  className="w-full h-full lg:h-full object-cover"
                />
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-4 text-xs font-serif italic text-stone-600">
                <span>Fig. 1 — Brass &amp; walnut combinatorial grid ({leadStudy.title}).</span>
                <span className="font-mono not-italic text-[11px] text-stone-500 tabular-nums shrink-0">
                  Index {records[leadStudy.id].bestScore.toLocaleString()}
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Archive & Index */}
        <section id="archive" className="max-w-[1160px] mx-auto px-6 py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200 mb-10">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-stone-900 mb-2">
                Interactive Archive
              </h2>
              <p className="text-sm text-stone-600">
                Select any plate below to open its full-screen workspace. Annotations and session metrics persist locally.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter archive by discipline"
                className="flex items-center gap-1 p-1 bg-[#F2EFE8] border border-stone-200 rounded overflow-x-auto"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-stone-900 text-[#FBF9F5]'
                          : 'text-stone-600 hover:text-stone-950 hover:bg-stone-200/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Search Input */}
              <div className="relative">
                <label htmlFor="archive-search" className="sr-only">
                  Search archive
                </label>
                <Search
                  className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="archive-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter index..."
                  className="w-full sm:w-48 pl-9 pr-8 py-2 min-h-[40px] bg-white border border-stone-300 rounded text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-700"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-16 px-6 text-center bg-[#F3EFE8] border border-stone-200 rounded-sm">
              <p className="font-serif text-lg text-stone-900 mb-2">No archive entries match "{searchQuery}"</p>
              <p className="text-sm text-stone-600 mb-6">
                Reset the discipline filter to view all four monograph plates.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 min-h-[40px] bg-stone-900 hover:bg-stone-800 text-[#FBF9F5] text-sm font-medium rounded transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-12">
              {filteredItems.map((item, idx) => {
                const stat = records[item.id];
                const plateNumber = String(idx + 1).padStart(2, '0');
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col border-b border-stone-200 pb-8"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE5] border border-stone-200 p-2.5 mb-5">
                      <ResilientPlate
                        src={item.image}
                        alt={`${item.title} archival plate`}
                        gameId={item.id}
                        className="w-full h-full object-cover saturate-[0.85] transition-transform duration-300 group-hover:scale-[1.015]"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs text-stone-500 mb-2">
                      <span className="font-mono text-stone-700">No. {plateNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{DISCIPLINE_LABEL[item.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.avgSession}</span>
                    </div>

                    <h3 className="font-serif text-2xl font-medium text-stone-900 mb-2">{item.title}</h3>
                    <p className="text-sm text-stone-600 leading-relaxed mb-3 flex-1">{item.description}</p>
                    <p className="text-xs font-serif italic text-stone-500 mb-5">{PLATE_CAPTION[item.id]}</p>

                    <div className="pt-4 border-t border-stone-200/80 flex items-center justify-between gap-4">
                      <div className="text-xs text-stone-500 tabular-nums">
                        Index{' '}
                        <span className="font-mono text-sm font-medium text-stone-900 ml-1">
                          {stat.bestScore.toLocaleString()}
                        </span>
                        <span className="mx-2 text-stone-300">·</span>
                        <span>
                          {stat.plays} {stat.plays === 1 ? 'session' : 'sessions'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchGame(item.id, false)}
                        className="px-4 py-2 min-h-[40px] border border-stone-900 bg-stone-900 text-[#FBF9F5] hover:bg-stone-800 text-sm font-medium rounded transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-stone-700 focus-visible:outline-offset-2"
                      >
                        <span>Open {item.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Session Ledger Table */}
        <section id="ledger" className="border-t border-stone-200 bg-[#F5F2EB]">
          <div className="max-w-[1160px] mx-auto px-6 py-14">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-serif text-2xl font-medium text-stone-900 mb-1">
                  Session Ledger
                </h2>
                <p className="text-sm text-stone-600">
                  Recorded indices and session counts stored locally in this browser.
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
                    className="px-3 py-2 min-h-[40px] bg-red-700 hover:bg-red-800 text-white text-xs font-medium rounded transition-colors cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 min-h-[40px] border border-stone-300 text-stone-700 hover:text-stone-950 text-xs font-medium rounded transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 min-h-[40px] border border-stone-300 hover:border-stone-500 bg-white text-stone-700 hover:text-stone-950 text-xs font-medium rounded transition-colors inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Ledger</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-stone-200 rounded-sm bg-white">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-xs font-medium text-stone-500">
                    <th className="py-3.5 px-5">Plate</th>
                    <th className="py-3.5 px-5">Discipline</th>
                    <th className="py-3.5 px-5 text-right">Peak Index</th>
                    <th className="py-3.5 px-5 text-right">Sessions</th>
                    <th className="py-3.5 px-5 text-right">Completions</th>
                    <th className="py-3.5 px-5 text-right">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-sm">
                  {GAMES_CATALOG.map((item) => {
                    const r = records[item.id];
                    return (
                      <tr key={item.id} className="hover:bg-stone-50/80">
                        <td className="py-3.5 px-5 font-medium text-stone-900">{item.title}</td>
                        <td className="py-3.5 px-5 text-stone-600">{DISCIPLINE_LABEL[item.category]}</td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-900 font-medium">
                          {r.bestScore.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-600">
                          {r.plays}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-stone-600">
                          {r.wins}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => onLaunchGame(item.id, true)}
                            className="px-3 py-1.5 min-h-[34px] text-xs font-medium text-stone-800 hover:text-stone-950 underline underline-offset-4 cursor-pointer"
                          >
                            Open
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

        {/* Editorial Colophon */}
        <section id="colophon" className="border-t border-stone-200">
          <div className="max-w-[1160px] mx-auto px-6 py-14">
            <h2 className="font-serif text-2xl font-medium text-stone-900 mb-8">Colophon &amp; Notes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="pt-4 border-t border-stone-300">
                <h3 className="font-serif text-base font-medium text-stone-900 mb-2">01. Direct Input</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Each workspace accepts standard keyboard navigation, directional arrows, and pointer gestures without external dependencies.
                </p>
              </div>
              <div className="pt-4 border-t border-stone-300">
                <h3 className="font-serif text-base font-medium text-stone-900 mb-2">02. Workspace Controls</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Press P or Escape inside any open study to suspend simulation, review bindings, reset the canvas, or return to the index.
                </p>
              </div>
              <div className="pt-4 border-t border-stone-300">
                <h3 className="font-serif text-base font-medium text-stone-900 mb-2">03. Acoustic Synthesis</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Subtle Web Audio tones provide tactile confirmation during state changes. Press M inside any plate to silence audio.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 py-8">
        <div className="max-w-[1160px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <span>Pavilion · Interactive Systems Monograph</span>
          <div className="flex items-center gap-6">
            <a href="#monograph" className="hover:text-stone-900 transition-colors">
              Monograph
            </a>
            <a href="#archive" className="hover:text-stone-900 transition-colors">
              Archive
            </a>
            <a href="#ledger" className="hover:text-stone-900 transition-colors">
              Session Ledger
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
