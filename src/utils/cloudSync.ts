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
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { createEmptyRecords, ModuleId, ModuleRecord, ModuleRecords, TIMED_MODULES } from './metrics';

export interface BenchmarkRow {
  entryId: string;
  moduleId: ModuleId;
  uid: string;
  memberName: string;
  bestValue: number;
  bestTimeMs: number;
  runs: number;
  clears: number;
}

const ALL_MODULE_IDS: ModuleId[] = [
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
  'sky-ace',
  'dune-rally',
  'tunnel-rush-3d',
  'tank-bastion',
  'voxel-tower',
  'golf-links',
  'billiards-club',
  'bowling-alley',
  'alpine-slalom',
  'harbor-patrol',
  'mech-arena',
  'cube-cascade',
  'marble-labyrinth',
  'star-trench',
  'solaris-table',
  'strata-breaker',
  'aether-relay',
];

export function sanitizeOperatorName(user: User | null): string {
  const raw = user?.displayName?.trim() || 'Operator';
  return raw.slice(0, 40) || 'Operator';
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
  const clamped = Math.max(0, Math.min(max, v));
  return clamped === 0 ? 0 : clamped;
}

// Preserves existing Firestore document schema field names for live DB compatibility.
function toFirestoreRecords(records: ModuleRecords): Record<
  ModuleId,
  { bestScore: number; bestTimeMs: number; plays: number; wins: number; lastPlayedAt: string }
> {
  const out = {} as Record<
    ModuleId,
    { bestScore: number; bestTimeMs: number; plays: number; wins: number; lastPlayedAt: string }
  >;
  for (const id of ALL_MODULE_IDS) {
    const r = records[id];
    out[id] = {
      bestScore: clampInt(r?.bestValue, 100_000_000),
      bestTimeMs: clampInt(r?.bestTimeMs ?? 0, 36_000_000),
      plays: clampInt(r?.runs, 100_000),
      wins: clampInt(r?.clears, 100_000),
      lastPlayedAt: (r?.lastRunAt ?? '').slice(0, 40),
    };
  }
  return out;
}

interface RawRemoteRecord {
  bestScore?: number;
  bestTimeMs?: number;
  plays?: number;
  wins?: number;
  lastPlayedAt?: string | null;
}

function fromFirestoreRecords(raw: Record<string, RawRemoteRecord> | undefined): ModuleRecords {
  const base = createEmptyRecords();
  if (!raw) return base;
  for (const id of ALL_MODULE_IDS) {
    const item = raw[id];
    if (!item || typeof item !== 'object') continue;
    const rawTime = item.bestTimeMs;
    base[id] = {
      bestValue: clampInt(item.bestScore, 100_000_000),
      bestTimeMs:
        typeof rawTime === 'number' && Number.isFinite(rawTime) && rawTime > 0 ? Math.round(rawTime) : null,
      runs: clampInt(item.plays, 100_000),
      clears: clampInt(item.wins, 100_000),
      lastRunAt: item.lastPlayedAt ? String(item.lastPlayedAt) : null,
    };
  }
  return base;
}

export function mergeModuleRecords(local: ModuleRecords, remote: ModuleRecords): ModuleRecords {
  const merged = createEmptyRecords();
  for (const id of ALL_MODULE_IDS) {
    const l = local[id];
    const r = remote[id];
    const lTime = l.bestTimeMs && l.bestTimeMs > 0 ? l.bestTimeMs : null;
    const rTime = r.bestTimeMs && r.bestTimeMs > 0 ? r.bestTimeMs : null;
    const bestTimeMs =
      lTime !== null && rTime !== null ? Math.min(lTime, rTime) : lTime ?? rTime;

    const lDate = l.lastRunAt ? Date.parse(l.lastRunAt) : 0;
    const rDate = r.lastRunAt ? Date.parse(r.lastRunAt) : 0;

    merged[id] = {
      bestValue: Math.max(l.bestValue, r.bestValue),
      bestTimeMs,
      runs: Math.max(l.runs, r.runs),
      clears: Math.max(l.clears, r.clears),
      lastRunAt:
        rDate > lDate ? r.lastRunAt : l.lastRunAt ?? r.lastRunAt ?? null,
    };
  }
  return merged;
}

// Serialize per-uid sync mutations to avoid concurrent read-then-write races
const userSyncQueues = new Map<string, Promise<unknown>>();

function enqueueUserSync<T>(uid: string, task: () => Promise<T>): Promise<T> {
  const prev = userSyncQueues.get(uid) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  const cleanup = next.catch(() => {});
  userSyncQueues.set(uid, cleanup);
  return next;
}

function summarizeTotals(
  fsRecords: Record<ModuleId, { plays: number; wins: number }>
): { totalPlays: number; totalWins: number } {
  let totalPlays = 0;
  let totalWins = 0;
  for (const id of ALL_MODULE_IDS) {
    totalPlays += fsRecords[id].plays;
    totalWins += fsRecords[id].wins;
  }
  return {
    totalPlays: clampInt(totalPlays, 1_000_000),
    totalWins: clampInt(totalWins, 1_000_000),
  };
}

