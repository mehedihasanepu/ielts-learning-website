'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Bookmark,
  BookOpen,
  Sparkles,
  Volume2,
  Gauge,
  SkipForward,
  SkipBack,
  X,
  AlertCircle,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import { GRAMMAR_CATEGORIES } from '@/data/grammarSeed';
import { evaluateTranslationLocal } from '@/lib/grammarEvaluator';
import {
  createInitialGrammarSession,
  evaluateGrammarSessionAttempt,
  revealGrammarAnswer,
} from '@/lib/grammarEngine';
import {
  inspectBanglaVoices,
  speakBangla,
  stopSpeaking,
} from '@/lib/speechEngine';

export default function GrammarPractice() {
  const {
    state,
    getIdToken,
    recordGrammarCompletion,
    toggleGrammarBookmark,
  } = useLearning();

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('B2'); // B2 default per spec
  const [pinnedSentenceId, setPinnedSentenceId] = useState(null);
  const [sentenceHistory, setSentenceHistory] = useState([]);
  const [typedTranslation, setTypedTranslation] = useState('');
  const [session, setSession] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [isSentenceHidden, setIsSentenceHidden] = useState(false);

  // Bangla speech state
  const [banglaVoices, setBanglaVoices] = useState(() => inspectBanglaVoices());
  const [selectedBanglaVoiceURI, setSelectedBanglaVoiceURI] = useState('');
  const [slowBangla, setSlowBangla] = useState(false);
  const [isSpeakingBangla, setIsSpeakingBangla] = useState(false);
  const [banglaSpeechError, setBanglaSpeechError] = useState('');

  const debounceRef = useRef(null);
  const textareaRef = useRef(null);
  const banglaAudioRef = useRef(null);

  useEffect(() => {
    const refresh = () => {
      const info = inspectBanglaVoices();
      setBanglaVoices(info);
      if (info.preferredVoice?.voiceURI) {
        setSelectedBanglaVoiceURI((prev) => prev || info.preferredVoice.voiceURI);
      }
    };
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refresh);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refresh);
        stopSpeaking();
      };
    }
    return () => stopSpeaking();
  }, []);

  const filteredSentences = useMemo(() => {
    const all = state?.grammarSentences || [];
    const list = all.filter((s) => {
      if (selectedCategory !== 'ALL' && s.category !== selectedCategory) return false;
      if (selectedLevel !== 'ALL' && s.level !== selectedLevel) return false;
      return true;
    });
    // Order unmastered sentences first
    const gp = state?.grammarProgress || {};
    return [...list].sort((a, b) => {
      const am = gp[a.id]?.mastered ? 1 : 0;
      const bm = gp[b.id]?.mastered ? 1 : 0;
      return am - bm;
    });
  }, [state?.grammarSentences, state?.grammarProgress, selectedCategory, selectedLevel]);

  useEffect(() => {
    setPinnedSentenceId(null);
    setSentenceHistory([]);
    setTypedTranslation('');
    setBanglaSpeechError('');
    stopSpeaking();
  }, [selectedCategory, selectedLevel]);

  useEffect(() => {
    if (!pinnedSentenceId && filteredSentences.length > 0) {
      setPinnedSentenceId(filteredSentences[0].id);
    }
  }, [pinnedSentenceId, filteredSentences]);

  const currentSentence = useMemo(() => {
    if (!pinnedSentenceId) return filteredSentences[0] || null;
    return (
      (state?.grammarSentences || []).find((s) => s.id === pinnedSentenceId) ||
      filteredSentences[0] ||
      null
    );
  }, [pinnedSentenceId, state?.grammarSentences, filteredSentences]);

  const displayIndex = useMemo(() => {
    if (!currentSentence || filteredSentences.length === 0) return 0;
    const idx = filteredSentences.findIndex((s) => s.id === currentSentence.id);
    return idx >= 0 ? idx : 0;
  }, [currentSentence, filteredSentences]);

  useEffect(() => {
    setIsSentenceHidden(false);
    if (currentSentence) {
      setSession((prev) => {
        if (prev && prev.sentenceId === currentSentence.id) return prev;
        return createInitialGrammarSession(currentSentence);
      });
    } else {
      setSession(null);
    }
  }, [currentSentence]);

  const runEvaluation = useCallback(
    async (rawText) => {
      if (!currentSentence || !session || session.completed) return;
      const trimmed = rawText.trim();
      if (!trimmed) return;

      // Run fast local evaluation first
      let evalResult = evaluateTranslationLocal(rawText, currentSentence);

      // Optional protected API route check (only helps if GEMINI_API_KEY is configured on server)
      if (!evalResult.isCorrect) {
        try {
          setEvaluating(true);
          const token = await getIdToken();
          const res = await fetch('/api/grammar/evaluate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              userInput: rawText,
              item: currentSentence,
            }),
          });
          if (res.ok) {
            const apiData = await res.json();
            if (typeof apiData?.isCorrect === 'boolean') {
              evalResult = apiData;
            }
          }
        } catch {
          // Local result stands seamlessly
        } finally {
          setEvaluating(false);
        }
      }

      const outcome = evaluateGrammarSessionAttempt(
        session,
        rawText,
        currentSentence,
        evalResult
      );
      if (!outcome.changed) return;

      if (outcome.completed) {
        setSession(outcome.session);
        recordGrammarCompletion(currentSentence, outcome.session, rawText);
      } else if (outcome.isCorrect) {
        // Clear input and reset lastEvaluatedInput so the next repetition entry can be evaluated
        setSession({ ...outcome.session, lastEvaluatedInput: null });
        setTypedTranslation('');
        setTimeout(() => textareaRef.current?.focus(), 50);
      } else {
        setSession(outcome.session);
      }
    },
    [currentSentence, session, getIdToken, recordGrammarCompletion]
  );

  // 1-second debounce auto-evaluation
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!typedTranslation.trim() || !session || session.completed) return;

    debounceRef.current = setTimeout(() => {
      runEvaluation(typedTranslation);
    }, 1000);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [typedTranslation, session, runEvaluation]);

  const handleManualSubmit = (e) => {
    e?.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    runEvaluation(typedTranslation);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleManualSubmit();
    }
  };

  const handleShowCorrectSentence = () => {
    if (!session?.canRevealAnswer) return;
    setIsSentenceHidden(false);
    setSession((prev) => revealGrammarAnswer(prev));
    setTypedTranslation('');
    textareaRef.current?.focus();
  };

  const advanceToNextSentence = () => {
    stopSpeaking();
    setTypedTranslation('');
    setBanglaSpeechError('');
    if (filteredSentences.length === 0) {
      setPinnedSentenceId(null);
      setSession(null);
      return;
    }

    if (currentSentence?.id) {
      setSentenceHistory((prev) => [...prev, currentSentence.id].slice(-50));
    }

    const nextIdx = (displayIndex + 1) % filteredSentences.length;
    const nextSentence = filteredSentences[nextIdx];

    setPinnedSentenceId(nextSentence.id);
    setSession(createInitialGrammarSession(nextSentence));
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handlePreviousSentence = () => {
    stopSpeaking();
    setTypedTranslation('');
    setBanglaSpeechError('');
    if (filteredSentences.length <= 1) return;

    let targetSentence = null;
    if (sentenceHistory.length > 0) {
      const prevId = sentenceHistory[sentenceHistory.length - 1];
      setSentenceHistory((prev) => prev.slice(0, -1));
      targetSentence = filteredSentences.find((s) => s.id === prevId) || null;
    }

    if (!targetSentence) {
      const prevIdx =
        (displayIndex - 1 + filteredSentences.length) % filteredSentences.length;
      targetSentence = filteredSentences[prevIdx];
    }

    if (targetSentence) {
      setPinnedSentenceId(targetSentence.id);
      setSession(createInitialGrammarSession(targetSentence));
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  };

  const handleNextSentence = () => {
    if (!session?.completed || filteredSentences.length === 0) return;
    advanceToNextSentence();
  };

  const handleSkipSentence = () => {
    if (filteredSentences.length <= 1) return;
    advanceToNextSentence();
  };

  const handleListenBangla = async (overrideSlow = null) => {
    if (!currentSentence?.banglaSentence) return;
    setBanglaSpeechError('');
    const useSlow = overrideSlow !== null ? overrideSlow : slowBangla;

    // Stop any previous fallback audio
    if (banglaAudioRef.current) {
      banglaAudioRef.current.pause();
      banglaAudioRef.current = null;
    }

    const latestVoices = inspectBanglaVoices();
    if (latestVoices.available) {
      setBanglaVoices(latestVoices);
      speakBangla(currentSentence.banglaSentence, {
        voiceURI: selectedBanglaVoiceURI || latestVoices.preferredVoice?.voiceURI || null,
        slow: useSlow,
        onStart: () => setIsSpeakingBangla(true),
        onEnd: () => setIsSpeakingBangla(false),
        onError: (msg) => {
          setIsSpeakingBangla(false);
          setBanglaSpeechError(msg);
        },
      });
      return;
    }

    // Fallback: try optional free Hugging Face Bangla TTS endpoint (/api/tts/bangla)
    try {
      setIsSpeakingBangla(true);
      const token = await getIdToken();
      const res = await fetch('/api/tts/bangla', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text: currentSentence.banglaSentence }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.playbackRate = useSlow ? 0.78 : 1.0;
        banglaAudioRef.current = audio;
        audio.onended = () => {
          setIsSpeakingBangla(false);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setIsSpeakingBangla(false);
          URL.revokeObjectURL(url);
          setBanglaSpeechError('Audio playback failed.');
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall through to honest browser guidance
    }

    setIsSpeakingBangla(false);
    setBanglaSpeechError(
      'Your current browser has 0 Bangla voices installed. Quickest free fix: open this page in Microsoft Edge (has built-in Natural Bangla voice "Nabaneeta"), or install Bangla in Windows Settings → Time & language → Speech → Add voices (or add a free HF_TOKEN in .env.local).'
    );
  };

  const isBookmarked = currentSentence
    ? (state?.grammarBookmarks || []).includes(currentSentence.id)
    : false;

  const progressPct =
    filteredSentences.length > 0
      ? Math.round(
          ((displayIndex + (session?.completed ? 1 : 0)) / filteredSentences.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Grammar Practice</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Translate Bangla sentences into accurate, natural IELTS English. Multiple valid translations are accepted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* CEFR Level Filter (A2, B1, B2 with B2 default) */}
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
            {['B2', 'B1', 'A2', 'ALL'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedLevel === lvl
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {lvl === 'ALL' ? 'All Levels' : lvl}
              </button>
            ))}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Grammar category filter"
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium outline-none focus:border-indigo-500"
          >
            <option value="ALL">All 15 Grammar Categories</option>
            {GRAMMAR_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!currentSentence || !session ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <BookOpen className="h-9 w-9 text-indigo-500 mx-auto" />
          <h3 className="text-base font-semibold">
            No sentences match this exact category &amp; level filter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try switching the level filter to <strong>All Levels</strong> or selecting another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLevel('ALL');
              setSelectedCategory('ALL');
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"
          >
            Show All B1/B2/A2 Exercises
          </button>
        </div>
      ) : (
        <>
          {/* Progress Header */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {currentSentence.category}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  Level {currentSentence.level}
                </span>
              </div>

              <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Sentence{' '}
                <strong className="text-slate-900 dark:text-white">
                  {displayIndex + 1}
                </strong>{' '}
                of{' '}
                <strong className="text-slate-900 dark:text-white">
                  {filteredSentences.length}
                </strong>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Main Translation Exercise Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-5 sm:p-6 text-center space-y-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-2">
                  Translate this Bangla sentence into natural English
                </span>
                <p className="text-lg sm:text-2xl font-semibold text-slate-900 dark:text-white leading-relaxed">
                  {currentSentence.banglaSentence}
                </p>
              </div>

              {/* Bangla Audio Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleListenBangla(false)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition-all shadow-sm ${
                    isSpeakingBangla
                      ? 'bg-indigo-700 ring-2 ring-indigo-300 dark:ring-indigo-900'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen Bangla
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextSlow = !slowBangla;
                    setSlowBangla(nextSlow);
                    handleListenBangla(nextSlow);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    slowBangla
                      ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Gauge className="h-3.5 w-3.5" />
                  Slow (0.72x)
                </button>

                {banglaVoices.available && (
                  <select
                    value={selectedBanglaVoiceURI}
                    onChange={(e) => setSelectedBanglaVoiceURI(e.target.value)}
                    aria-label="Select Bangla voice"
                    className="max-w-[230px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium outline-none"
                  >
                    {banglaVoices.voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {banglaSpeechError && (
                <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{banglaSpeechError}</span>
                </div>
              )}
            </div>

            {/* Revealed Correct Sentence Banner (after 3 incorrect attempts + button click) */}
            {session.answerRevealed && !session.completed && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    {isSentenceHidden
                      ? 'Sentence Hidden — Enter 3 consecutive correct translations from memory'
                      : 'Correct Sentence Revealed — Enter 3 consecutive correct translations'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSentenceHidden((v) => !v);
                      setTimeout(() => textareaRef.current?.focus(), 30);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 transition-colors"
                  >
                    {isSentenceHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        See Correct Sentence
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide Sentence
                      </>
                    )}
                  </button>
                </div>
                {!isSentenceHidden && (
                  <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                    {currentSentence.correctSentence}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  rows={3}
                  value={typedTranslation}
                  onChange={(e) => setTypedTranslation(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={session.completed}
                  placeholder={
                    session.completed
                      ? 'Sentence mastered!'
                      : 'Type your English translation here... (auto-checks 1s after pausing, or press Enter)'
                  }
                  className={`w-full rounded-xl border p-3.5 pr-10 text-base sm:text-lg outline-none transition-colors resize-none bg-white dark:bg-slate-950 ${
                    session.feedback?.type === 'correct'
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : session.feedback?.type === 'incorrect'
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                  }`}
                />
                {typedTranslation.length > 0 && !session.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      if (debounceRef.current) clearTimeout(debounceRef.current);
                      setTypedTranslation('');
                      textareaRef.current?.focus();
                    }}
                    aria-label="Clear translation"
                    title="Clear input"
                    className="absolute right-2.5 top-3 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Strict Feedback (never reveals corrections early) */}
              {session.feedback && (
                <div
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                    session.feedback.type === 'correct'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                  }`}
                >
                  {session.feedback.type === 'correct' ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  <span>{session.feedback.message}</span>
                </div>
              )}

              {/* Counters */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <span>
                    Attempts:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {session.attempts}
                    </strong>
                  </span>
                  <span>
                    Mistakes:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {session.incorrectAttempts}
                    </strong>
                  </span>
                  {evaluating && (
                    <span className="text-indigo-600 dark:text-indigo-400">
                      Checking...
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span>Required entries:</span>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: session.requiredRepetitions }).map(
                      (_, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 w-8 rounded-full transition-colors ${
                            idx < session.consecutiveCorrect
                              ? 'bg-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      )
                    )}
                  </div>
                  <strong className="text-slate-900 dark:text-white ml-1">
                    {session.consecutiveCorrect} / {session.requiredRepetitions}
                  </strong>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={session.completed || !typedTranslation.trim()}
                    className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 disabled:opacity-40 text-white transition-colors"
                  >
                    Check
                  </button>

                  {filteredSentences.length > 1 && (
                    <button
                      type="button"
                      onClick={handlePreviousSentence}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <SkipBack className="h-3.5 w-3.5" />
                      Previous
                    </button>
                  )}

                  {filteredSentences.length > 1 && !session.completed && (
                    <button
                      type="button"
                      onClick={handleSkipSentence}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Skip
                    </button>
                  )}

                  {session.canRevealAnswer &&
                    !session.answerRevealed &&
                    !session.completed && (
                      <button
                        type="button"
                        onClick={handleShowCorrectSentence}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-medium bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Show Correct Sentence
                      </button>
                    )}
                </div>

                <button
                  type="button"
                  onClick={handleNextSentence}
                  disabled={!session.completed}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
                >
                  <span>Next Sentence</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>

          {/* 9-Part Grammar Learning Information Panel (Unlocked ONLY on completion) */}
          {session.completed && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    1. Correct English Sentence
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {currentSentence.correctSentence}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    <strong>2. Bangla Meaning:</strong> {currentSentence.banglaSentence}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleGrammarBookmark(currentSentence.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                    isBookmarked
                      ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    3. Grammar Structure
                  </h3>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {currentSentence.grammarStructure}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    4. Tense Identification
                  </h3>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {currentSentence.tenseIdentification}
                  </p>
                </div>
              </div>

              {/* 5. Subject, Verb, Object */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  5. Subject, Verb &amp; Object Breakdown
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block">
                      SUBJECT
                    </span>
                    <span className="font-medium">
                      {currentSentence.svoBreakdown?.subject}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">
                      VERB
                    </span>
                    <span className="font-medium">
                      {currentSentence.svoBreakdown?.verb}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 block">
                      OBJECT / COMPLEMENT
                    </span>
                    <span className="font-medium">
                      {currentSentence.svoBreakdown?.object}
                    </span>
                  </div>
                </div>
              </div>

              {/* 6. Rule Explanation */}
              <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/60 dark:bg-indigo-950/30 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  6. Important Grammar Rule Explanation
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentSentence.ruleExplanation}
                </p>
              </div>

              {/* 7. Alternative Translations */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  7. Alternative Natural English Translations
                </h3>
                <ul className="space-y-1.5 list-disc list-inside text-sm text-slate-700 dark:text-slate-200">
                  {(currentSentence.acceptedAnswers || []).map((alt, i) => (
                    <li key={i}>{alt}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    8. Important Vocabulary &amp; Collocations
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(currentSentence.collocations || []).map((col, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    9. Additional Example Sentence
                  </h3>
                  <p className="text-sm italic text-slate-700 dark:text-slate-200">
                    &ldquo;{currentSentence.additionalExample}&rdquo;
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
