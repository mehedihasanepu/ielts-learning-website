'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  FileUp,
  CheckCircle2,
  Trash2,
  Download,
  Plus,
  Search,
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Save,
  X,
  Volume2,
  Sparkles,
  Eye,
} from 'lucide-react';
import { useLearning } from '@/context/LearningContext';
import {
  extractVocabularyFromPdfFile,
  exportVocabularyAsJson,
  exportVocabularyAsCsv,
} from '@/lib/pdfVocabularyExtractor';
import { speakText } from '@/lib/speechEngine';

function ensureThreePairs(arr) {
  const safe = Array.isArray(arr) ? arr.slice(0, 3) : [];
  while (safe.length < 3) safe.push({ word: '', bangla: '' });
  return safe.map((item) => ({
    word: item?.word || '',
    bangla: item?.bangla || '',
  }));
}

function ensureThreeExamples(arr) {
  const safe = Array.isArray(arr) ? arr.slice(0, 3) : [];
  while (safe.length < 3) safe.push('');
  return safe.map((s) => s || '');
}

export default function PdfImportManager() {
  const {
    state,
    addImportedVocabulary,
    updateVocabularyItem,
    deleteVocabularyItem,
  } = useLearning();

  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [importSummary, setImportSummary] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [importSuccess, setImportSuccess] = useState('');

  // Library management filters & full 8-field editor modal
  const [filterText, setFilterText] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all'); // 'all' | 'pdf' | 'supplemental'
  const [visibleLimit, setVisibleLimit] = useState(100);
  const [activeWordModal, setActiveWordModal] = useState(null);
  const [modalDraft, setModalDraft] = useState(null);
  const [fetchingModalDict, setFetchingModalDict] = useState(false);

  // Manual single-word quick add
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualWord, setManualWord] = useState({
    word: '',
    banglaMeaning: '',
    partOfSpeech: 'noun',
    ipa: '',
    cefrLevel: 'B2',
    tier: 'essential',
    example: '',
  });

  const openWordModal = (w) => {
    setActiveWordModal(w);
    setModalDraft({
      word: w.word || '',
      banglaMeaning: w.banglaMeaning || '',
      englishMeaning: w.englishMeaning || '',
      partOfSpeech: w.partOfSpeech || 'noun',
      ipa: w.ipa || '',
      cefrLevel: w.cefrLevel || 'B2',
      tier: w.tier || 'essential',
      synonyms: ensureThreePairs(w.synonyms),
      relatedWords: ensureThreePairs(w.relatedWords),
      examples: ensureThreeExamples(w.examples),
      ieltsApplication: w.ieltsApplication || '',
    });
  };

  const handleSaveModal = (e) => {
    e?.preventDefault();
    if (!activeWordModal || !modalDraft) return;
    updateVocabularyItem(activeWordModal.id, {
      banglaMeaning: modalDraft.banglaMeaning.trim(),
      englishMeaning: modalDraft.englishMeaning.trim(),
      partOfSpeech: modalDraft.partOfSpeech.trim(),
      ipa: modalDraft.ipa.trim(),
      cefrLevel: modalDraft.cefrLevel,
      tier: modalDraft.tier,
      synonyms: modalDraft.synonyms.filter((s) => s.word.trim()),
      relatedWords: modalDraft.relatedWords.filter((r) => r.word.trim()),
      examples: modalDraft.examples.map((ex) => ex.trim()).filter(Boolean),
      ieltsApplication: modalDraft.ieltsApplication.trim(),
    });
    setActiveWordModal(null);
    setModalDraft(null);
  };

  const handleModalDictLookup = async () => {
    if (!modalDraft?.word || fetchingModalDict) return;
    setFetchingModalDict(true);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(modalDraft.word)}`
      );
      if (res.ok) {
        const data = await res.json();
        const entry = Array.isArray(data) ? data[0] : null;
        if (entry) {
          const ipa =
            entry.phonetic ||
            entry.phonetics?.find((p) => p.text)?.text ||
            modalDraft.ipa;
          const meanings = entry.meanings || [];
          const pos = meanings[0]?.partOfSpeech || modalDraft.partOfSpeech;
          const defs = meanings.flatMap((m) => m.definitions || []);
          const fetchedExamples = defs.map((d) => d.example).filter(Boolean);
          const mergedExamples = ensureThreeExamples(
            Array.from(
              new Set([
                ...modalDraft.examples.filter(Boolean),
                ...fetchedExamples,
              ])
            )
          );
          const fetchedSyns = meanings
            .flatMap((m) => m.synonyms || [])
            .filter((s) => s.toLowerCase() !== modalDraft.word.toLowerCase())
            .slice(0, 3);
          const nextSyns = modalDraft.synonyms.map((pair, idx) => ({
            word: pair.word || fetchedSyns[idx] || '',
            bangla: pair.bangla || '',
          }));

          setModalDraft((prev) => ({
            ...prev,
            ipa: prev.ipa || ipa,
            partOfSpeech: pos,
            englishMeaning: prev.englishMeaning || defs[0]?.definition || '',
            examples: mergedExamples,
            synonyms: nextSyns,
          }));
        }
      }
    } catch {
      // Ignore network errors
    } finally {
      setFetchingModalDict(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setExtractError('');
    setImportSuccess('');
    try {
      const result = await extractVocabularyFromPdfFile(
        file,
        state?.vocabulary || []
      );
      setImportSummary(result);
      setCandidates(result.candidates);
    } catch (err) {
      setExtractError(
        err?.message || 'Unable to parse PDF locally in the browser.'
      );
    } finally {
      setExtracting(false);
      e.target.value = '';
    }
  };

  const toggleCandidateApproval = (tempId) => {
    setCandidates((prev) =>
      prev.map((c) => (c.tempId === tempId ? { ...c, approved: !c.approved } : c))
    );
  };

  const updateCandidateField = (tempId, field, value) => {
    setCandidates((prev) =>
      prev.map((c) => (c.tempId === tempId ? { ...c, [field]: value } : c))
    );
  };

  const handleApproveAllNew = () => {
    setCandidates((prev) =>
      prev.map((c) => (!c.isDuplicateInLibrary ? { ...c, approved: true } : c))
    );
  };

  const handleSaveApprovedToFirestore = () => {
    const approved = candidates.filter((c) => c.approved && !c.isDuplicateInLibrary);
    if (approved.length === 0) return;

    const prepared = approved.map((c) => ({
      id: `vocab-pdf-${c.word.toLowerCase()}-${Date.now().toString(36)}`,
      word: c.word,
      banglaMeaning: c.banglaMeaning || '',
      partOfSpeech: c.partOfSpeech || 'noun',
      ipa: c.ipa || '',
      cefrLevel: c.cefrLevel || 'B2',
      tier: c.tier || 'essential',
      source: 'pdf',
      sourceReference: c.sourceReference,
      synonyms: c.synonyms || [],
      relatedWords: c.relatedWords || [],
      examples: c.examples || [],
      ieltsApplication: c.ieltsApplication || '',
    }));

    addImportedVocabulary(prepared, {
      id: `imp-${Date.now()}`,
      fileName: importSummary?.fileName || 'Uploaded PDF',
      importedAt: new Date().toISOString(),
      totalExtracted: importSummary?.totalExtracted || approved.length,
    });

    setImportSuccess(
      `Saved ${prepared.length} approved PDF words to your vocabulary library.`
    );
    setCandidates([]);
    setImportSummary(null);
  };

  const handleManualAdd = (e) => {
    e.preventDefault();
    const cleaned = manualWord.word.trim().toLowerCase();
    if (!cleaned) return;
    const exists = (state?.vocabulary || []).some(
      (w) => w.word.toLowerCase() === cleaned
    );
    if (exists) {
      setExtractError(`"${cleaned}" already exists in your vocabulary library.`);
      return;
    }

    addImportedVocabulary(
      [
        {
          id: `vocab-custom-${cleaned}-${Date.now().toString(36)}`,
          word: cleaned,
          banglaMeaning: manualWord.banglaMeaning.trim(),
          partOfSpeech: manualWord.partOfSpeech,
          ipa: manualWord.ipa.trim(),
          cefrLevel: manualWord.cefrLevel,
          tier: manualWord.tier,
          source: 'supplemental',
          sourceReference: 'Manual Entry',
          synonyms: [],
          relatedWords: [],
          examples: manualWord.example.trim() ? [manualWord.example.trim()] : [],
          ieltsApplication: '',
        },
      ],
      null
    );

    setManualWord({
      word: '',
      banglaMeaning: '',
      partOfSpeech: 'noun',
      ipa: '',
      cefrLevel: 'B2',
      tier: 'essential',
      example: '',
    });
    setShowAddForm(false);
    setImportSuccess(`Added "${cleaned}" to your vocabulary library.`);
  };

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLibrary = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return (state?.vocabulary || []).filter((w) => {
      if (sourceFilter !== 'all' && w.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        (w.banglaMeaning || '').toLowerCase().includes(q) ||
        (w.englishMeaning || '').toLowerCase().includes(q) ||
        (w.sourceReference || '').toLowerCase().includes(q)
      );
    });
  }, [state?.vocabulary, filterText, sourceFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/vocabulary"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vocabulary Practice
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">
            PDF Vocabulary Import &amp; Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage all 8 word fields (Bangla, POS, IPA, Synonyms, Related Words, Examples, IELTS Application) and import PDFs locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Add Word Manually
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                exportVocabularyAsCsv(state?.vocabulary || []),
                'ielts-vocabulary-export.csv'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                exportVocabularyAsJson(state?.vocabulary || []),
                'ielts-vocabulary-export.json'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Local PDF Upload Dropzone */}
      <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
        <FileUp className="h-10 w-10 text-indigo-600 dark:text-indigo-400 mx-auto mb-3" />
        <h2 className="text-base font-semibold mb-1">
          Upload Your CEFR B2 Vocabulary PDF
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto mb-5">
          Your PDF is parsed locally inside your browser using PDF.js. Duplicate words are automatically detected, and approved entries are tagged with <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">source: &apos;pdf&apos;</code>.
        </p>
        <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer transition-colors">
          <FileUp className="h-4 w-4" />
          <span>{extracting ? 'Extracting locally...' : 'Choose PDF File'}</span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileUpload}
            disabled={extracting}
            className="hidden"
          />
        </label>
      </div>

      {extractError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{extractError}</span>
        </div>
      )}

      {importSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{importSuccess}</span>
        </div>
      )}

      {/* Manual Quick Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleManualAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-sm"
        >
          <h3 className="font-semibold text-sm">Add Vocabulary Entry</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              type="text"
              placeholder="English word *"
              value={manualWord.word}
              onChange={(e) => setManualWord({ ...manualWord, word: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Bangla meaning"
              value={manualWord.banglaMeaning}
              onChange={(e) =>
                setManualWord({ ...manualWord, banglaMeaning: e.target.value })
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="IPA (e.g. /əˈbʌn.dənt/)"
              value={manualWord.ipa}
              onChange={(e) => setManualWord({ ...manualWord, ipa: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
            <select
              value={manualWord.partOfSpeech}
              onChange={(e) =>
                setManualWord({ ...manualWord, partOfSpeech: e.target.value })
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            >
              <option value="noun">noun</option>
              <option value="verb">verb</option>
              <option value="adjective">adjective</option>
              <option value="adverb">adverb</option>
            </select>
            <select
              value={manualWord.cefrLevel}
              onChange={(e) =>
                setManualWord({ ...manualWord, cefrLevel: e.target.value })
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            >
              <option value="B1">CEFR B1</option>
              <option value="B2">CEFR B2</option>
              <option value="C1">CEFR C1</option>
            </select>
            <select
              value={manualWord.tier}
              onChange={(e) => setManualWord({ ...manualWord, tier: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
            >
              <option value="essential">Essential</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Example sentence (optional)"
            value={manualWord.example}
            onChange={(e) => setManualWord({ ...manualWord, example: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
            >
              Save Word
            </button>
          </div>
        </form>
      )}

      {/* Review Extracted PDF Vocabulary */}
      {importSummary && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base">
                Review Extracted Vocabulary: {importSummary.fileName}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pages: {importSummary.totalPages} · Extracted: {importSummary.totalExtracted} · New unique:{' '}
                {importSummary.newUniqueCount} · Existing duplicates: {importSummary.duplicateCount}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApproveAllNew}
                className="px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Approve All New
              </button>
              <button
                type="button"
                onClick={handleSaveApprovedToFirestore}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Save Approved ({candidates.filter((c) => c.approved && !c.isDuplicateInLibrary).length})
              </button>
            </div>
          </div>

          {importSummary.isLikelyScanned && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300">
              No selectable text layer was found in this PDF (it appears to be a scanned image PDF). Convert/OCR the PDF locally into a searchable PDF and re-upload.
            </div>
          )}

          <div className="max-h-96 overflow-y-auto overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0">
                <tr>
                  <th className="p-3">Approve</th>
                  <th className="p-3">Word</th>
                  <th className="p-3">Bangla Meaning</th>
                  <th className="p-3">POS</th>
                  <th className="p-3">CEFR</th>
                  <th className="p-3">Tier</th>
                  <th className="p-3">Source Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {candidates.map((c) => (
                  <tr
                    key={c.tempId}
                    className={c.isDuplicateInLibrary ? 'opacity-50 bg-slate-50/50 dark:bg-slate-900' : ''}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={c.approved}
                        disabled={c.isDuplicateInLibrary}
                        onChange={() => toggleCandidateApproval(c.tempId)}
                      />
                    </td>
                    <td className="p-3 font-semibold">
                      {c.word}
                      {c.isDuplicateInLibrary && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">
                          Duplicate
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={c.banglaMeaning}
                        disabled={c.isDuplicateInLibrary}
                        onChange={(e) =>
                          updateCandidateField(c.tempId, 'banglaMeaning', e.target.value)
                        }
                        placeholder="Add Bangla meaning..."
                        className="w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1"
                      />
                    </td>
                    <td className="p-3">{c.partOfSpeech}</td>
                    <td className="p-3">
                      <select
                        value={c.cefrLevel}
                        disabled={c.isDuplicateInLibrary}
                        onChange={(e) =>
                          updateCandidateField(c.tempId, 'cefrLevel', e.target.value)
                        }
                        className="rounded border border-slate-200 dark:border-slate-700 bg-transparent px-1.5 py-1"
                      >
                        <option value="B1">B1</option>
                        <option value="B2">B2</option>
                        <option value="C1">C1</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <select
                        value={c.tier}
                        disabled={c.isDuplicateInLibrary}
                        onChange={(e) =>
                          updateCandidateField(c.tempId, 'tier', e.target.value)
                        }
                        className="rounded border border-slate-200 dark:border-slate-700 bg-transparent px-1.5 py-1"
                      >
                        <option value="essential">essential</option>
                        <option value="advanced">advanced</option>
                      </select>
                    </td>
                    <td className="p-3 text-slate-500">{c.sourceReference}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Existing Vocabulary Library Table with Full 8-Field Inspection & Editor */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-base">
            Vocabulary Library ({filteredLibrary.length} words)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter words, Bangla, or source..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs outline-none"
              />
            </div>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="all">All Sources</option>
              <option value="pdf">Uploaded PDF Only</option>
              <option value="supplemental">Supplemental B2 Only</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0 z-10">
              <tr>
                <th className="p-3">Word &amp; IPA</th>
                <th className="p-3">POS</th>
                <th className="p-3">Bangla &amp; English Meaning</th>
                <th className="p-3">Synonyms / Related</th>
                <th className="p-3">Examples / IELTS</th>
                <th className="p-3">Source</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLibrary.slice(0, visibleLimit).map((w) => {
                const synCount = (w.synonyms || []).length;
                const relCount = (w.relatedWords || []).length;
                const exCount = (w.examples || []).length;
                return (
                  <tr key={w.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="p-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {w.word}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakText(w.word, { accent: state?.settings?.accent || 'en-GB' })}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400"
                          title="Pronounce"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                        {w.ipa || 'No IPA yet'}
                      </div>
                    </td>
                    <td className="p-3 align-top">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-medium">
                        {w.partOfSpeech || '—'}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {w.cefrLevel} · {w.tier}
                      </div>
                    </td>
                    <td className="p-3 align-top max-w-xs">
                      <div className="font-medium text-slate-800 dark:text-slate-100">
                        {w.banglaMeaning || <span className="text-amber-600 dark:text-amber-400">Bangla pending</span>}
                      </div>
                      {w.englishMeaning && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {w.englishMeaning}
                        </div>
                      )}
                    </td>
                    <td className="p-3 align-top whitespace-nowrap">
                      <div>Synonyms: <strong>{synCount}</strong>/3</div>
                      <div className="text-slate-500">Related: <strong>{relCount}</strong>/3</div>
                    </td>
                    <td className="p-3 align-top whitespace-nowrap">
                      <div>Examples: <strong>{exCount}</strong>/3</div>
                      <div className="text-slate-500">
                        IELTS: {w.ieltsApplication ? 'Yes' : 'No'}
                      </div>
                    </td>
                    <td className="p-3 align-top">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          w.source === 'pdf'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {w.source === 'pdf' ? 'PDF' : 'Supplemental'}
                      </span>
                    </td>
                    <td className="p-3 align-top text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openWordModal(w)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 font-medium"
                          title="View & Edit All 8 Fields"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteVocabularyItem(w.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredLibrary.length > visibleLimit && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              Showing {visibleLimit} of {filteredLibrary.length} matching words
            </span>
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + 200)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Load 200 more
            </button>
          </div>
        )}
      </div>

      {/* Full 8-Field Word Inspection & Edit Modal */}
      {activeWordModal && modalDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-5 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold">{modalDraft.word}</h3>
                <button
                  type="button"
                  onClick={() => speakText(modalDraft.word, { accent: state?.settings?.accent || 'en-GB' })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-medium"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen
                </button>
                <button
                  type="button"
                  onClick={handleModalDictLookup}
                  disabled={fetchingModalDict}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  {fetchingModalDict ? 'Looking up...' : 'Auto-fill Free Dictionary'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveWordModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  BANGLA MEANING
                </label>
                <input
                  type="text"
                  value={modalDraft.banglaMeaning}
                  onChange={(e) =>
                    setModalDraft({ ...modalDraft, banglaMeaning: e.target.value })
                  }
                  placeholder="One or two accurate Bangla translations..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  PRONUNCIATION (IPA)
                </label>
                <input
                  type="text"
                  value={modalDraft.ipa}
                  onChange={(e) => setModalDraft({ ...modalDraft, ipa: e.target.value })}
                  placeholder="/kəˈmjuː.nə.ti/"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-500 mb-1">
                  PART OF SPEECH
                </label>
                <input
                  type="text"
                  value={modalDraft.partOfSpeech}
                  onChange={(e) =>
                    setModalDraft({ ...modalDraft, partOfSpeech: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">CEFR</label>
                  <select
                    value={modalDraft.cefrLevel}
                    onChange={(e) =>
                      setModalDraft({ ...modalDraft, cefrLevel: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    <option value="B1">B1</option>
                    <option value="B2">B2</option>
                    <option value="C1">C1</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">TIER</label>
                  <select
                    value={modalDraft.tier}
                    onChange={(e) =>
                      setModalDraft({ ...modalDraft, tier: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    <option value="essential">Essential</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-500 mb-1">
                ENGLISH DEFINITION
              </label>
              <input
                type="text"
                value={modalDraft.englishMeaning}
                onChange={(e) =>
                  setModalDraft({ ...modalDraft, englishMeaning: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            {/* 3 Synonyms + Bangla */}
            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-500">
                SYNONYMS (3 with Bangla meanings)
              </label>
              <div className="space-y-2">
                {modalDraft.synonyms.map((syn, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder={`Synonym ${idx + 1}`}
                      value={syn.word}
                      onChange={(e) => {
                        const next = [...modalDraft.synonyms];
                        next[idx] = { ...next[idx], word: e.target.value };
                        setModalDraft({ ...modalDraft, synonyms: next });
                      }}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder={`Bangla meaning ${idx + 1}`}
                      value={syn.bangla}
                      onChange={(e) => {
                        const next = [...modalDraft.synonyms];
                        next[idx] = { ...next[idx], bangla: e.target.value };
                        setModalDraft({ ...modalDraft, synonyms: next });
                      }}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Related Words + Bangla */}
            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-500">
                RELATED WORDS / COLLOCATIONS (3 with Bangla meanings)
              </label>
              <div className="space-y-2">
                {modalDraft.relatedWords.map((rel, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder={`Related expression ${idx + 1}`}
                      value={rel.word}
                      onChange={(e) => {
                        const next = [...modalDraft.relatedWords];
                        next[idx] = { ...next[idx], word: e.target.value };
                        setModalDraft({ ...modalDraft, relatedWords: next });
                      }}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder={`Bangla meaning ${idx + 1}`}
                      value={rel.bangla}
                      onChange={(e) => {
                        const next = [...modalDraft.relatedWords];
                        next[idx] = { ...next[idx], bangla: e.target.value };
                        setModalDraft({ ...modalDraft, relatedWords: next });
                      }}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Example Sentences */}
            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-500">
                EXAMPLE SENTENCES (3 natural sentences)
              </label>
              {modalDraft.examples.map((ex, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`Example sentence ${idx + 1}`}
                  value={ex}
                  onChange={(e) => {
                    const next = [...modalDraft.examples];
                    next[idx] = e.target.value;
                    setModalDraft({ ...modalDraft, examples: next });
                  }}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                />
              ))}
            </div>

            {/* IELTS Application */}
            <div className="text-xs">
              <label className="block font-semibold text-slate-500 mb-1">
                IELTS APPLICATION (Academic Writing &amp; Speaking)
              </label>
              <textarea
                rows={2}
                value={modalDraft.ieltsApplication}
                onChange={(e) =>
                  setModalDraft({ ...modalDraft, ieltsApplication: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveWordModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Close
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
