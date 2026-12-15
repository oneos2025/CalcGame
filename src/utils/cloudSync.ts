import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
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
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { ArcadeRecords, createEmptyRecords, GameId, GameRecord } from './scores';

export interface LeaderboardRow {
  entryId: string;
  gameId: GameId;
  uid: string;
  playerName: string;
  bestScore: number;
  bestTimeMs: number;
  plays: number;
  wins: number;
}

const ALL_GAME_IDS: GameId[] = [
  'iron-orbit',
  'cinder-leap',
  'tilesmith',
  'four-line',
  'apex-circuit',
  'prism-pop',
  'serpent',
  'word-vault',
  'pulse-dash',
  'grand-chess',
];

export function sanitizePlayerName(user: User | null): string {
  const raw = user?.displayName?.trim() || 'Player';
  return raw.slice(0, 40) || 'Player';
}

export function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled in Firebase Authentication yet.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Allow popups or use email & password.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase. Check your connection.';
    default:
      return 'Authentication failed. Please try again.';
  }
}

export async function signInWithGoogleAccount(): Promise<User | null> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim().slice(0, 40);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

function clampInt(n: unknown, max: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0;
  return Math.max(0, Math.min(max, v));
}

function toFirestoreRecords(records: ArcadeRecords): Record<
  GameId,
  { bestScore: number; bestTimeMs: number; plays: number; wins: number; lastPlayedAt: string }
> {
  const out = {} as Record<
    GameId,
    { bestScore: number; bestTimeMs: number; plays: number; wins: number; lastPlayedAt: string }
  >;
  for (const id of ALL_GAME_IDS) {
    const r = records[id];
    out[id] = {
      bestScore: clampInt(r?.bestScore, 100_000_000),
      bestTimeMs: clampInt(r?.bestTimeMs ?? 0, 36_000_000),
      plays: clampInt(r?.plays, 100_000),
      wins: clampInt(r?.wins, 100_000),
      lastPlayedAt: (r?.lastPlayedAt ?? '').slice(0, 40),
    };
  }
  return out;
}

function fromFirestoreRecords(raw: Record<string, Partial<GameRecord>> | undefined): ArcadeRecords {
  const base = createEmptyRecords();
  if (!raw) return base;
  for (const id of ALL_GAME_IDS) {
    const item = raw[id];
    if (!item || typeof item !== 'object') continue;
    const rawTime = item.bestTimeMs;
    base[id] = {
      bestScore: clampInt(item.bestScore, 100_000_000),
      bestTimeMs:
        typeof rawTime === 'number' && Number.isFinite(rawTime) && rawTime > 0 ? Math.round(rawTime) : null,
      plays: clampInt(item.plays, 100_000),
      wins: clampInt(item.wins, 100_000),
      lastPlayedAt: item.lastPlayedAt ? String(item.lastPlayedAt) : null,
    };
  }
  return base;
}

export function mergeArcadeRecords(local: ArcadeRecords, remote: ArcadeRecords): ArcadeRecords {
  const merged = createEmptyRecords();
  for (const id of ALL_GAME_IDS) {
    const l = local[id];
    const r = remote[id];
    const lTime = l.bestTimeMs && l.bestTimeMs > 0 ? l.bestTimeMs : null;
    const rTime = r.bestTimeMs && r.bestTimeMs > 0 ? r.bestTimeMs : null;
    const bestTimeMs =
      lTime !== null && rTime !== null ? Math.min(lTime, rTime) : lTime ?? rTime;

    const lDate = l.lastPlayedAt ? Date.parse(l.lastPlayedAt) : 0;
    const rDate = r.lastPlayedAt ? Date.parse(r.lastPlayedAt) : 0;

    merged[id] = {
      bestScore: Math.max(l.bestScore, r.bestScore),
      bestTimeMs,
      plays: Math.max(l.plays, r.plays),
      wins: Math.max(l.wins, r.wins),
      lastPlayedAt:
        rDate > lDate ? r.lastPlayedAt : l.lastPlayedAt ?? r.lastPlayedAt ?? null,
    };
  }
  return merged;
}

