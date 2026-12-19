import { DiscColor, COLS, ROWS } from '../engines/four-line/engine';
import { ModuleId, TIMED_MODULES } from './metrics';

export type RoomMode = 'turn_2p' | 'score_duel';
export type RoomStatus = 'waiting' | 'active' | 'finished';
export type RoomResult = 'ongoing' | 'host_win' | 'guest_win' | 'draw';

// Keeps exact Firestore document field names for live DB compatibility.
export interface SharedRoomDoc {
  roomId: string;
  roomCode: string;
  gameId: ModuleId;
  mode: RoomMode;
  status: RoomStatus;
  result: RoomResult;
  resultReason: string;
  createdBy: string;
  hostUid: string;
  guestUid: string;
  hostName: string;
  guestName: string;
  winnerUid: string;
  boardState: string;
  turn: '1' | '2';
  moveCount: number;
  lastMove: string;
  hostScore: number;
  guestScore: number;
  hostTimeMs: number;
  guestTimeMs: number;
  hostSubmitted: boolean;
  guestSubmitted: boolean;
}

export const EMPTY_FOURLINE_BOARD_STRING = '0'.repeat(ROWS * COLS);

export function encodeFourLineBoard(board: DiscColor[][]): string {
  let out = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = board[r]?.[c];
      out += v === 1 ? '1' : v === 2 ? '2' : '0';
    }
  }
  return out;
}

export function decodeFourLineBoard(encoded: string): DiscColor[][] {
  const clean = typeof encoded === 'string' ? encoded : '';
  const board: DiscColor[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const row: DiscColor[] = [];
    for (let c = 0; c < COLS; c++) {
      const ch = clean[r * COLS + c];
      row.push(ch === '1' ? 1 : ch === '2' ? 2 : 0);
    }
    board.push(row);
  }
  return board;
}

export function generateRoomCode(prefix: 'BRD' | 'LINE' | 'PAIR'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidRoomCodeFormat(code: string): boolean {
  return /^[A-Z0-9-]{4,16}$/.test(code);
}

export function buildRoomInviteUrl(origin: string, moduleId: ModuleId, roomCode: string): string {
  const base = origin.replace(/\/$/, '');
  return `${base}/?module=${encodeURIComponent(moduleId)}&room=${encodeURIComponent(roomCode)}`;
}

export function parseInviteParams(search: string): {
  moduleId: string | null;
  roomCode: string | null;
  autostart: boolean;
} {
  const params = new URLSearchParams(search);
  const rawRoom = params.get('room');
  const cleanRoom = rawRoom ? normalizeRoomCode(rawRoom) : null;
  return {
    moduleId: params.get('module'),
    roomCode: cleanRoom && isValidRoomCodeFormat(cleanRoom) ? cleanRoom : null,
    autostart: params.get('autostart') === '1',
  };
}

export function resolveBenchmarkPairOutcome(params: {
  moduleId: ModuleId;
  hostUid: string;
  guestUid: string;
  hostName: string;
  guestName: string;
  hostValue: number;
  guestValue: number;
  hostTimeMs: number;
  guestTimeMs: number;
}): {
  result: 'host_win' | 'guest_win' | 'draw';
  winnerUid: string;
  resultReason: string;
} {
  const hostLabel = params.hostName || 'Host';
  const guestLabel = params.guestName || 'Guest';

  if (TIMED_MODULES.has(params.moduleId)) {
    const hTime = params.hostTimeMs > 0 ? params.hostTimeMs : 0;
    const gTime = params.guestTimeMs > 0 ? params.guestTimeMs : 0;
    if (hTime > 0 && gTime > 0 && hTime !== gTime) {
      if (hTime < gTime) {
        return {
          result: 'host_win',
          winnerUid: params.hostUid,
          resultReason: `${hostLabel} led time (${(hTime / 1000).toFixed(2)}s vs ${(gTime / 1000).toFixed(2)}s)`,
        };
      }
      return {
        result: 'guest_win',
        winnerUid: params.guestUid,
        resultReason: `${guestLabel} led time (${(gTime / 1000).toFixed(2)}s vs ${(hTime / 1000).toFixed(2)}s)`,
      };
    }
    if (hTime > 0 && gTime === 0) {
      return {
        result: 'host_win',
        winnerUid: params.hostUid,
        resultReason: `${hostLabel} completed course`,
      };
    }
    if (gTime > 0 && hTime === 0) {
      return {
        result: 'guest_win',
        winnerUid: params.guestUid,
        resultReason: `${guestLabel} completed course`,
      };
    }
  }

  if (params.hostValue > params.guestValue) {
    return {
      result: 'host_win',
      winnerUid: params.hostUid,
      resultReason: `${hostLabel} led ${params.hostValue.toLocaleString()} to ${params.guestValue.toLocaleString()}`,
    };
  }
  if (params.guestValue > params.hostValue) {
    return {
      result: 'guest_win',
      winnerUid: params.guestUid,
      resultReason: `${guestLabel} led ${params.guestValue.toLocaleString()} to ${params.hostValue.toLocaleString()}`,
    };
  }
  return {
    result: 'draw',
    winnerUid: '',
    resultReason: `Matched pair at ${params.hostValue.toLocaleString()}`,
  };
}
