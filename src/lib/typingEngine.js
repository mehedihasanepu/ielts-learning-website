/**
 * Pure IELTS Typing Speed & Accuracy Engine.
 * Zero React/DOM side effects so every calculation and state transition
 * can be unit-tested deterministically in Node.
 */

export const TYPING_DURATIONS = [
  { id: '1m', label: '1 Minute', seconds: 60 },
  { id: '3m', label: '3 Minutes', seconds: 180 },
  { id: '5m', label: '5 Minutes', seconds: 300 },
  { id: '10m', label: '10 Minutes', seconds: 600 },
  { id: 'custom', label: 'Custom', seconds: 120 },
];

export const TYPING_DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export const TYPING_CATEGORIES = [
  { id: 'writing_task_1', label: 'IELTS Academic Writing Task 1' },
  { id: 'writing_task_2', label: 'IELTS Academic Writing Task 2' },
  { id: 'academic_vocabulary', label: 'Academic Vocabulary' },
  { id: 'academic_reading', label: 'Academic Reading Passages' },
  { id: 'general_academic', label: 'General Academic English' },
];

export const PRACTICE_MODES = [
  {
    id: 'time_challenge',
    label: 'Time Challenge',
    description: 'Type as quickly and accurately as possible before the countdown ends.',
  },
  {
    id: 'full_passage',
    label: 'Full Passage',
    description: 'Focus on completing 100% of the IELTS passage within your target duration.',
  },
  {
    id: 'accuracy_practice',
    label: 'Accuracy Practice',
    description: 'Prioritize precision (95%+ target) with detailed spelling & punctuation tracking.',
  },
  {
    id: 'exam_simulation',
    label: 'Exam Simulation',
    description: 'Distraction-free computer-delivered IELTS timing and formal academic prompts.',
  },
];

export function createInitialTypingSession(targetText = '') {
  return {
    targetText: String(targetText || ''),
    typedText: '',
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    totalErrors: 0,
    punctuationErrors: 0,
    capitalizationErrors: 0,
    completed: false,
  };
}

/**
 * Computes common prefix length between two strings.
 */
function commonPrefixLength(a, b) {
  const limit = Math.min(a.length, b.length);
  let i = 0;
  while (i < limit && a[i] === b[i]) {
    i += 1;
  }
  return i;
}

/**
 * Applies an input buffer update (supporting single characters, rapid typing batches,
 * and single or multi-character backspace deletions) without losing cumulative error tracking.
 */
export function applyTypingInputChange(session, rawNextTypedText) {
  const targetText = session?.targetText || '';
  if (!targetText) return session;

  const prevTyped = session?.typedText || '';
  const nextTyped = String(rawNextTypedText || '').slice(0, targetText.length);

  if (nextTyped === prevTyped) {
    return session;
  }

  let totalKeystrokes = session.totalKeystrokes || 0;
  let correctKeystrokes = session.correctKeystrokes || 0;
  let totalErrors = session.totalErrors || 0;
  let punctuationErrors = session.punctuationErrors || 0;
  let capitalizationErrors = session.capitalizationErrors || 0;

  const prefixLen = commonPrefixLength(prevTyped, nextTyped);

  // Count every newly added character after the shared prefix
  if (nextTyped.length > prefixLen) {
    for (let i = prefixLen; i < nextTyped.length; i += 1) {
      const expected = targetText[i];
      const actual = nextTyped[i];
      totalKeystrokes += 1;
      if (actual === expected) {
        correctKeystrokes += 1;
      } else {
        totalErrors += 1;
        if (/[.,;:?!'"()\-—]/.test(expected)) {
          punctuationErrors += 1;
        } else if (
          expected.toLowerCase() === actual.toLowerCase() &&
          expected !== actual
        ) {
          capitalizationErrors += 1;
        }
      }
    }
  }

  const completed = nextTyped.length >= targetText.length && targetText.length > 0;

  return {
    ...session,
    typedText: nextTyped,
    totalKeystrokes,
    correctKeystrokes,
    totalErrors,
    punctuationErrors,
    capitalizationErrors,
    completed,
  };
}

/**
 * Splits targetText into word & whitespace tokens while keeping exact character indices
 * so words wrap cleanly at word boundaries instead of breaking mid-word.
 */
export function tokenizePassageForRender(targetText) {
  const text = String(targetText || '');
  const tokens = [];
  let cursor = 0;
  const regex = /(\S+|\s+)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const chunk = match[0];
    tokens.push({
      text: chunk,
      startIndex: cursor,
      isSpace: /^\s+$/.test(chunk),
    });
    cursor += chunk.length;
  }
  return tokens;
}