async function upsertUserProgressDoc(
  user: User,
  records: ArcadeRecords,
  knownExists?: boolean
): Promise<void> {
  const path = `user_progress/${user.uid}`;
  const ref = doc(db, 'user_progress', user.uid);
  const fsRecords = toFirestoreRecords(records);
  let totalPlays = 0;
  let totalWins = 0;
  for (const id of ALL_GAME_IDS) {
    totalPlays += fsRecords[id].plays;
    totalWins += fsRecords[id].wins;
  }

  try {
    let exists = knownExists;
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
    }

    if (exists) {
      await updateDoc(ref, {
        displayName: sanitizePlayerName(user),
        totalPlays,
        totalWins,
        records: fsRecords,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        displayName: sanitizePlayerName(user),
        totalPlays,
        totalWins,
        records: fsRecords,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function upsertLeaderboardEntryDoc(
  user: User,
  gameId: GameId,
  rec: GameRecord
): Promise<void> {
  if (rec.plays <= 0 && rec.bestScore <= 0 && !(rec.bestTimeMs && rec.bestTimeMs > 0)) {
    return;
  }
  const entryId = `${gameId}__${user.uid}`;
  const path = `leaderboard_entries/${entryId}`;
  const ref = doc(db, 'leaderboard_entries', entryId);

  try {
    const snap = await getDoc(ref);
    const payload = {
      playerName: sanitizePlayerName(user),
      bestScore: clampInt(rec.bestScore, 100_000_000),
      bestTimeMs: clampInt(rec.bestTimeMs ?? 0, 36_000_000),
      plays: clampInt(rec.plays, 100_000),
      wins: clampInt(rec.wins, 100_000),
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        entryId,
        gameId,
        uid: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncUserProgressOnLogin(
  user: User,
  localRecords: ArcadeRecords
): Promise<ArcadeRecords> {
  const path = `user_progress/${user.uid}`;
  const ref = doc(db, 'user_progress', user.uid);
  let remoteExists = false;
  let remoteRecords = createEmptyRecords();

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      remoteExists = true;
      const data = snap.data() as { records?: Record<string, Partial<GameRecord>> };
      remoteRecords = fromFirestoreRecords(data.records);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const merged = mergeArcadeRecords(localRecords, remoteRecords);
  await upsertUserProgressDoc(user, merged, remoteExists);

  // Publish any existing non-zero game stats to the global leaderboard
  await Promise.all(
    ALL_GAME_IDS.map((id) => upsertLeaderboardEntryDoc(user, id, merged[id]))
  );

  return merged;
}

export async function syncGameOutcomeToCloud(
  user: User,
  gameId: GameId,
  records: ArcadeRecords
): Promise<void> {
  await Promise.all([
    upsertUserProgressDoc(user, records),
    upsertLeaderboardEntryDoc(user, gameId, records[gameId]),
  ]);
}

export async function resetUserCloudProgress(user: User): Promise<void> {
  const progressRef = doc(db, 'user_progress', user.uid);
  try {
    const snap = await getDoc(progressRef);
    if (snap.exists()) {
      await deleteDoc(progressRef);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_progress/${user.uid}`);
  }

  await Promise.all(
    ALL_GAME_IDS.map(async (gid) => {
      const entryId = `${gid}__${user.uid}`;
      const entryRef = doc(db, 'leaderboard_entries', entryId);
      try {
        const snap = await getDoc(entryRef);
        if (snap.exists()) {
          await deleteDoc(entryRef);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `leaderboard_entries/${entryId}`);
      }
    })
  );
}

export async function fetchLeaderboardForGame(gameId: GameId): Promise<LeaderboardRow[]> {
  const path = 'leaderboard_entries';
  try {
    const q = query(
      collection(db, path),
      where('gameId', '==', gameId),
      limit(100)
    );
    const snap = await getDocs(q);
    const rows: LeaderboardRow[] = snap.docs.map((d) => d.data() as LeaderboardRow);

    rows.sort((a, b) => {
      if (gameId === 'apex-circuit') {
        const aHasTime = a.bestTimeMs > 0;
        const bHasTime = b.bestTimeMs > 0;
        if (aHasTime && bHasTime && a.bestTimeMs !== b.bestTimeMs) {
          return a.bestTimeMs - b.bestTimeMs;
        }
        if (aHasTime !== bHasTime) return aHasTime ? -1 : 1;
      }
      return b.bestScore - a.bestScore || b.wins - a.wins || a.plays - b.plays;
    });

    return rows.slice(0, 25);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
