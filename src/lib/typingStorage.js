import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, isOwnerAccount } from '@/lib/firebase';

const LOCAL_TYPING_PREFIX = 'ielts_typing_results_';

function getLocalTypingKey(uid) {
  return `${LOCAL_TYPING_PREFIX}${uid || 'local'}`;
}

export function loadLocalTypingResults(uid) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getLocalTypingKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => new Date(b.testDate || 0) - new Date(a.testDate || 0));
  } catch {
    return [];
  }
}

export function saveLocalTypingResults(results, uid) {
  if (typeof window === 'undefined') return;
  try {
    const sorted = [...(Array.isArray(results) ? results : [])]
      .sort((a, b) => new Date(b.testDate || 0) - new Date(a.testDate || 0))
      .slice(0, 100);
    window.localStorage.setItem(getLocalTypingKey(uid), JSON.stringify(sorted));
  } catch (err) {
    console.warn('Unable to write typing history to localStorage:', err);
  }
}

function mergeResultsById(remoteList = [], localList = []) {
  const byId = new Map();
  for (const item of [...localList, ...remoteList]) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => new Date(b.testDate || 0) - new Date(a.testDate || 0))
    .slice(0, 100);
}

/**
 * Loads completed typing test results for the active authenticated user only.
 * Stored under users/{uid}/typingTestResults so existing owner-scoped Firestore rules
 * allow read/write securely without exposing data across users.
 */
export async function loadTypingTestResults(uid, email = null) {
  const localResults = loadLocalTypingResults(uid);

  if (isFirebaseConfigured && db && uid && isOwnerAccount(email)) {
    try {
      const colRef = collection(db, 'users', uid, 'typingTestResults');
      const q = query(
        colRef,
        where('userId', '==', uid),
        orderBy('testDate', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const remote = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      const merged = mergeResultsById(remote, localResults);
      saveLocalTypingResults(merged, uid);
      return { results: merged, backend: 'firestore', error: '' };
    } catch (err) {
      console.warn('Firestore typing history load failed, using local cache:', err);
      return {
        results: localResults,
        backend: 'local_fallback',
        error: err?.message || 'Unable to sync typing history from Cloud Firestore.',
      };
    }
  }

  return { results: localResults, backend: 'local', error: '' };
}

/**
 * Saves one completed typing test result (never called on keystrokes).
 */
export async function saveTypingTestResult(uid, email = null, resultPayload) {
  if (!resultPayload || !resultPayload.id) {
    return { ok: false, backend: 'local', error: 'Invalid typing result payload.' };
  }

  const normalized = {
    ...resultPayload,
    userId: uid || 'local-user',
    testDate: resultPayload.testDate || new Date().toISOString(),
  };

  const existingLocal = loadLocalTypingResults(uid);
  const updatedLocal = mergeResultsById([normalized], existingLocal);
  saveLocalTypingResults(updatedLocal, uid);

  if (isFirebaseConfigured && db && uid && isOwnerAccount(email)) {
    try {
      const docRef = doc(db, 'users', uid, 'typingTestResults', normalized.id);
      await setDoc(docRef, normalized);
      return { ok: true, backend: 'firestore', result: normalized, results: updatedLocal };
    } catch (err) {
      console.warn('Firestore typing result save failed:', err);
      return {
        ok: false,
        backend: 'local_fallback',
        result: normalized,
        results: updatedLocal,
        error: err?.message || 'Saved locally, but Cloud Firestore sync failed.',
      };
    }
  }

  return { ok: true, backend: 'local', result: normalized, results: updatedLocal };
}
