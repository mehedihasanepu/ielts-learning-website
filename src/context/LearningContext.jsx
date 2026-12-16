'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  isEmailAuthorized,
  allowedUserEmail,
} from '@/lib/firebase';
import {
  createInitialUserState,
  loadUserState,
  persistUserState,
  computeDashboardStats,
  resolveEffectiveVocabulary,
  getTodayKey,
} from '@/lib/storageService';
import { GRAMMAR_SEED } from '@/data/grammarSeed';
import { computeUpdatedWordProgress } from '@/lib/spellingEngine';

const LearningContext = createContext(null);

export function LearningProvider({ children }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [state, setState] = useState(() => createInitialUserState());
  const [dataLoading, setDataLoading] = useState(true);
  const [syncBackend, setSyncBackend] = useState('local'); // 'firestore' | 'local' | 'local_fallback'

  // Listen to Firebase Auth state (or immediately enter local mode if unconfigured)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setUser(null);
      setAuthLoading(false);
      loadUserState(null).then(({ state: loaded, backend }) => {
        setState(loaded);
        setSyncBackend(backend);
        setDataLoading(false);
      });
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setAuthError('');
        setUser(firebaseUser);
        setDataLoading(true);
        const { state: loaded, backend } = await loadUserState(
          firebaseUser.uid,
          firebaseUser.email
        );
        setState(loaded);
        setSyncBackend(backend);
        setDataLoading(false);
      } else {
        setUser(null);
        setDataLoading(false);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Apply Dark/Light theme class to <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (state?.settings?.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state?.settings?.theme]);

  // Browser-native daily study reminder check (when enabled & permission granted)
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !state?.settings?.notificationsEnabled ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const timer = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const today = getTodayKey(now);
      const sentKey = `ielts_reminder_sent_${today}`;
      if (
        hhmm === (state?.settings?.reminderTime || '20:00') &&
        !window.sessionStorage.getItem(sentKey)
      ) {
        window.sessionStorage.setItem(sentKey, '1');
        new Notification('IELTS Mastery Daily Practice', {
          body: 'Time for your daily CEFR B2 vocabulary & grammar session!',
        });
      }
    }, 30_000);

    return () => clearInterval(timer);
  }, [state?.settings?.notificationsEnabled, state?.settings?.reminderTime]);

  const commitState = useCallback(
    (updater) => {
      setState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        persistUserState(user?.uid || null, next, user?.email || null).then((res) => {
          if (res?.backend) setSyncBackend(res.backend);
        });
        return next;
      });
    },
    [user?.uid, user?.email]
  );

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) return;
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err?.message || 'Google Sign-In failed.');
    }
  }, []);

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    setUser(null);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const recordVocabCompletion = useCallback(
    (wordObj, session) => {
      if (!wordObj || !session) return;
      const elapsedSec = Math.max(
        5,
        Math.round((Date.now() - (session.startedAt || Date.now())) / 1000)
      );
      const todayKey = getTodayKey();
      const accuracy =
        session.attempts > 0
          ? Math.round(
              ((session.attempts - session.incorrectAttempts) / session.attempts) * 100
            )
          : 100;

      commitState((prev) => {
        const prevWordProgress = prev.vocabProgress?.[wordObj.id];
        const nextWordProgress = computeUpdatedWordProgress(prevWordProgress, session);

        const prevDay = prev.dailyActivity?.[todayKey] || {
          vocabCount: 0,
          grammarCount: 0,
          studySeconds: 0,
        };

        const historyEntry = {
          id: `hist-v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'vocabulary',
          itemId: wordObj.id,
          label: wordObj.word,
          category: session.mode,
          date: new Date().toISOString(),
          attempts: session.attempts,
          mistakes: session.incorrectAttempts,
          revealed: session.answerRevealed,
          mastered: true,
          timeTakenSec: elapsedSec,
          accuracy,
        };

        return {
          ...prev,
          vocabProgress: {
            ...prev.vocabProgress,
            [wordObj.id]: nextWordProgress,
          },
          dailyActivity: {
            ...prev.dailyActivity,
            [todayKey]: {
              ...prevDay,
              vocabCount: (prevDay.vocabCount || 0) + 1,
              studySeconds: (prevDay.studySeconds || 0) + elapsedSec,
            },
          },
          practiceHistory: [historyEntry, ...(prev.practiceHistory || [])].slice(0, 300),
        };
      });
    },
    [commitState]
  );

  const recordGrammarCompletion = useCallback(
    (sentenceObj, session, lastSubmittedText = '') => {
      if (!sentenceObj || !session) return;
      const elapsedSec = Math.max(
        8,
        Math.round((Date.now() - (session.startedAt || Date.now())) / 1000)
      );
      const todayKey = getTodayKey();
      const accuracy =
        session.attempts > 0
          ? Math.round(
              ((session.attempts - session.incorrectAttempts) / session.attempts) * 100
            )
          : 100;

      commitState((prev) => {
        const prevGp = prev.grammarProgress?.[sentenceObj.id] || {
          sentenceId: sentenceObj.id,
          attempts: 0,
          mistakesCount: 0,
          mastered: false,
          answerRevealedEver: false,
        };

        const nextGp = {
          ...prevGp,
          sentenceId: sentenceObj.id,
          lastSubmittedTranslation: lastSubmittedText,
          attempts: (prevGp.attempts || 0) + session.attempts,
          mistakesCount: (prevGp.mistakesCount || 0) + session.incorrectAttempts,
          answerRevealedEver: prevGp.answerRevealedEver || session.answerRevealed,
          repetitionCount: session.consecutiveCorrect,
          mastered: true,
          lastPracticedAt: new Date().toISOString(),
        };

        const prevDay = prev.dailyActivity?.[todayKey] || {
          vocabCount: 0,
          grammarCount: 0,
          studySeconds: 0,
        };

        const historyEntry = {
          id: `hist-g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'grammar',
          itemId: sentenceObj.id,
          label: sentenceObj.correctSentence,
          category: sentenceObj.category,
          level: sentenceObj.level,
          date: new Date().toISOString(),
          attempts: session.attempts,
          mistakes: session.incorrectAttempts,
          revealed: session.answerRevealed,
          mastered: true,
          timeTakenSec: elapsedSec,
          accuracy,
        };

        return {
          ...prev,
          grammarProgress: {
            ...prev.grammarProgress,
            [sentenceObj.id]: nextGp,
          },
          dailyActivity: {
            ...prev.dailyActivity,
            [todayKey]: {
              ...prevDay,
              grammarCount: (prevDay.grammarCount || 0) + 1,
              studySeconds: (prevDay.studySeconds || 0) + elapsedSec,
            },
          },
          practiceHistory: [historyEntry, ...(prev.practiceHistory || [])].slice(0, 300),
        };
      });
    },
    [commitState]
  );

  const toggleVocabBookmark = useCallback(
    (wordId) => {
      commitState((prev) => {
        const current = prev.vocabBookmarks || [];
        const exists = current.includes(wordId);
        return {
          ...prev,
          vocabBookmarks: exists
            ? current.filter((id) => id !== wordId)
            : [wordId, ...current],
        };
      });
    },
    [commitState]
  );

  const toggleVocabReview = useCallback(
    (wordId) => {
      commitState((prev) => {
        const current = prev.vocabReviews || [];
        const exists = current.includes(wordId);
        return {
          ...prev,
          vocabReviews: exists
            ? current.filter((id) => id !== wordId)
            : [wordId, ...current],
        };
      });
    },
    [commitState]
  );

  const toggleGrammarBookmark = useCallback(
    (sentenceId) => {
      commitState((prev) => {
        const current = prev.grammarBookmarks || [];
        const exists = current.includes(sentenceId);
        return {
          ...prev,
          grammarBookmarks: exists
            ? current.filter((id) => id !== sentenceId)
            : [sentenceId, ...current],
        };
      });
    },
    [commitState]
  );

  const toggleSynonymMastered = useCallback(
    (synonymId) => {
      commitState((prev) => {
        const current = prev.synonymMastered || [];
        const exists = current.includes(synonymId);
        return {
          ...prev,
          synonymMastered: exists
            ? current.filter((id) => id !== synonymId)
            : [synonymId, ...current],
        };
      });
    },
    [commitState]
  );

  const toggleSynonymBookmark = useCallback(
    (synonymId) => {
      commitState((prev) => {
        const current = prev.synonymBookmarks || [];
        const exists = current.includes(synonymId);
        return {
          ...prev,
          synonymBookmarks: exists
            ? current.filter((id) => id !== synonymId)
            : [synonymId, ...current],
        };
      });
    },
    [commitState]
  );

  const recordSynonymQuizAttempt = useCallback(
    ({ isCorrect, currentStreak = 0 }) => {
      commitState((prev) => {
        const currentStats = prev.synonymQuizStats || { attempts: 0, correct: 0, bestStreak: 0 };
        const nextBest = Math.max(currentStats.bestStreak || 0, currentStreak);
        return {
          ...prev,
          synonymQuizStats: {
            attempts: (currentStats.attempts || 0) + 1,
            correct: (currentStats.correct || 0) + (isCorrect ? 1 : 0),
            bestStreak: nextBest,
          },
        };
      });
    },
    [commitState]
  );

  const addImportedVocabulary = useCallback(
    (newWords, importRecord) => {
      commitState((prev) => {
        const currentAll = resolveEffectiveVocabulary(prev);
        const existingMap = new Set(
          currentAll.map((w) => w.word.trim().toLowerCase())
        );
        const deduplicated = newWords.filter(
          (w) => w.word && !existingMap.has(w.word.trim().toLowerCase())
        );
        return {
          ...prev,
          customVocabulary: [...deduplicated, ...(prev.customVocabulary || [])],
          pdfImports: importRecord
            ? [
                {
                  ...importRecord,
                  addedCount: deduplicated.length,
                },
                ...(prev.pdfImports || []),
              ]
            : prev.pdfImports,
        };
      });
    },
    [commitState]
  );

  const updateVocabularyItem = useCallback(
    (wordId, updates) => {
      commitState((prev) => ({
        ...prev,
        vocabularyOverrides: {
          ...(prev.vocabularyOverrides || {}),
          [wordId]: {
            ...(prev.vocabularyOverrides?.[wordId] || {}),
            ...updates,
          },
        },
      }));
    },
    [commitState]
  );

  const deleteVocabularyItem = useCallback(
    (wordId) => {
      commitState((prev) => ({
        ...prev,
        customVocabulary: (prev.customVocabulary || []).filter(
          (w) => w.id !== wordId
        ),
        vocabularyOverrides: {
          ...(prev.vocabularyOverrides || {}),
          [wordId]: { deleted: true },
        },
        vocabBookmarks: (prev.vocabBookmarks || []).filter((id) => id !== wordId),
        vocabReviews: (prev.vocabReviews || []).filter((id) => id !== wordId),
      }));
    },
    [commitState]
  );

  const updateSettings = useCallback(
    (partial) => {
      commitState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      }));
    },
    [commitState]
  );

  const resetPracticeProgress = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      vocabProgress: {},
      grammarProgress: {},
      vocabBookmarks: [],
      vocabReviews: [],
      grammarBookmarks: [],
      synonymMastered: [],
      synonymBookmarks: [],
      synonymQuizStats: { attempts: 0, correct: 0, bestStreak: 0 },
      practiceHistory: [],
      dailyActivity: {},
    }));
  }, [commitState]);

  const effectiveVocabulary = useMemo(
    () => resolveEffectiveVocabulary(state),
    [state]
  );

  const hydratedState = useMemo(
    () => ({
      ...state,
      vocabulary: effectiveVocabulary,
      grammarSentences: GRAMMAR_SEED,
    }),
    [state, effectiveVocabulary]
  );

  const stats = useMemo(
    () => computeDashboardStats(state, effectiveVocabulary),
    [state, effectiveVocabulary]
  );

  const value = {
    isFirebaseConfigured,
    allowedUserEmail,
    authLoading,
    dataLoading,
    user,
    authError,
    syncBackend,
    state: hydratedState,
    stats,
    loginWithGoogle,
    logout,
    getIdToken,
    recordVocabCompletion,
    recordGrammarCompletion,
    toggleVocabBookmark,
    toggleVocabReview,
    toggleGrammarBookmark,
    toggleSynonymMastered,
    toggleSynonymBookmark,
    recordSynonymQuizAttempt,
    addImportedVocabulary,
    updateVocabularyItem,
    deleteVocabularyItem,
    updateSettings,
    resetPracticeProgress,
  };

  return (
    <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
  );
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearning must be used inside LearningProvider');
  }
  return ctx;
}
