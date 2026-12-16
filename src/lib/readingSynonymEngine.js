/**
 * Pure engine utilities for IELTS Reading Synonym study, filtering,
 * Question <-> Passage paraphrase MCQ generation, and typed-recall checking.
 */

export function normalizeSynonymText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[.,;:!?'"()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shuffleWithRng(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Filters Reading Synonym entries by category, mastery/bookmark status, and search query.
 */
export function filterSynonymEntries(
  entries,
  {
    category = 'All',
    query = '',
    statusFilter = 'all',
    masteredIds = [],
    bookmarkedIds = [],
  } = {}
) {
  const masteredSet = new Set(masteredIds);
  const bookmarkedSet = new Set(bookmarkedIds);
  const q = String(query || '').trim().toLowerCase();

  return (entries || []).filter((entry) => {
    if (category && category !== 'All' && entry.category !== category) {
      return false;
    }

    if (statusFilter === 'mastered' && !masteredSet.has(entry.id)) {
      return false;
    }
    if (statusFilter === 'unmastered' && masteredSet.has(entry.id)) {
      return false;
    }
    if (statusFilter === 'bookmarked' && !bookmarkedSet.has(entry.id)) {
      return false;
    }

    if (!q) return true;

    const haystacks = [
      entry.word,
      entry.bangla,
      entry.category,
      entry.readingCue,
      `#${entry.number}`,
      ...(entry.synonyms || []),
    ];
    return haystacks.some((item) => String(item || '').toLowerCase().includes(q));
  });
}

/**
 * Generates a 4-option IELTS Reading paraphrase MCQ question.
 * - 'forward': Given Question keyword -> choose a valid Passage synonym.
 * - 'reverse': Given Passage synonym -> choose the matching Question keyword.
 */
export function buildSynonymQuizQuestion(
  entry,
  allEntries,
  { direction = 'forward', rng = Math.random } = {}
) {
  if (!entry || !Array.isArray(entry.synonyms) || entry.synonyms.length === 0) {
    return null;
  }

  const forbidden = new Set([
    normalizeSynonymText(entry.word),
    ...entry.synonyms.map((s) => normalizeSynonymText(s)),
  ]);

  if (direction === 'reverse') {
    const pickedSynonym = entry.synonyms[Math.floor(rng() * entry.synonyms.length)];
    const candidateWords = [];
    const seen = new Set([normalizeSynonymText(entry.word)]);

    for (const other of shuffleWithRng(allEntries || [], rng)) {
      if (!other || other.id === entry.id) continue;
      const norm = normalizeSynonymText(other.word);
      if (!norm || forbidden.has(norm) || seen.has(norm)) continue;
      seen.add(norm);
      candidateWords.push(other.word);
      if (candidateWords.length >= 3) break;
    }

    const options = shuffleWithRng([entry.word, ...candidateWords], rng);
    return {
      entryId: entry.id,
      number: entry.number,
      category: entry.category,
      direction: 'reverse',
      prompt: 'Which IELTS question keyword paraphrases this passage expression?',
      promptTerm: pickedSynonym,
      hintBangla: entry.bangla,
      correctAnswer: entry.word,
      options,
      allValidSynonyms: entry.synonyms,
      readingCue: entry.readingCue,
    };
  }

  const correctSynonym = entry.synonyms[Math.floor(rng() * entry.synonyms.length)];
  const distractors = [];
  const seen = new Set(entry.synonyms.map((s) => normalizeSynonymText(s)));
  seen.add(normalizeSynonymText(entry.word));

  // Prefer distractors from different entries first so there is never ambiguity.
  for (const other of shuffleWithRng(allEntries || [], rng)) {
    if (!other || other.id === entry.id || !Array.isArray(other.synonyms)) continue;
    // Skip any other entry whose own synonyms overlap heavily with entry
    const overlaps = other.synonyms.some((s) => forbidden.has(normalizeSynonymText(s)));
    if (overlaps) continue;
    const pool = shuffleWithRng(other.synonyms, rng);
    const chosen = pool.find((syn) => {
      const norm = normalizeSynonymText(syn);
      return norm && !seen.has(norm) && !forbidden.has(norm);
    });
    if (chosen) {
      seen.add(normalizeSynonymText(chosen));
      distractors.push(chosen);
      if (distractors.length >= 3) break;
    }
  }

  // Fallback scan without strict entry-overlap check if pool is tiny
  if (distractors.length < 3) {
    for (const other of shuffleWithRng(allEntries || [], rng)) {
      if (!other || other.id === entry.id) continue;
      for (const syn of other.synonyms || []) {
        const norm = normalizeSynonymText(syn);
        if (norm && !seen.has(norm) && !forbidden.has(norm)) {
          seen.add(norm);
          distractors.push(syn);
          if (distractors.length >= 3) break;
        }
      }
      if (distractors.length >= 3) break;
    }
  }

  const options = shuffleWithRng([correctSynonym, ...distractors], rng);
  return {
    entryId: entry.id,
    number: entry.number,
    category: entry.category,
    direction: 'forward',
    prompt: 'Which passage synonym could paraphrase this IELTS question term?',
    promptTerm: entry.word,
    hintBangla: entry.bangla,
    correctAnswer: correctSynonym,
    options,
    allValidSynonyms: entry.synonyms,
    readingCue: entry.readingCue,
  };
}

/**
 * Evaluates a user's typed synonym recall answer against an entry's valid synonyms.
 */
export function evaluateSynonymTypedAnswer(entry, userInput) {
  if (!entry) {
    return { isCorrect: false, matchedSynonym: null, matchedKeywordItself: false, feedback: '' };
  }

  const normalizedInput = normalizeSynonymText(userInput);
  if (!normalizedInput) {
    return {
      isCorrect: false,
      matchedSynonym: null,
      matchedKeywordItself: false,
      feedback: 'Type a passage synonym before checking.',
    };
  }

  if (normalizedInput === normalizeSynonymText(entry.word)) {
    return {
      isCorrect: false,
      matchedSynonym: null,
      matchedKeywordItself: true,
      feedback: `"${entry.word}" is the question keyword itself — type one of its ${entry.synonyms.length} passage synonyms!`,
    };
  }

  const matched = (entry.synonyms || []).find(
    (syn) => normalizeSynonymText(syn) === normalizedInput
  );

  if (matched) {
    return {
      isCorrect: true,
      matchedSynonym: matched,
      matchedKeywordItself: false,
      feedback: `Spot on! "${matched}" is a direct IELTS Reading paraphrase for "${entry.word}".`,
    };
  }

  return {
    isCorrect: false,
    matchedSynonym: null,
    matchedKeywordItself: false,
    feedback: `Not in this keyword's list. Try one of: ${entry.synonyms.join(', ')}.`,
  };
}
