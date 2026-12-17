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
    players: '1 Player',
    avgSession: '3–6 min',
    tagline: 'Top-down orbital dogfighter against escalating drone squadrons.',
    description:
      'Pilot an angular interceptor through an asteroid ring. Outmaneuver swarming drones, dodge orbiting plasma casters, and read sniper railgun telegraphs while chaining wave combos.',
    controlsSummary: 'WASD Move · Mouse Aim & Fire · Space Dash · P Pause',
    image: '/src/assets/images/game_iron_orbit_1797266865277.jpg',
    accentHex: '#F59E0B',
    featured: true,
  },
  {
    id: 'cinder-leap',
    title: 'Cinder Leap',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: 'Twilight rooftop runner with air-dash resets and combo lanterns.',
    description:
      'Sprint and vault across dusk slate rooftops. Chain variable-height jumps, collect suspended amber embers to refresh your mid-air dash, and dodge chimney hazards.',
    controlsSummary: 'Space / W Jump · Shift / K Air Dash · P Pause',
    image: '/src/assets/images/game_cinder_leap_1797266862290.jpg',
    accentHex: '#FB923C',
  },
  {
    id: 'tilesmith',
    title: '2048',
    category: 'Puzzle',
    players: '1 Player',
    avgSession: '4–8 min',
    tagline: 'Classic 4x4 sliding number puzzle — combine tiles to reach 2048.',
    description:
      'Slide numbered tiles across a classic 4x4 grid. When two tiles with the same number touch, they merge into one — plan clean chains toward 2048 with optional move undo.',
    controlsSummary: 'Arrows / WASD / Swipe Slide · Z Undo · R Restart',
    image: '/src/assets/images/game_tilesmith_1797266864399.jpg',
    accentHex: '#EDC22E',
  },
  {
    id: 'four-line',
    title: 'Four-Line',
    category: 'Strategy',
    players: 'vs AI Bot',
    avgSession: '2–4 min',
    tagline: 'Walnut and obsidian tactical grid duel with three AI tiers.',
    description:
      'Drop ivory discs into a 7x6 board and claim four in a row before the Tactician engine cuts off your diagonal lanes. Features Casual, Tactician, and Master difficulty levels.',
    controlsSummary: 'Click Column or Keys 1–7 Drop · R New Match',
    image: '/src/assets/images/game_four_line_1797266866425.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'apex-circuit',
    title: 'Apex Circuit',
    category: 'Racing',
    players: 'vs 5 Rivals',
    avgSession: '1–3 min',
    tagline: 'Three-lap high-speed circuit battle against five rival racers.',
    description:
      'Battle five rival drivers across sweeping curves and fast chicanes over three laps. Hit glowing nitro pads, carve apex kerbs cleanly, and fight into first place.',
    controlsSummary: 'WASD / Arrows Drive · Space Boost · R Restart · P Pause',
    image: '/src/assets/images/game_apex_circuit_1797267884995.jpg',
    accentHex: '#F97316',
  },
  {
    id: 'prism-pop',
    title: 'Prism Pop',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: 'Banked-wall prism bubble shooter with cascading cluster drops.',
    description:
      'Aim the brass turret cannon, bounce shots off alloy sidewalls, and link three or more faceted orbs to shatter clusters and drop suspended chains before the ceiling closes in.',
    controlsSummary: 'Mouse / Drag Aim & Shoot · Space / Next Orb Swap · P Pause',
    image: '/src/assets/images/game_prism_pop_1797268692303.jpg',
    accentHex: '#38BDF8',
  },
  {
    id: 'serpent',
    title: 'Serpent',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: 'Classic emerald snake with wrap-wall toggle and golden bonus apples.',
    description:
      'Steer a growing serpent across a 20x20 obsidian grid. Collect ruby apples, chase timed golden stars, and toggle between solid boundary walls or portal-wrap edges.',
    controlsSummary: 'WASD / Arrows / Swipe / D-Pad Steer · P Pause',
    image: '/src/assets/images/game_serpent_1797269020345.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'word-vault',
    title: 'Word Vault',
    category: 'Puzzle',
    players: '1 Player',
    avgSession: '2–4 min',
    tagline: 'Guess the word if you can',
    description: 'Guess the word if you can',
    controlsSummary: 'Keyboard or On-Screen Keys Type · Enter Submit · Backspace Erase',
    image: '/src/assets/images/game_word_vault_1797269020170.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'pulse-dash',
    title: 'Pulse Dash',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: '3D neon rhythm runner with spikes, bounce pads, air orbs, and ship portals.',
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
    players: 'Online 2P · Bot',
    avgSession: '5–15 min',
    tagline: '3D walnut & Staunton chess with live online multiplayer rooms and tactical AI.',
    description:
      'Play full FIDE chess on an orbitable 3D walnut and maple board with sculpted Staunton pieces. Host or join live online rooms with room codes, pass-and-play locally, or challenge the AI engine.',
    controlsSummary: 'Click Piece & Square to Move · Drag Board to Orbit · R Reset Local',
    image: '/src/assets/images/game_grand_chess_1797356621177.jpg',
    accentHex: '#D4A438',
  },
  {
    id: 'sky-ace',
    title: 'Sky Ace 3D',
    category: 'Action',
    players: '1 Player',
    avgSession: '3–6 min',
    tagline: '3D ocean archipelago biplane dogfighter with sky rings and bandit waves.',
    description:
      'Bank a titanium-and-crimson fighter biplane through volcanic sea stacks. Thread glowing sky rings to recharge boost, chain aerial combos, and shoot down escalating bandit squadrons.',
    controlsSummary: 'W/S Pitch · A/D Bank & Yaw · Space / Click Fire · Shift Boost · P Pause',
    image: '/src/assets/images/game_sky_ace_1797497032320.jpg',
    accentHex: '#38BDF8',
    featured: true,
  },
  {
    id: 'dune-rally',
    title: 'Dune Rally 3D',
    category: 'Racing',
    players: 'vs 3 Rivals',
    avgSession: '2–4 min',
    tagline: 'Three-lap 3D sandstone canyon buggy raid with drift dust and nitro pads.',
    description:
      'Push a roll-cage desert rally buggy around sweeping red-rock bends across three laps. Hit cyan boost strips, manage off-road gravel grip, and outrun three rival rigs to P1.',
    controlsSummary: 'WASD / Arrows Drive · Space Nitro Boost · R Restart · P Pause',
    image: '/src/assets/images/game_dune_rally_1797497033230.jpg',
    accentHex: '#F97316',
  },
  {
    id: 'tunnel-rush-3d',
    title: 'Vortex Core 3D',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–4 min',
    tagline: 'High-speed 360-degree 3D reactor bore runner with rotating laser gates.',
    description:
      'Pilot an ion hover-pod along the interior rim of an accelerating 3D reactor tunnel. Roll 360 degrees around rotating barrier walls, hit speed strips, and grab emerald shield cells.',
    controlsSummary: 'A/D or Drag Roll 360° · P Pause · R Restart',
    image: '/src/assets/images/game_vortex_core_1797503472163.jpg',
    accentHex: '#06B6D4',
  },
  {
    id: 'tank-bastion',
    title: 'Bastion Armor 3D',
    category: 'Action',
    players: '1 Player',
    avgSession: '3–6 min',
    tagline: '3D armored tank arena with independent turret aim and destructible cover.',
    description:
      'Command a heavy tank across a fortified basalt courtyard at dusk. Steer your hull behind concrete bunkers, track targets with 360-degree mouse turret aim, and shatter enemy armor.',
    controlsSummary: 'WASD / Arrows Drive · Mouse Aim Turret · Click / Space Fire · P Pause',
    image: '/src/assets/images/game_tank_bastion_1797497032991.jpg',
    accentHex: '#F59E0B',
  },
  {
    id: 'voxel-tower',
    title: 'Citadel Siege 3D',
    category: 'Strategy',
    players: '1 Player',
    avgSession: '4–8 min',
    tagline: '3D orbitable citadel tower defense with Cannon, Frost, and Tesla spires.',
    description:
      'Fortify a highland stone citadel along a winding cobblestone approach. Click foundation pads to deploy and upgrade Cannon Keeps, Frost Obelisks, and Tesla Spires across seven waves.',
    controlsSummary: 'Click Pad Build / Upgrade · Drag Orbit Camera · Scroll Zoom · P Pause',
    image: '/src/assets/images/game_citadel_siege_1797503472127.jpg',
    accentHex: '#A855F7',
  },
  {
    id: 'golf-links',
    title: 'Fairway Links 3D',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '3–6 min',
    tagline: 'Six coastal cliffside 3D mini-golf holes with bunkers and moving gates.',
    description:
      'Putt across sunlit emerald turf perched over ocean cliffs. Read mahogany bank angles, navigate sand bunkers and sliding gate hazards, and finish all six holes near or under par.',
    controlsSummary: 'Drag Back or A/D + Space Putt · HUD Buttons Adjust & Swing · P Pause',
    image: '/src/assets/images/game_golf_links_1797497033749.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'billiards-club',
    title: 'Imperial Billiards 3D',
    category: 'Strategy',
    players: 'vs Club AI',
    avgSession: '3–7 min',
    tagline: 'Mahogany & emerald 3D 8-ball billiards with true roll physics and cue draw.',
    description:
      'Line up bank shots and clean breaks on a regulation mahogany pool table with glossy numbered balls, brass pockets, predictive aim guide, and a turn-based Club AI challenger.',
    controlsSummary: 'Drag or A/D + Space Strike Cue · HUD Controls Aim & Power · P Pause',
    image: '/src/assets/images/game_imperial_billiards_1797503474691.jpg',
    accentHex: '#10B981',
  },
  {
    id: 'bowling-alley',
    title: 'Midnight Strike 3D',
    category: 'Arcade',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: 'Six-frame oiled maple 3D bowling lane with hook spin and pin scatter physics.',
    description:
      'Step up to a neon-lit maple lane, adjust your lateral mark and hook curve, and hurl a heavyweight ball into ten sculpted pins with full domino chain collisions and strike scoring.',
    controlsSummary: 'A/D Position · Q/E Hook Spin · Hold Space or Click Throw Strike',
    image: '/src/assets/images/game_midnight_strike_1797503473805.jpg',
    accentHex: '#38BDF8',
  },
  {
    id: 'alpine-slalom',
    title: 'Glacier Downhill 3D',
    category: 'Racing',
    players: 'Time Trial',
    avgSession: '1–3 min',
    tagline: 'High-speed 3D alpine ski descent through 24 crimson and cobalt slalom gates.',
    description:
      'Carve steep glacier slopes lined with frosted pines, soar off snow kickers for bonus speed, and thread twenty-four slalom gates without drawing time penalties.',
    controlsSummary: 'A/D Carve · W Tuck · Space Jump · P Pause',
    image: '/src/assets/images/game_alpine_slalom_1797497034865.jpg',
    accentHex: '#60A5FA',
  },
  {
    id: 'harbor-patrol',
    title: 'Crimson Wake 3D',
    category: 'Racing',
    players: 'Time Trial',
    avgSession: '2–3 min',
    tagline: 'Two-lap 3D hydrofoil speedboat slalom through volcanic sea stacks and mines.',
    description:
      'Pilot a crimson offshore racer around ten harbor buoy gates per lap. Thread the glowing rings for hydro boost surges while dodging bobbing spiked sea mines.',
    controlsSummary: 'WASD / Arrows Steer & Throttle · Space Hydro Boost · P Pause',
    image: '/src/assets/images/game_crimson_wake_1797503474610.jpg',
    accentHex: '#EF4444',
  },
  {
    id: 'mech-arena',
    title: 'Titanium Vanguard 3D',
    category: 'Action',
    players: '1 Player',
    avgSession: '3–6 min',
    tagline: '3D twin-stick industrial foundry mech combat with gatling & missile salvos.',
    description:
      'Pilot an articulated combat walker inside a molten steel foundry. Use industrial pillars for cover while firing twin plasma gatlings and recharging spread missile salvos.',
    controlsSummary: 'WASD Move · Mouse Aim Torso · Click / Space Gatling · E / Shift Salvo',
    image: '/src/assets/images/game_mech_arena_1797497035780.jpg',
    accentHex: '#22D3EE',
  },
  {
    id: 'cube-cascade',
    title: 'HexaStack 3D',
    category: 'Puzzle',
    players: '1 Player',
    avgSession: '3–7 min',
    tagline: '3D 4×4 spatial polycube stacking puzzle inside an orbitable glass shaft.',
    description:
      'Guide falling 3D gemstone blocks across a 4×4 containment shaft. Rotate pieces in two axes, orbit the chamber angle to align every voxel, and shatter completed layers.',
    controlsSummary: 'WASD / Arrows Shift · Z/X Rotate 3D · Space Drop · Q/E Orbit Cam',
    image: '',
    accentHex: '#EC4899',
  },
  {
    id: 'marble-labyrinth',
    title: 'Chrono Marble 3D',
    category: 'Puzzle',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: 'Walnut & brass 3D gimbal tilt labyrinth across three mechanical stages.',
    description:
      'Tilt a suspended walnut labyrinth frame to roll a mirror-chrome sphere past brass pitfalls, collect emerald gems, and guide the ball cleanly into each golden vault.',
    controlsSummary: 'WASD / Arrows / Drag Tilt Board · P Pause · R Restart',
    image: '',
    accentHex: '#D4A438',
  },
  {
    id: 'star-trench',
    title: 'Nova Trench 3D',
    category: 'Action',
    players: '1 Player',
    avgSession: '2–5 min',
    tagline: '3D orbital megastructure canyon trench run with barrel rolls & laser turrets.',
    description:
      'Skim through a steel orbital trench toward the reactor horizon. Blast surface turrets, collect glowing shield cores, and trigger barrel rolls to slip past crossbars.',
    controlsSummary: 'WASD / Arrows Steer · Space Lasers · Shift / E Barrel Roll · P Pause',
    image: '/src/assets/images/game_nova_trench_1797503476807.jpg',
    accentHex: '#F97316',
  },
];

export function getGameById(id: string | null): GameMeta | undefined {
  return GAMES_CATALOG.find((g) => g.id === id);
}
