'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Copy,
  Languages,
  LogIn,
  Sparkles,
  SpellCheck,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import {
  checkGrammarLocal,
  checkSpellingLocal,
  lookupLocalTranslation,
} from '@/lib/languageToolsEngine';
import { speakBangla, speakText } from '@/lib/speechEngine';

const TABS = [
  { id: 'spell', label: 'Simple Spell Checker', icon: SpellCheck },
  { id: 'grammar', label: 'Grammar Checker', icon: CheckCheck },
  { id: 'translate', label: 'Translate', icon: Languages },
];

const SPELL_SAMPLE =
  'Many studnets recieve seperate advices about how goverment policies affect the enviroment and tecnology.';

const GRAMMAR_SAMPLE =
  'Although modern technology is helpful, but i think peoples should discuss about its impact because there is many problems.';

const TRANSLATE_EN_SAMPLE =
  'Governments should invest more heavily in renewable energy to curb urban pollution.';

const TRANSLATE_BN_SAMPLE =
  'জলবায়ু পরিবর্তন মোকাবিলায় নবায়নযোগ্য শক্তির ব্যবহার বাড়ানো অত্যন্ত জরুরি।';

export default function WritingTools() {
  const { state, user, getIdToken, loginWithGoogle } = useLearning();
  const accent = state?.settings?.accent || 'en-GB';
  const speechRate = state?.settings?.speechRate || 1.0;

  const [activeTab, setActiveTab] = useState('spell');

  // --- TAB 1: SPELL CHECKER STATE ---
  const [spellText, setSpellText] = useState('');
  const [spellAiResult, setSpellAiResult] = useState(null);
  const [spellLoading, setSpellLoading] = useState(false);
  const [spellError, setSpellError] = useState('');
  const [spellCopied, setSpellCopied] = useState(false);

  // --- TAB 2: GRAMMAR CHECKER STATE ---
  const [grammarText, setGrammarText] = useState('');
  const [grammarResult, setGrammarResult] = useState(null);
  const [grammarLoading, setGrammarLoading] = useState(false);
  const [grammarNotice, setGrammarNotice] = useState('');
  const [grammarCopied, setGrammarCopied] = useState(false);

  // --- TAB 3: TRANSLATE STATE (Primary: English -> Bengali) ---
  const [direction, setDirection] = useState('en-to-bn');
  const [translateInput, setTranslateInput] = useState('');
  const [translationResult, setTranslationResult] = useState(null);
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateNotice, setTranslateNotice] = useState('');
  const [translateCopied, setTranslateCopied] = useState(false);
  const [recentTranslations, setRecentTranslations] = useState([]);

  // Live local spell checking
  const localSpell = useMemo(() => checkSpellingLocal(spellText), [spellText]);
  const activeSpell = spellAiResult || localSpell;

  // Live highlighted tokens for Spell Checker preview
  const spellSegments = useMemo(() => {
    if (!spellText.trim()) return [];
    const issueMap = new Map();
    for (const issue of localSpell.issues) {
      issueMap.set(issue.start, issue);
    }
    const segments = [];
    let idx = 0;
    const sorted = [...localSpell.issues].sort((a, b) => a.start - b.start);
    for (const issue of sorted) {
      if (issue.start > idx) {
        segments.push({ type: 'ok', text: spellText.slice(idx, issue.start) });
      }
      segments.push({ type: 'issue', text: spellText.slice(issue.start, issue.end), issue });
      idx = issue.end;
    }
    if (idx < spellText.length) {
      segments.push({ type: 'ok', text: spellText.slice(idx) });
    }
    return segments;
  }, [spellText, localSpell.issues]);

  const handleCopy = async (value, setFlag) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setFlag(true);
      setTimeout(() => setFlag(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  // --- SPELL ACTIONS ---
  const applySpellSuggestion = (issue, replacement) => {
    setSpellAiResult(null);
    if (typeof issue.start === 'number' && typeof issue.end === 'number') {
      const updated =
        spellText.slice(0, issue.start) + replacement + spellText.slice(issue.end);
      setSpellText(updated);
    } else if (issue.word) {
      const escaped = issue.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      setSpellText((prev) => prev.replace(new RegExp(`\\b${escaped}\\b`), replacement));
    }
  };

  const handleSpellAiCheck = async () => {
    if (!spellText.trim()) return;
    setSpellError('');
    setSpellLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/language-tools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ mode: 'spell', text: spellText, useAi: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSpellError(
          res.status === 401
            ? 'Showing instant local spell check. Sign in with Google for context-aware AI checks.'
            : data?.error || 'Could not run AI spell check.'
        );
      } else {
        setSpellAiResult(data);
      }
    } catch {
      setSpellError('Network error — showing instant local spell check results.');
    } finally {
      setSpellLoading(false);
    }
  };

  // --- GRAMMAR ACTIONS ---
  const handleCheckGrammar = async () => {
    if (!grammarText.trim()) return;
    const local = checkGrammarLocal(grammarText);
    setGrammarResult({ ...local, engine: 'local' });
    setGrammarNotice('');

    setGrammarLoading(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setGrammarNotice(
          'Local grammar rules applied. Sign in with Google for AI Deep Grammar & IELTS Band feedback.'
        );
        return;
      }
      const res = await fetch('/api/language-tools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mode: 'grammar', text: grammarText, useAi: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setGrammarResult(data);
      } else {
        setGrammarNotice(data?.error || 'Showing local grammar check results.');
      }
    } catch {
      setGrammarNotice('Network unavailable — showing local grammar check results.');
    } finally {
      setGrammarLoading(false);
    }
  };

  const handleApplySingleGrammarFix = (issue) => {
    if (!issue) return;
    if (typeof issue.start === 'number' && typeof issue.end === 'number') {
      const next =
        grammarText.slice(0, issue.start) + issue.suggestion + grammarText.slice(issue.end);
      setGrammarText(next.replace(/\s{2,}/g, ' ').trim());
      setGrammarResult(checkGrammarLocal(next.replace(/\s{2,}/g, ' ').trim()));
    } else if (issue.original) {
      const next = grammarText.replace(issue.original, issue.suggestion);
      setGrammarText(next);
      setGrammarResult((prev) =>
        prev
          ? {
              ...prev,
              issues: prev.issues.filter((i) => i.id !== issue.id),
            }
          : null
      );
    }
  };

  // --- TRANSLATE ACTIONS ---
  const handleSwapDirection = () => {
    const nextDir = direction === 'en-to-bn' ? 'bn-to-en' : 'en-to-bn';
    setDirection(nextDir);
    setTranslateNotice('');
    if (translationResult?.translatedText) {
      setTranslateInput(translationResult.translatedText);
      setTranslationResult(null);
    }
  };

  const handleTranslate = async () => {
    const clean = translateInput.trim();
    if (!clean) return;
    setTranslateNotice('');
    setTranslateLoading(true);

    const localHit = lookupLocalTranslation(clean, direction);

    try {
      const token = await getIdToken();
      if (!token) {
        if (localHit) {
          setTranslationResult(localHit);
        } else {
          setTranslateNotice(
            'Sign in with Google to translate full sentences & paragraphs with AI.'
          );
          setTranslationResult(null);
        }
        return;
      }

      const res = await fetch('/api/language-tools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: 'translate',
          text: clean,
          direction,
        }),
      });

      const data = await res.json();
      if (res.ok && data?.translatedText) {
        setTranslationResult(data);
        setRecentTranslations((prev) => {
          const item = {
            id: `${Date.now()}`,
            direction,
            sourceText: clean,
            translatedText: data.translatedText,
            formalAlternative: data.formalAlternative || '',
            note: data.note || '',
          };
          return [item, ...prev.filter((p) => p.sourceText !== clean)].slice(0, 6);
        });
      } else if (localHit) {
        setTranslationResult(localHit);
      } else {
        setTranslateNotice(data?.error || 'Could not translate text right now.');
      }
    } catch {
      if (localHit) {
        setTranslationResult(localHit);
      } else {
        setTranslateNotice('Network error while translating. Please try again.');
      }
    } finally {
      setTranslateLoading(false);
    }
  };

  const handleSpeakBengali = async (bnText) => {
    if (!bnText) return;
    const playedLocal = speakBangla(bnText, { rate: 0.95 });
    if (playedLocal) return;

    try {
      const token = await getIdToken();
      const res = await fetch('/api/tts/bangla', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text: bnText.slice(0, 340) }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      audio.play().catch(() => {});
    } catch {
      // ignore fallback audio errors
    }
  };

  const sourceLangLabel = direction === 'en-to-bn' ? 'English' : 'বাংলা (Bengali)';
  const targetLangLabel = direction === 'en-to-bn' ? 'বাংলা (Bengali)' : 'English';

  return (
    <div className="space-y-6">
      {/* Header & 3 Tabs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Wand2 className="h-3.5 w-3.5" />
              IELTS Writing & Bilingual Toolkit
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Spell, Grammar & Translate
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Check English spelling & grammar mistakes with instant fixes, or translate between
              English and Bengali.
            </p>
          </div>

          {!user && (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in for AI Deep Check & Translate
            </button>
          )}
        </div>

        {/* 3 Main Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: SIMPLE SPELL CHECKER */}
      {activeTab === 'spell' && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Enter English Text
                </h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {localSpell.wordCount} words
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSpellText(SPELL_SAMPLE);
                    setSpellAiResult(null);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpellText('');
                    setSpellAiResult(null);
                    setSpellError('');
                  }}
                  disabled={!spellText}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              rows={7}
              value={spellText}
              onChange={(e) => {
                setSpellText(e.target.value);
                if (spellAiResult) setSpellAiResult(null);
                if (spellError) setSpellError('');
              }}
              placeholder="Type or paste your English sentence or IELTS paragraph to check spelling..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />

            {/* Highlighted Preview */}
            {spellText.trim() && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Live Spelling Preview
                </p>
                <div className="whitespace-pre-wrap">
                  {spellSegments.map((seg, i) =>
                    seg.type === 'issue' ? (
                      <span
                        key={`${seg.issue.id}-${i}`}
                        title={seg.issue.note}
                        className="rounded bg-rose-100 px-1 py-0.5 font-semibold text-rose-800 underline decoration-rose-500 decoration-wavy dark:bg-rose-950/60 dark:text-rose-300"
                      >
                        {seg.text}
                      </span>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!spellText.trim()}
                  onClick={() => speakText(spellText, { accent, rate: speechRate })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Pronounce
                </button>
                <button
                  type="button"
                  disabled={!spellText.trim()}
                  onClick={() => handleCopy(activeSpell.fixedText || spellText, setSpellCopied)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {spellCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {spellCopied ? 'Copied' : 'Copy Corrected'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {activeSpell.issues.length > 0 && activeSpell.fixedText && (
                  <button
                    type="button"
                    onClick={() => {
                      setSpellText(activeSpell.fixedText);
                      setSpellAiResult(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Fix All ({activeSpell.issues.length})
                  </button>
                )}
                <button
                  type="button"
                  disabled={!spellText.trim() || spellLoading}
                  onClick={handleSpellAiCheck}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {spellLoading ? 'Checking...' : 'AI Deep Check'}
                </button>
              </div>
            </div>

            {spellError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {spellError}
              </p>
            )}
          </div>

          {/* Right Panel: Spelling Suggestions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Spelling Suggestions
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  activeSpell.issues.length === 0
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {activeSpell.issues.length} issue{activeSpell.issues.length === 1 ? '' : 's'}
              </span>
            </div>

            {!spellText.trim() ? (
              <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Start typing on the left to see instant spelling checks and one-click fixes.
              </p>
            ) : activeSpell.issues.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 text-center dark:border-emerald-900/60 dark:bg-emerald-950/20">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  No spelling mistakes found!
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Run AI Deep Check if you also want context checks for homophones (e.g. their / there).
                </p>
              </div>
            ) : (
              <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {activeSpell.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-rose-100 px-2 py-0.5 text-sm font-bold text-rose-800 line-through dark:bg-rose-950/60 dark:text-rose-300">
                        {issue.word}
                      </span>
                      <span className="text-[11px] text-slate-500">{issue.note}</span>
                    </div>

                    {issue.suggestions?.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {issue.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => applySpellSuggestion(issue, sug)}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            Use &ldquo;{sug}&rdquo;
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        No close suggestion found — verify word manually.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: GRAMMAR CHECKER */}
      {activeTab === 'grammar' && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Check Grammar & Sentence Structure
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGrammarText(GRAMMAR_SAMPLE);
                    setGrammarResult(null);
                    setGrammarNotice('');
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGrammarText('');
                    setGrammarResult(null);
                    setGrammarNotice('');
                  }}
                  disabled={!grammarText}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
            </div>

            <textarea
              rows={7}
              value={grammarText}
              onChange={(e) => {
                setGrammarText(e.target.value);
                if (grammarNotice) setGrammarNotice('');
              }}
              placeholder="Write or paste English sentences to detect grammar, article, tense, preposition, and agreement errors..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={!grammarText.trim()}
                onClick={() => speakText(grammarResult?.correctedText || grammarText, { accent, rate: speechRate })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Listen
              </button>

              <button
                type="button"
                disabled={!grammarText.trim() || grammarLoading}
                onClick={handleCheckGrammar}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4" />
                {grammarLoading ? 'Analyzing Grammar...' : 'Check Grammar'}
              </button>
            </div>

            {grammarNotice && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {grammarNotice}
              </p>
            )}

            {grammarResult?.correctedText && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Corrected Version ({grammarResult.engine === 'gemini' ? 'AI Verified' : 'Local Rules'})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(grammarResult.correctedText, setGrammarCopied)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
                    >
                      {grammarCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {grammarCopied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGrammarText(grammarResult.correctedText);
                        setGrammarResult(checkGrammarLocal(grammarResult.correctedText));
                      }}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Apply Corrected Text
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                  {grammarResult.correctedText}
                </p>
                {grammarResult.bandTip && (
                  <p className="mt-2 border-t border-emerald-200/60 pt-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:text-emerald-300">
                    <strong>IELTS Tip:</strong> {grammarResult.bandTip}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Grammar Issues List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Grammar Breakdown
              </h3>
              {grammarResult && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    grammarResult.issues?.length === 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {grammarResult.issues?.length || 0} issue
                  {grammarResult.issues?.length === 1 ? '' : 's'}
                </span>
              )}
            </div>

            {!grammarResult ? (
              <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Click <strong>Check Grammar</strong> to inspect subject-verb agreement, articles,
                tenses, conjunctions, and IELTS phrasing.
              </p>
            ) : grammarResult.issues?.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 text-center dark:border-emerald-900/60 dark:bg-emerald-950/20">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  {grammarResult.summary || 'Your grammar looks solid!'}
                </p>
              </div>
            ) : (
              <div className="mt-4 max-h-[460px] space-y-3 overflow-y-auto pr-1">
                {grammarResult.issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {issue.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplySingleGrammarFix(issue)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        Apply Fix
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded bg-rose-100 px-1.5 py-0.5 font-semibold text-rose-800 line-through dark:bg-rose-950/60 dark:text-rose-300">
                        {issue.original}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {issue.suggestion === '' ? '(remove)' : issue.suggestion}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      {issue.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: TRANSLATE (PRIMARY ENGLISH -> BENGALI, WITH SWAP TO BENGALI -> ENGLISH) */}
      {activeTab === 'translate' && (
        <section className="space-y-4">
          {/* Direction Bar with Swap */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-sm font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {sourceLangLabel}
              </span>

              <button
                type="button"
                onClick={handleSwapDirection}
                title="Swap translation direction"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Swap
              </button>

              <span className="rounded-xl bg-emerald-50 px-3.5 py-1.5 text-sm font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {targetLangLabel}
              </span>
            </div>

            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {direction === 'en-to-bn'
                ? 'Primary: English to Bengali'
                : 'Swapped: Bengali to English'}
            </span>
          </div>

          {/* Dual Pane Translator */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Source Pane */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    From: {sourceLangLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTranslateInput(
                          direction === 'en-to-bn' ? TRANSLATE_EN_SAMPLE : TRANSLATE_BN_SAMPLE
                        );
                        setTranslationResult(null);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      Load Sample
                    </button>
                    <button
                      type="button"
                      disabled={!translateInput}
                      onClick={() => {
                        setTranslateInput('');
                        setTranslationResult(null);
                        setTranslateNotice('');
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={translateInput}
                  onChange={(e) => setTranslateInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleTranslate();
                    }
                  }}
                  placeholder={
                    direction === 'en-to-bn'
                      ? 'Type or paste English word, sentence, or IELTS paragraph...'
                      : 'বাংলা শব্দ বা বাক্য লিখুন (Type or paste Bengali text)...'
                  }
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!translateInput.trim()}
                    onClick={() =>
                      direction === 'en-to-bn'
                        ? speakText(translateInput, { accent, rate: speechRate })
                        : handleSpeakBengali(translateInput)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                  <span className="text-xs text-slate-400">
                    {translateInput.length}/3000
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!translateInput.trim() || translateLoading}
                  onClick={handleTranslate}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Languages className="h-4 w-4" />
                  {translateLoading ? 'Translating...' : 'Translate'}
                </button>
              </div>
            </div>

            {/* Target Output Pane */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    To: {targetLangLabel}
                  </span>
                  {translationResult?.translatedText && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(translationResult.translatedText, setTranslateCopied)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {translateCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {translateCopied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>

                <div className="mt-3 min-h-[156px] rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                  {translateLoading ? (
                    <p className="text-sm text-slate-400">Translating...</p>
                  ) : translationResult?.translatedText ? (
                    <div className="space-y-3">
                      <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-white">
                        {translationResult.translatedText}
                      </p>

                      {translationResult.formalAlternative && (
                        <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
                          <strong>
                            {direction === 'bn-to-en'
                              ? 'IELTS Academic / Formal:'
                              : 'Formal Bengali:'}{' '}
                          </strong>
                          {translationResult.formalAlternative}
                        </div>
                      )}

                      {translationResult.note && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {translationResult.note}
                        </p>
                      )}
                    </div>
                  ) : translateNotice ? (
                    <div className="flex flex-col items-start gap-2 text-xs text-amber-700 dark:text-amber-400">
                      <p className="flex items-center gap-1.5 font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {translateNotice}
                      </p>
                      {!user && (
                        <button
                          type="button"
                          onClick={loginWithGoogle}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Sign in with Google
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      Translation will appear here. Press <strong>Translate</strong> or{' '}
                      <kbd className="rounded border border-slate-300 px-1 text-[11px] dark:border-slate-700">
                        Ctrl+Enter
                      </kbd>
                      .
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  disabled={!translationResult?.translatedText}
                  onClick={() =>
                    direction === 'en-to-bn'
                      ? handleSpeakBengali(translationResult?.translatedText)
                      : speakText(translationResult?.translatedText, { accent, rate: speechRate })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen Translation
                </button>

                {translationResult?.source && (
                  <span className="text-[11px] font-medium text-slate-400">
                    Source: {translationResult.source === 'gemini' ? 'Gemini AI' : 'IELTS Catalog'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Recent Translations */}
          {recentTranslations.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Recent Translations (This Session)
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {recentTranslations.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setDirection(item.direction);
                      setTranslateInput(item.sourceText);
                      setTranslationResult({
                        translatedText: item.translatedText,
                        formalAlternative: item.formalAlternative,
                        note: item.note,
                      });
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <p className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.direction === 'en-to-bn' ? 'EN → BN' : 'BN → EN'}
                    </p>
                    <p className="mt-1 truncate font-medium text-slate-800 dark:text-slate-200">
                      {item.sourceText}
                    </p>
                    <p className="mt-0.5 truncate text-slate-500 dark:text-slate-400">
                      {item.translatedText}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
