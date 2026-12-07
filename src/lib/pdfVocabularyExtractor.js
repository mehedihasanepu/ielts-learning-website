/**
 * Browser-local PDF Vocabulary Extraction Engine using PDF.js.
 * Runs 100% locally in the browser without uploading files to external servers or storage.
 */

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for',
  'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his',
  'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my',
  'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if',
  'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like',
  'time', 'no', 'just', 'him', 'know', 'take', 'into', 'your', 'good', 'some',
  'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only',
  'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how',
  'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because',
  'any', 'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were',
  'been', 'being', 'has', 'had', 'does', 'did', 'such', 'page', 'unit',
  'chapter', 'lesson', 'exercise', 'vocabulary', 'grammar', 'example', 'meaning',
  'noun', 'verb', 'adjective', 'adverb', 'preposition', 'english', 'word', 'words',
]);

// Common B2 / IELTS Academic heuristics for part-of-speech & tier classification
function inferPartOfSpeech(word) {
  if (word.endsWith('tion') || word.endsWith('sion') || word.endsWith('ment') || word.endsWith('ness') || word.endsWith('ity') || word.endsWith('ance') || word.endsWith('ence')) {
    return 'noun';
  }
  if (word.endsWith('ly')) return 'adverb';
  if (word.endsWith('ous') || word.endsWith('ive') || word.endsWith('able') || word.endsWith('ible') || word.endsWith('al') || word.endsWith('ic') || word.endsWith('ful') || word.endsWith('less')) {
    return 'adjective';
  }
  if (word.endsWith('ize') || word.endsWith('ise') || word.endsWith('ate') || word.endsWith('ify') || word.endsWith('en')) {
    return 'verb';
  }
  return 'noun / verb';
}

function inferDifficultyMetadata(word) {
  const len = word.length;
  const hasComplexCluster = /(ph|gh|qu|psych|gn|kn|rh|ae|oe|ei|ie|ough|augh|sc|cc|ss|mm|nn|rr)/i.test(word);
  if (len >= 10 || (len >= 8 && hasComplexCluster)) {
    return {
      cefrLevel: 'B2',
      tier: 'advanced',
      difficultyReason: 'Long academic word or complex spelling pattern',
    };
  }
  if (len >= 5) {
    return {
      cefrLevel: 'B2',
      tier: 'essential',
      difficultyReason: 'Core intermediate/B2 candidate',
    };
  }
  return {
    cefrLevel: 'B1',
    tier: 'essential',
    difficultyReason: 'Short common word — verify CEFR B2 fit',
  };
}

/**
 * Extracts raw text from a File object locally using pdfjs-dist.
 */
export async function extractVocabularyFromPdfFile(file, existingWords = []) {
  if (!file) throw new Error('No PDF file provided.');

  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
    // Use bundled CDN-free worker via module URL or fallback worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/legacy/build/pdf.worker.mjs',
      import.meta.url
    ).toString();
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const existingMap = new Map(
    existingWords.map((w) => [w.word.trim().toLowerCase(), w])
  );

  const extractedMap = new Map();
  let emptyTextPages = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str || '').join(' ');

    if (!pageText.trim()) {
      emptyTextPages += 1;
      continue;
    }

    // Match English alphabetic words (4+ chars, or 3+ if uppercase/academic)
    const tokens = pageText.match(/\b[a-zA-Z]{4,22}\b/g) || [];
    for (const rawToken of tokens) {
      const lower = rawToken.toLowerCase();
      if (STOP_WORDS.has(lower)) continue;
      // Skip obvious plural duplicate if singular already captured in same PDF
      const singularGuess =
        lower.endsWith('ies') && lower.length > 5
          ? lower.slice(0, -3) + 'y'
          : lower.endsWith('s') && !lower.endsWith('ss') && !lower.endsWith('us') && !lower.endsWith('is')
          ? lower.slice(0, -1)
          : null;

      const canonical =
        singularGuess && (extractedMap.has(singularGuess) || existingMap.has(singularGuess))
          ? singularGuess
          : lower;

      if (extractedMap.has(canonical)) {
        const entry = extractedMap.get(canonical);
        entry.occurrences += 1;
        if (!entry.pages.includes(pageNum)) entry.pages.push(pageNum);
        if (lower !== canonical && !entry.variations.includes(lower)) {
          entry.variations.push(lower);
        }
        continue;
      }

      const existingMatch = existingMap.get(canonical);
      const meta = inferDifficultyMetadata(canonical);
      const pos = inferPartOfSpeech(canonical);

      extractedMap.set(canonical, {
        tempId: `pdf-${canonical}-${pageNum}`,
        word: canonical,
        variations: lower !== canonical ? [lower] : [],
        occurrences: 1,
        pages: [pageNum],
        isDuplicateInLibrary: Boolean(existingMatch),
        approved: !existingMatch,
        source: 'pdf',
        sourceReference: `${file.name} (p.${pageNum})`,
        cefrLevel: existingMatch?.cefrLevel || meta.cefrLevel,
        cefrVerified: Boolean(existingMatch),
        tier: existingMatch?.tier || meta.tier,
        partOfSpeech: existingMatch?.partOfSpeech || pos,
        ipa: existingMatch?.ipa || '',
        banglaMeaning: existingMatch?.banglaMeaning || '',
        synonyms: existingMatch?.synonyms || [],
        relatedWords: existingMatch?.relatedWords || [],
        examples: existingMatch?.examples || [
          `Academic context: Researchers frequently examine "${canonical}" in contemporary studies.`,
        ],
        ieltsApplication:
          existingMatch?.ieltsApplication ||
          `Use "${canonical}" in IELTS Writing Task 2 or Speaking Part 3 when developing formal arguments.`,
      });
    }
  }

  const candidates = Array.from(extractedMap.values()).sort((a, b) => {
    if (a.isDuplicateInLibrary !== b.isDuplicateInLibrary) {
      return a.isDuplicateInLibrary ? 1 : -1;
    }
    return a.word.localeCompare(b.word);
  });

  return {
    fileName: file.name,
    totalPages: pdf.numPages,
    emptyTextPages,
    isLikelyScanned: pdf.numPages > 0 && emptyTextPages === pdf.numPages,
    totalExtracted: candidates.length,
    newUniqueCount: candidates.filter((c) => !c.isDuplicateInLibrary).length,
    duplicateCount: candidates.filter((c) => c.isDuplicateInLibrary).length,
    candidates,
  };
}

export function exportVocabularyAsJson(words) {
  const payload = JSON.stringify(words, null, 2);
  return new Blob([payload], { type: 'application/json' });
}

export function exportVocabularyAsCsv(words) {
  const headers = [
    'word',
    'banglaMeaning',
    'partOfSpeech',
    'ipa',
    'cefrLevel',
    'tier',
    'source',
    'sourceReference',
  ];
  const escape = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
  const rows = words.map((w) =>
    headers.map((h) => escape(w[h])).join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
}
