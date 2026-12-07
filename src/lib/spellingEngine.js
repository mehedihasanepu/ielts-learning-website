/**
 * Deterministic Vocabulary Spelling & Spaced Repetition Engine.
 *
 * Implements the exact progression rules:
 * - Standard mode (New / Essential / Advanced / Weak Words):
 *   * Scenario A (first attempt correct): requires 3 total successful spelling entries (1/3 -> 2/3 -> 3/3).
 *   * Scenario B (incorrect spelling): max 3 unsuccessful attempts before "Show Correct Word" unlocks.
 *     When revealed, input resets and requires 3 consecutive correct spelling entries.
 *   * Any mistake during the repetition stage resets consecutive correct repetitions to 0.
 *   * Next Word remains disabled until required repetitions are complete.
 *
 * - Revision Room / Weak Words / Bookmarked Words / Review Words mode:
 *   * Excludes words mastered cleanly on first attempt without mistakes (in Revision Room).
 *   * Includes misspelled words, revealed words, and words due for spaced repetition.
 *   * If spelled correctly on the very first attempt in review modes: immediately complete & enable Next Word!
 *   * If a mistake occurs: falls back to standard 3-attempt + answer-reveal + 3 consecutive repetitions.
 */

export const REQUIRED_REPETITIONS_STANDARD = 3;
export const MAX_ATTEMPTS_BEFORE_REVEAL = 3;