/**
 * Evaluates word-level totals from the current typed buffer vs the target passage.
 */
export function computeWordBreakdown(targetText, typedText) {
  const target = String(targetText || '');
  const typed = String(typedText || '');
  if (!target.trim() || !typed.length) {
    return { totalWords: 0, correctWords: 0, incorrectWords: 0 };
  }

  let totalWords = 0;
  let correctWords = 0;
  let incorrectWords = 0;

  const wordRegex = /\S+/g;
  let match;
  while ((match = wordRegex.exec(target)) !== null) {
    const start = match.index;
    const expectedWord = match[0];
    const end = start + expectedWord.length;

    if (typed.length <= start) {
      break; // User has not reached this word yet
    }

    totalWords += 1;
    const typedSlice = typed.slice(start, end);
    const hasTrailingBoundary = typed.length >= end;

    if (hasTrailingBoundary && typedSlice === expectedWord) {
      correctWords += 1;
    } else {
      incorrectWords += 1;
    }
  }

  return { totalWords, correctWords, incorrectWords };
}

/**
 * Standard Typing Performance Calculations:
 * - Gross WPM = Total characters typed / 5 / elapsed minutes
 * - Accuracy (%) = (Correct characters / Total characters typed) * 100
 * - Net WPM = Gross WPM * Accuracy / 100
 * - CPM = Total characters typed / elapsed minutes
 */
export function calculateTypingMetrics({
  targetText = '',
  typedText = '',
  totalKeystrokes = 0,
  correctKeystrokes = 0,
  totalErrors = 0,
  punctuationErrors = 0,
  capitalizationErrors = 0,
  elapsedMs = 0,
}) {
  const safeTarget = String(targetText || '');
  const safeTyped = String(typedText || '');

  // Buffer-level character verification
  let bufferCorrect = 0;
  let bufferIncorrect = 0;
  for (let i = 0; i < safeTyped.length; i += 1) {
    if (safeTyped[i] === safeTarget[i]) {
      bufferCorrect += 1;
    } else {
      bufferIncorrect += 1;
    }
  }

  const totalCharactersTyped = Math.max(totalKeystrokes, safeTyped.length);
  const correctCharacters =
    totalKeystrokes > 0 ? Math.min(correctKeystrokes, totalCharactersTyped) : bufferCorrect;
  const incorrectCharacters = bufferIncorrect;
  const missingCharacters = Math.max(0, safeTarget.length - safeTyped.length);

  const safeElapsedMs = Math.max(0, Number(elapsedMs) || 0);
  const elapsedMinutes = safeElapsedMs > 0 ? safeElapsedMs / 60000 : 0;

  const rawGrossWpm =
    elapsedMinutes > 0 && totalCharactersTyped > 0
      ? totalCharactersTyped / 5 / elapsedMinutes
      : 0;

  const rawAccuracy =
    totalCharactersTyped > 0
      ? Math.min(100, Math.max(0, (correctCharacters / totalCharactersTyped) * 100))
      : 100;

  const rawNetWpm = (rawGrossWpm * rawAccuracy) / 100;
  const rawCpm =
    elapsedMinutes > 0 && totalCharactersTyped > 0
      ? totalCharactersTyped / elapsedMinutes
      : 0;

  const grossWpm = Math.round(rawGrossWpm);
  const netWpm = Math.round(rawNetWpm);
  const accuracy = Number(rawAccuracy.toFixed(1));
  const cpm = Math.round(rawCpm);

  const { totalWords, correctWords, incorrectWords } = computeWordBreakdown(
    safeTarget,
    safeTyped
  );

  const completionPercentage =
    safeTarget.length > 0
      ? Math.min(100, Math.round((safeTyped.length / safeTarget.length) * 100))
      : 0;

  return {
    grossWpm,
    netWpm,
    rawGrossWpm: Number(rawGrossWpm.toFixed(2)),
    rawNetWpm: Number(rawNetWpm.toFixed(2)),
    accuracy,
    cpm,
    totalCharactersTyped,
    correctCharacters,
    incorrectCharacters,
    missingCharacters,
    totalErrors,
    punctuationErrors,
    capitalizationErrors,
    bufferCorrect,
    totalWords,
    correctWords,
    incorrectWords,
    completionPercentage,
    elapsedSeconds: Math.round(safeElapsedMs / 1000),
  };
}

