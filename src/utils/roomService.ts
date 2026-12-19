import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { STARTING_FEN } from '../engines/grand-chess/engine';
import {
  COLS,
  createFourLineState,
  dropDisc,
  FourLineState,
  ROWS,
} from '../engines/four-line/engine';
import { sanitizeOperatorName } from './cloudSync';
import {
  decodeFourLineBoard,
  EMPTY_FOURLINE_BOARD_STRING,
  encodeFourLineBoard,
  generateRoomCode,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  resolveBenchmarkPairOutcome,
  RoomMode,
  SharedRoomDoc,
} from './roomLogic';
import { ModuleId } from './metrics';

export interface UnifiedDirectoryItem {
  kind: 'board' | 'studio';
  id: string;
  roomCode: string;
  moduleId: ModuleId;
  modeLabel: string;
  status: 'waiting' | 'active' | 'finished';
  hostName: string;
  guestName: string;
  isMine: boolean;
  resultReason: string;
  hostValue?: number;
  guestValue?: number;
  hostSubmitted?: boolean;
  guestSubmitted?: boolean;
}

interface BoardSessionSummary {
  matchId: string;
  roomCode: string;
  status: 'waiting' | 'active' | 'finished';
  resultReason: string;
  whiteUid: string;
  blackUid: string;
  whiteName: string;
  blackName: string;
  moveCount: number;
}

export async function fetchUnifiedRoomDirectory(user: User | null): Promise<UnifiedDirectoryItem[]> {
  if (!user && !auth.currentUser) return [];
  const uid = (user ?? auth.currentUser)!.uid;

  const items = new Map<string, UnifiedDirectoryItem>();

  try {
    const [
      waitRoomsSnap,
      hostRoomsSnap,
      guestRoomsSnap,
      waitBoardSnap,
      whiteBoardSnap,
      blackBoardSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'multiplayer_rooms'), where('status', '==', 'waiting'), limit(15))),
      getDocs(query(collection(db, 'multiplayer_rooms'), where('hostUid', '==', uid), limit(15))),
      getDocs(query(collection(db, 'multiplayer_rooms'), where('guestUid', '==', uid), limit(15))),
      getDocs(query(collection(db, 'chess_matches'), where('status', '==', 'waiting'), limit(12))),
      getDocs(query(collection(db, 'chess_matches'), where('whiteUid', '==', uid), limit(12))),
      getDocs(query(collection(db, 'chess_matches'), where('blackUid', '==', uid), limit(12))),
    ]);

    for (const snap of [hostRoomsSnap, guestRoomsSnap, waitRoomsSnap]) {
      snap.docs.forEach((d) => {
        const r = d.data() as SharedRoomDoc;
        if (r.status === 'finished' && r.hostUid !== uid && r.guestUid !== uid) return;
        items.set(`studio:${r.roomId}`, {
          kind: 'studio',
          id: r.roomId,
          roomCode: r.roomCode,
          moduleId: r.gameId,
          modeLabel: r.mode === 'turn_2p' ? 'Live 2-Seat Room' : 'Benchmark Pair',
          status: r.status,
          hostName: r.hostName || 'Host',
          guestName: r.guestName || '',
          isMine: r.hostUid === uid || r.guestUid === uid,
          resultReason: r.resultReason || '',
          hostValue: r.hostScore,
          guestValue: r.guestScore,
          hostSubmitted: r.hostSubmitted,
          guestSubmitted: r.guestSubmitted,
        });
      });
    }

    for (const snap of [whiteBoardSnap, blackBoardSnap, waitBoardSnap]) {
      snap.docs.forEach((d) => {
        const c = d.data() as BoardSessionSummary;
        if (c.status === 'finished') return;
        items.set(`board:${c.matchId}`, {
          kind: 'board',
          id: c.matchId,
          roomCode: c.roomCode,
          moduleId: 'grand-chess',
          modeLabel: 'Online 2-Seat Board',
          status: c.status,
          hostName: c.whiteName || c.blackName || 'Host',
          guestName: c.whiteName && c.blackName ? c.blackName : '',
          isMine: c.whiteUid === uid || c.blackUid === uid,
          resultReason: c.resultReason || '',
        });
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'multiplayer_rooms');
  }

  const list = Array.from(items.values());
  list.sort((a, b) => {
    const statusOrder = (s: UnifiedDirectoryItem['status']) =>
      s === 'active' ? 0 : s === 'waiting' ? 1 : 2;
    if (a.isMine !== b.isMine) return a.isMine ? -1 : 1;
    return statusOrder(a.status) - statusOrder(b.status);
  });
  return list;
}