async function upsertUserProgressDoc(
  user: User,
  localRecords: ModuleRecords
): Promise<ModuleRecords> {
  const path = `user_progress/${user.uid}`;
  const ref = doc(db, 'user_progress', user.uid);

  try {
    return await runTransaction(db, async (tx) => {
      if (auth.currentUser?.uid !== user.uid) {
        return localRecords;
      }

      const snap = await tx.get(ref);
      const remoteRecords = snap.exists()
        ? fromFirestoreRecords((snap.data() as { records?: Record<string, RawRemoteRecord> }).records)
        : createEmptyRecords();
      const merged = mergeModuleRecords(localRecords, remoteRecords);
      const fsRecords = toFirestoreRecords(merged);
      const { totalPlays, totalWins } = summarizeTotals(fsRecords);
      const displayName = sanitizeOperatorName(auth.currentUser ?? user);

      if (snap.exists()) {
        tx.update(ref, {
          displayName,
          totalPlays,
          totalWins,
          records: fsRecords,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          uid: user.uid,
          displayName,
          totalPlays,
          totalWins,
          records: fsRecords,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return merged;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function upsertBenchmarkEntryDoc(
  user: User,
  moduleId: ModuleId,
  rec: ModuleRecord
): Promise<void> {
  if (rec.runs <= 0 && rec.bestValue <= 0 && !(rec.bestTimeMs && rec.bestTimeMs > 0)) {
    return;
  }
  const entryId = `${moduleId}__${user.uid}`;
  const path = `leaderboard_entries/${entryId}`;
  const ref = doc(db, 'leaderboard_entries', entryId);

  try {
    await runTransaction(db, async (tx) => {
      if (auth.currentUser?.uid !== user.uid) {
        return;
      }
      const snap = await tx.get(ref);
      const payload = {
        playerName: sanitizeOperatorName(auth.currentUser ?? user),
        bestScore: clampInt(rec.bestValue, 100_000_000),
        bestTimeMs: clampInt(rec.bestTimeMs ?? 0, 36_000_000),
        plays: clampInt(rec.runs, 100_000),
        wins: clampInt(rec.clears, 100_000),
        updatedAt: serverTimestamp(),
      };

      if (snap.exists()) {
        tx.update(ref, payload);
      } else {
        tx.set(ref, {
          entryId,
          gameId: moduleId,
          uid: user.uid,
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncUserProgressOnLogin(
  user: User,
  localRecords: ModuleRecords
): Promise<ModuleRecords> {
  return enqueueUserSync(user.uid, async () => {
    const merged = await upsertUserProgressDoc(user, localRecords);

    await Promise.all(
      ALL_MODULE_IDS.map((id) => upsertBenchmarkEntryDoc(user, id, merged[id]))
    );

    return merged;
  });
}

export async function syncModuleOutcomeToCloud(
  user: User,
  moduleId: ModuleId,
  records: ModuleRecords
): Promise<void> {
  return enqueueUserSync(user.uid, async () => {
    const merged = await upsertUserProgressDoc(user, records);
    await upsertBenchmarkEntryDoc(user, moduleId, merged[moduleId]);
  });
}

export async function resetUserCloudProgress(user: User): Promise<void> {
  return enqueueUserSync(user.uid, async () => {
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
      ALL_MODULE_IDS.map(async (mid) => {
        const entryId = `${mid}__${user.uid}`;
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
  });
}

interface RawBenchmarkDoc {
  entryId: string;
  gameId: ModuleId;
  uid: string;
  playerName: string;
  bestScore: number;
  bestTimeMs: number;
  plays: number;
  wins: number;
}

export async function fetchBenchmarksForModule(moduleId: ModuleId): Promise<BenchmarkRow[]> {
  const path = 'leaderboard_entries';
  try {
    const q = query(
      collection(db, path),
      where('gameId', '==', moduleId),
      limit(100)
    );
    const snap = await getDocs(q);
    const rows: BenchmarkRow[] = snap.docs.map((d) => {
      const raw = d.data() as RawBenchmarkDoc;
      return {
        entryId: raw.entryId,
        moduleId: raw.gameId,
        uid: raw.uid,
        memberName: raw.playerName || 'Operator',
        bestValue: Number(raw.bestScore) || 0,
        bestTimeMs: Number(raw.bestTimeMs) || 0,
        runs: Number(raw.plays) || 0,
        clears: Number(raw.wins) || 0,
      };
    });

    rows.sort((a, b) => {
      if (TIMED_MODULES.has(moduleId)) {
        const aHasTime = a.bestTimeMs > 0;
        const bHasTime = b.bestTimeMs > 0;
        if (aHasTime && bHasTime && a.bestTimeMs !== b.bestTimeMs) {
          return a.bestTimeMs - b.bestTimeMs;
        }
        if (aHasTime !== bHasTime) return aHasTime ? -1 : 1;
      }
      return b.bestValue - a.bestValue || b.clears - a.clears || a.runs - b.runs;
    });

    return rows.slice(0, 25);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
