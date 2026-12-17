'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Languages,
  BarChart3,
  Settings,
  Sun,
  Moon,
  LogOut,
  LogIn,
  Database,
  Menu,
  X,
  Flame,
  Upload,
  Keyboard,
  Sparkles,
  SpellCheck,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import BrandLogo from '@/components/BrandLogo';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/vocabulary', label: 'Vocabulary', icon: BookOpen },
  { href: '/reading-synonyms', label: 'Reading Synonyms', icon: Sparkles },
  { href: '/grammar', label: 'Grammar Practice', icon: Languages },
  { href: '/typing', label: 'Typing Practice', icon: Keyboard },
  { href: '/writing-tools', label: 'Checker & Translate', icon: SpellCheck },
  { href: '/progress', label: 'Progress & Statistics', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    isFirebaseConfigured,
    allowedUserEmail,
    authLoading,
    dataLoading,
    user,
    authError,
    syncBackend,
    state,
    stats,
    loginWithGoogle,
    logout,
    updateSettings,
  } = useLearning();

  const isDark = state?.settings?.theme === 'dark';

  const toggleTheme = () => {
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  // Enforce Google Sign-In Gate when Firebase Auth is configured
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3 text-slate-600 dark:text-slate-300">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium">Loading your personal IELTS workspace...</p>
        </div>
      </div>
    );
  }

  if (isFirebaseConfigured && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <BrandLogo size={44} showText={false} />
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
                IELTS Mastery Platform
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personal CEFR B2 Vocabulary & Grammar Studio
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            Sign in with your Google account to access your IELTS Mastery learning
            workspace. Cloud Firestore sync and protected server API routes remain
            reserved for the owner account
            {allowedUserEmail ? (
              <span className="font-medium text-slate-900 dark:text-white">
                {' '}
                ({allowedUserEmail})
              </span>
            ) : null}
            ; other accounts save progress locally in their browser.
          </p>

          {authError && (
            <div className="mb-5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-sm text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 transition-colors shadow-sm"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google
          </button>

          <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500">
            Zero-cost Firebase Spark + Cloud Firestore Architecture
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800">
          <Link href="/" className="flex items-center">
            <BrandLogo size={34} />
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
            <Link
              href="/vocabulary/manage"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                pathname === '/vocabulary/manage'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
              }`}
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span>PDF Import & Library</span>
            </Link>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Flame className="h-4 w-4 text-amber-500" />
              <span>{stats.streak} day streak</span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              {syncBackend === 'firestore'
                ? 'Firestore Synced'
                : 'Local Practice Mode'}
            </span>
            {user && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
        <Link href="/" className="flex items-center">
          <BrandLogo size={28} subtitle={null} />
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            {stats.streak}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-down Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-3 space-y-1 z-20">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/vocabulary/manage"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <Upload className="h-4 w-4" />
            <span>PDF Import & Library</span>
          </Link>
          {user && (
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 md:pl-64 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {!isFirebaseConfigured && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
              <span>
                Running in <strong>Local Practice Mode</strong> (browser persistence active). Add
                Firebase keys in <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">.env.local</code> to enable Google Sign-In &amp; Cloud Firestore sync.
              </span>
              <Link
                href="/settings"
                className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Setup Guide &rarr;
              </Link>
            </div>
          )}

          {dataLoading ? (
            <div className="py-20 flex justify-center">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
