'use client';

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import {
  Keyboard,
  Clock,
  RotateCcw,
  Square,
  ChevronRight,
  Award,
  Target,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  History,
  TrendingUp,
  Database,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import {
  TYPING_DURATIONS,
  TYPING_DIFFICULTIES,
  TYPING_CATEGORIES,
  PRACTICE_MODES,
  createInitialTypingSession,
  applyTypingInputChange,
  tokenizePassageForRender,
  calculateTypingMetrics,
  getTypingLevel,
  generatePerformanceFeedback,
  computeTypingHistorySummary,
  formatDurationClock,
} from '@/lib/typingEngine';
import { selectTypingPassages } from '@/data/typingPassages';
import {
  loadTypingTestResults,
  saveTypingTestResult,
} from '@/lib/typingStorage';

function getCategoryLabel(categoryId) {
  return (
    TYPING_CATEGORIES.find((c) => c.id === categoryId)?.label ||
    'Academic English'
  );
}

function getDifficultyLabel(diffId) {
  return (
    TYPING_DIFFICULTIES.find((d) => d.id === diffId)?.label || 'Intermediate'
  );
}

function getModeLabel(modeId) {
  return (
    PRACTICE_MODES.find((m) => m.id === modeId)?.label || 'Time Challenge'
  );
}

/**
 * Compact lightweight SVG chart showing WPM progression across recent tests.
 */
function WpmProgressChart({ results }) {
  const recent = useMemo(() => {
    const list = Array.isArray(results) ? results.slice(0, 15) : [];
    return [...list].reverse();
  }, [results]);

  if (recent.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Complete at least 2 typing tests to plot your WPM improvement trend.
      </div>
    );
  }

  const width = 640;
  const height = 160;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxWpm = Math.max(
    40,
    ...recent.map((r) => Math.max(Number(r.grossWpm) || 0, Number(r.netWpm) || 0))
  );
  const yCeil = Math.ceil(maxWpm / 10) * 10;

  const toX = (idx) =>
    recent.length === 1
      ? padX + plotW / 2
      : padX + (idx / (recent.length - 1)) * plotW;
  const toY = (val) => padY + plotH - (Math.max(0, val) / yCeil) * plotH;

  const netPoints = recent.map((r, i) => `${toX(i)},${toY(Number(r.netWpm) || 0)}`).join(' ');
  const grossPoints = recent.map((r, i) => `${toX(i)},${toY(Number(r.grossWpm) || 0)}`).join(' ');

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
          Recent WPM Progression (Last {recent.length} Tests)
        </span>
        <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-indigo-600" />
            Net WPM
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
            Gross WPM
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 sm:h-40 overflow-visible"
        role="img"
        aria-label="Typing WPM progress chart"
      >
        {[0, 0.5, 1].map((step) => {
          const val = Math.round(yCeil * step);
          const y = toY(val);
          return (
            <g key={step}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <text
                x={4}
                y={y + 3}
                className="fill-slate-400 dark:fill-slate-500 text-[10px]"
              >
                {val}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          strokeWidth="1.75"
          strokeDasharray="4 4"
          className="stroke-slate-400 dark:stroke-slate-500"
          points={grossPoints}
        />

        <polyline
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-indigo-600 dark:stroke-indigo-400"
          points={netPoints}
        />

        {recent.map((r, i) => {
          const cx = toX(i);
          const cy = toY(Number(r.netWpm) || 0);
          return (
            <g key={r.id || i}>
              <circle
                cx={cx}
                cy={cy}
                r="4"
                className="fill-indigo-600 dark:fill-indigo-400 stroke-white dark:stroke-slate-900"
                strokeWidth="1.5"
              >
                <title>{`${r.netWpm} Net WPM (${r.accuracy}% accuracy)`}</title>
              </circle>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Memoized passage character renderer so only updates when targetText, typedText, or cursor focus changes.
 */
const PassageDisplay = React.memo(function PassageDisplay({
  tokens,
  typedText,
  isFocused,
  status,
  activeCharRef,
}) {
  const cursorIndex = typedText.length;

  return (
    <div className="font-mono text-[17px] sm:text-[19px] leading-[2.15] tracking-normal select-none break-words">
      {tokens.map((tok, tIdx) => {
        if (tok.isSpace) {
          return tok.text.split('').map((ch, cOffset) => {
            const globalIdx = tok.startIndex + cOffset;
            const isTyped = globalIdx < cursorIndex;
            const isCorrect = isTyped && typedText[globalIdx] === ch;
            const isWrong = isTyped && typedText[globalIdx] !== ch;
            const isCursor = globalIdx === cursorIndex && status !== 'finished';

            return (
              <span
                key={`${tIdx}-${cOffset}`}
                ref={isCursor ? activeCharRef : null}
                className={`inline-block whitespace-pre min-w-[0.55ch] transition-colors duration-75 rounded-[2px] ${
                  isCorrect
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                    : isWrong
                    ? 'bg-rose-200 dark:bg-rose-900/80 text-rose-700 dark:text-rose-200'
                    : isCursor
                    ? `${
                        isFocused
                          ? 'bg-indigo-600/20 dark:bg-indigo-400/25 border-b-[3px] border-indigo-600 dark:border-indigo-400 animate-pulse'
                          : 'bg-slate-200 dark:bg-slate-700 border-b-2 border-slate-500'
                      }`
                    : ''
                }`}
              >
                {isWrong ? '·' : ' '}
              </span>
            );
          });
        }

        return (
          <span key={tIdx} className="inline-block whitespace-nowrap">
            {tok.text.split('').map((ch, cOffset) => {
              const globalIdx = tok.startIndex + cOffset;
              const isTyped = globalIdx < cursorIndex;
              const isCorrect = isTyped && typedText[globalIdx] === ch;
              const isWrong = isTyped && typedText[globalIdx] !== ch;
              const isCursor = globalIdx === cursorIndex && status !== 'finished';

              return (
                <span
                  key={cOffset}
                  ref={isCursor ? activeCharRef : null}
                  className={`transition-colors duration-75 rounded-[2px] px-[0.5px] ${
                    isCorrect
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/35'
                      : isWrong
                      ? 'text-rose-700 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/80 underline decoration-rose-500 decoration-2'
                      : isCursor
                      ? `${
                          isFocused
                            ? 'bg-indigo-600/15 dark:bg-indigo-400/25 text-indigo-950 dark:text-white border-b-[3px] border-indigo-600 dark:border-indigo-400'
                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white border-b-2 border-slate-400'
                        }`
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
});

export default function TypingPractice() {
  const { user } = useLearning();

  // Configuration state
  const [durationPreset, setDurationPreset] = useState('3m');
  const [customMinutes, setCustomMinutes] = useState(2);
  const [difficulty, setDifficulty] = useState('intermediate');
  const [category, setCategory] = useState('writing_task_2');
  const [practiceMode, setPracticeMode] = useState('time_challenge');
  const [passageIndex, setPassageIndex] = useState(0);

  // Active test state
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'finished'
  const [session, setSession] = useState(() => createInitialTypingSession(''));
  const [elapsedMs, setElapsedMs] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(180);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [lastCompletedResult, setLastCompletedResult] = useState(null);
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' });

  // History state
  const [historyResults, setHistoryResults] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [historyBackend, setHistoryBackend] = useState('local');

  // Refs for accurate timer & race-free typing / submission
  const inputRef = useRef(null);
  const mobileInputRef = useRef(null);
  const configRef = useRef(null);
  const historyRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const activeCharRef = useRef(null);

  const statusRef = useRef('idle');
  const sessionRef = useRef(session);
  const startedAtMsRef = useRef(null);
  const endTimeMsRef = useRef(null);
  const timerIdRef = useRef(null);
  const activeRunIdRef = useRef(null);
  const submittedRunIdsRef = useRef(new Set());

  // Resolve configured duration in seconds cleanly
  const configuredSeconds = useMemo(() => {
    if (durationPreset === 'custom') {
      const clampedMins = Math.min(30, Math.max(1, Number(customMinutes) || 1));
      return Math.round(clampedMins * 60);
    }
    return TYPING_DURATIONS.find((d) => d.id === durationPreset)?.seconds || 180;
  }, [durationPreset, customMinutes]);

  // Matching passages for chosen category + difficulty
  const matchingPassages = useMemo(() => {
    const filtered = selectTypingPassages({ category, difficulty });
    return filtered.length > 0 ? filtered : selectTypingPassages({});
  }, [category, difficulty]);

  const currentPassage = useMemo(() => {
    if (matchingPassages.length === 0) return null;
    return matchingPassages[passageIndex % matchingPassages.length];
  }, [matchingPassages, passageIndex]);

  const targetText = currentPassage?.text || '';
  const tokens = useMemo(() => tokenizePassageForRender(targetText), [targetText]);

  // Keep refs synced
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Load current user's typing results from Cloud Firestore / localStorage
  useEffect(() => {
    let cancelled = false;
    setHistoryLoading(true);
    setHistoryError('');
    loadTypingTestResults(user?.uid || null, user?.email || null).then(
      ({ results, backend, error }) => {
        if (cancelled) return;
        setHistoryResults(results || []);
        setHistoryBackend(backend || 'local');
        setHistoryError(error || '');
        setHistoryLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [user?.uid, user?.email]);

  const clearActiveTimer = useCallback(() => {
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
  }, []);

  // Reset test session whenever passage or duration changes while not active
  const resetToIdle = useCallback(
    (nextTargetText = targetText, autoFocus = false) => {
      clearActiveTimer();
      startedAtMsRef.current = null;
      endTimeMsRef.current = null;
      activeRunIdRef.current = null;
      const fresh = createInitialTypingSession(nextTargetText);
      sessionRef.current = fresh;
      statusRef.current = 'idle';
      setSession(fresh);
      setStatus('idle');
      setElapsedMs(0);
      setRemainingSeconds(configuredSeconds);
      setShowQuitConfirm(false);
      setLastCompletedResult(null);
      setSaveStatus({ state: 'idle', message: '' });

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      if (autoFocus) {
        setTimeout(() => {
          if (typeof window !== 'undefined' && window.innerWidth < 640) {
            mobileInputRef.current?.focus({ preventScroll: true });
          } else {
            inputRef.current?.focus({ preventScroll: true });
          }
        }, 30);
      }
    },
    [clearActiveTimer, configuredSeconds, targetText]
  );

  // Sync idle session whenever passage or configured duration changes
  useEffect(() => {
    if (statusRef.current === 'idle') {
      resetToIdle(targetText, false);
    }
  }, [targetText, configuredSeconds, resetToIdle]);

  // Finalize & persist test result (strictly idempotent per activeRunId)
  const finalizeTest = useCallback(
    async (finalSession, finalElapsedMs) => {
      if (statusRef.current === 'finished') return;

      const runId =
        activeRunIdRef.current ||
        `typ-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (submittedRunIdsRef.current.has(runId)) {
        return;
      }
      submittedRunIdsRef.current.add(runId);

      clearActiveTimer();
      statusRef.current = 'finished';
      setStatus('finished');
      setShowQuitConfirm(false);

      const safeElapsedMs = Math.max(
        1000,
        Math.min(finalElapsedMs, configuredSeconds * 1000)
      );
      setElapsedMs(safeElapsedMs);
      setRemainingSeconds(
        Math.max(0, configuredSeconds - Math.round(safeElapsedMs / 1000))
      );

      const metrics = calculateTypingMetrics({
        ...finalSession,
        elapsedMs: safeElapsedMs,
      });

      const resultDoc = {
        id: runId,
        userId: user?.uid || 'local-user',
        testDate: new Date().toISOString(),
        duration: configuredSeconds,
        elapsedSeconds: metrics.elapsedSeconds,
        difficulty,
        category,
        practiceMode,
        grossWpm: metrics.grossWpm,
        netWpm: metrics.netWpm,
        accuracy: metrics.accuracy,
        cpm: metrics.cpm,
        correctCharacters: metrics.correctCharacters,
        incorrectCharacters: metrics.incorrectCharacters,
        totalCharactersTyped: metrics.totalCharactersTyped,
        missingCharacters: metrics.missingCharacters,
        totalErrors: metrics.totalErrors,
        punctuationErrors: metrics.punctuationErrors,
        capitalizationErrors: metrics.capitalizationErrors,
        totalWords: metrics.totalWords,
        correctWords: metrics.correctWords,
        incorrectWords: metrics.incorrectWords,
        completionPercentage: metrics.completionPercentage,
        passageId: currentPassage?.id || 'custom',
        passageTitle: currentPassage?.title || 'IELTS Practice Passage',
      };

      setLastCompletedResult(resultDoc);

      if (metrics.totalCharactersTyped > 0) {
        setSaveStatus({ state: 'saving', message: 'Saving test result...' });
        const saved = await saveTypingTestResult(
          user?.uid || null,
          user?.email || null,
          resultDoc
        );
        if (Array.isArray(saved?.results)) {
          setHistoryResults(saved.results);
        }
        if (saved?.backend) {
          setHistoryBackend(saved.backend);
        }
        if (saved?.ok) {
          setSaveStatus({
            state: 'saved',
            message:
              saved.backend === 'firestore'
                ? 'Saved to Cloud Firestore'
                : 'Saved locally in browser',
          });
        } else {
          setSaveStatus({
            state: 'error',
            message: saved?.error || 'Saved locally (Firestore sync failed).',
          });
        }
      }
    },
    [
      category,
      clearActiveTimer,
      configuredSeconds,
      currentPassage?.id,
      currentPassage?.title,
      difficulty,
      practiceMode,
      user?.email,
      user?.uid,
    ]
  );

  // Start wall-clock interval safely (never creates duplicate intervals)
  const startWallClockTimer = useCallback(() => {
    clearActiveTimer();
    const now = Date.now();
    startedAtMsRef.current = now;
    endTimeMsRef.current = now + configuredSeconds * 1000;
    activeRunIdRef.current = `typ-${now}-${Math.random().toString(36).slice(2, 7)}`;

    timerIdRef.current = setInterval(() => {
      if (statusRef.current !== 'running' || !endTimeMsRef.current) return;
      const tickNow = Date.now();
      const remMs = Math.max(0, endTimeMsRef.current - tickNow);
      const curElapsed = Math.max(0, tickNow - startedAtMsRef.current);

      setElapsedMs(curElapsed);
      setRemainingSeconds(Math.ceil(remMs / 1000));

      if (remMs <= 0) {
        finalizeTest(sessionRef.current, configuredSeconds * 1000);
      }
    }, 100);
  }, [clearActiveTimer, configuredSeconds, finalizeTest]);

  // Handle browser tab switching without losing accurate timing
  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        statusRef.current === 'running' &&
        endTimeMsRef.current
      ) {
        const now = Date.now();
        const remMs = Math.max(0, endTimeMsRef.current - now);
        const curElapsed = Math.max(0, now - startedAtMsRef.current);
        setElapsedMs(curElapsed);
        setRemainingSeconds(Math.ceil(remMs / 1000));
        if (remMs <= 0) {
          finalizeTest(sessionRef.current, configuredSeconds * 1000);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [configuredSeconds, finalizeTest]);

  // Warn before accidental browser navigation while active test runs
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (statusRef.current === 'running') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Global Escape shortcut to prompt exit confirmation during active test
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && statusRef.current === 'running') {
        e.preventDefault();
        setShowQuitConfirm(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Cleanup timer on unmount
  useEffect(() => clearActiveTimer, [clearActiveTimer]);

  // Smooth auto-scroll passage box so active character line stays clearly visible
  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeEl = activeCharRef.current;
    if (!container || !activeEl) return;

    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    const offsetTop = aRect.top - cRect.top + container.scrollTop;
    const desiredScrollTop = Math.max(0, offsetTop - container.clientHeight * 0.42);

    if (Math.abs(container.scrollTop - desiredScrollTop) > 28) {
      container.scrollTo({ top: desiredScrollTop, behavior: 'smooth' });
    }
  }, [session.typedText.length]);

  // Core typing handler
  const handleTypingChange = (e) => {
    if (statusRef.current === 'finished' || !targetText) return;

    const rawNext = e.target.value;

    // Auto-start timer strictly on the very first character typed
    if (statusRef.current === 'idle' && rawNext.length > 0) {
      statusRef.current = 'running';
      setStatus('running');
      startWallClockTimer();
    }

    const updated = applyTypingInputChange(sessionRef.current, rawNext);
    sessionRef.current = updated;
    setSession(updated);

    if (updated.completed) {
      const nowElapsed = startedAtMsRef.current
        ? Math.max(1000, Date.now() - startedAtMsRef.current)
        : 1000;
      finalizeTest(updated, nowElapsed);
    }
  };

  const focusTypingInput = () => {
    if (status !== 'finished') {
      if (typeof window !== 'undefined' && window.innerWidth < 640 && mobileInputRef.current) {
        mobileInputRef.current.focus({ preventScroll: true });
      } else {
        inputRef.current?.focus({ preventScroll: true });
      }
    }
  };

  const handleRestart = () => {
    resetToIdle(targetText, true);
  };

  const handleNextPassage = () => {
    const nextIdx = (passageIndex + 1) % Math.max(1, matchingPassages.length);
    setPassageIndex(nextIdx);
    const nextPassage = matchingPassages[nextIdx];
    resetToIdle(nextPassage?.text || '', true);
  };

  const handleQuitConfirm = () => {
    setShowQuitConfirm(false);
    if (sessionRef.current.typedText.length > 0) {
      const nowElapsed = startedAtMsRef.current
        ? Math.max(1000, Date.now() - startedAtMsRef.current)
        : 1000;
      finalizeTest(sessionRef.current, nowElapsed);
    } else {
      resetToIdle(targetText, false);
    }
  };

  // Live metrics computation (uses elapsedMs during active run)
  const liveMetrics = useMemo(
    () =>
      calculateTypingMetrics({
        ...session,
        elapsedMs:
          status === 'running'
            ? Math.max(elapsedMs, session.typedText.length > 0 ? 1000 : 0)
            : elapsedMs,
      }),
    [session, elapsedMs, status]
  );

  const historySummary = useMemo(
    () => computeTypingHistorySummary(historyResults),
    [historyResults]
  );

  const typingLevel = useMemo(
    () => getTypingLevel(historySummary.highestWpm, historySummary.latestAccuracy),
    [historySummary.highestWpm, historySummary.latestAccuracy]
  );

  const feedbackTips = useMemo(
    () =>
      lastCompletedResult
        ? generatePerformanceFeedback(
            lastCompletedResult,
            lastCompletedResult.duration || configuredSeconds
          )
        : [],
    [lastCompletedResult, configuredSeconds]
  );

  const timeProgressPct =
    configuredSeconds > 0
      ? Math.min(100, Math.round((remainingSeconds / configuredSeconds) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* A. COMPACT PAGE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Keyboard className="h-5 w-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              IELTS Typing Practice
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${typingLevel.badgeClass}`}
            >
              Level: {typingLevel.label}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Improve your typing speed and accuracy for computer-delivered IELTS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Personal Best WPM
            </span>
            <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
              {historySummary.highestWpm} WPM
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Latest Accuracy
            </span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {historySummary.latestAccuracy > 0
                ? `${historySummary.latestAccuracy}%`
                : '—'}
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <Database className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {historyBackend === 'firestore' ? 'Firestore Sync' : 'Browser Sync'}
            </span>
          </div>
        </div>
      </div>

      {/* B. COMPACT TEST CONFIGURATION */}
      <section
        ref={configRef}
        aria-label="Typing Test Configuration"
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm transition-opacity ${
          status === 'running' ? 'opacity-60 pointer-events-none select-none' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Test Configuration
          </h2>
          {status === 'running' ? (
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Locked during active test (press Esc to quit)
            </span>
          ) : (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Original IELTS-Style Practice Content
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Duration */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Test Duration
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TYPING_DURATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDurationPreset(d.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    durationPreset === d.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            {durationPreset === 'custom' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={customMinutes}
                  onChange={(e) =>
                    setCustomMinutes(
                      Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 1))
                    )
                  }
                  aria-label="Custom duration in minutes"
                  className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-medium"
                />
                <span className="text-xs text-slate-500">minutes (1-30)</span>
              </div>
            )}
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Difficulty
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TYPING_DIFFICULTIES.map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => {
                    setDifficulty(diff.id);
                    setPassageIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    difficulty === diff.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {diff.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="typing-category-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Practice Category
            </label>
            <select
              id="typing-category-select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPassageIndex(0);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
            >
              {TYPING_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Practice Mode */}
          <div>
            <label
              htmlFor="typing-mode-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Practice Mode
            </label>
            <select
              id="typing-mode-select"
              value={practiceMode}
              onChange={(e) => setPracticeMode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
            >
              {PRACTICE_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {PRACTICE_MODES.find((m) => m.id === practiceMode)?.description}
            </p>
          </div>
        </div>
      </section>

      {/* C. MAIN TYPING INTERFACE (OR RESULTS VIEW WHEN FINISHED) */}
      {status !== 'finished' ? (
        <section
          aria-label="IELTS Typing Test Area"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm space-y-4"
        >
          {/* Live Metrics & Timer Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {/* Time Remaining */}
            <div
              className={`col-span-2 sm:col-span-2 lg:col-span-1 rounded-xl border px-3 py-2 ${
                status === 'running' && remainingSeconds <= 15
                  ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
                  : 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Time Left
              </div>
              <div className="text-xl font-bold font-mono tracking-tight text-slate-900 dark:text-white">
                {formatDurationClock(remainingSeconds)}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                WPM (Net / Gross)
              </span>
              <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {liveMetrics.netWpm}
              </span>
              <span className="ml-1 text-xs text-slate-400">
                / {liveMetrics.grossWpm}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Accuracy
              </span>
              <span
                className={`text-lg font-bold ${
                  liveMetrics.accuracy >= 95
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : liveMetrics.accuracy >= 88
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {liveMetrics.accuracy}%
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Correct Chars
              </span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {liveMetrics.correctCharacters}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Incorrect Chars
              </span>
              <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
                {liveMetrics.incorrectCharacters}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Total Errors
              </span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {liveMetrics.totalErrors}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3 py-2">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Progress
              </span>
              <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {liveMetrics.completionPercentage}%
              </span>
            </div>
          </div>

          {/* Time Remaining Visual Bar */}
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                remainingSeconds <= 15 && status === 'running'
                  ? 'bg-amber-500'
                  : 'bg-indigo-600'
              }`}
              style={{ width: `${timeProgressPct}%` }}
            />
          </div>

          {/* Passage Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {currentPassage?.title || 'IELTS Practice Passage'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {currentPassage?.topic}
              </span>
              <span className="text-slate-400">
                {targetText ? `${targetText.split(/\s+/).length} words` : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
              {status !== 'running' && (
                <button
                  type="button"
                  onClick={handleNextPassage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>Next Passage</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
              {status === 'running' && (
                <button
                  type="button"
                  onClick={() => setShowQuitConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors"
                >
                  <Square className="h-3.5 w-3.5" />
                  Quit Test
                </button>
              )}
            </div>
          </div>

          {/* Typing.com-Inspired Interactive Passage Box */}
          {targetText ? (
            <div
              onClick={focusTypingInput}
              role="application"
              aria-label="Interactive typing passage. Click to focus and start typing."
              className={`relative rounded-2xl border-2 p-5 sm:p-7 transition-all cursor-text bg-slate-50/70 dark:bg-slate-950/60 ${
                isInputFocused
                  ? 'border-indigo-500 ring-4 ring-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Status Prompt Overlay Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200/80 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  {status === 'idle' ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
                      <Play className="h-3.5 w-3.5" />
                      {isInputFocused
                        ? 'Ready! Timer starts automatically on your first keystroke.'
                        : 'Click here and start typing to begin the timer.'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      {isInputFocused
                        ? 'Typing active — Backspace supported · Press Esc to quit'
                        : 'Paused input focus — Click passage to keep typing'}
                    </span>
                  )}
                </div>

                {practiceMode === 'accuracy_practice' && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-medium">
                    Accuracy Target: 95%+
                  </span>
                )}
                {practiceMode === 'exam_simulation' && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium">
                    Exam Simulation Active
                  </span>
                )}
              </div>

              {/* Scrollable Character Display */}
              <div
                ref={scrollContainerRef}
                className="max-h-[280px] sm:max-h-[330px] overflow-y-auto pr-2"
              >
                <PassageDisplay
                  tokens={tokens}
                  typedText={session.typedText}
                  isFocused={isInputFocused}
                  status={status}
                  activeCharRef={activeCharRef}
                />
              </div>

              {/* Hidden Desktop/Laptop Keyboard Capture Input */}
              <textarea
                ref={inputRef}
                value={session.typedText}
                onChange={handleTypingChange}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                aria-label="Type the displayed IELTS passage"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="sr-only"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-700 dark:text-rose-300">
              No practice passage matched your current filter. Choose another category or difficulty.
            </div>
          )}

          {/* Mobile Virtual Keyboard Helper Strip */}
          {targetText && (
            <div className="sm:hidden">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Mobile Keyboard Input
              </label>
              <input
                ref={mobileInputRef}
                type="text"
                value={session.typedText}
                onChange={handleTypingChange}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Tap here to type on mobile..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {/* Quit Confirmation Inline Banner */}
          {showQuitConfirm && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  End this active typing test now?{' '}
                  {session.typedText.length > 0
                    ? 'Your completed progress so far will be scored.'
                    : 'No characters typed yet.'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuitConfirm(false);
                    focusTypingInput();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                >
                  Continue Typing
                </button>
                <button
                  type="button"
                  onClick={handleQuitConfirm}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  End Test
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* D. INLINE RESULTS SECTION (WHEN TEST FINISHES) */
        <section
          aria-label="Typing Test Results"
          className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
                <CheckCircle2 className="h-4 w-4" />
                Typing Test Complete
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {lastCompletedResult?.passageTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {getCategoryLabel(lastCompletedResult?.category)} ·{' '}
                {getDifficultyLabel(lastCompletedResult?.difficulty)} ·{' '}
                {getModeLabel(lastCompletedResult?.practiceMode)}
              </p>
            </div>

            {saveStatus.message && (
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                  saveStatus.state === 'saved'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : saveStatus.state === 'error'
                    ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                }`}
              >
                {saveStatus.message}
              </span>
            )}
          </div>

          {/* Primary Results Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 p-4">
              <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                Net WPM (Adjusted)
              </span>
              <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {lastCompletedResult?.netWpm ?? 0}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Gross WPM × Accuracy
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs font-medium text-slate-500">
                Final Gross WPM
              </span>
              <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {lastCompletedResult?.grossWpm ?? 0}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lastCompletedResult?.cpm ?? 0} CPM raw pace
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs font-medium text-slate-500">Accuracy</span>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {lastCompletedResult?.accuracy ?? 100}%
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lastCompletedResult?.totalErrors ?? 0} total keystroke errors
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs font-medium text-slate-500">
                Completion &amp; Time
              </span>
              <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {lastCompletedResult?.completionPercentage ?? 0}%
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatDurationClock(lastCompletedResult?.elapsedSeconds || 0)} /{' '}
                {formatDurationClock(lastCompletedResult?.duration || 0)}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-slate-500">
                Words (OK / Wrong)
              </span>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {lastCompletedResult?.correctWords ?? 0}{' '}
                <span className="text-base font-normal text-slate-400">/</span>{' '}
                <span className="text-rose-600 dark:text-rose-400">
                  {lastCompletedResult?.incorrectWords ?? 0}
                </span>
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lastCompletedResult?.totalWords ?? 0} total words reached
              </span>
            </div>
          </div>

          {/* Character Breakdown Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex justify-between">
              <span className="text-slate-500">Total Typed Chars</span>
              <strong className="text-slate-900 dark:text-white">
                {lastCompletedResult?.totalCharactersTyped ?? 0}
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex justify-between">
              <span className="text-slate-500">Correct Chars</span>
              <strong className="text-emerald-600 dark:text-emerald-400">
                {lastCompletedResult?.correctCharacters ?? 0}
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex justify-between">
              <span className="text-slate-500">Unfixed Incorrect</span>
              <strong className="text-rose-600 dark:text-rose-400">
                {lastCompletedResult?.incorrectCharacters ?? 0}
              </strong>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex justify-between">
              <span className="text-slate-500">Untyped Remaining</span>
              <strong className="text-slate-700 dark:text-slate-200">
                {lastCompletedResult?.missingCharacters ?? 0}
              </strong>
            </div>
          </div>

          {/* Actionable Performance Feedback */}
          <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/40 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Performance Feedback
            </div>
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc list-inside">
              {feedbackTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          {/* Result Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </button>
            <button
              type="button"
              onClick={handleNextPassage}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
              New Passage
            </button>
            <button
              type="button"
              onClick={() => {
                resetToIdle(targetText, false);
                configRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Change Difficulty
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors"
            >
              <Play className="h-4 w-4" />
              Practice Again
            </button>
            <button
              type="button"
              onClick={() =>
                historyRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs sm:text-sm font-medium transition-colors ml-auto"
            >
              <History className="h-4 w-4" />
              View Typing History
            </button>
          </div>
        </section>
      )}

      {/* E. COMPACT PERSONAL TYPING STATISTICS & RECENT HISTORY */}
      <section
        id="typing-history"
        ref={historyRef}
        aria-label="Personal Typing Statistics and History"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-indigo-500" />
              Personal Typing Statistics &amp; Recent Results
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user?.email
                ? `Showing saved typing results for ${user.email}`
                : 'Showing typing history stored locally in your browser'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Target className="h-3.5 w-3.5 text-emerald-500" />
            IELTS Target: 45+ Net WPM · 95%+ Accuracy
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5">
            <span className="text-xs text-slate-500">Tests Completed</span>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {historySummary.totalTests}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5">
            <span className="text-xs text-slate-500">Average Net WPM</span>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
              {historySummary.averageWpm}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5">
            <span className="text-xs text-slate-500">Highest Net WPM</span>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {historySummary.highestWpm}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5">
            <span className="text-xs text-slate-500">Average Accuracy</span>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {historySummary.averageAccuracy > 0
                ? `${historySummary.averageAccuracy}%`
                : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3.5 col-span-2 sm:col-span-1">
            <span className="text-xs text-slate-500">Total Practice Time</span>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {Math.floor(historySummary.totalPracticeSeconds / 60)}m{' '}
              {historySummary.totalPracticeSeconds % 60}s
            </p>
          </div>
        </div>

        {/* Loading, Error, Chart & Table */}
        {historyLoading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Loading your typing history...
          </div>
        ) : (
          <>
            {historyError && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                {historyError}
              </div>
            )}

            <WpmProgressChart results={historyResults} />

            {historyResults.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No completed typing tests yet. Type the passage above to record your first WPM &amp; accuracy benchmark!
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Date</th>
                      <th className="py-2.5 px-3 font-semibold">Category &amp; Level</th>
                      <th className="py-2.5 px-3 font-semibold">Mode</th>
                      <th className="py-2.5 px-3 font-semibold">Net / Gross</th>
                      <th className="py-2.5 px-3 font-semibold">Accuracy</th>
                      <th className="py-2.5 px-3 font-semibold">Errors</th>
                      <th className="py-2.5 px-3 font-semibold">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {historyResults.slice(0, 12).map((row, idx) => (
                      <tr
                        key={row.id || idx}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {row.testDate
                            ? new Date(row.testDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-100">
                            {getCategoryLabel(row.category)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {getDifficultyLabel(row.difficulty)} ·{' '}
                            {formatDurationClock(row.duration)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {getModeLabel(row.practiceMode)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-semibold">
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {row.netWpm}
                          </span>
                          <span className="text-slate-400 font-normal">
                            {' '}
                            / {row.grossWpm} WPM
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-emerald-600 dark:text-emerald-400">
                          {row.accuracy}%
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {row.totalErrors ?? 0}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {row.completionPercentage ?? 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
