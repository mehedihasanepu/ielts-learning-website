import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured, isOwnerAccount } from './firebase';
import { BASE_VOCABULARY_CATALOG } from '@/data/vocabularyCatalog';
import { GRAMMAR_SEED } from '@/data/grammarSeed';

const LOCAL_STORAGE_KEY = 'ielts_mastery_platform_state_v2';

function getLocalStorageKey(uid = null) {
  return uid ? `${LOCAL_STORAGE_KEY}_${uid}` : LOCAL_STORAGE_KEY;
}

export const DEFAULT_SETTINGS = {
  theme: 'light', // 'light' | 'dark'
  accent: 'en-GB', // 'en-GB' | 'en-US' | 'en-AU'
  audioSpeed: 1.0,
  slowSpeed: 0.65,
  dailyVocabTarget: 10,
  dailyGrammarTarget: 5,
  dailyMinutesTarget: 25,
  notificationsEnabled: false,
  reminderTime: '20:00',
};

/**
 * Compact persisted state — keeps Cloud Firestore Spark documents tiny (<50KB)
 * by referencing the bundled 3,000+ word PDF catalog and storing only user deltas.
 */
export function createInitialUserState() {
  return {
    customVocabulary: [], // User-uploaded PDF or manually added words beyond base catalog
    vocabularyOverrides: {}, // { [wordId]: { deleted?: true, ...updatedFields } }
    vocabProgress: {}, // { [wordId]: { ... } }
    grammarProgress: {}, // { [sentenceId]: { ... } }
    vocabBookmarks: [], // array of wordIds
    vocabReviews: [], // array of wordIds queued from Bookmarked -> Review tab
    grammarBookmarks: [], // array of sentenceIds
    synonymMastered: [], // array of Reading Synonym IDs
    synonymBookmarks: [], // array of bookmarked Reading Synonym IDs
    synonymQuizStats: { attempts: 0, correct: 0, bestStreak: 0 },
    practiceHistory: [], // array of recent sessions
    dailyActivity: {}, // { 'YYYY-MM-DD': { vocabCount, grammarCount, studySeconds } }
    pdfImports: [
      {
        id: 'builtin-scoreup-500',
        fileName: 'ScoreUp PRO IELTS B2 Word list (500 words).pdf',
        importedAt: '2026-12-06T00:00:00.000Z',
        totalExtracted: 500,
        addedCount: 500,
      },
      {
        id: 'builtin-minddory-2869',
        fileName: 'english-vocabulary-list-b2 (MindDory 2,869 words).pdf',
        importedAt: '2026-12-06T00:00:00.000Z',
        totalExtracted: 2869,
        addedCount: 2869,
      },
    ],
    settings: { ...DEFAULT_SETTINGS },
    updatedAt: new Date().toISOString(),
  };
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveEffectiveVocabulary(state) {
  const overrides = state?.vocabularyOverrides || {};
  const custom = Array.isArray(state?.customVocabulary) ? state.customVocabulary : [];

  const baseFiltered = [];
  const seen = new Set();

  for (const wordObj of BASE_VOCABULARY_CATALOG) {
    const ov = overrides[wordObj.id];
    if (ov?.deleted) continue;
    const merged = ov ? { ...wordObj, ...ov } : wordObj;
    const key = merged.word.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      baseFiltered.push(merged);
    }
  }

  const customFiltered = [];
  for (const c of custom) {
    const ov = overrides[c.id];
    if (ov?.deleted) continue;
    const merged = ov ? { ...c, ...ov } : c;
    const key = merged.word.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      customFiltered.push(merged);
    }
  }

  return [...customFiltered, ...baseFiltered];
}

