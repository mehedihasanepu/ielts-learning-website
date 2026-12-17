import assert from 'node:assert/strict';
import {
  createInitialWordSession,
  evaluateSpellingAttempt,
  revealWordAnswer,
  computeUpdatedWordProgress,
  selectWordsForTab,
  shuffleRevisionQueue,
} from '../src/lib/spellingEngine.js';
import {
  createInitialGrammarSession,
  evaluateGrammarSessionAttempt,
  revealGrammarAnswer,
} from '../src/lib/grammarEngine.js';
import { evaluateTranslationLocal } from '../src/lib/grammarEvaluator.js';
import { VOCABULARY_SEED } from '../src/data/vocabularySeed.js';
import { GRAMMAR_SEED, GRAMMAR_CATEGORIES } from '../src/data/grammarSeed.js';
import { SCOREUP_NOUNS } from '../src/data/scoreupNouns.js';
import { SCOREUP_VERBS, SCOREUP_ADJECTIVES_ADVERBS } from '../src/data/scoreupVerbsAndAdj.js';
import { MINDDORY_B2_WORDS } from '../src/data/minddoryB2Words.js';
import { IELTS_RECENT_B2_WORDS } from '../src/data/ieltsRecentB2Words.js';
import { BASE_VOCABULARY_CATALOG } from '../src/data/vocabularyCatalog.js';
import {
  TYPING_CATEGORIES,
  TYPING_DIFFICULTIES,
  createInitialTypingSession,
  applyTypingInputChange,
  calculateTypingMetrics,
  getTypingLevel,
  generatePerformanceFeedback,
  computeTypingHistorySummary,
  formatDurationClock,
} from '../src/lib/typingEngine.js';
import { TYPING_PASSAGES } from '../src/data/typingPassages.js';
import {
  READING_SYNONYMS,
  READING_SYNONYM_CATEGORIES,
} from '../src/data/readingSynonyms.js';
import {
  filterSynonymEntries,
  buildSynonymQuizQuestion,
  evaluateSynonymTypedAnswer,
} from '../src/lib/readingSynonymEngine.js';
import {
  checkSpellingLocal,
  checkGrammarLocal,
  lookupLocalTranslation,
  detectDominantScript,
} from '../src/lib/languageToolsEngine.js';

