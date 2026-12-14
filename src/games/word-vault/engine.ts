export type LetterStatus = 'empty' | 'tbd' | 'absent' | 'present' | 'correct';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

export const YEAR7_WORDS: string[] = [
  'APPLE', 'ARROW', 'BADGE', 'BEACH', 'BRAIN', 'BRAVE', 'BRICK', 'BRUSH', 'CABIN', 'CAMEL',
  'CANDY', 'CHAIN', 'CHAIR', 'CHALK', 'CHARM', 'CHASE', 'CHESS', 'CHILL', 'CLAIM', 'CLASS',
  'CLEAN', 'CLEAR', 'CLIMB', 'CLOCK', 'CLOUD', 'CLOWN', 'COACH', 'COAST', 'COMET', 'CORAL',
  'COUNT', 'COURT', 'CRAFT', 'CRANE', 'CRASH', 'CREAM', 'CRISP', 'CROWN', 'CURVE', 'CYCLE',
  'DANCE', 'DELTA', 'DOUBT', 'DRAFT', 'DRAIN', 'DRAMA', 'DREAM', 'DRIFT', 'DRILL', 'DRINK',
  'DRIVE', 'EAGLE', 'EARTH', 'EMBER', 'ENTRY', 'EQUAL', 'EVENT', 'EXACT', 'EXTRA', 'FAITH',
  'FEAST', 'FENCE', 'FIBER', 'FIELD', 'FIFTH', 'FINAL', 'FLAME', 'FLASH', 'FLEET', 'FLOAT',
  'FLOOD', 'FLOOR', 'FLOUR', 'FOCUS', 'FORCE', 'FORGE', 'FORTH', 'FOUND', 'FRAME', 'FRANK',
  'FRESH', 'FRONT', 'FROST', 'FRUIT', 'FUNNY', 'GHOST', 'GIANT', 'GIVEN', 'GLASS', 'GLOBE',
  'GLORY', 'GLOVE', 'GRACE', 'GRADE', 'GRAIN', 'GRAND', 'GRANT', 'GRAPE', 'GRAPH', 'GRASP',
  'GRASS', 'GREAT', 'GREEN', 'GREET', 'GRILL', 'GROUP', 'GROVE', 'GUARD', 'GUESS', 'GUIDE',
  'HAPPY', 'HEART', 'HEAVY', 'HEDGE', 'HELLO', 'HOBBY', 'HONEY', 'HORSE', 'HOTEL', 'HOUSE',
  'HUMAN', 'HUMOR', 'IDEAL', 'IMAGE', 'INDEX', 'INPUT', 'ISSUE', 'JELLY', 'JEWEL', 'JOINT',
  'JUDGE', 'JUICE', 'JUMBO', 'KARMA', 'KNIFE', 'KNOCK', 'KNOWN', 'LABEL', 'LASER', 'LATCH',
  'LAUGH', 'LAYER', 'LEARN', 'LEMON', 'LEVEL', 'LIGHT', 'LIMIT', 'LOCAL', 'LOGIC', 'LOOSE',
  'LUCKY', 'LUNCH', 'MAGIC', 'MAJOR', 'MAKER', 'MAPLE', 'MARCH', 'MATCH', 'MAYOR', 'MEDAL',
  'MELON', 'METAL', 'METER', 'MIGHT', 'MINOR', 'MINUS', 'MIXER', 'MODEL', 'MONEY', 'MONTH',
  'MORAL', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH', 'MOVIE', 'MUSIC', 'NAVAL', 'NERVE', 'NEVER',
  'NIGHT', 'NINJA', 'NOBLE', 'NOISE', 'NORTH', 'NOVEL', 'NURSE', 'OCEAN', 'OFFER', 'OFTEN',
  'OLIVE', 'ONION', 'OPERA', 'ORBIT', 'ORDER', 'OTHER', 'OUTER', 'OWNER', 'PAINT', 'PANEL',
  'PAPER', 'PARTY', 'PAUSE', 'PEACE', 'PEACH', 'PEARL', 'PEDAL', 'PENNY', 'PHASE', 'PHONE',
  'PHOTO', 'PIANO', 'PIECE', 'PILOT', 'PITCH', 'PIXEL', 'PIZZA', 'PLACE', 'PLAIN', 'PLANE',
  'PLANT', 'PLATE', 'PLAZA', 'POINT', 'POUND', 'POWER', 'PRESS', 'PRICE', 'PRIDE', 'PRIME',
  'PRINT', 'PRIZE', 'PROOF', 'PROUD', 'PULSE', 'PUNCH', 'PUPIL', 'QUEEN', 'QUEST', 'QUICK',
  'QUIET', 'QUILT', 'QUITE', 'QUOTA', 'RADAR', 'RADIO', 'RAISE', 'RALLY', 'RANCH', 'RANGE',
  'RAPID', 'RATIO', 'REACH', 'REACT', 'READY', 'REALM', 'REBEL', 'REFER', 'RELAX', 'REPLY',
  'RIDER', 'RIDGE', 'RIGHT', 'RIVER', 'ROAST', 'ROBIN', 'ROBOT', 'ROCKY', 'RODEO', 'ROUGH',
  'ROUND', 'ROUTE', 'ROYAL', 'RUGBY', 'RULER', 'RURAL', 'SALAD', 'SALON', 'SAUCE', 'SCALE',
  'SCARE', 'SCENE', 'SCENT', 'SCOPE', 'SCORE', 'SCOUT', 'SCRAP', 'SCREW', 'SEIZE', 'SENSE',
  'SERVE', 'SEVEN', 'SHADE', 'SHAKE', 'SHALL', 'SHAPE', 'SHARE', 'SHARK', 'SHARP', 'SHEEP',
  'SHEET', 'SHELF', 'SHELL', 'SHIFT', 'SHINE', 'SHIRT', 'SHOCK', 'SHOOT', 'SHORE', 'SHORT',
  'SHOUT', 'SHOWN', 'SIGHT', 'SILLY', 'SINCE', 'SIXTH', 'SIXTY', 'SKILL', 'SKIRT', 'SKULL',
  'SLATE', 'SLEEP', 'SLICE', 'SLIDE', 'SLOPE', 'SMALL', 'SMART', 'SMILE', 'SMOKE', 'SNAKE',
  'SNACK', 'SOLAR', 'SOLID', 'SOLVE', 'SONIC', 'SOUND', 'SOUTH', 'SPACE', 'SPARE', 'SPARK',
  'SPEAK', 'SPEED', 'SPELL', 'SPEND', 'SPICE', 'SPINE', 'SPLIT', 'SPOKE', 'SPORT', 'SQUAD',
  'STACK', 'STAFF', 'STAGE', 'STAIN', 'STAIR', 'STAKE', 'STAMP', 'STAND', 'STARE', 'START',
  'STATE', 'STEAM', 'STEEL', 'STEEP', 'STEER', 'STICK', 'STILL', 'STOCK', 'STONE', 'STORE',
  'STORM', 'STORY', 'STRAP', 'STRAW', 'STRIP', 'STUCK', 'STUDY', 'STUFF', 'STYLE', 'SUGAR',
  'SUITE', 'SUNNY', 'SUPER', 'SWEET', 'SWIFT', 'SWING', 'SWIRL', 'SWORD', 'TABLE', 'TASTE',
  'TEACH', 'THANK', 'THEME', 'THERE', 'THICK', 'THING', 'THINK', 'THIRD', 'THORN', 'THREE',
  'THROW', 'THUMB', 'TIGER', 'TIMER', 'TITLE', 'TOAST', 'TODAY', 'TOKEN', 'TOPIC', 'TORCH',
  'TOTAL', 'TOUCH', 'TOUGH', 'TOWER', 'TRACK', 'TRADE', 'TRAIL', 'TRAIN', 'TRAIT', 'TRASH',
  'TREAT', 'TREND', 'TRIAL', 'TRICK', 'TRUCK', 'TRULY', 'TRUST', 'TRUTH', 'TULIP', 'TWICE',
  'TWIST', 'ULTRA', 'UNCLE', 'UNDER', 'UNION', 'UNITE', 'UNITY', 'UNTIL', 'UPPER', 'UPSET',
  'URBAN', 'USAGE', 'USUAL', 'VALID', 'VALUE', 'VALVE', 'VAULT', 'VENUE', 'VIDEO', 'VIRUS',
  'VISIT', 'VITAL', 'VIVID', 'VOCAL', 'VOICE', 'VOTER', 'WAGON', 'WAIST', 'WATCH', 'WATER',
  'WHEEL', 'WHERE', 'WHICH', 'WHILE', 'WHITE', 'WHOLE', 'WHOSE', 'WIDTH', 'WITCH', 'WORLD',
  'WORTH', 'WOULD', 'WOUND', 'WRITE', 'WRONG', 'YACHT', 'YIELD', 'YOUNG', 'YOUTH', 'ZEBRA',
];