export async function createBoardLobbySession(user: User): Promise<string> {
  const roomCode = generateRoomCode('BRD');
  const hostName = sanitizeOperatorName(user).slice(0, 40) || 'Operator';
  const path = `chess_matches/${roomCode}`;

  const payload = {
    matchId: roomCode,
    roomCode,
    fen: STARTING_FEN,
    lastMove: '',
    moveLog: '',
    turn: 'w',
    status: 'waiting',
    result: 'ongoing',
    resultReason: '',
    whiteUid: user.uid,
    blackUid: '',
    whiteName: hostName,
    blackName: '',
    createdBy: user.uid,
    winnerUid: '',
    moveCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'chess_matches', roomCode), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return roomCode;
}

export async function createSharedRoom(params: {
  moduleId: ModuleId;
  mode: RoomMode;
  user: User;
}): Promise<SharedRoomDoc> {
  const { moduleId, mode, user } = params;
  const prefix = mode === 'turn_2p' ? 'LINE' : 'PAIR';
  const roomCode = generateRoomCode(prefix);
  const hostName = sanitizeOperatorName(user);
  const path = `multiplayer_rooms/${roomCode}`;

  const payload = {
    roomId: roomCode,
    roomCode,
    gameId: mode === 'turn_2p' ? ('four-line' as ModuleId) : moduleId,
    mode,
    status: 'waiting' as const,
    result: 'ongoing' as const,
    resultReason: '',
    createdBy: user.uid,
    hostUid: user.uid,
    guestUid: '',
    hostName,
    guestName: '',
    winnerUid: '',
    boardState: mode === 'turn_2p' ? EMPTY_FOURLINE_BOARD_STRING : '',
    turn: '1' as const,
    moveCount: 0,
    lastMove: '',
    hostScore: 0,
    guestScore: 0,
    hostTimeMs: 0,
    guestTimeMs: 0,
    hostSubmitted: false,
    guestSubmitted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'multiplayer_rooms', roomCode), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    ...payload,
    createdAt: undefined,
    updatedAt: undefined,
  } as unknown as SharedRoomDoc;
}

export async function joinSharedRoom(
  rawCode: string,
  user: User
): Promise<SharedRoomDoc> {
  const roomCode = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeFormat(roomCode)) {
    throw new Error('Enter a valid room code (e.g. PAIR-AB12 or LINE-AB12).');
  }

  const path = `multiplayer_rooms/${roomCode}`;
  const ref = doc(db, 'multiplayer_rooms', roomCode);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!snap || !snap.exists()) {
    throw new Error(`No room found with code ${roomCode}.`);
  }

  const room = snap.data() as SharedRoomDoc;
  if (room.hostUid === user.uid || room.guestUid === user.uid) {
    return room;
  }

  if (room.status !== 'waiting' || room.guestUid !== '') {
    throw new Error('This room already has two seats filled or has concluded.');
  }

  const guestName = sanitizeOperatorName(user);
  try {
    await updateDoc(ref, {
      guestUid: user.uid,
      guestName,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...room,
    guestUid: user.uid,
    guestName,
    status: 'active',
  };
}

export async function inspectRoomByCode(
  rawCode: string
): Promise<{ kind: 'board' | 'studio'; moduleId: ModuleId; roomCode: string } | null> {
  const roomCode = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeFormat(roomCode)) return null;

  try {
    const roomSnap = await getDoc(doc(db, 'multiplayer_rooms', roomCode));
    if (roomSnap.exists()) {
      const data = roomSnap.data() as SharedRoomDoc;
      return { kind: 'studio', moduleId: data.gameId, roomCode: data.roomCode };
    }
  } catch {
    // Fall through to board check
  }

  try {
    const boardSnap = await getDoc(doc(db, 'chess_matches', roomCode));
    if (boardSnap.exists()) {
      return { kind: 'board', moduleId: 'grand-chess', roomCode };
    }
  } catch {
    // Ignore
  }

  return null;
}