/**
 * Classifies user's current IELTS typing level from best WPM & accuracy.
 */
export function getTypingLevel(bestNetWpm = 0, latestAccuracy = 0) {
  const wpm = Number(bestNetWpm) || 0;
  const acc = Number(latestAccuracy) || 0;
  if (wpm <= 0) {
    return {
      label: 'Starter',
      badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    };
  }
  if (wpm >= 70 && acc >= 94) {
    return {
      label: 'Exam Ready (Pro)',
      badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    };
  }
  if (wpm >= 55) {
    return {
      label: 'Advanced',
      badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
    };
  }
  if (wpm >= 40) {
    return {
      label: 'Intermediate',
      badgeClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
    };
  }
  return {
    label: 'Beginner',
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  };
}

/**
 * Generates actionable coaching feedback strictly derived from actual test metrics.
 */
export function generatePerformanceFeedback(metrics, durationSeconds = 60) {
  if (!metrics || metrics.totalCharactersTyped === 0) {
    return ['Start typing the passage to generate detailed speed and accuracy feedback.'];
  }

  const tips = [];

  if (metrics.accuracy >= 97 && metrics.netWpm >= 45) {
    tips.push('Excellent accuracy! Keep gradually increasing your typing speed while keeping errors low.');
  } else if (metrics.accuracy >= 94 && metrics.netWpm < 45) {
    tips.push('Clean accuracy! Focus on maintaining smooth hand rhythm to lift your words per minute.');
  } else if (metrics.accuracy < 90) {
    tips.push('Your typing speed is outpacing precision—slow down slightly and focus on accuracy first.');
  } else {
    tips.push('Solid effort! Reducing small mid-word typos will quickly raise your Net WPM.');
  }

  if (metrics.incorrectWords >= 4 || metrics.totalErrors >= 12) {
    tips.push('You are making frequent spelling mistakes—watch silent letters and double consonants in IELTS academic words.');
  }

  if ((metrics.punctuationErrors || 0) + (metrics.capitalizationErrors || 0) >= 3) {
    tips.push('Practice punctuation and capitalization, especially commas after introductory clauses and sentence-opening capitals.');
  }

  if (durationSeconds <= 60 && metrics.completionPercentage >= 50) {
    tips.push('Try a longer 3-minute or 5-minute typing challenge to build real IELTS Writing endurance.');
  }

  if (metrics.incorrectCharacters > 0) {
    tips.push(`Notice ${metrics.incorrectCharacters} uncorrected character(s) remained at the end—use quick Backspace checks as you finish sentences.`);
  }

  return tips.slice(0, 4);
}

/**
 * Computes compact summary statistics from the user's saved typing test results.
 */
export function computeTypingHistorySummary(results = []) {
  const safe = Array.isArray(results) ? results : [];
  if (safe.length === 0) {
    return {
      totalTests: 0,
      averageWpm: 0,
      highestWpm: 0,
      averageAccuracy: 0,
      latestAccuracy: 0,
      totalPracticeSeconds: 0,
    };
  }

  let sumWpm = 0;
  let sumAcc = 0;
  let highestWpm = 0;
  let totalPracticeSeconds = 0;

  for (const r of safe) {
    const net = Number(r.netWpm) || 0;
    const acc = Number(r.accuracy) || 0;
    const dur = Number(r.elapsedSeconds || r.duration) || 0;
    sumWpm += net;
    sumAcc += acc;
    if (net > highestWpm) highestWpm = net;
    totalPracticeSeconds += dur;
  }

  return {
    totalTests: safe.length,
    averageWpm: Math.round(sumWpm / safe.length),
    highestWpm: Math.round(highestWpm),
    averageAccuracy: Number((sumAcc / safe.length).toFixed(1)),
    latestAccuracy: Number((Number(safe[0]?.accuracy) || 0).toFixed(1)),
    totalPracticeSeconds,
  };
}

export function formatDurationClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
