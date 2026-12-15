export type BinaryOperator = '+' | '-' | '×' | '÷';
export type UnaryOperator = 'sqrt' | 'sq' | 'inv' | 'neg' | 'pct';

export interface TapeEntry {
  id: number;
  expression: string;
  result: string;
}

export interface CalculatorState {
  display: string;
  expression: string;
  pendingOp: BinaryOperator | null;
  accumulator: number | null;
  overwriteDisplay: boolean;
  memory: number;
  hasError: boolean;
  tape: TapeEntry[];
  nextTapeId: number;
  unlockCodeTriggered: boolean;
  unlockTriggerCount: number;
}

export function createCalculatorState(): CalculatorState {
  return {
    display: '0',
    expression: '',
    pendingOp: null,
    accumulator: null,
    overwriteDisplay: true,
    memory: 0,
    hasError: false,
    tape: [],
    nextTapeId: 1,
    unlockCodeTriggered: false,
    unlockTriggerCount: 0,
  };
}

export function formatCalcNumber(num: number): string {
  if (!Number.isFinite(num)) return 'Error';
  if (Object.is(num, -0)) return '0';
  const abs = Math.abs(num);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
    return num.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(num.toPrecision(12));
  return String(rounded);
}

function computeBinary(a: number, b: number, op: BinaryOperator): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? null : a / b;
  }
}

export function inputDigit(state: CalculatorState, digit: string): CalculatorState {
  if (state.hasError) {
    return { ...createCalculatorState(), memory: state.memory, tape: state.tape, nextTapeId: state.nextTapeId, unlockTriggerCount: state.unlockTriggerCount, display: digit, overwriteDisplay: false };
  }
  if (state.overwriteDisplay || state.display === '0') {
    return {
      ...state,
      display: digit,
      overwriteDisplay: false,
      unlockCodeTriggered: false,
    };
  }
  if (state.display.replace('-', '').replace('.', '').length >= 14) {
    return state;
  }
  return {
    ...state,
    display: state.display + digit,
    unlockCodeTriggered: false,
  };
}

export function inputDecimal(state: CalculatorState): CalculatorState {
  if (state.hasError) {
    return { ...createCalculatorState(), memory: state.memory, tape: state.tape, nextTapeId: state.nextTapeId, unlockTriggerCount: state.unlockTriggerCount, display: '0.', overwriteDisplay: false };
  }
  if (state.overwriteDisplay) {
    return { ...state, display: '0.', overwriteDisplay: false, unlockCodeTriggered: false };
  }
  if (state.display.includes('.')) return state;
  return { ...state, display: state.display + '.', unlockCodeTriggered: false };
}

export function inputBackspace(state: CalculatorState): CalculatorState {
  if (state.hasError || state.overwriteDisplay) {
    return { ...state, display: '0', overwriteDisplay: true, hasError: false };
  }
  if (state.display.length <= 1 || (state.display.length === 2 && state.display.startsWith('-'))) {
    return { ...state, display: '0', overwriteDisplay: true };
  }
  return { ...state, display: state.display.slice(0, -1) };
}

export function inputClearAll(state: CalculatorState): CalculatorState {
  return {
    ...createCalculatorState(),
    memory: state.memory,
    tape: state.tape,
    nextTapeId: state.nextTapeId,
    unlockTriggerCount: state.unlockTriggerCount,
  };
}

export function inputClearEntry(state: CalculatorState): CalculatorState {
  return {
    ...state,
    display: '0',
    overwriteDisplay: true,
    hasError: false,
  };
}

export function inputOperator(state: CalculatorState, op: BinaryOperator): CalculatorState {
  if (state.hasError) return state;
  const current = Number(state.display);

  if (state.pendingOp && state.accumulator !== null && !state.overwriteDisplay) {
    const res = computeBinary(state.accumulator, current, state.pendingOp);
    if (res === null) {
      return {
        ...state,
        display: 'Error',
        expression: `${formatCalcNumber(state.accumulator)} ${state.pendingOp} 0`,
        pendingOp: null,
        accumulator: null,
        overwriteDisplay: true,
        hasError: true,
      };
    }
    const formatted = formatCalcNumber(res);
    return {
      ...state,
      display: formatted,
      accumulator: res,
      pendingOp: op,
      expression: `${formatted} ${op}`,
      overwriteDisplay: true,
      unlockCodeTriggered: false,
    };
  }

  return {
    ...state,
    accumulator: current,
    pendingOp: op,
    expression: `${formatCalcNumber(current)} ${op}`,
    overwriteDisplay: true,
    unlockCodeTriggered: false,
  };
}