export interface GuessRow {
  word: string;
  statuses: LetterStatus[];
}

export interface WordVaultState {
  targetWord: string;
  guesses: GuessRow[];
  currentGuess: string;
  keyStatuses: Record<string, LetterStatus>;
  won: boolean;
  gameOver: boolean;
  score: number;
  streak: number;
  hintUsed: boolean;
  notice: string | null;
}

const STATUS_PRIORITY: Record<LetterStatus, number> = {
  empty: 0,
  tbd: 1,
  absent: 2,
  present: 3,
  correct: 4,
};

export function pickTargetWord(excludeWord?: string, rng: () => number = Math.random): string {
  const pool = excludeWord ? YEAR7_WORDS.filter((w) => w !== excludeWord) : YEAR7_WORDS;
  return pool[Math.floor(rng() * pool.length)];
}

export function createWordVaultState(
  streak = 0,
  score = 0,
  excludeWord?: string,
  rng: () => number = Math.random
): WordVaultState {
  return {
    targetWord: pickTargetWord(excludeWord, rng),
    guesses: [],
    currentGuess: '',
    keyStatuses: {},
    won: false,
    gameOver: false,
    score,
    streak,
    hintUsed: false,
    notice: null,
  };
}

export function evaluateGuess(guess: string, target: string): LetterStatus[] {
  const g = guess.toUpperCase().split('');
  const t = target.toUpperCase().split('');
  const result: LetterStatus[] = Array(WORD_LENGTH).fill('absent');
  const remaining: Record<string, number> = {};

  // Pass 1: exact positional matches
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (g[i] === t[i]) {
      result[i] = 'correct';
    } else {
      remaining[t[i]] = (remaining[t[i]] ?? 0) + 1;
    }
  }

  // Pass 2: out-of-place matches bounded by remaining counts
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if ((remaining[ch] ?? 0) > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

export function isAcceptableGuess(word: string): boolean {
  const upper = word.toUpperCase();
  if (!/^[A-Z]{5}$/.test(upper)) return false;
  if (YEAR7_WORDS.includes(upper)) return true;
  // Require at least one vowel/Y so keyboard mash like QQQQQ is blocked while valid everyday words work
  return /[AEIOUY]/.test(upper);
}

export function typeWordLetter(state: WordVaultState, letter: string): WordVaultState {
  if (state.gameOver) return state;
  const clean = letter.toUpperCase();
  if (!/^[A-Z]$/.test(clean) || state.currentGuess.length >= WORD_LENGTH) {
    return state;
  }
  return {
    ...state,
    currentGuess: state.currentGuess + clean,
    notice: null,
  };
}

export function backspaceWordLetter(state: WordVaultState): WordVaultState {
  if (state.gameOver || state.currentGuess.length === 0) return state;
  return {
    ...state,
    currentGuess: state.currentGuess.slice(0, -1),
    notice: null,
  };
}

export function submitWordGuess(state: WordVaultState): {
  state: WordVaultState;
  accepted: boolean;
  wonNow: boolean;
  lostNow: boolean;
} {
  if (state.gameOver) {
    return { state, accepted: false, wonNow: false, lostNow: false };
  }
  if (state.currentGuess.length < WORD_LENGTH) {
    return {
      state: { ...state, notice: 'Type 5 letters first' },
      accepted: false,
      wonNow: false,
      lostNow: false,
    };
  }
  if (!isAcceptableGuess(state.currentGuess)) {
    return {
      state: { ...state, notice: 'Enter a valid 5-letter word' },
      accepted: false,
      wonNow: false,
      lostNow: false,
    };
  }

  const guessWord = state.currentGuess.toUpperCase();
  const statuses = evaluateGuess(guessWord, state.targetWord);
  const nextGuesses: GuessRow[] = [...state.guesses, { word: guessWord, statuses }];

  const nextKeys = { ...state.keyStatuses };
  for (let i = 0; i < WORD_LENGTH; i++) {
    const ch = guessWord[i];
    const st = statuses[i];
    const prev = nextKeys[ch] ?? 'empty';
    if (STATUS_PRIORITY[st] > STATUS_PRIORITY[prev]) {
      nextKeys[ch] = st;
    }
  }

  const won = guessWord === state.targetWord;
  const gameOver = won || nextGuesses.length >= MAX_GUESSES;
  const roundBonus = won ? (MAX_GUESSES + 1 - nextGuesses.length) * 150 + (state.hintUsed ? 100 : 250) : 0;

  return {
    accepted: true,
    wonNow: won,
    lostNow: !won && gameOver,
    state: {
      ...state,
      guesses: nextGuesses,
      currentGuess: '',
      keyStatuses: nextKeys,
      won,
      gameOver,
      score: state.score + roundBonus,
      streak: won ? state.streak + 1 : gameOver ? 0 : state.streak,
      notice: won
        ? 'Vault Unlocked!'
        : gameOver
        ? `Word was ${state.targetWord}`
        : null,
    },
  };
}

export function revealWordHint(state: WordVaultState): WordVaultState {
  if (state.gameOver || state.hintUsed) return state;
  // Find first unrevealed index in targetWord
  const revealedPositions = new Set<number>();
  for (const row of state.guesses) {
    row.statuses.forEach((st, idx) => {
      if (st === 'correct') revealedPositions.add(idx);
    });
  }
  let pickIdx = 0;
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (!revealedPositions.has(i)) {
      pickIdx = i;
      break;
    }
  }
  return {
    ...state,
    hintUsed: true,
    notice: `Clue: Letter ${pickIdx + 1} is "${state.targetWord[pickIdx]}"`,
  };
}