export function mergeWithSeedData(savedState) {
  const base = createInitialUserState();
  if (!savedState || typeof savedState !== 'object') return base;

  // Migrate legacy v1 state if an older saved object stored `vocabulary` inline
  let customVocabulary = Array.isArray(savedState.customVocabulary)
    ? savedState.customVocabulary
    : [];
  if (customVocabulary.length === 0 && Array.isArray(savedState.vocabulary)) {
    const baseWords = new Set(
      BASE_VOCABULARY_CATALOG.map((w) => w.word.trim().toLowerCase())
    );
    customVocabulary = savedState.vocabulary.filter(
      (w) => w?.word && !baseWords.has(w.word.trim().toLowerCase())
    );
  }

  return {
    ...base,
    ...savedState,
    customVocabulary,
    vocabularyOverrides: savedState.vocabularyOverrides || {},
    vocabReviews: Array.isArray(savedState.vocabReviews) ? savedState.vocabReviews : [],
    synonymMastered: Array.isArray(savedState.synonymMastered) ? savedState.synonymMastered : [],
    synonymBookmarks: Array.isArray(savedState.synonymBookmarks) ? savedState.synonymBookmarks : [],
    synonymQuizStats: {
      attempts: Number(savedState.synonymQuizStats?.attempts) || 0,
      correct: Number(savedState.synonymQuizStats?.correct) || 0,
      bestStreak: Number(savedState.synonymQuizStats?.bestStreak) || 0,
    },
    settings: {
      ...DEFAULT_SETTINGS,
      ...(savedState.settings || {}),
    },
  };
}

export function loadLocalState(uid = null) {
  if (typeof window === 'undefined') return createInitialUserState();
  try {
    const raw =
      window.localStorage.getItem(getLocalStorageKey(uid)) ||
      window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createInitialUserState();
    return mergeWithSeedData(JSON.parse(raw));
  } catch {
    return createInitialUserState();
  }
}

