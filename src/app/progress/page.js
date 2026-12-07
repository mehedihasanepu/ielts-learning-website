'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bookmark,
  History,
  CalendarClock,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import { selectWordsForTab } from '@/lib/spellingEngine';

export default function ProgressPage() {
  const {
    state,
    stats,
    toggleVocabBookmark,
    toggleGrammarBookmark,
  } = useLearning();

  const [bookmarkTab, setBookmarkTab] = useState('vocab'); // 'vocab' | 'grammar'

  const weakWords = useMemo(
    () =>
      selectWordsForTab(
        state?.vocabulary || [],
        state?.vocabProgress || {},
        'weak'
      ),
    [state?.vocabulary, state?.vocabProgress]
  );

  const revisionQueue = useMemo(
    () =>
      selectWordsForTab(
        state?.vocabulary || [],
        state?.vocabProgress || {},
        'revision'
      ),
    [state?.vocabulary, state?.vocabProgress]
  );

  const bookmarkedVocab = useMemo(() => {
    const ids = new Set(state?.vocabBookmarks || []);
    return (state?.vocabulary || []).filter((w) => ids.has(w.id));
  }, [state?.vocabulary, state?.vocabBookmarks]);

  const bookmarkedGrammar = useMemo(() => {
    const ids = new Set(state?.grammarBookmarks || []);
    return (state?.grammarSentences || []).filter((g) => ids.has(g.id));
  }, [state?.grammarSentences, state?.grammarBookmarks]);

  const history = state?.practiceHistory || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Progress &amp; Statistics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review weak words, spaced repetition schedules, bookmarks, and full practice history.
        </p>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs text-slate-500">Mastered Words</span>
          <p className="text-2xl font-bold mt-1">{stats.totalVocabMastered}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs text-slate-500">Spelling Mistakes</span>
          <p className="text-2xl font-bold mt-1">{stats.totalSpellingMistakes}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs text-slate-500">Grammar Completed</span>
          <p className="text-2xl font-bold mt-1">{stats.grammarCompleted}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs text-slate-500">Weak Words</span>
          <p className="text-2xl font-bold mt-1 text-rose-600 dark:text-rose-400">
            {weakWords.length}
          </p>
        </div>
      </div>

      {/* Weak Words & Spaced Repetition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              Weak Words Collection
            </h2>
            {weakWords.length > 0 && (
              <Link
                href="/vocabulary?tab=weak"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Practice Weak Words <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {weakWords.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No weak words recorded yet. Words you repeatedly misspell or reveal are saved here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {weakWords.map((w) => {
                const prog = state?.vocabProgress?.[w.id];
                return (
                  <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold">{w.word}</span>
                      <span className="text-xs text-slate-500 ml-2">{w.banglaMeaning}</span>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                      {prog?.mistakesCount || 0} mistakes
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Spaced Repetition Schedule */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-amber-500" />
              Spaced Repetition Queue
            </h2>
            {revisionQueue.length > 0 && (
              <Link
                href="/vocabulary?tab=revision"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Open Revision Room <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {revisionQueue.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No words currently queued for revision. Clean first-attempt masteries stay out of the Revision Room.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {revisionQueue.map((w) => {
                const prog = state?.vocabProgress?.[w.id];
                const reviewDate = prog?.nextReviewAt
                  ? new Date(prog.nextReviewAt).toLocaleDateString()
                  : 'Due now';
                return (
                  <div key={w.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-semibold">{w.word}</span>
                      <span className="text-xs text-slate-500 ml-2">
                        Stage {prog?.repetitionStage || 0}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Next: {reviewDate}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bookmarks (Separate Vocabulary & Grammar collections) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-amber-500" />
            Bookmarked Collections
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1">
            <button
              type="button"
              onClick={() => setBookmarkTab('vocab')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                bookmarkTab === 'vocab'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Vocabulary ({bookmarkedVocab.length})
            </button>
            <button
              type="button"
              onClick={() => setBookmarkTab('grammar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                bookmarkTab === 'grammar'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Grammar Sentences ({bookmarkedGrammar.length})
            </button>
          </div>
        </div>

        {bookmarkTab === 'vocab' ? (
          bookmarkedVocab.length === 0 ? (
            <p className="text-sm text-slate-500 py-3">
              No bookmarked vocabulary words yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookmarkedVocab.map((w) => (
                <div key={w.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{w.word}</span>
                      <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                        {w.ipa}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {w.banglaMeaning}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleVocabBookmark(w.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                    title="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : bookmarkedGrammar.length === 0 ? (
          <p className="text-sm text-slate-500 py-3">
            No bookmarked grammar sentences yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {bookmarkedGrammar.map((g) => (
              <div key={g.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">{g.correctSentence}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {g.banglaSentence} ({g.category} · {g.level})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleGrammarBookmark(g.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                  title="Remove bookmark"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Practice History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-500" />
          Practice History
        </h2>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500 py-3">
            Complete a vocabulary word or grammar sentence to record your first history entry.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Word / Sentence</th>
                  <th className="p-3">Attempts</th>
                  <th className="p-3">Revealed</th>
                  <th className="p-3">Time</th>
                  <th className="p-3">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 whitespace-nowrap text-slate-500">
                      {new Date(item.date).toLocaleString()}
                    </td>
                    <td className="p-3 capitalize">{item.type}</td>
                    <td className="p-3 font-medium max-w-xs truncate">{item.label}</td>
                    <td className="p-3">{item.attempts}</td>
                    <td className="p-3">{item.revealed ? 'Yes' : 'No'}</td>
                    <td className="p-3">{item.timeTakenSec}s</td>
                    <td className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
