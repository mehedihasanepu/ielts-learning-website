'use client';

import React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Target,
  Languages,
  Flame,
  ArrowRight,
  RotateCw,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';

export default function DashboardPage() {
  const { state, stats } = useLearning();
  const settings = state?.settings || {};

  const vocabTarget = Math.max(1, Number(settings.dailyVocabTarget) || 10);
  const grammarTarget = Math.max(1, Number(settings.dailyGrammarTarget) || 5);
  const minutesTarget = Math.max(1, Number(settings.dailyMinutesTarget) || 25);

  const vocabPct = Math.min(100, Math.round((stats.todayStats.vocabCount / vocabTarget) * 100));
  const grammarPct = Math.min(
    100,
    Math.round((stats.todayStats.grammarCount / grammarTarget) * 100)
  );
  const minutesPct = Math.min(
    100,
    Math.round((stats.todayStats.studyMinutes / minutesTarget) * 100)
  );

  const maxWeeklyTotal = Math.max(
    1,
    ...stats.weeklyActivity.map((d) => d.vocabCount + d.grammarCount)
  );

  const statCards = [
    {
      label: 'Vocabulary Learned',
      value: stats.totalVocabLearned,
      sub: `of ${stats.totalVocabCount} total words`,
      icon: BookOpen,
      tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
    },
    {
      label: 'Vocabulary Mastered',
      value: stats.totalVocabMastered,
      sub: `${stats.revisionDueCount} in Revision Room`,
      icon: CheckCircle2,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Spelling Accuracy',
      value: `${stats.spellingAccuracy}%`,
      sub: `${stats.totalSpellingMistakes} total mistakes`,
      icon: Target,
      tone: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
    },
    {
      label: 'Grammar Completed',
      value: stats.grammarCompleted,
      sub: `${stats.grammarAccuracy}% translation accuracy`,
      icon: Languages,
      tone: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Learning Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Daily CEFR B2 IELTS Academic vocabulary spelling, pronunciation &amp; grammar practice.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-300 text-sm font-semibold self-start">
          <Flame className="h-4 w-4" />
          <span>{stats.streak} Day Streak</span>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold tracking-tight">{card.value}</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Daily Learning Goals + Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Goals */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Daily Learning Goals</h2>
            <Link
              href="/settings"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Edit targets
            </Link>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>Vocabulary Words</span>
                <span>
                  {stats.todayStats.vocabCount} / {vocabTarget}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${vocabPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>Grammar Sentences</span>
                <span>
                  {stats.todayStats.grammarCount} / {grammarTarget}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${grammarPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>Study Time</span>
                <span>
                  {stats.todayStats.studyMinutes} / {minutesTarget} min
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all"
                  style={{ width: `${minutesPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Activity */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-base">Weekly Activity</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Last 7 days (Vocab + Grammar)
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
            {stats.weeklyActivity.map((day) => {
              const total = day.vocabCount + day.grammarCount;
              const heightPct = Math.max(8, Math.round((total / maxWeeklyTotal) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-medium text-slate-500">
                    {total > 0 ? total : ''}
                  </span>
                  <div className="w-full max-w-[32px] bg-slate-100 dark:bg-slate-800 rounded-lg h-24 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-lg transition-all ${
                        total > 0
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                      style={{ height: total > 0 ? `${heightPct}%` : '6px' }}
                      title={`${day.date}: ${day.vocabCount} vocab, ${day.grammarCount} grammar`}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/vocabulary?tab=new"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors shadow-sm"
        >
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h3 className="font-semibold text-sm">Start New Vocabulary</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Listen &amp; spell unmastered B2 words
          </p>
        </Link>

        <Link
          href="/vocabulary?tab=revision"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors shadow-sm"
        >
          <div className="flex items-center justify-between mb-2">
            <RotateCw className="h-5 w-5 text-amber-500" />
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h3 className="font-semibold text-sm">
            Revision Room ({stats.revisionDueCount})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Spaced repetition for previously missed words
          </p>
        </Link>

        <Link
          href="/grammar"
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors shadow-sm"
        >
          <div className="flex items-center justify-between mb-2">
            <Languages className="h-5 w-5 text-emerald-600" />
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h3 className="font-semibold text-sm">Grammar Practice</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Bangla-to-English B2 sentence mastery
          </p>
        </Link>

        <Link
          href={stats.weakWordsCount > 0 ? '/vocabulary?tab=weak' : '/vocabulary/manage'}
          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 transition-colors shadow-sm"
        >
          <div className="flex items-center justify-between mb-2">
            {stats.weakWordsCount > 0 ? (
              <AlertTriangle className="h-5 w-5 text-rose-500" />
            ) : (
              <Upload className="h-5 w-5 text-sky-600" />
            )}
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h3 className="font-semibold text-sm">
            {stats.weakWordsCount > 0
              ? `Weak Words (${stats.weakWordsCount})`
              : 'Import B2 PDF'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {stats.weakWordsCount > 0
              ? 'Drill words you repeatedly misspelled'
              : 'Load your B2 vocabulary PDF locally'}
          </p>
        </Link>
      </div>
    </div>
  );
}
