'use client';

import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Volume2,
  Target,
  Bell,
  Shield,
  LogOut,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import { ACCENTS } from '@/lib/speechEngine';

export default function SettingsPage() {
  const {
    state,
    user,
    isFirebaseConfigured,
    syncBackend,
    updateSettings,
    logout,
    resetPracticeProgress,
  } = useLearning();

  const settings = state?.settings || {};
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSavePatch = (patch) => {
    updateSettings(patch);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 1800);
  };

  const handleNotificationToggle = async (enabled) => {
    if (enabled && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    }
    handleSavePatch({ notificationsEnabled: enabled });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Personalize appearance, pronunciation defaults, daily learning goals, and account sync.
          </p>
        </div>

        {savedBanner && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Saved
          </span>
        )}
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base">Appearance</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSavePatch({ theme: 'light' })}
            className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border text-sm font-medium transition-colors ${
              settings.theme !== 'dark'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <Sun className="h-4 w-4" />
            Light Mode
          </button>
          <button
            type="button"
            onClick={() => handleSavePatch({ theme: 'dark' })}
            className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border text-sm font-medium transition-colors ${
              settings.theme === 'dark'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <Moon className="h-4 w-4" />
            Dark Mode
          </button>
        </div>
      </div>

      {/* Audio & Pronunciation */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-indigo-500" />
          Audio Pronunciation Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Default Accent
            </label>
            <select
              value={settings.accent || 'en-GB'}
              onChange={(e) => handleSavePatch({ accent: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              {ACCENTS.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Normal Speech Speed ({settings.audioSpeed || 1.0}x)
            </label>
            <select
              value={String(settings.audioSpeed || 1.0)}
              onChange={(e) =>
                handleSavePatch({ audioSpeed: parseFloat(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              <option value="0.8">0.8x (Slightly Slower)</option>
              <option value="0.9">0.9x (Clear)</option>
              <option value="1">1.0x (Standard)</option>
              <option value="1.15">1.15x (Fast)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Daily Learning Targets */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Target className="h-4 w-4 text-emerald-500" />
          Daily Learning Targets
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Vocabulary Words / Day
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.dailyVocabTarget || 10}
              onChange={(e) =>
                handleSavePatch({ dailyVocabTarget: Number(e.target.value) || 10 })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Grammar Sentences / Day
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={settings.dailyGrammarTarget || 5}
              onChange={(e) =>
                handleSavePatch({ dailyGrammarTarget: Number(e.target.value) || 5 })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Study Minutes / Day
            </label>
            <input
              type="number"
              min={5}
              max={240}
              value={settings.dailyMinutesTarget || 25}
              onChange={(e) =>
                handleSavePatch({ dailyMinutesTarget: Number(e.target.value) || 25 })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Bell className="h-4 w-4 text-amber-500" />
          Study Reminders
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={Boolean(settings.notificationsEnabled)}
              onChange={(e) => handleNotificationToggle(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Enable browser daily reminder preference</span>
          </label>

          <input
            type="time"
            value={settings.reminderTime || '20:00'}
            onChange={(e) => handleSavePatch({ reminderTime: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Account & Free Firebase Spark / Vercel Setup */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Shield className="h-4 w-4 text-indigo-500" />
          Account &amp; Firebase Spark Sync
        </h2>

        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
          <p>
            <strong>Storage Backend:</strong>{' '}
            {syncBackend === 'firestore'
              ? 'Google Cloud Firestore (Spark Free Tier)'
              : isFirebaseConfigured
              ? 'Browser Local Storage (Cloud Firestore & Server APIs reserved for owner account)'
              : 'Browser Local Storage (Firebase keys not configured yet)'}
          </p>
          {user && (
            <p>
              <strong>Signed in as:</strong> {user.email}
            </p>
          )}
          {!isFirebaseConfigured && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs space-y-1.5 leading-relaxed">
              <p className="font-semibold text-slate-900 dark:text-white">
                How to activate Free Google Sign-In &amp; Cloud Firestore:
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Create a free Firebase Spark project (no billing account needed).</li>
                <li>Enable Authentication &rarr; Google provider, and Cloud Firestore.</li>
                <li>Copy <code className="px-1 rounded bg-slate-200 dark:bg-slate-700">.env.example</code> to <code className="px-1 rounded bg-slate-200 dark:bg-slate-700">.env.local</code> and add your Firebase keys + <code className="px-1 rounded bg-slate-200 dark:bg-slate-700">NEXT_PUBLIC_ALLOWED_EMAIL</code>.</li>
                <li>Deploy <code className="px-1 rounded bg-slate-200 dark:bg-slate-700">firestore.rules</code> after replacing <code className="px-1 rounded bg-slate-200 dark:bg-slate-700">YOUR_GOOGLE_EMAIL@gmail.com</code> with your email.</li>
              </ol>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {user && (
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          )}

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Practice Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetPracticeProgress();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Confirm Reset All Progress
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
