'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Volume2,
  RotateCcw,
  Gauge,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Bookmark,
  ClipboardCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  BookOpenCheck,
  AlertCircle,
  Info,
  Edit3,
  Save,
  X,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import {
  ACCENTS,
  inspectAccentAvailability,
  speakText,
  stopSpeaking,
} from '@/lib/speechEngine';
import {
  createInitialWordSession,
  evaluateSpellingAttempt,
  revealWordAnswer,
  selectWordsForTab,
  shuffleRevisionQueue,
} from '@/lib/spellingEngine';

const TAB_LABELS = {
  new: 'New',
  revision: 'Revision Room',
  essential: 'Essential',
  advanced: 'Advanced',
  bookmarked: 'Bookmarked Words',
  review: 'Review Words',
  weak: 'Weak Words Practice',
};

export default function VocabularyPractice({ activeTab = 'new', focusWordId = null, onClearFocusWord }) {
  const {
    state,
    recordVocabCompletion,
    toggleVocabBookmark,
    toggleVocabReview,
    updateVocabularyItem,
  } = useLearning();

  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [quickDraft, setQuickDraft] = useState({
    banglaMeaning: '',
    ipa: '',
    ieltsApplication: '',
  });

  const [selectedAccent, setSelectedAccent] = useState(
    state?.settings?.accent || 'en-GB'
  );
  const [slowMode, setSlowMode] = useState(false);
  const [voiceInfo, setVoiceInfo] = useState(() => inspectAccentAvailability());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState('');

  const [pinnedWordId, setPinnedWordId] = useState(null);
  const [typedInput, setTypedInput] = useState('');
  const [session, setSession] = useState(null);
  const [fetchingDict, setFetchingDict] = useState(false);
  const [revisionOrderIds, setRevisionOrderIds] = useState([]);
  const [isAnswerHidden, setIsAnswerHidden] = useState(false);
  const lastRevisionStartRef = useRef(null);

  const debounceRef = useRef(null);
  const inputRef = useRef(null);

  // Sync preferred accent from settings on mount
  useEffect(() => {
    if (state?.settings?.accent) {
      setSelectedAccent(state.settings.accent);
    }
  }, [state?.settings?.accent]);

  // Listen for browser voice loading
  useEffect(() => {
    const refreshVoices = () => setVoiceInfo(inspectAccentAvailability());
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
    return () => {
      stopSpeaking();
    };
  }, []);

  // Build base queue for active tab
  const rawQueue = useMemo(() => {
    const selectedIds =
      activeTab === 'review'
        ? state?.vocabReviews || []
        : state?.vocabBookmarks || [];
    return selectWordsForTab(
      state?.vocabulary || [],
      state?.vocabProgress || {},
      activeTab,
      selectedIds
    );
  }, [
    state?.vocabulary,
    state?.vocabProgress,
    state?.vocabBookmarks,
    state?.vocabReviews,
    activeTab,
  ]);

  const isMixedReviewTab =
    activeTab === 'revision' ||
    activeTab === 'weak' ||
    activeTab === 'bookmarked' ||
    activeTab === 'review';

  // Reset pinned word and create a fresh mixed order when entering Revision Room or Weak Words
  useEffect(() => {
    setTypedInput('');
    setSpeechError('');
    if (isMixedReviewTab) {
      if (rawQueue.length > 0) {
        const shuffled = shuffleRevisionQueue(rawQueue, lastRevisionStartRef.current);
        lastRevisionStartRef.current = shuffled[0]?.id || null;
        setRevisionOrderIds(shuffled.map((w) => w.id));
        setPinnedWordId(shuffled[0]?.id || null);
      } else {
        setRevisionOrderIds([]);
        setPinnedWordId(null);
      }
    } else {
      setRevisionOrderIds([]);
      setPinnedWordId(null);
    }
  }, [activeTab, isMixedReviewTab]);

  // If Revision Room / Weak Words becomes populated after initial empty mount, shuffle once
  useEffect(() => {
    if (isMixedReviewTab && rawQueue.length > 0 && revisionOrderIds.length === 0) {
      const shuffled = shuffleRevisionQueue(rawQueue, lastRevisionStartRef.current);
      lastRevisionStartRef.current = shuffled[0]?.id || null;
      setRevisionOrderIds(shuffled.map((w) => w.id));
      setPinnedWordId(shuffled[0]?.id || null);
    }
  }, [isMixedReviewTab, rawQueue, revisionOrderIds.length]);

  const queue = useMemo(() => {
    if (!isMixedReviewTab || revisionOrderIds.length === 0) {
      return rawQueue;
    }
    const byId = new Map(rawQueue.map((w) => [w.id, w]));
    const ordered = revisionOrderIds.map((id) => byId.get(id)).filter(Boolean);
    const seen = new Set(ordered.map((w) => w.id));
    const extras = rawQueue.filter((w) => !seen.has(w.id));
    return [...ordered, ...extras];
  }, [isMixedReviewTab, rawQueue, revisionOrderIds]);

  // Jump to searched word if requested
  useEffect(() => {
    if (!focusWordId) return;
    const match = (state?.vocabulary || []).find((w) => w.id === focusWordId);
    if (match) {
      setPinnedWordId(match.id);
      setTypedInput('');
      setSession(createInitialWordSession(match, activeTab));
      onClearFocusWord?.();
    }
  }, [focusWordId, state?.vocabulary, activeTab, onClearFocusWord]);

  // Assign initial word from queue when no word is currently pinned (for non-mixed tabs)
  useEffect(() => {
    if (isMixedReviewTab && revisionOrderIds.length === 0) return;
    if (!pinnedWordId && queue.length > 0) {
      setPinnedWordId(queue[0].id);
    }
  }, [isMixedReviewTab, pinnedWordId, queue, revisionOrderIds.length]);

  // Resolve currentWord from full vocabulary so completing a word NEVER auto-advances away from it!
  const currentWord = useMemo(() => {
    if (!pinnedWordId) return queue[0] || null;
    return (
      (state?.vocabulary || []).find((w) => w.id === pinnedWordId) ||
      queue[0] ||
      null
    );
  }, [pinnedWordId, state?.vocabulary, queue]);

  const displayIndex = useMemo(() => {
    if (!currentWord || queue.length === 0) return 0;
    const idx = queue.findIndex((w) => w.id === currentWord.id);
    return idx >= 0 ? idx : 0;
  }, [currentWord, queue]);

  useEffect(() => {
    setQuickEditOpen(false);
    setIsAnswerHidden(false);
    if (currentWord) {
      setQuickDraft({
        banglaMeaning: currentWord.banglaMeaning || '',
        ipa: currentWord.ipa || '',
        ieltsApplication: currentWord.ieltsApplication || '',
      });
      setSession((prev) => {
        if (prev && prev.wordId === currentWord.id && prev.mode === activeTab) {
          return prev;
        }
        return createInitialWordSession(currentWord, activeTab);
      });
    } else {
      setSession(null);
    }
  }, [currentWord, activeTab]);

  const runEvaluation = useCallback(
    (inputValue) => {
      if (!currentWord || !session || session.completed) return;
      const result = evaluateSpellingAttempt(session, inputValue, currentWord.word);
      if (!result.changed) return;

      if (result.completed) {
        setSession(result.session);
        recordVocabCompletion(currentWord, result.session);
      } else if (result.isCorrect) {
        // Clear input and reset lastEvaluatedInput so the next repetition entry can be evaluated
        setSession({ ...result.session, lastEvaluatedInput: null });
        setTypedInput('');
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        setSession(result.session);
      }
    },
    [currentWord, session, recordVocabCompletion]
  );

  // 1-second debounce auto-evaluation after user stops typing
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!typedInput.trim() || !session || session.completed) return;

    debounceRef.current = setTimeout(() => {
      runEvaluation(typedInput);
    }, 1000);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [typedInput, session, runEvaluation]);

  const handleManualCheck = (e) => {
    e?.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    runEvaluation(typedInput);
  };

  const handleListen = (overrideSlow = null, overrideAccent = null) => {
    if (!currentWord) return;
    setSpeechError('');
    const useSlow = overrideSlow !== null ? overrideSlow : slowMode;
    const useAccent = overrideAccent || selectedAccent;
    speakText(currentWord.word, {
      accent: useAccent,
      slow: useSlow,
      rate: state?.settings?.audioSpeed || 1.0,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (msg) => {
        setIsSpeaking(false);
        setSpeechError(msg);
      },
    });
  };

  const handleAccentSelect = (accentId) => {
    setSelectedAccent(accentId);
  };

  const handleShowCorrectWord = () => {
    if (!session?.canRevealAnswer) return;
    setIsAnswerHidden(false);
    setSession((prev) => revealWordAnswer(prev));
    setTypedInput('');
    inputRef.current?.focus();
  };

  const handleNextWord = () => {
    if (!session?.completed) return;
    stopSpeaking();
    setTypedInput('');
    setQuickEditOpen(false);
    // Pick next word cleanly: prefer next unmastered word (except in Revision Room where we advance sequentially)
    const remaining = queue.filter((w) => w.id !== currentWord?.id);
    let nextWord = null;
    if (remaining.length > 0) {
      if (isMixedReviewTab) {
        const curIdxInQueue = queue.findIndex((w) => w.id === currentWord?.id);
        nextWord =
          curIdxInQueue >= 0 && curIdxInQueue + 1 < queue.length
            ? queue[curIdxInQueue + 1]
            : remaining[0];
      } else {
        nextWord =
          remaining.find((w) => !state?.vocabProgress?.[w.id]?.mastered) ||
          remaining[0];
      }
    } else if (queue.length > 0) {
      nextWord = queue[0];
    }

    if (nextWord) {
      setPinnedWordId(nextWord.id);
      setSession(createInitialWordSession(nextWord, activeTab));
    } else {
      setPinnedWordId(null);
      setSession(null);
    }
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const stepMixedReviewQueue = (delta) => {
    if (!isMixedReviewTab || queue.length <= 1) return;
    stopSpeaking();
    setTypedInput('');
    setQuickEditOpen(false);
    const curIdx = queue.findIndex((w) => w.id === currentWord?.id);
    const baseIdx = curIdx >= 0 ? curIdx : 0;
    const nextIdx = (baseIdx + delta + queue.length) % queue.length;
    const nextWord = queue[nextIdx];
    setPinnedWordId(nextWord.id);
    setSession(createInitialWordSession(nextWord, activeTab));
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handlePreviousRevisionWord = () => stepMixedReviewQueue(-1);
  const handleSkipRevisionWord = () => stepMixedReviewQueue(1);

  const handleFetchFreeDictionary = async () => {
    if (!currentWord || fetchingDict) return;
    setFetchingDict(true);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(currentWord.word)}`
      );
      if (res.ok) {
        const data = await res.json();
        const entry = Array.isArray(data) ? data[0] : null;
        if (entry) {
          const ipa =
            entry.phonetic ||
            entry.phonetics?.find((p) => p.text)?.text ||
            currentWord.ipa ||
            '';
          const meanings = entry.meanings || [];
          const pos = meanings[0]?.partOfSpeech || currentWord.partOfSpeech;
          const defs = meanings.flatMap((m) => m.definitions || []);
          const fetchedExamples = defs
            .map((d) => d.example)
            .filter(Boolean)
            .slice(0, 3);
          const fetchedSyns = meanings
            .flatMap((m) => m.synonyms || [])
            .filter((s) => s.toLowerCase() !== currentWord.word.toLowerCase())
            .slice(0, 3)
            .map((s) => ({ word: s, bangla: '' }));

          updateVocabularyItem(currentWord.id, {
            ipa: currentWord.ipa || ipa,
            partOfSpeech: pos,
            englishMeaning: currentWord.englishMeaning || defs[0]?.definition || '',
            examples:
              (currentWord.examples || []).length >= 3
                ? currentWord.examples
                : Array.from(new Set([...(currentWord.examples || []), ...fetchedExamples])).slice(0, 3),
            synonyms:
              (currentWord.synonyms || []).length > 0
                ? currentWord.synonyms
                : fetchedSyns,
          });
        }
      }
    } catch {
      // Offline or unavailable; silent fallback
    } finally {
      setFetchingDict(false);
    }
  };

  const isBookmarked = currentWord
    ? (state?.vocabBookmarks || []).includes(currentWord.id)
    : false;

  const isInReview = currentWord
    ? (state?.vocabReviews || []).includes(currentWord.id)
    : false;

  const progressPct =
    queue.length > 0
      ? Math.round(((displayIndex + (session?.completed ? 1 : 0)) / queue.length) * 100)
      : 0;

  const accentDetails = voiceInfo?.accents?.[selectedAccent];

  if (!currentWord || !session) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
        <BookOpenCheck className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold mb-1">
          {activeTab === 'revision'
            ? 'Revision Room is clear!'
            : activeTab === 'weak'
            ? 'No weak words recorded yet'
            : activeTab === 'bookmarked'
            ? 'No bookmarked words yet'
            : activeTab === 'review'
            ? 'No review words yet'
            : 'All words in this category are completed!'}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {activeTab === 'revision'
            ? 'Words you misspell or reveal during practice automatically appear here for spaced repetition. Words mastered cleanly on the first attempt stay excluded.'
            : activeTab === 'weak'
            ? 'Words that cause repeated spelling mistakes will automatically appear here for targeted practice.'
            : activeTab === 'bookmarked'
            ? 'Click the Bookmark button on any word while practicing or searching to build your personal Bookmarked Words review queue.'
            : activeTab === 'review'
            ? 'Open the Bookmarked tab and click the Review button on any word to add it to your Review practice queue.'
            : 'Import your B2 vocabulary PDF or switch to another vocabulary tab to keep practicing.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Category & Progress Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {TAB_LABELS[activeTab] || 'Vocabulary'}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
              CEFR {currentWord.cefrLevel || 'B2'}
            </span>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                currentWord.source === 'pdf'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {currentWord.source === 'pdf' ? 'PDF Vocabulary' : 'Supplemental B2'}
            </span>
          </div>

          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Word <span className="font-semibold text-slate-900 dark:text-white">{displayIndex + 1}</span> of{' '}
            <span className="font-semibold text-slate-900 dark:text-white">{queue.length}</span>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Distraction-Free Listen & Spell Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
        {/* Accent Selector & Voice Transparency */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {ACCENTS.map((acc) => {
              const isSelected = selectedAccent === acc.id;
              const accMeta = voiceInfo?.accents?.[acc.id];
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleAccentSelect(acc.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {acc.label}
                  {accMeta && !accMeta.exactMatch && accMeta.available ? ' *' : ''}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Info className="h-3.5 w-3.5 shrink-0" />
            {!voiceInfo?.supported ? (
              <span>Web Speech API unavailable in this browser</span>
            ) : accentDetails?.exactMatch ? (
              <span>
                Active voice: <strong>{accentDetails.voiceName}</strong> ({accentDetails.lang})
              </span>
            ) : voiceInfo?.uniqueVoiceCount <= 1 ? (
              <span>
                Device provides 1 English voice ({accentDetails?.voiceName || 'Default'}); accents share this voice
              </span>
            ) : (
              <span>
                Exact {selectedAccent} voice unavailable on device; using {accentDetails?.voiceName || 'fallback'}
              </span>
            )}
          </div>
        </div>

        {/* Audio Controls */}
        <div className="py-5 sm:py-7 flex flex-col items-center text-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleListen(false)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white transition-all shadow-sm ${
                isSpeaking
                  ? 'bg-indigo-700 ring-4 ring-indigo-200 dark:ring-indigo-900'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              Listen &amp; Spell
            </button>

            <button
              type="button"
              onClick={() => handleListen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>

            <button
              type="button"
              onClick={() => {
                const nextSlow = !slowMode;
                setSlowMode(nextSlow);
                handleListen(nextSlow);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                slowMode
                  ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" />
              Slow (0.65x)
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selected accent:{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {ACCENTS.find((a) => a.id === selectedAccent)?.label}
            </strong>
            {' · '}Word spelling stays hidden until mastery or reveal.
          </p>

          {speechError && (
            <div className="inline-flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-lg">
              <AlertCircle className="h-3.5 w-3.5" />
              {speechError}
            </div>
          )}
        </div>

        {/* Revealed Answer Banner (Only after clicking Show Correct Word) */}
        {session.answerRevealed && !session.completed && (
          <div className="mb-5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-center space-y-2.5">
            <p className="text-xs font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
              {isAnswerHidden
                ? 'Word Hidden — Type 3 consecutive correct repetitions from memory'
                : 'Correct Word Revealed — Type 3 consecutive correct repetitions'}
            </p>
            {!isAnswerHidden && (
              <p className="text-2xl font-bold tracking-wide text-slate-900 dark:text-white font-mono">
                {currentWord.word}
              </p>
            )}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setIsAnswerHidden((v) => !v);
                  setTimeout(() => inputRef.current?.focus(), 30);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 transition-colors"
              >
                {isAnswerHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    See Correct Word
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide Word
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Spelling Input Form */}
        <form onSubmit={handleManualCheck} className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                disabled={session.completed}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={
                  session.completed
                    ? 'Spelling mastered!'
                    : 'Type the word you heard...'
                }
                className={`w-full rounded-xl border pl-3.5 pr-9 py-2.5 sm:py-3 text-base sm:text-lg font-medium tracking-wide outline-none transition-colors bg-white dark:bg-slate-950 ${
                  session.feedback?.type === 'correct'
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : session.feedback?.type === 'incorrect'
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
                }`}
              />
              {typedInput.length > 0 && !session.completed && (
                <button
                  type="button"
                  onClick={() => {
                    if (debounceRef.current) clearTimeout(debounceRef.current);
                    setTypedInput('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear typed word"
                  title="Clear input"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={session.completed || !typedInput.trim()}
              className="px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 disabled:opacity-40 text-white font-medium text-xs sm:text-sm transition-colors shrink-0"
            >
              Check
            </button>
          </div>

          {/* Strict Feedback Banner */}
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
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <span>
                Attempts: <strong className="text-slate-900 dark:text-white">{session.attempts}</strong>
              </span>
              <span>
                Mistakes: <strong className="text-slate-900 dark:text-white">{session.incorrectAttempts}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span>Repetitions:</span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: session.requiredRepetitions }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-7 rounded-full transition-colors ${
                      idx < session.consecutiveCorrect
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <strong className="text-slate-900 dark:text-white ml-1">
                {session.consecutiveCorrect} / {session.requiredRepetitions}
              </strong>
            </div>
          </div>

          {/* Action Row: Show Correct Word, Previous, Skip Word, Next Word */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {session.canRevealAnswer && !session.answerRevealed && !session.completed && (
                <button
                  type="button"
                  onClick={handleShowCorrectWord}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Show Correct Word
                </button>
              )}

              {isMixedReviewTab && queue.length > 1 && (
                <button
                  type="button"
                  onClick={handlePreviousRevisionWord}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  Previous
                </button>
              )}

              {isMixedReviewTab && queue.length > 1 && !session.completed && (
                <button
                  type="button"
                  onClick={handleSkipRevisionWord}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Skip Word
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleNextWord}
              disabled={!session.completed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
            >
              <span>Next Word</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Vocabulary Information Panel (Unlocked ONLY after completion) */}
      {session.completed && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {currentWord.word}
                </h2>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {currentWord.partOfSpeech}
                </span>
                {currentWord.ipa && (
                  <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                    {currentWord.ipa}
                  </span>
                )}
              </div>
              <p className="mt-2 text-lg font-medium text-slate-700 dark:text-slate-200">
                {currentWord.banglaMeaning ||
                  currentWord.englishMeaning ||
                  'Meaning can be enriched in PDF Library Manager.'}
              </p>
              {currentWord.banglaMeaning && currentWord.englishMeaning && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {currentWord.englishMeaning}
                </p>
              )}
              {currentWord.sourceReference && (
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  Source: {currentWord.sourceReference}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(activeTab === 'bookmarked' || activeTab === 'review') && (
                <button
                  type="button"
                  onClick={() => toggleVocabReview(currentWord.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                    isInReview
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  {isInReview ? 'In Review' : 'Review'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleListen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Volume2 className="h-4 w-4" />
                Pronounce
              </button>
              {(!currentWord.ipa || (currentWord.examples || []).length < 3 || (currentWord.synonyms || []).length === 0) && (
                <button
                  type="button"
                  onClick={handleFetchFreeDictionary}
                  disabled={fetchingDict}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-medium hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {fetchingDict ? 'Loading...' : 'Lookup IPA & Examples'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setQuickEditOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-4 w-4" />
                Edit Notes
              </button>
              <button
                type="button"
                onClick={() => toggleVocabBookmark(currentWord.id)}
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
          </div>

          {quickEditOpen && (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={quickDraft.banglaMeaning}
                  onChange={(e) =>
                    setQuickDraft({ ...quickDraft, banglaMeaning: e.target.value })
                  }
                  placeholder="Bangla meaning..."
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={quickDraft.ipa}
                  onChange={(e) =>
                    setQuickDraft({ ...quickDraft, ipa: e.target.value })
                  }
                  placeholder="IPA pronunciation..."
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <input
                type="text"
                value={quickDraft.ieltsApplication}
                onChange={(e) =>
                  setQuickDraft({ ...quickDraft, ieltsApplication: e.target.value })
                }
                placeholder="IELTS Writing & Speaking note..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuickEditOpen(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateVocabularyItem(currentWord.id, quickDraft);
                    setQuickEditOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save to Library
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Synonyms */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Synonyms (Exact / Near-Exact)
              </h3>
              {Array.isArray(currentWord.synonyms) && currentWord.synonyms.length > 0 ? (
                <ul className="space-y-2">
                  {currentWord.synonyms.slice(0, 3).map((syn, i) => (
                    <li key={i} className="text-sm flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {syn.word}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{syn.bangla}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No synonyms added yet.</p>
              )}
            </div>

            {/* Related Words */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Related Words &amp; Collocations (Not Exact Synonyms)
              </h3>
              {Array.isArray(currentWord.relatedWords) && currentWord.relatedWords.length > 0 ? (
                <ul className="space-y-2">
                  {currentWord.relatedWords.slice(0, 3).map((rel, i) => (
                    <li key={i} className="text-sm flex items-center justify-between gap-2">
                      <span className="font-medium text-indigo-700 dark:text-indigo-300">
                        {rel.word}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{rel.bangla}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No related expressions added yet.</p>
              )}
            </div>
          </div>

          {/* Example Sentences */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Example Sentences
            </h3>
            <ol className="space-y-2 list-decimal list-inside text-sm text-slate-700 dark:text-slate-200">
              {(currentWord.examples || []).slice(0, 3).map((ex, idx) => (
                <li key={idx} className="leading-relaxed">
                  {ex}
                </li>
              ))}
            </ol>
          </div>

          {/* IELTS Application */}
          {currentWord.ieltsApplication && (
            <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                IELTS Writing &amp; Speaking Application
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {currentWord.ieltsApplication}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