export async function commitFourLineOnlineMove(params: {
  room: SharedRoomDoc;
  user: User;
  col: number;
}): Promise<FourLineState | null> {
  const { room, user, col } = params;
  if (room.mode !== 'turn_2p' || room.status !== 'active') return null;

  const myTurn: '1' | '2' | null =
    room.hostUid === user.uid ? '1' : room.guestUid === user.uid ? '2' : null;
  if (myTurn !== room.turn) return null;

  const board = decodeFourLineBoard(room.boardState);
  const current: FourLineState = {
    ...createFourLineState('tactician'),
    board,
    currentTurn: room.turn === '1' ? 1 : 2,
    moves: room.moveCount,
  };

  const next = dropDisc(current, col);
  if (!next) return null;

  const isWin = next.winner === 1 || next.winner === 2;
  const isFinished = isWin || next.isDraw;
  const result =
    next.winner === 1
      ? 'host_win'
      : next.winner === 2
      ? 'guest_win'
      : next.isDraw
      ? 'draw'
      : 'ongoing';
  const winnerUid =
    next.winner === 1 ? room.hostUid : next.winner === 2 ? room.guestUid : '';
  const resultReason =
    next.winner === 1
      ? `${room.hostName || 'Host'} connected four`
      : next.winner === 2
      ? `${room.guestName || 'Guest'} connected four`
      : next.isDraw
      ? 'Grid full · Draw'
      : '';

  const path = `multiplayer_rooms/${room.roomId}`;
  try {
    await updateDoc(doc(db, 'multiplayer_rooms', room.roomId), {
      boardState: encodeFourLineBoard(next.board),
      turn: room.turn === '1' ? '2' : '1',
      moveCount: room.moveCount + 1,
      lastMove: `c${col + 1}`,
      status: isFinished ? 'finished' : 'active',
      result,
      resultReason: resultReason.slice(0, 64),
      winnerUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return next;
}

export async function cancelOrLeaveRoom(
  room: SharedRoomDoc,
  user: User
): Promise<void> {
  const path = `multiplayer_rooms/${room.roomId}`;
  const ref = doc(db, 'multiplayer_rooms', room.roomId);
  if (room.status === 'waiting' && room.createdBy === user.uid) {
    try {
      await deleteDoc(ref);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    return;
  }

  if (room.status === 'active') {
    const iAmHost = room.hostUid === user.uid;
    try {
      await updateDoc(ref, {
        status: 'finished',
        result: iAmHost ? 'guest_win' : 'host_win',
        resultReason: `${iAmHost ? room.hostName || 'Host' : room.guestName || 'Guest'} departed`.slice(0, 64),
        winnerUid: iAmHost ? room.guestUid : room.hostUid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }
}

export async function submitBenchmarkPairOutcome(params: {
  room: SharedRoomDoc;
  user: User;
  value: number;
  timeMs?: number;
}): Promise<void> {
  const { room, user } = params;
  if (room.mode !== 'score_duel' || room.status === 'finished') return;

  const cleanValue = Math.max(0, Math.min(100_000_000, Math.round(params.value)));
  const cleanTimeMs =
    typeof params.timeMs === 'number' && Number.isFinite(params.timeMs) && params.timeMs > 0
      ? Math.max(0, Math.min(36_000_000, Math.round(params.timeMs)))
      : 0;

  const path = `multiplayer_rooms/${room.roomId}`;
  const ref = doc(db, 'multiplayer_rooms', room.roomId);
  const iAmHost = room.hostUid === user.uid;
  const iAmGuest = room.guestUid === user.uid;
  if (!iAmHost && !iAmGuest) return;

  if (iAmHost && !room.hostSubmitted) {
    if (room.guestSubmitted && room.status === 'active') {
      const resolved = resolveBenchmarkPairOutcome({
        moduleId: room.gameId,
        hostUid: room.hostUid,
        guestUid: room.guestUid,
        hostName: room.hostName,
        guestName: room.guestName,
        hostValue: cleanValue,
        guestValue: room.guestScore,
        hostTimeMs: cleanTimeMs,
        guestTimeMs: room.guestTimeMs,
      });
      try {
        await updateDoc(ref, {
          hostScore: cleanValue,
          hostTimeMs: cleanTimeMs,
          hostSubmitted: true,
          status: 'finished',
          result: resolved.result,
          resultReason: resolved.resultReason.slice(0, 64),
          winnerUid: resolved.winnerUid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      try {
        await updateDoc(ref, {
          hostScore: cleanValue,
          hostTimeMs: cleanTimeMs,
          hostSubmitted: true,
          status: room.status,
          result: 'ongoing',
          resultReason: '',
          winnerUid: '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  } else if (iAmGuest && !room.guestSubmitted && room.status === 'active') {
    if (room.hostSubmitted) {
      const resolved = resolveBenchmarkPairOutcome({
        moduleId: room.gameId,
        hostUid: room.hostUid,
        guestUid: room.guestUid,
        hostName: room.hostName,
        guestName: room.guestName,
        hostValue: room.hostScore,
        guestValue: cleanValue,
        hostTimeMs: room.hostTimeMs,
        guestTimeMs: cleanTimeMs,
      });
      try {
        await updateDoc(ref, {
          guestScore: cleanValue,
          guestTimeMs: cleanTimeMs,
          guestSubmitted: true,
          status: 'finished',
          result: resolved.result,
          resultReason: resolved.resultReason.slice(0, 64),
          winnerUid: resolved.winnerUid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      try {
        await updateDoc(ref, {
          guestScore: cleanValue,
          guestTimeMs: cleanTimeMs,
          guestSubmitted: true,
          status: 'active',
          result: 'ongoing',
          resultReason: '',
          winnerUid: '',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }
}

export function fourLineBoardCellCount(): number {
  return ROWS * COLS;
}