export function normalizeSpelling(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isReviewMode(mode) {
  return (
    mode === 'revision' ||
    mode === 'weak' ||
    mode === 'bookmarked' ||
    mode === 'review'
  );
}

export function createInitialWordSession(word, mode = 'new') {
  return {
    wordId: word?.id || '',
    mode, // 'new' | 'revision' | 'essential' | 'advanced' | 'weak'
    attempts: 0,
    incorrectAttempts: 0,
    consecutiveCorrect: 0,
    requiredRepetitions: isReviewMode(mode) ? 1 : REQUIRED_REPETITIONS_STANDARD,
    firstAttemptCorrect: null, // null | true | false
    canRevealAnswer: false,
    answerRevealed: false,
    completed: false,
    lastEvaluatedInput: null,
    feedback: null, // null | { type: 'correct' | 'incorrect', message: string }
    startedAt: Date.now(),
  };
}

/**
 * Evaluates a spelling attempt against the target word without exposing
 * letters, lengths, or hints.
 */
export function evaluateSpellingAttempt(session, rawInput, targetWord) {
  if (!session || session.completed || !targetWord) {
    return { session, changed: false };
  }

  const normalizedInput = normalizeSpelling(rawInput);
  if (!normalizedInput) {
    return { session, changed: false };
  }

  // Do not re-evaluate identical unchanged input
  if (session.lastEvaluatedInput === normalizedInput) {
    return { session, changed: false };
  }

  const normalizedTarget = normalizeSpelling(targetWord);
  const isCorrect = normalizedInput === normalizedTarget;

  const isFirstAttempt = session.attempts === 0;
  const nextAttempts = session.attempts + 1;

  if (isCorrect) {
    const firstAttemptCorrect = isFirstAttempt ? true : session.firstAttemptCorrect;
    // In Revision Room and Weak Words, first-attempt correct immediately completes the word
    const requiredReps =
      isReviewMode(session.mode) && firstAttemptCorrect === true && !session.answerRevealed
        ? 1
        : REQUIRED_REPETITIONS_STANDARD;

    const nextConsecutive = session.consecutiveCorrect + 1;
    const completed = nextConsecutive >= requiredReps;

    return {
      changed: true,
      isCorrect: true,
      completed,
      session: {
        ...session,
        attempts: nextAttempts,
        consecutiveCorrect: nextConsecutive,
        requiredRepetitions: requiredReps,
        firstAttemptCorrect,
        lastEvaluatedInput: normalizedInput,
        completed,
        feedback: {
          type: 'correct',
          message: 'Correct!',
        },
      },
    };
  }

  // Incorrect spelling
  const firstAttemptCorrect = isFirstAttempt ? false : session.firstAttemptCorrect;
  const nextIncorrect = session.incorrectAttempts + 1;
  const canRevealAnswer =
    session.canRevealAnswer || nextIncorrect >= MAX_ATTEMPTS_BEFORE_REVEAL;

  // Mistake during repetition stage resets consecutive correct count to 0
  return {
    changed: true,
    isCorrect: false,
    completed: false,
    session: {
      ...session,
      attempts: nextAttempts,
      incorrectAttempts: nextIncorrect,
      consecutiveCorrect: 0,
      requiredRepetitions: REQUIRED_REPETITIONS_STANDARD,
      firstAttemptCorrect,
      canRevealAnswer,
      lastEvaluatedInput: normalizedInput,
      feedback: {
        type: 'incorrect',
        message: 'Incorrect! Try again.',
      },
    },
  };
}

/**
 * Reveals the correct word after 3 unsuccessful attempts, resetting input/repetition state.
 */
export function revealWordAnswer(session) {
  if (!session || !session.canRevealAnswer) return session;
  return {
    ...session,
    answerRevealed: true,
    consecutiveCorrect: 0,
    requiredRepetitions: REQUIRED_REPETITIONS_STANDARD,
    lastEvaluatedInput: null,
    feedback: null,
  };
}

/**
 * Computes updated spaced-repetition & mastery record after completing a word.
 */
export function computeUpdatedWordProgress(existingProgress, completedSession) {
  const now = new Date();
  const prev = existingProgress || {
    wordId: completedSession.wordId,
    practiceCategory: completedSession.mode,
    attempts: 0,
    mistakesCount: 0,
    firstAttemptCorrectEver: null,
    hadMistakeEver: false,
    answerRevealedEver: false,
    mastered: false,
    masteredClean: false,
    repetitionStage: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    revisionSuccesses: 0,
    lastPracticedAt: null,
    nextReviewAt: null,
  };

  const sessionHadMistake =
    completedSession.incorrectAttempts > 0 || completedSession.answerRevealed;
  const firstAttemptWasCorrect = completedSession.firstAttemptCorrect === true;

  const totalAttempts = (prev.attempts || 0) + completedSession.attempts;
  const totalMistakes = (prev.mistakesCount || 0) + completedSession.incorrectAttempts;
  const hadMistakeEver = prev.hadMistakeEver || sessionHadMistake;
  const answerRevealedEver = prev.answerRevealedEver || completedSession.answerRevealed;
  const firstAttemptCorrectEver =
    prev.firstAttemptCorrectEver === null
      ? firstAttemptWasCorrect
      : prev.firstAttemptCorrectEver;

  // Clean mastery means mastered without a single spelling mistake on first encounter
  const masteredClean = !hadMistakeEver && firstAttemptCorrectEver === true;

  // Spaced repetition interval calculation (SM-2 inspired)
  let repetitionStage = prev.repetitionStage || 0;
  let easeFactor = prev.easeFactor || 2.5;
  let intervalDays = 1;

  if (sessionHadMistake) {
    repetitionStage = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.25);
    intervalDays = completedSession.answerRevealed ? 1 : 2;
  } else {
    repetitionStage += 1;
    easeFactor = Math.min(2.8, easeFactor + 0.1);
    if (repetitionStage === 1) intervalDays = 3;
    else if (repetitionStage === 2) intervalDays = 7;
    else intervalDays = Math.round((prev.intervalDays || 7) * easeFactor);
  }

  const nextReview = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...prev,
    wordId: completedSession.wordId,
    practiceCategory: completedSession.mode,
    attempts: totalAttempts,
    mistakesCount: totalMistakes,
    firstAttemptCorrectEver,
    hadMistakeEver,
    answerRevealedEver,
    mastered: true,
    masteredClean,
    isWeakWord: totalMistakes >= 2 || answerRevealedEver,
    repetitionStage,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    revisionSuccesses:
      completedSession.mode === 'revision' && !sessionHadMistake
        ? (prev.revisionSuccesses || 0) + 1
        : prev.revisionSuccesses || 0,
    lastPracticedAt: now.toISOString(),
    nextReviewAt: nextReview.toISOString(),
  };
}

/**
 * Selects and orders words for each Vocabulary sub-tab according to spec.
 */