function runTests() {
  console.log('Running IELTS Mastery Platform Acceptance Tests...\n');

  // --- VOCABULARY TESTS ---
  // 1. Correct first attempt requires 3 correct entries in total
  {
    const word = VOCABULARY_SEED[0];
    let s = createInitialWordSession(word, 'new');
    let r = evaluateSpellingAttempt(s, word.word, word.word);
    assert.equal(r.isCorrect, true);
    assert.equal(r.completed, false);
    assert.equal(r.session.consecutiveCorrect, 1);

    // Same unchanged input should not re-evaluate
    const dup = evaluateSpellingAttempt(r.session, word.word, word.word);
    assert.equal(dup.changed, false);

    // Simulate clearing & typing 2nd and 3rd entries (mirroring UI clearing lastEvaluatedInput)
    s = { ...r.session, lastEvaluatedInput: null };
    r = evaluateSpellingAttempt(s, word.word, word.word);
    assert.equal(r.changed, true);
    assert.equal(r.session.consecutiveCorrect, 2);
    assert.equal(r.completed, false);

    s = { ...r.session, lastEvaluatedInput: null };
    r = evaluateSpellingAttempt(s, word.word, word.word);
    assert.equal(r.changed, true);
    assert.equal(r.session.consecutiveCorrect, 3);
    assert.equal(r.completed, true);
    console.log('PASS [Vocab 1]: First-attempt correct requires 3 total entries.');
  }

  // 2 & 3. Incorrect attempts unlock Show Correct Word only after 3rd failure
  {
    const word = VOCABULARY_SEED[1];
    let s = createInitialWordSession(word, 'new');
    let r = evaluateSpellingAttempt(s, 'acomodate', word.word);
    assert.equal(r.isCorrect, false);
    assert.equal(r.session.canRevealAnswer, false);

    r = evaluateSpellingAttempt(r.session, 'accomodate', word.word);
    assert.equal(r.isCorrect, false);
    assert.equal(r.session.canRevealAnswer, false);

    r = evaluateSpellingAttempt(r.session, 'acommodate', word.word);
    assert.equal(r.isCorrect, false);
    assert.equal(r.session.canRevealAnswer, true);
    console.log('PASS [Vocab 2 & 3]: 3 unsuccessful attempts unlock Show Correct Word.');

    // 4 & 5. Revealing answer requires 3 consecutive entries & mistake resets counter
    s = revealWordAnswer(r.session);
    assert.equal(s.answerRevealed, true);
    assert.equal(s.consecutiveCorrect, 0);

    r = evaluateSpellingAttempt(s, word.word, word.word);
    assert.equal(r.session.consecutiveCorrect, 1);
    assert.equal(r.completed, false);

    // Mistake resets consecutive counter to 0
    r = evaluateSpellingAttempt(r.session, 'wrongword', word.word);
    assert.equal(r.isCorrect, false);
    assert.equal(r.session.consecutiveCorrect, 0);

    // Must complete 3 consecutive again
    s = r.session;
    for (let i = 1; i <= 3; i++) {
      r = evaluateSpellingAttempt({ ...s, lastEvaluatedInput: null }, word.word, word.word);
      s = r.session;
      assert.equal(s.consecutiveCorrect, i);
    }
    assert.equal(s.completed, true);
    console.log('PASS [Vocab 4 & 5]: Reveal requires 3 consecutive entries & mistakes reset counter.');
  }

  // 7 & 8. Revision Room rules (all mastered words added to Revision Room; 1st try completes immediately)
  {
    const cleanWord = VOCABULARY_SEED[0];
    const missedWord = VOCABULARY_SEED[1];

    const cleanProgress = computeUpdatedWordProgress(null, {
      wordId: cleanWord.id,
      mode: 'new',
      attempts: 3,
      incorrectAttempts: 0,
      firstAttemptCorrect: true,
      answerRevealed: false,
    });
    assert.equal(cleanProgress.mastered, true);

    const missedProgress = computeUpdatedWordProgress(null, {
      wordId: missedWord.id,
      mode: 'new',
      attempts: 6,
      incorrectAttempts: 3,
      firstAttemptCorrect: false,
      answerRevealed: true,
    });
    assert.equal(missedProgress.mastered, true);

    const revisionList = selectWordsForTab(
      [cleanWord, missedWord],
      {
        [cleanWord.id]: cleanProgress,
        [missedWord.id]: missedProgress,
      },
      'revision'
    );
    assert.equal(revisionList.some((w) => w.id === cleanWord.id), true);
    assert.equal(revisionList.some((w) => w.id === missedWord.id), true);
    // Missed/weak word should be prioritized first in Revision Room
    assert.equal(revisionList[0].id, missedWord.id);

    // First attempt correct in Revision Room and Weak Words immediately completes
    const revSession = createInitialWordSession(missedWord, 'revision');
    const revOutcome = evaluateSpellingAttempt(revSession, missedWord.word, missedWord.word);
    assert.equal(revOutcome.isCorrect, true);
    assert.equal(revOutcome.completed, true);

    const weakSession = createInitialWordSession(missedWord, 'weak');
    const weakOutcome = evaluateSpellingAttempt(weakSession, missedWord.word, missedWord.word);
    assert.equal(weakOutcome.isCorrect, true);
    assert.equal(weakOutcome.completed, true);

    // Shuffle helper avoids repeating the exact same first word when multiple words exist
    const shuffled = shuffleRevisionQueue([cleanWord, missedWord], cleanWord.id);
    assert.equal(shuffled.length, 2);
    assert.notEqual(shuffled[0].id, cleanWord.id);
    console.log('PASS [Vocab 7 & 8]: Revision Room & Weak Words shuffle start order & complete on 1st try.');

    // Words solved in New Vocabulary must not repeat in Essential or Advanced tabs
    const essentialWord =
      VOCABULARY_SEED.find((w) => w.tier === 'essential') || VOCABULARY_SEED[0];
    const advancedWord =
      VOCABULARY_SEED.find((w) => w.tier === 'advanced') || VOCABULARY_SEED[1];
    const newProgress = {
      [essentialWord.id]: computeUpdatedWordProgress(null, {
        wordId: essentialWord.id,
        mode: 'new',
        attempts: 3,
        incorrectAttempts: 0,
        firstAttemptCorrect: true,
        answerRevealed: false,
      }),
      [advancedWord.id]: computeUpdatedWordProgress(null, {
        wordId: advancedWord.id,
        mode: 'new',
        attempts: 3,
        incorrectAttempts: 0,
        firstAttemptCorrect: true,
        answerRevealed: false,
      }),
    };
    const essentialQueue = selectWordsForTab(VOCABULARY_SEED, newProgress, 'essential');
    const advancedQueue = selectWordsForTab(VOCABULARY_SEED, newProgress, 'advanced');
    assert.equal(essentialQueue.some((w) => w.id === essentialWord.id), false);
    assert.equal(advancedQueue.some((w) => w.id === advancedWord.id), false);
    console.log('PASS [Vocab 9]: Words solved in New Vocabulary do not repeat in Essential or Advanced tabs.');

    // Bookmarked Words tab selects bookmarked words and completes on 1st try like Revision Room
    const bookmarkedQueue = selectWordsForTab(VOCABULARY_SEED, {}, 'bookmarked', [essentialWord.id]);
    assert.equal(bookmarkedQueue.length, 1);
    assert.equal(bookmarkedQueue[0].id, essentialWord.id);
    const bmSession = createInitialWordSession(essentialWord, 'bookmarked');
    assert.equal(bmSession.requiredRepetitions, 1);
    const bmOutcome = evaluateSpellingAttempt(bmSession, essentialWord.word, essentialWord.word);
    assert.equal(bmOutcome.isCorrect, true);
    assert.equal(bmOutcome.completed, true);

    // Mistake in Bookmarked Words falls back to 3 repetitions just like Revision Room
    const bmWrongSession = createInitialWordSession(essentialWord, 'bookmarked');
    const bmWrongOutcome = evaluateSpellingAttempt(bmWrongSession, 'wrongspelling', essentialWord.word);
    assert.equal(bmWrongOutcome.isCorrect, false);
    assert.equal(bmWrongOutcome.session.requiredRepetitions, 3);
    console.log('PASS [Vocab 10]: Bookmarked Words tab filters bookmarked items and behaves like Revision Room.');

    // Review tab selects review-queued words and behaves like Bookmarked / Revision Room
    const reviewQueue = selectWordsForTab(VOCABULARY_SEED, {}, 'review', [advancedWord.id]);
    assert.equal(reviewQueue.length, 1);
    assert.equal(reviewQueue[0].id, advancedWord.id);
    const rvSession = createInitialWordSession(advancedWord, 'review');
    assert.equal(rvSession.requiredRepetitions, 1);
    const rvOutcome = evaluateSpellingAttempt(rvSession, advancedWord.word, advancedWord.word);
    assert.equal(rvOutcome.isCorrect, true);
    assert.equal(rvOutcome.completed, true);

    const rvWrongSession = createInitialWordSession(advancedWord, 'review');
    const rvWrongOutcome = evaluateSpellingAttempt(rvWrongSession, 'wrongspelling', advancedWord.word);
    assert.equal(rvWrongOutcome.isCorrect, false);
    assert.equal(rvWrongOutcome.session.requiredRepetitions, 3);
    console.log('PASS [Vocab 11]: Review tab filters review words and behaves like Bookmarked / Revision Room.');
  }

  // --- GRAMMAR TESTS ---
  // 1. First attempt correct requires 3 total entries, preserves progress on up to 2 mistakes, resets on 3rd mistake
  {
    const gItem = GRAMMAR_SEED[0];
    let gs = createInitialGrammarSession(gItem);
    let gr = evaluateGrammarSessionAttempt(gs, gItem.correctSentence, gItem);
    assert.equal(gr.isCorrect, true);
    assert.equal(gr.completed, false);
    assert.equal(gr.session.consecutiveCorrect, 1);
    assert.equal(gr.session.requiredRepetitions, 3);

    // Up to 2 mistakes after correct 1st try must NOT reset Required entries
    gr = evaluateGrammarSessionAttempt(
      { ...gr.session, lastEvaluatedInput: null },
      'wrong follow up attempt 1',
      gItem
    );
    assert.equal(gr.isCorrect, false);
    assert.equal(gr.session.incorrectAttempts, 1);
    assert.equal(gr.session.consecutiveCorrect, 1);
    assert.equal(gr.session.canRevealAnswer, false);

    gr = evaluateGrammarSessionAttempt(
      { ...gr.session, lastEvaluatedInput: null },
      'wrong follow up attempt 2',
      gItem
    );
    assert.equal(gr.isCorrect, false);
    assert.equal(gr.session.incorrectAttempts, 2);
    assert.equal(gr.session.consecutiveCorrect, 1);
    assert.equal(gr.session.canRevealAnswer, false);

    // Complete remaining 2 correct entries (2/3 -> 3/3)
    gr = evaluateGrammarSessionAttempt(
      { ...gr.session, lastEvaluatedInput: null },
      gItem.acceptedAnswers[0],
      gItem
    );
    assert.equal(gr.isCorrect, true);
    assert.equal(gr.completed, false);
    assert.equal(gr.session.consecutiveCorrect, 2);

    gr = evaluateGrammarSessionAttempt(
      { ...gr.session, lastEvaluatedInput: null },
      gItem.correctSentence,
      gItem
    );
    assert.equal(gr.isCorrect, true);
    assert.equal(gr.completed, true);
    assert.equal(gr.session.consecutiveCorrect, 3);

    // A 3rd mistake after a correct 1st try resets progress and unlocks reveal
    let gs3 = createInitialGrammarSession(gItem);
    gs3 = evaluateGrammarSessionAttempt(gs3, gItem.correctSentence, gItem).session;
    assert.equal(gs3.consecutiveCorrect, 1);
    gs3 = evaluateGrammarSessionAttempt({ ...gs3, lastEvaluatedInput: null }, 'mistake one', gItem).session;
    assert.equal(gs3.consecutiveCorrect, 1);
    gs3 = evaluateGrammarSessionAttempt({ ...gs3, lastEvaluatedInput: null }, 'mistake two', gItem).session;
    assert.equal(gs3.consecutiveCorrect, 1);
    gs3 = evaluateGrammarSessionAttempt({ ...gs3, lastEvaluatedInput: null }, 'mistake three', gItem).session;
    assert.equal(gs3.consecutiveCorrect, 0);
    assert.equal(gs3.canRevealAnswer, true);

    console.log('PASS [Grammar 1]: First-attempt correct requires 3 entries, keeps progress for 2 mistakes, resets on 3rd.');
  }

  // 2, 3, 4. Three failures unlock Show Correct Sentence -> 3 consecutive entries & reset on mistake
  {
    const gItem = GRAMMAR_SEED[1];
    let gs = createInitialGrammarSession(gItem);
    for (let i = 0; i < 3; i++) {
      const res = evaluateGrammarSessionAttempt(
        { ...gs, lastEvaluatedInput: null },
        `wrong attempt ${i}`,
        gItem
      );
      gs = res.session;
    }
    assert.equal(gs.canRevealAnswer, true);
    gs = revealGrammarAnswer(gs);
    assert.equal(gs.answerRevealed, true);

    let res = evaluateGrammarSessionAttempt(gs, gItem.correctSentence, gItem);
    assert.equal(res.session.consecutiveCorrect, 1);
    res = evaluateGrammarSessionAttempt(res.session, 'invalid grammar sentence', gItem);
    assert.equal(res.session.consecutiveCorrect, 0);

    gs = res.session;
    for (let i = 1; i <= 3; i++) {
      res = evaluateGrammarSessionAttempt(
        { ...gs, lastEvaluatedInput: null },
        gItem.correctSentence,
        gItem
      );
      gs = res.session;
    }
    assert.equal(gs.completed, true);
    console.log('PASS [Grammar 2-4]: 3 failures unlock reveal, 3 consecutive required, mistakes reset.');
  }

  // 5. Semantic/punctuation/grammar validation checks
  {
    const complexItem = GRAMMAR_SEED.find((g) => g.category === 'Complex Sentences');
    assert.ok(complexItem);
    // Reject classic error "although ... but"
    const bad = evaluateTranslationLocal(
      'Although online education is convenient, but it cannot replace face-to-face classroom instruction.',
      complexItem
    );
    assert.equal(bad.isCorrect, false);

    // Accept contraction & minor punctuation variation
    const good = evaluateTranslationLocal(
      "Although online education is convenient, it can't replace face-to-face classroom instruction",
      complexItem
    );
    assert.equal(good.isCorrect, true);
    console.log('PASS [Grammar 5]: Rejects "although...but" & accepts valid contraction/punctuation variants.');
  }

  // Verify all 15 grammar categories & >1000 sentences are covered in GRAMMAR_SEED
  {
    const covered = new Set(GRAMMAR_SEED.map((g) => g.category));
    for (const cat of GRAMMAR_CATEGORIES) {
      assert.ok(covered.has(cat), `Missing grammar seed coverage for category: ${cat}`);
    }
    assert.ok(
      GRAMMAR_SEED.length >= 1000,
      `Expected >1000 grammar sentences, got ${GRAMMAR_SEED.length}`
    );
    console.log(`PASS [Dataset]: All 15 grammar categories covered (${GRAMMAR_SEED.length} unique sentences).`);
  }

  // Verify PDF vocabulary counts, deduplication, and source tagging
  {
    assert.equal(SCOREUP_NOUNS.length, 316, 'ScoreUp nouns count must be 316');
    assert.equal(SCOREUP_VERBS.length, 115, 'ScoreUp verbs count must be 115');
    assert.equal(SCOREUP_ADJECTIVES_ADVERBS.length, 69, 'ScoreUp adjectives & adverbs count must be 69');
    assert.equal(MINDDORY_B2_WORDS.length, 2869, 'MindDory B2 word count must be 2869');

    const seen = new Set();
    for (const entry of BASE_VOCABULARY_CATALOG) {
      const k = entry.word.trim().toLowerCase();
      assert.equal(seen.has(k), false, `Duplicate word found in catalog: ${k}`);
      seen.add(k);
    }

    const pdfCount = BASE_VOCABULARY_CATALOG.filter((w) => w.source === 'pdf').length;
    const suppCount = BASE_VOCABULARY_CATALOG.filter((w) => w.source === 'supplemental').length;
    assert.ok(pdfCount >= 2800, `Expected 2800+ PDF words, got ${pdfCount}`);
    assert.ok(suppCount >= 340, `Expected 340+ supplemental words with B2 expansion, got ${suppCount}`);

    for (const item of IELTS_RECENT_B2_WORDS) {
      assert.equal(item.cefrLevel, 'B2', `Expected CEFR B2 for ${item.word}`);
      assert.ok(['essential', 'advanced'].includes(item.tier), `Invalid tier for ${item.word}`);
      assert.ok(item.banglaMeaning && item.englishMeaning && item.ipa && item.ieltsApplication, `Incomplete metadata for ${item.word}`);
      assert.equal(item.synonyms.length, 3, `Expected 3 synonyms for ${item.word}`);
      assert.equal(item.relatedWords.length, 3, `Expected 3 relatedWords for ${item.word}`);
      assert.equal(item.examples.length, 3, `Expected 3 examples for ${item.word}`);
    }

    // Verify 100% metadata completeness across ALL 3,273 catalog words
    for (const entry of BASE_VOCABULARY_CATALOG) {
      assert.ok(entry.banglaMeaning?.trim(), `Missing banglaMeaning for ${entry.word}`);
      assert.ok(entry.englishMeaning?.trim(), `Missing englishMeaning for ${entry.word}`);
      assert.ok(entry.ipa?.trim(), `Missing ipa for ${entry.word}`);
      assert.ok(
        entry.partOfSpeech?.trim() && entry.partOfSpeech !== 'vocabulary',
        `Invalid partOfSpeech (${entry.partOfSpeech}) for ${entry.word}`
      );
      assert.equal((entry.synonyms || []).length, 3, `Expected 3 synonyms for ${entry.word}`);
      assert.equal((entry.relatedWords || []).length, 3, `Expected 3 relatedWords for ${entry.word}`);
      assert.ok((entry.examples || []).length >= 3, `Expected at least 3 examples for ${entry.word}`);
      assert.ok(entry.ieltsApplication?.trim(), `Missing ieltsApplication for ${entry.word}`);
    }

    console.log(
      `PASS [PDF Catalog]: ScoreUp(500) + MindDory(2869) + Recent IELTS B2(${IELTS_RECENT_B2_WORDS.length}) deduplicated into ${BASE_VOCABULARY_CATALOG.length} fully enriched unique entries (${pdfCount} PDF, ${suppCount} Supplemental).`
    );
  }

  // --- TYPING PRACTICE TESTS ---
  {
    // 1. Exact Gross WPM, Accuracy, Net WPM & Word Breakdown calculations
    const target = 'Academic writing improves with steady daily practice.';
    let ts = createInitialTypingSession(target);
    ts = applyTypingInputChange(ts, target);
    assert.equal(ts.completed, true);
    assert.equal(ts.totalErrors, 0);

    // 55 chars in 60s -> Gross WPM = 55/5/1 = 11, Accuracy = 100%, Net WPM = 11
    const metrics = calculateTypingMetrics({
      ...ts,
      elapsedMs: 60000,
    });
    assert.equal(metrics.totalCharactersTyped, target.length);
    assert.equal(metrics.correctCharacters, target.length);
    assert.equal(metrics.incorrectCharacters, 0);
    assert.equal(metrics.missingCharacters, 0);
    assert.equal(metrics.grossWpm, Math.round(target.length / 5));
    assert.equal(metrics.accuracy, 100);
    assert.equal(metrics.netWpm, Math.round(target.length / 5));
    assert.equal(metrics.correctWords, 7);
    assert.equal(metrics.incorrectWords, 0);
    assert.equal(metrics.completionPercentage, 100);

    // 2. Backspace correction & cumulative error preservation + punctuation/capitalization detection
    let errSession = createInitialTypingSession('Hello, IELTS!');
    // Mistype lowercase 'h' (capitalization error), then 'e', 'x' (letter error), then backspace 'x', finish cleanly
    errSession = applyTypingInputChange(errSession, 'h');
    errSession = applyTypingInputChange(errSession, 'he');
    errSession = applyTypingInputChange(errSession, 'hex');
    assert.equal(errSession.totalErrors, 2);
    assert.equal(errSession.capitalizationErrors, 1);

    // Backspace removes 'x' (buffer errors drop, totalErrors stays 2)
    errSession = applyTypingInputChange(errSession, 'he');
    errSession = applyTypingInputChange(errSession, 'hello. IELTS!');
    assert.equal(errSession.punctuationErrors, 1); // '.' instead of ','
    const errMetrics = calculateTypingMetrics({ ...errSession, elapsedMs: 30000 });
    assert.equal(errMetrics.incorrectCharacters, 2); // 'h' and '.'
    assert.equal(errMetrics.totalErrors, 3); // 'h', 'x', '.'
    assert.ok(errMetrics.accuracy < 100);
    assert.ok(errMetrics.netWpm <= errMetrics.grossWpm);

    // 3. Feedback, levels, summary & passage coverage
    assert.equal(getTypingLevel(0, 0).label, 'Starter');
    assert.equal(getTypingLevel(72, 96).label, 'Exam Ready (Pro)');
    assert.equal(formatDurationClock(125), '02:05');

    const fb = generatePerformanceFeedback(
      { ...errMetrics, totalErrors: 15, punctuationErrors: 3, completionPercentage: 80 },
      60
    );
    assert.ok(fb.length >= 2);

    const summary = computeTypingHistorySummary([
      { netWpm: 40, accuracy: 92, duration: 60 },
      { netWpm: 50, accuracy: 98, duration: 180 },
    ]);
    assert.equal(summary.totalTests, 2);
    assert.equal(summary.highestWpm, 50);
    assert.equal(summary.averageWpm, 45);
    assert.equal(summary.averageAccuracy, 95);
    assert.equal(summary.totalPracticeSeconds, 240);

    for (const cat of TYPING_CATEGORIES) {
      for (const diff of TYPING_DIFFICULTIES) {
        const count = TYPING_PASSAGES.filter(
          (p) => p.category === cat.id && p.difficulty === diff.id
        ).length;
        assert.ok(count >= 2, `Expected >=2 typing passages for ${cat.id}/${diff.id}, got ${count}`);
      }
    }
    for (const p of TYPING_PASSAGES) {
      assert.equal(/[^\x20-\x7E]/.test(p.text), false, `Non-ASCII character in passage ${p.id}`);
    }

    console.log(
      `PASS [Typing]: WPM/Accuracy calculations, Backspace error logging, feedback, and ${TYPING_PASSAGES.length} IELTS passages verified.`
    );
  }

  // --- READING SYNONYMS TESTS ---
  {
    assert.equal(READING_SYNONYM_CATEGORIES.length, 20, 'Expected 20 reading synonym categories');
    assert.equal(READING_SYNONYMS.length, 200, 'Expected 200 numbered reading synonym entries');

    const totalSyns = READING_SYNONYMS.reduce((sum, item) => sum + item.synonyms.length, 0);
    assert.equal(totalSyns, 757, `Expected 757 total synonym phrases, got ${totalSyns}`);

    for (const cat of READING_SYNONYM_CATEGORIES) {
      const catCount = READING_SYNONYMS.filter((item) => item.category === cat).length;
      assert.equal(catCount, 10, `Expected 10 entries in category ${cat}, got ${catCount}`);
    }

    READING_SYNONYMS.forEach((item, idx) => {
      assert.equal(item.number, idx + 1, `Expected sequential number ${idx + 1} for ${item.word}`);
      assert.ok(item.bangla?.trim(), `Missing Bangla for ${item.word}`);
      assert.ok(item.readingCue?.trim(), `Missing readingCue for ${item.word}`);
      assert.ok(item.synonyms.length > 0, `Missing synonyms for ${item.word}`);
    });

    const filtered = filterSynonymEntries(READING_SYNONYMS, {
      category: 'Common Verbs',
      query: 'escalate',
    });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].word, 'increase');

    const bookmarkedOnly = filterSynonymEntries(READING_SYNONYMS, {
      statusFilter: 'bookmarked',
      bookmarkedIds: ['rs-1', 'rs-2'],
    });
    assert.equal(bookmarkedOnly.length, 2);

    const forwardQ = buildSynonymQuizQuestion(READING_SYNONYMS[0], READING_SYNONYMS, {
      direction: 'forward',
    });
    assert.equal(forwardQ.options.length, 4);
    assert.ok(forwardQ.options.includes(forwardQ.correctAnswer));
    assert.ok(READING_SYNONYMS[0].synonyms.includes(forwardQ.correctAnswer));

    const reverseQ = buildSynonymQuizQuestion(READING_SYNONYMS[0], READING_SYNONYMS, {
      direction: 'reverse',
    });
    assert.equal(reverseQ.options.length, 4);
    assert.equal(reverseQ.correctAnswer, 'increase');
    assert.ok(reverseQ.options.includes('increase'));

    const selfCheck = evaluateSynonymTypedAnswer(READING_SYNONYMS[0], 'increase');
    assert.equal(selfCheck.isCorrect, false);
    assert.equal(selfCheck.matchedKeywordItself, true);

    const goodCheck = evaluateSynonymTypedAnswer(READING_SYNONYMS[0], 'SurGe!');
    assert.equal(goodCheck.isCorrect, true);
    assert.equal(goodCheck.matchedSynonym, 'surge');

    console.log(
      `PASS [Reading Synonyms]: ${READING_SYNONYM_CATEGORIES.length} categories, ${READING_SYNONYMS.length} entries (${totalSyns} synonyms), quiz & typed recall verified.`
    );
  }

  // --- WRITING TOOLS (SPELL, GRAMMAR, TRANSLATE) TESTS ---
  {
    const spellRes = checkSpellingLocal('Students recieve usefull seperate enviroment feedback.');
    assert.equal(spellRes.misspelledCount, 4);
    assert.ok(spellRes.issues[0].suggestions.includes('receive'));
    assert.equal(spellRes.fixedText, 'Students receive useful separate environment feedback.');

    const cleanSpell = checkSpellingLocal('Academic writing improves with steady practice.');
    assert.equal(cleanSpell.misspelledCount, 0);

    const gramRes = checkGrammarLocal('Although he studied hard, but i saw a apple on the the table.');
    assert.ok(gramRes.issues.length >= 4);
    assert.ok(!/\bbut\b/i.test(gramRes.correctedText));
    assert.ok(/\bI saw an apple on the table\./.test(gramRes.correctedText));

    assert.equal(detectDominantScript('Environment protection matters'), 'en');
    assert.equal(detectDominantScript('পরিবেশ রক্ষা করা জরুরি'), 'bn');

    const enToBn = lookupLocalTranslation('increase', 'en-to-bn');
    assert.ok(enToBn && enToBn.translatedText.length > 0);

    const bnToEn = lookupLocalTranslation(GRAMMAR_SEED[0].banglaSentence, 'bn-to-en');
    assert.equal(bnToEn?.translatedText, GRAMMAR_SEED[0].correctSentence);

    console.log(
      'PASS [Writing Tools]: Local spell checker, grammar checker rules, script detection, and En<->Bn catalog fallback verified.'
    );
  }

  console.log('\nALL ACCEPTANCE TESTS PASSED SUCCESSFULLY.');
}

runTests();
