'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HelpCircle,
  Keyboard,
  Layers,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import {
  READING_SYNONYMS,
  READING_SYNONYM_CATEGORIES,
} from '@/data/readingSynonyms';
import {
  buildSynonymQuizQuestion,
  evaluateSynonymTypedAnswer,
  filterSynonymEntries,
} from '@/lib/readingSynonymEngine';
import { speakText } from '@/lib/speechEngine';

const MODES = [
  { id: 'explore', label: 'Study & Explorer', icon: BookOpenCheck },
  { id: 'flashcards', label: 'Flashcard Drill', icon: Layers },
  { id: 'quiz', label: 'Paraphrase Quiz', icon: HelpCircle },
  { id: 'type', label: 'Recall & Type', icon: Keyboard },
];

export default function ReadingSynonyms() {
  const {
    state,
    toggleSynonymMastered,
    toggleSynonymBookmark,
    recordSynonymQuizAttempt,
  } = useLearning();

  const masteredIds = useMemo(
    () => state?.synonymMastered || [],
    [state?.synonymMastered]
  );
  const bookmarkedIds = useMemo(
    () => state?.synonymBookmarks || [],
    [state?.synonymBookmarks]
  );
  const quizStats = state?.synonymQuizStats || {
    attempts: 0,
    correct: 0,
    bestStreak: 0,
  };
  const accent = state?.settings?.accent || 'en-GB';
  const playbackRate = state?.settings?.speechRate || 1.0;

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const bookmarkedSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const [mode, setMode] = useState('explore');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [blindRecall, setBlindRecall] = useState(false);
  const [revealedCards, setRevealedCards] = useState({});
  const [showCategoryMatrix, setShowCategoryMatrix] = useState(false);

  // Flashcard state
  const [flashOrder, setFlashOrder] = useState([]);
  const [flashIndex, setFlashIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz state
  const [quizDirection, setQuizDirection] = useState('mixed');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showQuizHint, setShowQuizHint] = useState(false);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [sessionScore, setSessionScore] = useState({ correct: 0, total: 0 });

  // Typed Recall state
  const [typeIndex, setTypeIndex] = useState(0);
  const [typedInput, setTypedInput] = useState('');
  const [typeFeedback, setTypeFeedback] = useState(null);
  const [showTypeHint, setShowTypeHint] = useState(true);

  const filteredEntries = useMemo(
    () =>
      filterSynonymEntries(READING_SYNONYMS, {
        category: selectedCategory,
        query: searchQuery,
        statusFilter,
        masteredIds,
        bookmarkedIds,
      }),
    [selectedCategory, searchQuery, statusFilter, masteredIds, bookmarkedIds]
  );

  const categoryBreakdown = useMemo(() => {
    return READING_SYNONYM_CATEGORIES.map((cat) => {
      const entries = READING_SYNONYMS.filter((item) => item.category === cat);
      const done = entries.filter((item) => masteredSet.has(item.id)).length;
      return {
        category: cat,
        total: entries.length,
        mastered: done,
      };
    });
  }, [masteredSet]);

  const totalSynonymsCount = useMemo(
    () => READING_SYNONYMS.reduce((acc, item) => acc + item.synonyms.length, 0),
    []
  );

  const accuracyPct = quizStats.attempts
    ? Math.round((quizStats.correct / quizStats.attempts) * 100)
    : 0;

  const activeDeck = useMemo(
    () => (filteredEntries.length > 0 ? filteredEntries : READING_SYNONYMS),
    [filteredEntries]
  );

  // Sync flashcard deck order whenever deck changes
  useEffect(() => {
    setFlashOrder(activeDeck.map((item) => item.id));
    setFlashIndex(0);
    setIsFlipped(false);
    setTypeIndex(0);
    setTypedInput('');
    setTypeFeedback(null);
  }, [activeDeck]);

  const entryById = useMemo(() => {
    const map = new Map();
    for (const entry of READING_SYNONYMS) {
      map.set(entry.id, entry);
    }
    return map;
  }, []);

  const currentFlashcard = useMemo(() => {
    const id = flashOrder[flashIndex] || activeDeck[0]?.id;
    return entryById.get(id) || activeDeck[0] || null;
  }, [flashOrder, flashIndex, activeDeck, entryById]);

  const currentTypeEntry = useMemo(
    () => activeDeck[typeIndex % Math.max(1, activeDeck.length)] || null,
    [activeDeck, typeIndex]
  );

  const generateNextQuizQuestion = useCallback(
    (avoidId = null) => {
      const pool = activeDeck.length > 1 && avoidId
        ? activeDeck.filter((e) => e.id !== avoidId)
        : activeDeck;
      const chosen = pool[Math.floor(Math.random() * pool.length)] || READING_SYNONYMS[0];
      const dir =
        quizDirection === 'mixed'
          ? Math.random() < 0.5
            ? 'forward'
            : 'reverse'
          : quizDirection;
      const question = buildSynonymQuizQuestion(chosen, READING_SYNONYMS, {
        direction: dir,
      });
      setCurrentQuestion(question);
      setSelectedOption(null);
      setShowQuizHint(false);
    },
    [activeDeck, quizDirection]
  );

  useEffect(() => {
    if (mode === 'quiz' && !currentQuestion) {
      generateNextQuizQuestion();
    }
  }, [mode, currentQuestion, generateNextQuizQuestion]);

  const handleQuizDirectionChange = (nextDir) => {
    setQuizDirection(nextDir);
    setCurrentQuestion(null);
  };

  const handleSelectQuizOption = (option) => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(option);
    const isCorrect = option === currentQuestion.correctAnswer;
    const nextStreak = isCorrect ? sessionStreak + 1 : 0;
    setSessionStreak(nextStreak);
    setSessionScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    recordSynonymQuizAttempt({ isCorrect, currentStreak: nextStreak });
  };

  const handleSpeak = (text) => {
    speakText(text, { accent, rate: playbackRate });
  };

  const handleShuffleFlashcards = () => {
    const shuffled = [...flashOrder];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setFlashOrder(shuffled);
    setFlashIndex(0);
    setIsFlipped(false);
  };

  const handleFlashcardStep = (delta) => {
    if (!flashOrder.length) return;
    setFlashIndex((prev) => (prev + delta + flashOrder.length) % flashOrder.length);
    setIsFlipped(false);
  };

  const handleTypeSubmit = (e) => {
    e.preventDefault();
    if (!currentTypeEntry) return;
    if (typeFeedback?.isCorrect) {
      setTypeIndex((prev) => (prev + 1) % activeDeck.length);
      setTypedInput('');
      setTypeFeedback(null);
      return;
    }
    const result = evaluateSynonymTypedAnswer(currentTypeEntry, typedInput);
    setTypeFeedback(result);
    if (result.isCorrect && !masteredSet.has(currentTypeEntry.id)) {
      toggleSynonymMastered(currentTypeEntry.id);
    }
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setStatusFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Compact Header & KPIs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Question ↔ Passage Paraphrase Matrix
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              IELTS Reading Synonyms
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Master all {READING_SYNONYMS.length} high-frequency IELTS Reading keywords and{' '}
              {totalSynonymsCount} passage paraphrases across {READING_SYNONYM_CATEGORIES.length}{' '}
              categories.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Mastered
              </p>
              <p className="mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {masteredIds.length}
                <span className="text-xs font-normal text-slate-500">
                  /{READING_SYNONYMS.length}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Bookmarked
              </p>
              <p className="mt-0.5 text-lg font-bold text-amber-600 dark:text-amber-400">
                {bookmarkedIds.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Quiz Accuracy
              </p>
              <p className="mt-0.5 text-lg font-bold text-indigo-600 dark:text-indigo-400">
                {accuracyPct}%
                <span className="ml-1 text-xs font-normal text-slate-500">
                  ({quizStats.attempts})
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Best Streak
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                {quizStats.bestStreak}
              </p>
            </div>
          </div>
        </div>

        {/* Mastery Progress Bar + Category Matrix Toggle */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                style={{
                  width: `${Math.round((masteredIds.length / READING_SYNONYMS.length) * 100)}%`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCategoryMatrix((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {showCategoryMatrix ? 'Hide 20 Category Breakdown' : 'View All 20 Categories Progress'}
          </button>
        </div>

        {showCategoryMatrix && (
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
            {categoryBreakdown.map((cat) => (
              <button
                key={cat.category}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.category);
                  setShowCategoryMatrix(false);
                }}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                  selectedCategory === cat.category
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-500/60 dark:bg-indigo-950/40 dark:text-indigo-200'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300'
                }`}
              >
                <span className="truncate font-medium pr-2">{cat.category}</span>
                <span
                  className={`shrink-0 font-semibold ${
                    cat.mastered === cat.total
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {cat.mastered}/{cat.total}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Mode Switcher & Shared Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === 'quiz') {
                      setCurrentQuestion(null);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {mode === 'explore' && (
            <button
              type="button"
              onClick={() => {
                setBlindRecall((prev) => !prev);
                setRevealedCards({});
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                blindRecall
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {blindRecall ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {blindRecall ? 'Blind Recall ON (Synonyms Hidden)' : 'Enable Blind Recall'}
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search keyword, synonym, Bangla, or #number..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                if (mode === 'quiz') setCurrentQuestion(null);
              }}
              aria-label="Filter by Reading Synonym category"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="All">All 20 Categories ({READING_SYNONYMS.length})</option>
              {READING_SYNONYM_CATEGORIES.map((cat, idx) => (
                <option key={cat} value={cat}>
                  {idx + 1}. {cat} (10)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:col-span-3 md:justify-end">
            {[
              { id: 'all', label: 'All' },
              { id: 'unmastered', label: 'To Learn' },
              { id: 'mastered', label: 'Mastered' },
              { id: 'bookmarked', label: 'Saved' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.id);
                  if (mode === 'quiz') setCurrentQuestion(null);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === pill.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-500'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* MODE 1: STUDY & EXPLORER */}
      {mode === 'explore' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{filteredEntries.length}</strong>{' '}
              of {READING_SYNONYMS.length} synonym sets
            </span>
            {(selectedCategory !== 'All' || statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No synonym entries match your current filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Show All 200 Synonyms
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredEntries.map((entry) => {
                const isMastered = masteredSet.has(entry.id);
                const isBookmarked = bookmarkedSet.has(entry.id);
                const isHidden = blindRecall && !revealedCards[entry.id];

                return (
                  <article
                    key={entry.id}
                    className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                      isMastered
                        ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/10'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              #{entry.number}
                            </span>
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {entry.category}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center gap-2">
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                              {entry.word}
                            </h2>
                            <button
                              type="button"
                              onClick={() => handleSpeak(entry.word)}
                              title={`Pronounce ${entry.word}`}
                              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-400">
                            {entry.bangla}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleSynonymBookmark(entry.id)}
                            title={isBookmarked ? 'Remove bookmark' : 'Bookmark for review'}
                            className={`rounded-lg border p-2 transition ${
                              isBookmarked
                                ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                : 'border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Bookmark className="h-4 w-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleSynonymMastered(entry.id)}
                            title={isMastered ? 'Unmark mastered' : 'Mark as mastered'}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                              isMastered
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {isMastered ? 'Mastered' : 'Master'}
                          </button>
                        </div>
                      </div>

                      {/* Synonyms area */}
                      <div className="mt-4">
                        {isHidden ? (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedCards((prev) => ({ ...prev, [entry.id]: true }))
                            }
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 py-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100/70 dark:border-indigo-700/60 dark:bg-indigo-950/30 dark:text-indigo-300"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Recall from memory, then tap to reveal {entry.synonyms.length} passage synonyms
                          </button>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {entry.synonyms.map((syn) => (
                              <button
                                key={syn}
                                type="button"
                                onClick={() => handleSpeak(syn)}
                                title={`Click to hear "${syn}"`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-600 dark:hover:text-indigo-300"
                              >
                                {syn}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* IELTS Question <-> Passage Cue */}
                    <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        Reading Cue:{' '}
                      </span>
                      {entry.readingCue}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* MODE 2: FLASHCARD FLIP DRILL */}
      {mode === 'flashcards' && currentFlashcard && (
        <section className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>
              Card {flashIndex + 1} of {flashOrder.length}
              {filteredEntries.length === 0 && ' (showing full deck)'}
            </span>
            <button
              type="button"
              onClick={handleShuffleFlashcards}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle Deck
            </button>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsFlipped((prev) => !prev)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
            className="min-h-[300px] cursor-pointer rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  #{currentFlashcard.number}
                </span>
                <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {currentFlashcard.category}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSpeak(currentFlashcard.word);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Listen
              </button>
            </div>

            <div className="mt-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                IELTS Question Keyword
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                {currentFlashcard.word}
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {currentFlashcard.bangla}
              </p>
            </div>

            {!isFlipped ? (
              <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-5 text-center text-sm font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                Think of {currentFlashcard.synonyms.length} IELTS Reading passage paraphrases, then
                click card (or press Space) to flip
              </div>
            ) : (
              <div className="mt-8 space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                <div className="flex flex-wrap justify-center gap-2">
                  {currentFlashcard.synonyms.map((syn) => (
                    <span
                      key={syn}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-sm font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200"
                    >
                      {syn}
                    </span>
                  ))}
                </div>
                <p className="rounded-xl bg-slate-50 px-4 py-2.5 text-center text-xs text-slate-600 dark:bg-slate-950/60 dark:text-slate-400">
                  <strong className="text-indigo-600 dark:text-indigo-400">Reading Cue: </strong>
                  {currentFlashcard.readingCue}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleFlashcardStep(-1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!bookmarkedSet.has(currentFlashcard.id)) {
                    toggleSynonymBookmark(currentFlashcard.id);
                  }
                  handleFlashcardStep(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <Bookmark className="h-3.5 w-3.5" />
                Bookmark & Next
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!masteredSet.has(currentFlashcard.id)) {
                    toggleSynonymMastered(currentFlashcard.id);
                  }
                  handleFlashcardStep(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Got It (Mastered)
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleFlashcardStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* MODE 3: PARAPHRASE QUIZ (MCQ) */}
      {mode === 'quiz' && currentQuestion && (
        <section className="mx-auto max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'mixed', label: 'Mixed (Q ↔ P)' },
                { id: 'forward', label: 'Question → Passage' },
                { id: 'reverse', label: 'Passage → Question' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleQuizDirectionChange(d.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    quizDirection === d.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-400">
                Session: {sessionScore.correct}/{sessionScore.total}
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Streak: {sessionStreak}
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                #{currentQuestion.number} · {currentQuestion.category}
              </span>
              <button
                type="button"
                onClick={() => setShowQuizHint((prev) => !prev)}
                className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
              >
                {showQuizHint ? currentQuestion.hintBangla : 'Show Bangla Hint'}
              </button>
            </div>

            <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-400">
              {currentQuestion.prompt}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {currentQuestion.promptTerm}
              </h2>
              <button
                type="button"
                onClick={() => handleSpeak(currentQuestion.promptTerm)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                title="Listen"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === option;
                const isCorrect = option === currentQuestion.correctAnswer;
                let style =
                  'border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200';
                if (selectedOption !== null) {
                  if (isCorrect) {
                    style =
                      'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200';
                  } else if (isSelected) {
                    style =
                      'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/40 dark:text-rose-200';
                  } else {
                    style =
                      'border-slate-200 bg-slate-50/50 text-slate-400 opacity-70 dark:border-slate-800 dark:bg-slate-950/30';
                  }
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleSelectQuizOption(option)}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition ${style}`}
                  >
                    <span>
                      <span className="mr-2 text-xs opacity-60">{idx + 1}.</span>
                      {option}
                    </span>
                    {selectedOption !== null && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    {selectedOption !== null && isSelected && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  <strong>Bangla:</strong> {currentQuestion.hintBangla}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <strong>All Passage Synonyms:</strong>{' '}
                  {currentQuestion.allValidSynonyms.join(', ')}
                </p>
                <p className="text-xs text-indigo-700 dark:text-indigo-300">
                  <strong>Reading Cue:</strong> {currentQuestion.readingCue}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSynonymBookmark(currentQuestion.entryId)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {bookmarkedSet.has(currentQuestion.entryId) ? 'Bookmarked' : 'Bookmark'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSynonymMastered(currentQuestion.entryId)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      {masteredSet.has(currentQuestion.entryId) ? 'Mastered ✓' : 'Mark Mastered'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => generateNextQuizQuestion(currentQuestion.entryId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Next Question
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* MODE 4: RECALL & TYPE CHALLENGE */}
      {mode === 'type' && currentTypeEntry && (
        <section className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                #{currentTypeEntry.number} · {currentTypeEntry.category} ({typeIndex + 1}/
                {activeDeck.length})
              </span>
              <button
                type="button"
                onClick={() => setShowTypeHint((prev) => !prev)}
                className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
              >
                {showTypeHint ? 'Hide Bangla Meaning' : 'Show Bangla Meaning'}
              </button>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Type 1 IELTS Reading Passage Synonym For:
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {currentTypeEntry.word}
                </h2>
                <button
                  type="button"
                  onClick={() => handleSpeak(currentTypeEntry.word)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                  title="Listen"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              {showTypeHint && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {currentTypeEntry.bangla}
                </p>
              )}
            </div>

            <form onSubmit={handleTypeSubmit} className="mt-5 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={typedInput}
                  onChange={(e) => {
                    setTypedInput(e.target.value);
                    if (typeFeedback) setTypeFeedback(null);
                  }}
                  placeholder={`Type any of the ${currentTypeEntry.synonyms.length} passage synonyms...`}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {typeFeedback?.isCorrect ? 'Next Word' : 'Check Answer'}
                </button>
              </div>
            </form>

            {typeFeedback && (
              <div
                className={`mt-4 rounded-2xl border p-4 text-xs ${
                  typeFeedback.isCorrect
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                <p className="font-semibold">{typeFeedback.feedback}</p>
                <p className="mt-2 opacity-90">
                  <strong>Valid Synonyms:</strong> {currentTypeEntry.synonyms.join(', ')}
                </p>
                <p className="mt-1 opacity-90">
                  <strong>Reading Cue:</strong> {currentTypeEntry.readingCue}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setTypeIndex((prev) => (prev - 1 + activeDeck.length) % activeDeck.length);
                  setTypedInput('');
                  setTypeFeedback(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => {
                  setTypedInput('');
                  setTypeFeedback(null);
                  setTypeIndex((prev) => (prev + 1) % activeDeck.length);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Skip Word
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