export function selectWordsForTab(allWords, progressMap, tab, selectedIds = []) {
  const nowMs = Date.now();
  const safeWords = Array.isArray(allWords) ? allWords : [];

  const getProgress = (w) => progressMap?.[w.id] || null;

  if (tab === 'new') {
    const unmastered = safeWords.filter((w) => !getProgress(w)?.mastered);
    // Prioritize uploaded PDF words, ScoreUp top-500 frequency rank, then CEFR B2
    return [...unmastered].sort((a, b) => {
      const aPdf = a.source === 'pdf' ? 0 : 1;
      const bPdf = b.source === 'pdf' ? 0 : 1;
      if (aPdf !== bPdf) return aPdf - bPdf;
      const aRank = a.priorityRank || 9;
      const bRank = b.priorityRank || 9;
      if (aRank !== bRank) return aRank - bRank;
      const aB2 = a.cefrLevel === 'B2' ? 0 : 1;
      const bB2 = b.cefrLevel === 'B2' ? 0 : 1;
      return aB2 - bB2;
    });
  }

  if (tab === 'revision') {
    // Include ALL completed/learned words so every mastered word from New, Essential,
    // and Advanced Vocabulary is added to the Revision Room immediately upon completion.
    const candidates = safeWords.filter((w) => {
      const p = getProgress(w);
      return Boolean(p && p.mastered);
    });

    // Prioritize due words, words with mistakes/revealed answers, then most recently practiced
    return [...candidates].sort((a, b) => {
      const pa = getProgress(a);
      const pb = getProgress(b);
      const aDue = pa?.nextReviewAt && new Date(pa.nextReviewAt).getTime() <= nowMs ? 0 : 1;
      const bDue = pb?.nextReviewAt && new Date(pb.nextReviewAt).getTime() <= nowMs ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      const scoreA = (pa?.mistakesCount || 0) * 3 + (pa?.answerRevealedEver ? 5 : 0);
      const scoreB = (pb?.mistakesCount || 0) * 3 + (pb?.answerRevealedEver ? 5 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(pb?.lastPracticedAt || 0).getTime() - new Date(pa?.lastPracticedAt || 0).getTime();
    });
  }

  if (tab === 'essential') {
    const essential = safeWords.filter(
      (w) =>
        (w.tier === 'essential' || (w.categories || []).includes('essential')) &&
        !getProgress(w)?.mastered
    );
    return [...essential].sort((a, b) => (a.priorityRank || 9) - (b.priorityRank || 9));
  }

  if (tab === 'advanced') {
    return safeWords.filter(
      (w) =>
        (w.tier === 'advanced' || (w.categories || []).includes('advanced')) &&
        !getProgress(w)?.mastered
    );
  }

  if (tab === 'weak') {
    return safeWords
      .filter((w) => {
        const p = getProgress(w);
        return p && (p.isWeakWord || p.mistakesCount >= 2 || p.answerRevealedEver);
      })
      .sort((a, b) => (getProgress(b)?.mistakesCount || 0) - (getProgress(a)?.mistakesCount || 0));
  }

  if (tab === 'bookmarked' || tab === 'review') {
    const selectedSet = new Set(Array.isArray(selectedIds) ? selectedIds : []);
    return safeWords
      .filter((w) => selectedSet.has(w.id))
      .sort((a, b) => {
        const pa = getProgress(a);
        const pb = getProgress(b);
        const aUnmastered = pa?.mastered ? 1 : 0;
        const bUnmastered = pb?.mastered ? 1 : 0;
        if (aUnmastered !== bUnmastered) return aUnmastered - bUnmastered;
        return new Date(pb?.lastPracticedAt || 0).getTime() - new Date(pa?.lastPracticedAt || 0).getTime();
      });
  }

  return safeWords;
}

/**
 * Produces a freshly mixed Revision Room sequence every time the user enters
 * Revision Room so practice does not always start with the exact same word.
 */
export function shuffleRevisionQueue(revisionWords, avoidFirstWordId = null) {
  const arr = Array.isArray(revisionWords) ? [...revisionWords] : [];
  if (arr.length <= 1) return arr;

  // Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Avoid starting with the same word twice in a row when multiple words exist
  if (avoidFirstWordId && arr[0]?.id === avoidFirstWordId && arr.length > 1) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }

  return arr;
}