export function saveLocalState(state, uid = null) {
  if (typeof window === 'undefined') return;
  try {
    // Strip derived `vocabulary` or `grammarSentences` before writing to storage
    const { vocabulary: _v, grammarSentences: _g, ...compact } = state;
    window.localStorage.setItem(
      getLocalStorageKey(uid),
      JSON.stringify({ ...compact, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore quota errors
  }
}

/**
 * Loads personal learning state from Cloud Firestore ONLY for the authorized owner email;
 * other signed-in users store and load their own progress in browser localStorage.
 */
export async function loadUserState(uid, email = null) {
  if (isFirebaseConfigured && db && uid && isOwnerAccount(email)) {
    try {
      const ref = doc(db, 'users', uid, 'platform', 'state');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const merged = mergeWithSeedData(snap.data());
        saveLocalState(merged, uid);
        return { state: merged, backend: 'firestore' };
      }
      const local = loadLocalState(uid);
      const { vocabulary: _v, grammarSentences: _g, ...compact } = local;
      await setDoc(ref, {
        ...compact,
        updatedAt: new Date().toISOString(),
      });
      return { state: local, backend: 'firestore' };
    } catch (err) {
      console.warn('Firestore load failed, using local cache:', err);
      return { state: loadLocalState(uid), backend: 'local_fallback', error: err.message };
    }
  }
  return { state: loadLocalState(uid), backend: 'local' };
}

/**
 * Persists personal learning state to Cloud Firestore ONLY for the authorized owner email;
 * mirrors and stores other users' progress in browser localStorage.
 */
export async function persistUserState(uid, nextState, email = null) {
  const { vocabulary: _v, grammarSentences: _g, ...compact } = nextState;
  const payload = {
    ...compact,
    updatedAt: new Date().toISOString(),
  };
  saveLocalState(payload, uid);

  if (isFirebaseConfigured && db && uid && isOwnerAccount(email)) {
    try {
      const ref = doc(db, 'users', uid, 'platform', 'state');
      await setDoc(ref, payload);
      return { ok: true, backend: 'firestore' };
    } catch (err) {
      console.warn('Firestore save failed:', err);
      return { ok: false, backend: 'local_fallback', error: err.message };
    }
  }
  return { ok: true, backend: 'local' };
}

/**
 * Computes dashboard & analytics metrics from user state.
 */
export function computeDashboardStats(state, effectiveVocabulary = null) {
  const vocabList = effectiveVocabulary || resolveEffectiveVocabulary(state);
  const vocabProgressValues = Object.values(state?.vocabProgress || {});
  const grammarProgressValues = Object.values(state?.grammarProgress || {});

  const totalVocabLearned = vocabProgressValues.length;
  const totalVocabMastered = vocabProgressValues.filter((p) => p.mastered).length;
  const totalSpellingAttempts = vocabProgressValues.reduce(
    (sum, p) => sum + (p.attempts || 0),
    0
  );
  const totalSpellingMistakes = vocabProgressValues.reduce(
    (sum, p) => sum + (p.mistakesCount || 0),
    0
  );
  const spellingAccuracy =
    totalSpellingAttempts > 0
      ? Math.round(
          ((totalSpellingAttempts - totalSpellingMistakes) / totalSpellingAttempts) * 100
        )
      : 100;

  const grammarCompleted = grammarProgressValues.filter((p) => p.mastered).length;
  const totalGrammarAttempts = grammarProgressValues.reduce(
    (sum, p) => sum + (p.attempts || 0),
    0
  );
  const totalGrammarMistakes = grammarProgressValues.reduce(
    (sum, p) => sum + (p.mistakesCount || 0),
    0
  );
  const grammarAccuracy =
    totalGrammarAttempts > 0
      ? Math.round(
          ((totalGrammarAttempts - totalGrammarMistakes) / totalGrammarAttempts) * 100
        )
      : 100;

  const weakWordsCount = vocabProgressValues.filter(
    (p) => p.isWeakWord || p.mistakesCount >= 2 || p.answerRevealedEver
  ).length;

  const revisionDueCount = vocabProgressValues.filter((p) => Boolean(p.mastered)).length;

  // Compute daily streak
  const dailyActivity = state?.dailyActivity || {};
  let streak = 0;
  const cursor = new Date();
  while (true) {
    const key = getTodayKey(cursor);
    const day = dailyActivity[key];
    const hasActivity = day && ((day.vocabCount || 0) > 0 || (day.grammarCount || 0) > 0);
    if (hasActivity) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streak === 0 && key === getTodayKey(new Date())) {
      cursor.setDate(cursor.getDate() - 1);
      const yKey = getTodayKey(cursor);
      const yDay = dailyActivity[yKey];
      if (!yDay || ((yDay.vocabCount || 0) === 0 && (yDay.grammarCount || 0) === 0)) {
        break;
      }
    } else {
      break;
    }
    if (streak > 3650) break;
  }

  // Last 7 days activity
  const weeklyActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getTodayKey(d);
    const entry = dailyActivity[key] || { vocabCount: 0, grammarCount: 0, studySeconds: 0 };
    weeklyActivity.push({
      date: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      vocabCount: entry.vocabCount || 0,
      grammarCount: entry.grammarCount || 0,
      studyMinutes: Math.round((entry.studySeconds || 0) / 60),
    });
  }

  const todayKey = getTodayKey();
  const todayStats = dailyActivity[todayKey] || {
    vocabCount: 0,
    grammarCount: 0,
    studySeconds: 0,
  };

  return {
    totalVocabCount: vocabList.length,
    pdfVocabCount: vocabList.filter((w) => w.source === 'pdf').length,
    supplementalVocabCount: vocabList.filter((w) => w.source !== 'pdf').length,
    totalVocabLearned,
    totalVocabMastered,
    totalSpellingMistakes,
    spellingAccuracy,
    totalGrammarCount: GRAMMAR_SEED.length,
    grammarCompleted,
    grammarAccuracy,
    weakWordsCount,
    revisionDueCount,
    streak,
    weeklyActivity,
    todayStats: {
      vocabCount: todayStats.vocabCount || 0,
      grammarCount: todayStats.grammarCount || 0,
      studyMinutes: Math.round((todayStats.studySeconds || 0) / 60),
    },
  };
}
