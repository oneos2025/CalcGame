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
];

export function getGameById(id: string | null): GameMeta | undefined {
  return GAMES_CATALOG.find((g) => g.id === id);
}