export function inputEquals(state: CalculatorState): CalculatorState {
  if (state.hasError) return state;

  // Secret calculator unlock code: typing 2048 and pressing '=' opens the full-screen Game Hub
  if (state.pendingOp === null && state.display === '2048') {
    const entry: TapeEntry = {
      id: state.nextTapeId,
      expression: '2048',
      result: '2048',
    };
    return {
      ...state,
      expression: '2048 =',
      overwriteDisplay: true,
      tape: [entry, ...state.tape].slice(0, 30),
      nextTapeId: state.nextTapeId + 1,
      unlockCodeTriggered: true,
      unlockTriggerCount: state.unlockTriggerCount + 1,
    };
  }

  if (state.pendingOp === null || state.accumulator === null) {
    return {
      ...state,
      expression: `${state.display} =`,
      overwriteDisplay: true,
    };
  }

  const rhs = Number(state.display);
  const exprStr = `${formatCalcNumber(state.accumulator)} ${state.pendingOp} ${formatCalcNumber(rhs)}`;
  const res = computeBinary(state.accumulator, rhs, state.pendingOp);

  if (res === null) {
    return {
      ...state,
      display: 'Error',
      expression: `${exprStr} =`,
      pendingOp: null,
      accumulator: null,
      overwriteDisplay: true,
      hasError: true,
    };
  }

  const formatted = formatCalcNumber(res);
  const entry: TapeEntry = {
    id: state.nextTapeId,
    expression: exprStr,
    result: formatted,
  };

  return {
    ...state,
    display: formatted,
    expression: `${exprStr} =`,
    pendingOp: null,
    accumulator: null,
    overwriteDisplay: true,
    tape: [entry, ...state.tape].slice(0, 30),
    nextTapeId: state.nextTapeId + 1,
    unlockCodeTriggered: false,
  };
}

export function inputUnary(state: CalculatorState, op: UnaryOperator): CalculatorState {
  if (state.hasError) return state;
  const current = Number(state.display);
  let nextVal: number | null = null;
  let exprLabel = '';

  switch (op) {
    case 'neg':
      nextVal = -current;
      return { ...state, display: formatCalcNumber(nextVal) };
    case 'pct':
      if (state.accumulator !== null && (state.pendingOp === '+' || state.pendingOp === '-')) {
        nextVal = (state.accumulator * current) / 100;
      } else {
        nextVal = current / 100;
      }
      return { ...state, display: formatCalcNumber(nextVal), overwriteDisplay: true };
    case 'sqrt':
      if (current < 0) {
        return { ...state, display: 'Error', expression: `√(${state.display})`, hasError: true, overwriteDisplay: true };
      }
      nextVal = Math.sqrt(current);
      exprLabel = `√(${formatCalcNumber(current)})`;
      break;
    case 'sq':
      nextVal = current * current;
      exprLabel = `sqr(${formatCalcNumber(current)})`;
      break;
    case 'inv':
      if (current === 0) {
        return { ...state, display: 'Error', expression: '1 / 0', hasError: true, overwriteDisplay: true };
      }
      nextVal = 1 / current;
      exprLabel = `1/(${formatCalcNumber(current)})`;
      break;
  }

  const formatted = formatCalcNumber(nextVal);
  const entry: TapeEntry = {
    id: state.nextTapeId,
    expression: exprLabel,
    result: formatted,
  };

  return {
    ...state,
    display: formatted,
    expression: `${exprLabel} =`,
    overwriteDisplay: true,
    tape: [entry, ...state.tape].slice(0, 30),
    nextTapeId: state.nextTapeId + 1,
  };
}

export function inputPi(state: CalculatorState): CalculatorState {
  return {
    ...state,
    display: formatCalcNumber(Math.PI),
    overwriteDisplay: true,
    hasError: false,
  };
}

export function memoryOp(state: CalculatorState, op: 'MC' | 'MR' | 'M+' | 'M-'): CalculatorState {
  if (state.hasError && op !== 'MC') return state;
  const current = Number(state.display) || 0;
  switch (op) {
    case 'MC':
      return { ...state, memory: 0 };
    case 'MR':
      return { ...state, display: formatCalcNumber(state.memory), overwriteDisplay: true };
    case 'M+':
      return { ...state, memory: state.memory + current, overwriteDisplay: true };
    case 'M-':
      return { ...state, memory: state.memory - current, overwriteDisplay: true };
  }
}
