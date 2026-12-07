'use client';

import React, { useState, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Sparkles,
  RotateCw,
  Layers,
  Award,
  AlertTriangle,
  Search,
  Upload,
  Bookmark,
  ClipboardCheck,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import VocabularyPractice from '@/components/VocabularyPractice';
import { selectWordsForTab } from '@/lib/spellingEngine';

const TABS = [
  { id: 'new', label: 'New', icon: Sparkles },
  { id: 'revision', label: 'Revision Room', icon: RotateCw },
  { id: 'essential', label: 'Essential', icon: Layers },
  { id: 'advanced', label: 'Advanced', icon: Award },
];

function VocabularyPageContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'new';
  const [activeTab, setActiveTab] = useState(
    ['new', 'revision', 'essential', 'advanced', 'bookmarked', 'review', 'weak'].includes(initialTab)
      ? initialTab
      : 'new'
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDifficulty, setSearchDifficulty] = useState('ALL');
  const [searchCategory, setSearchCategory] = useState('ALL');
  const [focusWordId, setFocusWordId] = useState(null);

  const { state, stats, toggleVocabBookmark } = useLearning();

  const tabCounts = useMemo(() => {
    const words = state?.vocabulary || [];
    const prog = state?.vocabProgress || {};
    const bookmarks = state?.vocabBookmarks || [];
    const reviews = state?.vocabReviews || [];
    return {
      new: selectWordsForTab(words, prog, 'new').length,
      revision: selectWordsForTab(words, prog, 'revision').length,
      essential: selectWordsForTab(words, prog, 'essential').length,
      advanced: selectWordsForTab(words, prog, 'advanced').length,
      bookmarked: selectWordsForTab(words, prog, 'bookmarked', bookmarks).length,
      review: selectWordsForTab(words, prog, 'review', reviews).length,
      weak: selectWordsForTab(words, prog, 'weak').length,
    };
  }, [state?.vocabulary, state?.vocabProgress, state?.vocabBookmarks, state?.vocabReviews]);

  const searchResults = useMemo(() => {
    if (!searchOpen) return [];
    const q = searchQuery.trim().toLowerCase();
    return (state?.vocabulary || []).filter((w) => {
      if (searchDifficulty !== 'ALL' && w.cefrLevel !== searchDifficulty) return false;
      if (searchCategory === 'pdf' && w.source !== 'pdf') return false;
      if (searchCategory === 'essential' && w.tier !== 'essential') return false;
      if (searchCategory === 'advanced' && w.tier !== 'advanced') return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        (w.banglaMeaning || '').toLowerCase().includes(q) ||
        (w.partOfSpeech || '').toLowerCase().includes(q)
      );
    });
  }, [searchOpen, searchQuery, searchDifficulty, searchCategory, state?.vocabulary]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vocabulary Mastery</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Listen, spell accurately without hints, and master CEFR B2 IELTS Academic words.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium border transition-colors ${
              searchOpen
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Search
          </button>

          <Link
            href="/vocabulary/manage"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            Import PDF / Manage
          </Link>
        </div>
      </div>

      {/* Vocabulary Search Drawer */}
      {searchOpen && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search English word or Bangla meaning..."
              className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
            >
              <option value="ALL">All Categories</option>
              <option value="essential">Essential</option>
              <option value="advanced">Advanced</option>
              <option value="pdf">Imported PDF</option>
            </select>
            <select
              value={searchDifficulty}
              onChange={(e) => setSearchDifficulty(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm outline-none"
            >
              <option value="ALL">All CEFR Levels</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
              <option value="C1">C1</option>
            </select>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {searchResults.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No matching vocabulary found.
              </p>
            ) : (
              searchResults.slice(0, 25).map((item) => {
                const bookmarked = (state?.vocabBookmarks || []).includes(item.id);
                const mastered = state?.vocabProgress?.[item.id]?.mastered;
                return (
                  <div
                    key={item.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{item.word}</span>
                        <span className="text-xs text-slate-500">{item.partOfSpeech}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                          {item.cefrLevel}
                        </span>
                        {mastered && (
                          <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            Mastered
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {item.banglaMeaning || item.englishMeaning || 'No meaning added yet'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const targetTab = item.tier === 'advanced' ? 'advanced' : 'essential';
                          setActiveTab(targetTab);
                          setFocusWordId(item.id);
                          setSearchOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-medium hover:bg-indigo-100"
                      >
                        Practice
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVocabBookmark(item.id)}
                        className={`p-2 rounded-lg border text-xs ${
                          bookmarked
                            ? 'bg-amber-50 border-amber-300 text-amber-600 dark:bg-amber-950/40 dark:border-amber-800'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* All 7 Vocabulary Tabs strictly on one single line */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-2.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {tabCounts[tab.id]}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setActiveTab('bookmarked')}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors ${
            activeTab === 'bookmarked'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5 shrink-0" />
          <span>Bookmarked</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'bookmarked'
                ? 'bg-white/20 text-white'
                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
            }`}
          >
            {tabCounts.bookmarked}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('review')}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors ${
            activeTab === 'review'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Review</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'review'
                ? 'bg-white/20 text-white'
                : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {tabCounts.review}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('weak')}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors ${
            activeTab === 'weak'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Weak Words</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              activeTab === 'weak'
                ? 'bg-white/20 text-white'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
            }`}
          >
            {tabCounts.weak}
          </span>
        </button>
      </div>

      {/* Shared Vocabulary Practice Engine */}
      <VocabularyPractice
        activeTab={activeTab}
        focusWordId={focusWordId}
        onClearFocusWord={() => setFocusWordId(null)}
      />
    </div>
  );
}

export default function VocabularyPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      }
    >
      <VocabularyPageContent />
    </Suspense>
  );
}
