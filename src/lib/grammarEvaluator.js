/**
 * Local Bangla-to-English Grammar & Translation Evaluation Engine.
 *
 * Designed to avoid false negatives from rigid exact string matching while
 * catching genuine grammar errors and spelling mistakes without exposing the
 * target answer prematurely.
 */

const CONTRACTIONS = [
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhadn't\b/g, 'had not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bmustn't\b/g, 'must not'],
  [/\bmightn't\b/g, 'might not'],
  [/\bi'm\b/g, 'i am'],
  [/\byou're\b/g, 'you are'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bthere's\b/g, 'there is'],
  [/\bi've\b/g, 'i have'],
  [/\byou've\b/g, 'you have'],
  [/\bwe've\b/g, 'we have'],
  [/\bthey've\b/g, 'they have'],
  [/\bi'll\b/g, 'i will'],
  [/\byou'll\b/g, 'you will'],
  [/\bwe'll\b/g, 'we will'],
  [/\bthey'll\b/g, 'they will'],
  [/\bhe'll\b/g, 'he will'],
  [/\bshe'll\b/g, 'she will'],
  [/\bit'll\b/g, 'it will'],
  [/\bi'd\b/g, 'i would'],
  [/\byou'd\b/g, 'you would'],
  [/\bwe'd\b/g, 'we would'],
  [/\bthey'd\b/g, 'they would'],
];

const SYNONYM_EQUIVALENCE_GROUPS = [
  ['although', 'though', 'even though'],
  ['because', 'since', 'as'],
  ['however', 'nevertheless', 'nonetheless'],
  ['therefore', 'thus', 'consequently', 'hence'],
  ['important', 'crucial', 'essential', 'vital', 'significant'],
  ['increase', 'rise', 'grow', 'surge'],
  ['decrease', 'decline', 'drop', 'reduce', 'fall'],
  ['many', 'numerous', 'several', 'a large number of', 'lots of'],
  ['big', 'large', 'major', 'considerable', 'substantial'],
  ['start', 'begin', 'commence'],
  ['finish', 'complete', 'conclude'],
  ['help', 'assist', 'aid', 'support'],
  ['show', 'demonstrate', 'illustrate', 'indicate', 'reveal'],
  ['make', 'create', 'produce', 'generate'],
  ['should', 'ought to'],
  ['must', 'have to', 'need to'],
  ['usually', 'generally', 'typically', 'normally', 'often'],
  ['problem', 'issue', 'challenge', 'difficulty'],
  ['effect', 'impact', 'influence'],
  ['reason', 'cause', 'factor'],
  ['quickly', 'rapidly', 'swiftly', 'fast'],
  ['students', 'learners', 'pupils'],
  ['people', 'individuals', 'citizens'],
  ['country', 'nation'],
  ['government', 'authorities', 'the state'],
  ['environment', 'surroundings', 'nature'],
  ['pollution', 'contamination'],
  ['technology', 'modern technology', 'digital technology'],
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'by', 'with',
  'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'that', 'which', 'who', 'whom', 'whose', 'this', 'these', 'those',
  'and', 'or', 'but', 'so', 'very', 'really',
]);

export function normalizeSentence(text) {
  let s = String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .trim()
    .toLowerCase();

  for (const [pattern, replacement] of CONTRACTIONS) {
    s = s.replace(pattern, replacement);
  }

  // Strip minor punctuation differences while keeping apostrophes inside words
  s = s
    .replace(/[.,!?;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

function tokenize(text) {
  const norm = normalizeSentence(text);
  return norm ? norm.split(' ') : [];
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function areWordsEquivalent(w1, w2) {
  if (w1 === w2) return true;
  for (const group of SYNONYM_EQUIVALENCE_GROUPS) {
    if (group.includes(w1) && group.includes(w2)) return true;
  }
  return false;
}

/**
 * Checks structural/grammar guardrails so obviously ungrammatical sentences
 * are not accepted even if keywords match.
 */
function checkGrammarStructure(userTokens, item) {
  if (userTokens.length < 2) {
    return { valid: false, reason: 'Sentence is too short.' };
  }

  const joined = userTokens.join(' ');

  // Catch classic broken English errors
  const commonErrors = [
    /\b(he|she|it)\s+(are|were|have)\b/i,
    /\b(they|we|you)\s+(is|was|has)\b/i,
    /\bi\s+(is|are)\b/i,
    /\b(can|could|should|would|must|may|might|will)\s+to\s+[a-z]+\b/i,
    /\b(did|does|do)\s+(went|came|saw|made|took|ate|wrote|spoke|had|was|were)\b/i,
    /\bmore\s+(better|worse|faster|higher|lower|easier|harder|larger|smaller)\b/i,
    /\bmost\s+(best|worst|fastest|highest|lowest|easiest|hardest)\b/i,
    /\b(a)\s+[aeiou][a-z]{2,}\b/i, // rough vowel article check excluding 'university', 'european', 'one', 'useful'
    /\b(an)\s+[bcdfghjklmnpqrstvwxyz][a-z]+\b/i,
    /\balthough\b[^.]*\bbut\b/i,
    /\bbecause\b[^.]*\bso\b/i,
    /\bdespite\s+of\b/i,
    /\bdiscuss\s+about\b/i,
  ];

  // Whitelist exceptions for 'a' before consonant-sound vowels and 'an' before silent h
  const cleanedForArticleCheck = joined
    .replace(/\ba\s+(university|european|useful|unique|unit|uniform|united|user|one|once)\b/gi, '')
    .replace(/\ban\s+(hour|honest|honor|honour|heir)\b/gi, '');

  for (let i = 0; i < commonErrors.length; i++) {
    const targetStr = i === 7 || i === 8 ? cleanedForArticleCheck : joined;
    if (commonErrors[i].test(targetStr)) {
      return { valid: false, reason: 'Grammar structure error detected.' };
    }
  }

  // Enforce required grammatical markers if defined on the exercise
  if (Array.isArray(item.requiredPatterns) && item.requiredPatterns.length > 0) {
    const matchesAnyPattern = item.requiredPatterns.some((pat) => {
      try {
        return new RegExp(pat, 'i').test(joined);
      } catch {
        return false;
      }
    });
    if (!matchesAnyPattern) {
      return { valid: false, reason: 'Required grammar structure not satisfied.' };
    }
  }

  return { valid: true };
}

/**
 * Checks if any token in userTokens looks like a spelling error against
 * the reference tokens (distance 1-2 on words of length >= 4).
 */
function hasLikelySpellingError(userTokens, referencePoolTokens) {
  const refSet = new Set(referencePoolTokens);
  for (const token of userTokens) {
    if (refSet.has(token) || STOP_WORDS.has(token) || token.length < 4) continue;
    // Check if it matches an equivalence word
    let equivMatched = false;
    for (const ref of refSet) {
      if (areWordsEquivalent(token, ref)) {
        equivMatched = true;
        break;
      }
    }
    if (equivMatched) continue;

    for (const ref of refSet) {
      if (Math.abs(token.length - ref.length) <= 2 && levenshtein(token, ref) <= 2 && token !== ref) {
        // Near-miss spelling! Wait: distinguish inflection (work/works/worked) from typo
        const isValidInflection =
          ref === token + 's' ||
          token === ref + 's' ||
          ref === token + 'ed' ||
          token === ref + 'ed';
        if (!isValidInflection) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Evaluates a user's English translation against a grammar exercise item.
 * Returns { isCorrect, matchType, score } — never exposes internal answer strings to UI before completion.
 */
export function evaluateTranslationLocal(userInput, item) {
  if (!userInput || !item) {
    return { isCorrect: false, matchType: 'empty', score: 0 };
  }

  const normalizedUser = normalizeSentence(userInput);
  if (!normalizedUser) {
    return { isCorrect: false, matchType: 'empty', score: 0 };
  }

  const candidates = [
    item.correctSentence,
    ...(Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers : []),
  ].filter(Boolean);

  // 1. Exact normalized match against primary or curated accepted answers
  for (const candidate of candidates) {
    if (normalizeSentence(candidate) === normalizedUser) {
      return { isCorrect: true, matchType: 'exact_accepted', score: 1.0 };
    }
  }

  // 2. Regex/pattern templates if curated on the item
  if (Array.isArray(item.acceptedPatterns)) {
    for (const pattern of item.acceptedPatterns) {
      try {
        const re = new RegExp(pattern, 'i');
        if (re.test(normalizedUser)) {
          const grammarCheck = checkGrammarStructure(tokenize(normalizedUser), item);
          if (grammarCheck.valid) {
            return { isCorrect: true, matchType: 'pattern_accepted', score: 0.96 };
          }
        }
      } catch {
        // Ignore malformed pattern
      }
    }
  }

  // 3. Structural & semantic equivalence validation
  const userTokens = tokenize(normalizedUser);
  const grammarCheck = checkGrammarStructure(userTokens, item);
  if (!grammarCheck.valid) {
    return { isCorrect: false, matchType: 'grammar_error', score: 0.3 };
  }

  const allRefTokens = candidates.flatMap((c) => tokenize(c));
  if (hasLikelySpellingError(userTokens, allRefTokens)) {
    return { isCorrect: false, matchType: 'spelling_error', score: 0.5 };
  }

  // Compare content words against each candidate
  const userContent = userTokens.filter((t) => !STOP_WORDS.has(t));
  let bestSimilarity = 0;

  for (const candidate of candidates) {
    const candTokens = tokenize(candidate);
    const candContent = candTokens.filter((t) => !STOP_WORDS.has(t));
    if (candContent.length === 0) continue;

    let matchedCand = 0;
    for (const ct of candContent) {
      if (userContent.some((ut) => areWordsEquivalent(ut, ct))) {
        matchedCand += 1;
      }
    }

    let matchedUser = 0;
    for (const ut of userContent) {
      if (candContent.some((ct) => areWordsEquivalent(ut, ct))) {
        matchedUser += 1;
      }
    }

    const recall = matchedCand / candContent.length;
    const precision = userContent.length > 0 ? matchedUser / userContent.length : 0;

    // Also compare function words/auxiliaries critical to tense/voice/modals
    const criticalMarkers = ['will', 'would', 'should', 'must', 'can', 'could', 'may', 'might', 'have', 'has', 'had', 'not', 'if', 'unless', 'although', 'though', 'because', 'been', 'being', 'than', 'more', 'most'];
    const candCrit = candTokens.filter((t) => criticalMarkers.includes(t));
    const userCrit = userTokens.filter((t) => criticalMarkers.includes(t));

    // Check negative polarity match
    const candHasNot = candTokens.includes('not') || candTokens.includes('never') || candTokens.includes('cannot');
    const userHasNot = userTokens.includes('not') || userTokens.includes('never') || userTokens.includes('cannot');
    if (candHasNot !== userHasNot) continue;

    // Length ratio guard
    const lenRatio = userTokens.length / Math.max(1, candTokens.length);
    if (lenRatio < 0.65 || lenRatio > 1.55) continue;

    const critBonus =
      candCrit.length === 0
        ? 1
        : candCrit.filter((m) => userCrit.includes(m) || areWordsEquivalent(m, userCrit.find((u) => areWordsEquivalent(m, u)) || '')).length /
          candCrit.length;

    const f1 = recall + precision > 0 ? (2 * recall * precision) / (recall + precision) : 0;
    const combined = f1 * 0.8 + critBonus * 0.2;
    if (combined > bestSimilarity) {
      bestSimilarity = combined;
    }
  }

  if (bestSimilarity >= 0.86) {
    return {
      isCorrect: true,
      matchType: 'semantic_equivalent',
      score: Number(bestSimilarity.toFixed(2)),
    };
  }

  return {
    isCorrect: false,
    matchType: 'mismatch',
    score: Number(bestSimilarity.toFixed(2)),
  };
}
