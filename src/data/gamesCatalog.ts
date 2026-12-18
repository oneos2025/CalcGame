import { GameId } from '../utils/scores';

export type GameCategory = 'Action' | 'Arcade' | 'Puzzle' | 'Strategy' | 'Racing';

export interface GameMeta {
  id: GameId;
  title: string;
  category: GameCategory;
  players: string;
  avgSession: string;
  tagline: string;
  description: string;
  controlsSummary: string;
  image: string;
  accentHex: string;
  featured?: boolean;
}

export const HERO_KEYART_IMAGE = '/src/assets/images/hero_arcade_keyart_1797266861554.jpg';

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: 'iron-orbit',
    title: 'Iron Orbit',
    category: 'Action',
    players: '1P · Score Duel',
    avgSession: '3–6 min',
    tagline: 'Top-down orbital dogfighter with escalating drone squadrons and Score Duels.',
    description:
      'Pilot an angular interceptor through an asteroid ring. Outmaneuver swarming drones, dodge orbiting plasma casters, read sniper railgun telegraphs, and challenge friends in online Score Duel rooms.',
    controlsSummary: 'WASD Move · Mouse Aim & Fire · Space Dash · P Pause',
    image: '/src/assets/images/game_iron_orbit_1797266865277.jpg',
    accentHex: '#F59E0B',
    featured: true,
  },
  {
    id: 'cinder-leap',
    title: 'Cinder Leap',
    category: 'Arcade',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: 'Twilight rooftop runner with air-dash resets, combo lanterns, and Score Duels.',
    description:
      'Sprint and vault across dusk slate rooftops. Chain variable-height jumps, collect suspended amber embers to refresh your mid-air dash, and race rival scores in head-to-head Duel rooms.',
    controlsSummary: 'Space / W Jump · Shift / K Air Dash · P Pause',
    image: '/src/assets/images/game_cinder_leap_1797266862290.jpg',
    accentHex: '#FB923C',
  },
  {
    id: 'tilesmith',
    title: '2048',
    category: 'Puzzle',
    players: '1P · Score Duel',
    avgSession: '4–8 min',
    tagline: 'Classic 4x4 sliding number puzzle — combine tiles to 2048 and duel friends.',
    description:
      'Slide numbered tiles across a classic 4x4 grid. When two tiles with the same number touch, they merge into one — plan clean chains toward 2048 with optional move undo and Score Duel rooms.',
    controlsSummary: 'Arrows / WASD / Swipe Slide · Z Undo · R Restart',
    image: '/src/assets/images/game_tilesmith_1797266864399.jpg',
    accentHex: '#EDC22E',
  },
  {
    id: 'four-line',
    title: 'Four-Line',
    category: 'Strategy',
    players: 'Online 2P · 2P Local · Bot',
    avgSession: '2–4 min',
    tagline: 'Walnut and obsidian 3D tactical grid duel with live online rooms, 2P local, and AI tiers.',
    description:
      'Drop ivory and amber discs into a 7x6 walnut cabinet. Host or join live online 2P rooms with shareable codes, play two-player Pass & Play on one screen, or face Casual, Tactician, and Master bots.',
    controlsSummary: 'Click Column or Keys 1–7 Drop · R New Match',
    image: '/src/assets/images/game_four_line_1797266866425.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'apex-circuit',
    title: 'Apex Circuit',
    category: 'Racing',
    players: 'vs 5 Rivals · Duel',
    avgSession: '1–3 min',
    tagline: 'Three-lap high-speed circuit battle against five rivals plus lap-time Duels.',
    description:
      'Battle five rival drivers across sweeping curves and fast chicanes over three laps. Hit glowing nitro pads, carve apex kerbs cleanly, and post winning lap times in online Score Duel rooms.',
    controlsSummary: 'WASD / Arrows Drive · Space Boost · R Restart · P Pause',
    image: '/src/assets/images/game_apex_circuit_1797267884995.jpg',
    accentHex: '#F97316',
  },
  {
    id: 'prism-pop',
    title: 'Prism Pop',
    category: 'Arcade',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: 'Banked-wall prism bubble shooter with cascading drops and Score Duels.',
    description:
      'Aim the brass turret cannon, bounce shots off alloy sidewalls, and link three or more faceted orbs to shatter clusters and drop suspended chains in solo runs or Score Duel rooms.',
    controlsSummary: 'Mouse / Drag Aim & Shoot · Space / Next Orb Swap · P Pause',
    image: '/src/assets/images/game_prism_pop_1797268692303.jpg',
    accentHex: '#38BDF8',
  },
  {
    id: 'serpent',
    title: 'Serpent',
    category: 'Arcade',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: 'Classic emerald snake with wrap-wall toggle, bonus stars, and Score Duels.',
    description:
      'Steer a growing serpent across a 20x20 obsidian grid. Collect ruby apples, chase timed golden stars, toggle boundary or portal walls, and challenge friends via Duel room codes.',
    controlsSummary: 'WASD / Arrows / Swipe / D-Pad Steer · P Pause',
    image: '/src/assets/images/game_serpent_1797269020345.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'word-vault',
    title: 'Word Vault',
    category: 'Puzzle',
    players: '1P · Score Duel',
    avgSession: '2–4 min',
    tagline: 'Crack the five-letter cipher vault in six strategic guesses or Duel mode.',
    description:
      'Decode hidden five-letter vault words within six attempts using color-coded letter feedback. Chain consecutive wins to climb multipliers and race friends in head-to-head Score Duels.',
    controlsSummary: 'Keyboard or On-Screen Keys Type · Enter Submit · Backspace Erase',
    image: '/src/assets/images/game_word_vault_1797269020170.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'pulse-dash',
    title: 'Pulse Dash',
    category: 'Arcade',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: '3D neon rhythm runner with spikes, bounce pads, ship portals, and Duels.',
    description:
      'Vault crystal spikes, chain mid-air orb jumps, and pilot through ship portals across three rhythmic 3D obstacle courses synchronized to a driving synth pulse.',
    controlsSummary: 'Space / W / Up / Click Jump & Thrust · R Restart Course · P Pause',
    image: '/src/assets/images/game_pulse_dash_1797356621076.jpg',
    accentHex: '#06B6D4',
  },
  {
    id: 'grand-chess',
    title: 'Grand Chess',
    category: 'Strategy',
    players: 'Online 2P · 2P Local · Bot',
    avgSession: '5–15 min',
    tagline: '3D walnut & Staunton chess with live online rooms, rematches, and tactical AI.',
    description:
      'Play full FIDE chess on an orbitable 3D walnut and maple board with sculpted Staunton pieces. Host or join live online rooms with invite links, play 2P locally, or challenge the AI engine.',
    controlsSummary: 'Click Piece & Square to Move · Drag Board to Orbit · R Reset Local',
    image: '/src/assets/images/game_grand_chess_1797356621177.jpg',
    accentHex: '#D4A438',
  },
  {
    id: 'sky-ace',
    title: 'Sky Ace 3D',
    category: 'Action',
    players: '1P · Score Duel',
    avgSession: '3–6 min',
    tagline: '3D ocean archipelago biplane dogfighter with sky rings and Score Duels.',
    description:
      'Bank a titanium-and-crimson fighter biplane through volcanic sea stacks. Thread glowing sky rings to recharge boost, chain aerial combos, and outscore friends in live Duel rooms.',
    controlsSummary: 'W/S Pitch · A/D Bank & Yaw · Space / Click Fire · Shift Boost · P Pause',
    image: '/src/assets/images/game_sky_ace_1797497032320.jpg',
    accentHex: '#38BDF8',
    featured: true,
  },
  {
    id: 'dune-rally',
    title: 'Dune Rally 3D',
    category: 'Racing',
    players: 'vs 3 Rivals · Duel',
    avgSession: '2–4 min',
    tagline: 'Three-lap 3D sandstone canyon buggy raid with drift dust and time Duels.',
    description:
      'Push a roll-cage desert rally buggy around sweeping red-rock bends across three laps. Hit cyan boost strips, manage off-road gravel grip, and challenge rivals via time Duel rooms.',
    controlsSummary: 'WASD / Arrows Drive · Space Nitro Boost · R Restart · P Pause',
    image: '/src/assets/images/game_dune_rally_1797497033230.jpg',
    accentHex: '#F97316',
  },
  {
    id: 'tunnel-rush-3d',
    title: 'Vortex Core 3D',
    category: 'Arcade',
    players: '1P · Score Duel',
    avgSession: '2–4 min',
    tagline: 'High-speed 360-degree 3D reactor bore runner with rotating laser gates.',
    description:
      'Pilot an ion hover-pod along the interior rim of an accelerating 3D reactor tunnel. Roll 360 degrees around rotating barrier walls, hit speed strips, and chase Duel room high scores.',
    controlsSummary: 'A/D or Drag Roll 360° · P Pause · R Restart',
    image: '/src/assets/images/game_vortex_core_1797503472163.jpg',
    accentHex: '#06B6D4',
  },
  {
    id: 'tank-bastion',
    title: 'Bastion Armor 3D',
    category: 'Action',
    players: '1P · Score Duel',
    avgSession: '3–6 min',
    tagline: '3D armored tank arena with independent turret aim and Score Duels.',
    description:
      'Command a heavy tank across a fortified basalt courtyard at dusk. Steer your hull behind concrete bunkers, track targets with 360-degree mouse turret aim, and win Score Duel skirmishes.',
    controlsSummary: 'WASD / Arrows Drive · Mouse Aim Turret · Click / Space Fire · P Pause',
    image: '/src/assets/images/game_tank_bastion_1797497032991.jpg',
    accentHex: '#F59E0B',
  },
  {
    id: 'voxel-tower',
    title: 'Citadel Siege 3D',
    category: 'Strategy',
    players: '1P · Score Duel',
    avgSession: '4–8 min',
    tagline: '3D orbitable citadel tower defense with Cannon, Frost, and Tesla spires.',
    description:
      'Fortify a highland stone citadel along a winding cobblestone approach. Deploy and upgrade Cannon Keeps, Frost Obelisks, and Tesla Spires across seven waves, or duel friends by score.',
    controlsSummary: 'Click Pad Build / Upgrade · Drag Orbit Camera · Scroll Zoom · P Pause',
    image: '/src/assets/images/game_citadel_siege_1797503472127.jpg',
    accentHex: '#A855F7',
  },
  {
    id: 'golf-links',
    title: 'Fairway Links 3D',
    category: 'Arcade',
    players: '1–2P Local · Duel',
    avgSession: '3–6 min',
    tagline: 'Six coastal cliffside 3D mini-golf holes with 2P Pass & Play and Score Duels.',
    description:
      'Putt across sunlit emerald turf perched over ocean cliffs. Play solo, compete in 2-player local alternating Pass & Play, or challenge friends to best-score Duel rooms across all six holes.',
    controlsSummary: 'Drag Back or A/D + Space Putt · HUD Buttons Adjust & Swing · P Pause',
    image: '/src/assets/images/game_golf_links_1797497033749.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'billiards-club',
    title: 'Imperial Billiards 3D',
    category: 'Strategy',
    players: '1–2P Local · Bot · Duel',
    avgSession: '3–7 min',
    tagline: 'Mahogany & emerald 3D 8-ball billiards with 2P Pass & Play, Club AI, and Duels.',
    description:
      'Line up bank shots and clean breaks on a regulation mahogany pool table with glossy numbered balls, predictive aim guide, 2-player local Pass & Play, Club AI, and online Duel scoring.',
    controlsSummary: 'Drag or A/D + Space Strike Cue · HUD Controls Aim & Power · P Pause',
    image: '/src/assets/images/game_imperial_billiards_1797503474691.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'bowling-alley',
    title: 'Midnight Strike 3D',
    category: 'Arcade',
    players: '1–2P Local · Duel',
    avgSession: '2–5 min',
    tagline: 'Six-frame oiled maple 3D bowling lane with 2P Pass & Play and Score Duels.',
    description:
      'Step up to a neon-lit maple lane, adjust your lateral mark and hook curve, and hurl a heavyweight ball into ten sculpted pins solo, in 2-player local Pass & Play, or online Score Duels.',
    controlsSummary: 'A/D Position · Q/E Hook Spin · Hold Space or Click Throw Strike',
    image: '/src/assets/images/game_midnight_strike_1797503473805.jpg',
    accentHex: '#38BDF8',
  },
  {
    id: 'alpine-slalom',
    title: 'Glacier Downhill 3D',
    category: 'Racing',
    players: 'Time Trial · Duel',
    avgSession: '1–3 min',
    tagline: 'High-speed 3D alpine ski descent through 24 slalom gates with time Duels.',
    description:
      'Carve steep glacier slopes lined with frosted pines, soar off snow kickers for bonus speed, thread twenty-four slalom gates, and challenge friends in fastest-time Duel rooms.',
    controlsSummary: 'A/D Carve · W Tuck · Space Jump · P Pause',
    image: '/src/assets/images/game_alpine_slalom_1797497034865.jpg',
    accentHex: '#60A5FA',
  },
  {
    id: 'harbor-patrol',
    title: 'Crimson Wake 3D',
    category: 'Racing',
    players: 'Time Trial · Duel',
    avgSession: '2–3 min',
    tagline: 'Two-lap 3D hydrofoil speedboat slalom with buoy rings and time Duels.',
    description:
      'Pilot a crimson offshore racer around ten harbor buoy gates per lap. Thread glowing rings for hydro boost surges while dodging sea mines and racing friends in online time Duels.',
    controlsSummary: 'WASD / Arrows Steer & Throttle · Space Hydro Boost · P Pause',
    image: '/src/assets/images/game_crimson_wake_1797503474610.jpg',
    accentHex: '#EF4444',
  },
  {
    id: 'mech-arena',
    title: 'Titanium Vanguard 3D',
    category: 'Action',
    players: '1P · Score Duel',
    avgSession: '3–6 min',
    tagline: '3D twin-stick industrial foundry mech combat with gatling, missiles, and Duels.',
    description:
      'Pilot an articulated combat walker inside a molten steel foundry. Use industrial pillars for cover while firing twin plasma gatlings, missile salvos, and competing in Score Duels.',
    controlsSummary: 'WASD Move · Mouse Aim Torso · Click / Space Gatling · E / Shift Salvo',
    image: '/src/assets/images/game_mech_arena_1797497035780.jpg',
    accentHex: '#22D3EE',
  },
  {
    id: 'cube-cascade',
    title: 'HexaStack 3D',
    category: 'Puzzle',
    players: '1P · Score Duel',
    avgSession: '3–7 min',
    tagline: '3D 4×4 spatial polycube stacking puzzle inside an orbitable glass shaft.',
    description:
      'Guide falling 3D gemstone blocks across a 4×4 containment shaft. Rotate pieces in two axes, orbit the chamber angle, shatter completed layers, and duel friends for top points.',
    controlsSummary: 'WASD / Arrows Shift · Z/X Rotate 3D · Space Drop · Q/E Orbit Cam',
    image: '',
    accentHex: '#EC4899',
  },
  {
    id: 'marble-labyrinth',
    title: 'Chrono Marble 3D',
    category: 'Puzzle',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: 'Walnut & brass 3D gimbal tilt labyrinth across three mechanical stages.',
    description:
      'Tilt a suspended walnut labyrinth frame to roll a mirror-chrome sphere past brass pitfalls, collect emerald gems, reach the golden vault, and compete in Score Duel rooms.',
    controlsSummary: 'WASD / Arrows / Drag Tilt Board · P Pause · R Restart',
    image: '',
    accentHex: '#D4A438',
  },
  {
    id: 'star-trench',
    title: 'Nova Trench 3D',
    category: 'Action',
    players: '1P · Score Duel',
    avgSession: '2–5 min',
    tagline: '3D orbital megastructure canyon trench run with barrel rolls & Score Duels.',
    description:
      'Skim through a steel orbital trench toward the reactor horizon. Blast surface turrets, collect glowing shield cores, trigger barrel rolls, and face off in online Score Duels.',
    controlsSummary: 'WASD / Arrows Steer · Space Lasers · Shift / E Barrel Roll · P Pause',
    image: '/src/assets/images/game_nova_trench_1797503476807.jpg',
    accentHex: '#F97316',
  },
];

export const MULTIPLAYER_GAME_IDS: ReadonlySet<GameId> = new Set<GameId>([
  'grand-chess',
  'four-line',
  'billiards-club',
  'bowling-alley',
  'golf-links',
]);

export function getGameById(id: string | null): GameMeta | undefined {
  return GAMES_CATALOG.find((g) => g.id === id);
}
