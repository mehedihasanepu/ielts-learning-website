import { evaluateTranslationLocal, normalizeSentence } from './grammarEvaluator.js';

/**
 * Deterministic Grammar Practice Progression Engine.
 *
 * Rules:
 * - First-attempt correct: requires 3 total entries (1st correct = 1/3, plus 2 more = 3/3).
 *   * Up to 2 mistakes after a correct first attempt do NOT reset progress (consecutiveCorrect is preserved),
 *     but the user must still complete the remaining required entries before moving on.
 *   * A 3rd mistake resets progress to 0 and unlocks "Show Correct Sentence".
 * - First-attempt incorrect: allow up to 3 unsuccessful attempts before "Show Correct Sentence" unlocks.
 * - After revealing correct sentence: reset input and require 3 consecutive correct entries (mistakes reset to 0).
 * - Next Sentence remains disabled until repetition requirements are completed.
 */

export const GRAMMAR_REPS_FIRST_TRY = 3;
export const GRAMMAR_REPS_AFTER_REVEAL = 3;
export const GRAMMAR_MAX_ATTEMPTS_BEFORE_REVEAL = 3;

export function createInitialGrammarSession(item) {
  return {
    sentenceId: item?.id || '',
    attempts: 0,
    incorrectAttempts: 0,
    consecutiveCorrect: 0,
    requiredRepetitions: GRAMMAR_REPS_FIRST_TRY,
    firstAttemptCorrect: null,
    canRevealAnswer: false,
    answerRevealed: false,
    completed: false,
    lastEvaluatedInput: null,
    lastEvaluationMeta: null,
    feedback: null,
    startedAt: Date.now(),
  };
}

export function evaluateGrammarSessionAttempt(session, rawInput, item, externalResult = null) {
  if (!session || session.completed || !item) {
    return { session, changed: false };
  }

  const normalized = normalizeSentence(rawInput);
  if (!normalized) {
    return { session, changed: false };
  }

  if (session.lastEvaluatedInput === normalized) {
    return { session, changed: false };
  }

  const evalResult = externalResult || evaluateTranslationLocal(rawInput, item);
  const isFirstAttempt = session.attempts === 0;
  const nextAttempts = session.attempts + 1;

  if (evalResult.isCorrect) {
    const firstAttemptCorrect = isFirstAttempt ? true : session.firstAttemptCorrect;
    const requiredReps =
      firstAttemptCorrect === true && !session.answerRevealed
        ? GRAMMAR_REPS_FIRST_TRY
        : GRAMMAR_REPS_AFTER_REVEAL;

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
        lastEvaluatedInput: normalized,
        lastEvaluationMeta: evalResult,
        completed,
        feedback: {
          type: 'correct',
          message: 'Correct!',
        },
      },
    };
  }

  // Incorrect translation
  const firstAttemptCorrect = isFirstAttempt ? false : session.firstAttemptCorrect;
  const nextIncorrect = session.incorrectAttempts + 1;
  const canRevealAnswer =
    session.canRevealAnswer || nextIncorrect >= GRAMMAR_MAX_ATTEMPTS_BEFORE_REVEAL;
  const preserveProgressOnGraceMistake =
    firstAttemptCorrect === true &&
    !session.answerRevealed &&
    nextIncorrect < GRAMMAR_MAX_ATTEMPTS_BEFORE_REVEAL;

  return {
    changed: true,
    isCorrect: false,
    completed: false,
    session: {
      ...session,
      attempts: nextAttempts,
      incorrectAttempts: nextIncorrect,
      consecutiveCorrect: preserveProgressOnGraceMistake
        ? session.consecutiveCorrect
        : 0,
      requiredRepetitions: GRAMMAR_REPS_AFTER_REVEAL,
      firstAttemptCorrect,
      canRevealAnswer,
      lastEvaluatedInput: normalized,
      lastEvaluationMeta: evalResult,
      feedback: {
        type: 'incorrect',
        message: 'Incorrect! Try again.',
      },
    },
  };
}

export function revealGrammarAnswer(session) {
  if (!session || !session.canRevealAnswer) return session;
  return {
    ...session,
    answerRevealed: true,
    consecutiveCorrect: 0,
    requiredRepetitions: GRAMMAR_REPS_AFTER_REVEAL,
    lastEvaluatedInput: null,
    feedback: null,
  };
}
