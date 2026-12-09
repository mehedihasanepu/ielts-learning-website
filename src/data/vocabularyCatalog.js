import { SCOREUP_NOUNS } from './scoreupNouns.js';
import { SCOREUP_VERBS, SCOREUP_ADJECTIVES_ADVERBS } from './scoreupVerbsAndAdj.js';
import { MINDDORY_B2_WORDS } from './minddoryB2Words.js';
import { VOCABULARY_SEED } from './vocabularySeed.js';
import { IELTS_RECENT_B2_WORDS } from './ieltsRecentB2Words.js';
import { VOCABULARY_ENRICHMENTS } from './vocabularyEnrichment.js';
import { VOCAB_FULL_ENRICHMENTS } from './vocabFullEnrichments.js';

function inferPosFromWord(word) {
  if (
    word.endsWith('tion') ||
    word.endsWith('sion') ||
    word.endsWith('ment') ||
    word.endsWith('ness') ||
    word.endsWith('ity') ||
    word.endsWith('ance') ||
    word.endsWith('ence') ||
    word.endsWith('ism') ||
    word.endsWith('ist')
  ) {
    return 'noun';
  }
  if (word.endsWith('ly')) return 'adverb';
  if (
    word.endsWith('ous') ||
    word.endsWith('ive') ||
    word.endsWith('able') ||
    word.endsWith('ible') ||
    word.endsWith('al') ||
    word.endsWith('ic') ||
    word.endsWith('ful') ||
    word.endsWith('less')
  ) {
    return 'adjective';
  }
  if (
    word.endsWith('ize') ||
    word.endsWith('ise') ||
    word.endsWith('ate') ||
    word.endsWith('ify')
  ) {
    return 'verb';
  }
  return 'vocabulary';
}

function classifyMinddoryTier(word) {
  const lower = word.toLowerCase();
  const hasComplexCluster =
    /(ph|gh|qu|psych|gn|kn|rh|ae|oe|ei|ie|ough|augh|sc|cc|ss|mm|nn|rr|x|z)/i.test(
      lower
    );
  const hasAcademicPrefixOrSuffix =
    /^(anti|counter|de|dis|hyper|inter|micro|mis|multi|non|over|pre|sub|super|trans|un|under)/i.test(
      lower
    ) ||
    /(ology|graphy|isation|ization|itious|aceous|aneous|escence|ibility|ability)$/i.test(
      lower
    );

  if (lower.length >= 10 || (lower.length >= 8 && (hasComplexCluster || hasAcademicPrefixOrSuffix))) {
    return 'advanced';
  }
  return 'essential';
}

function makeWordId(word) {
  return `vocab-${word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
}

/**
 * Builds the deduplicated primary vocabulary catalog:
 * 1. ScoreUp PRO 500 high-frequency IELTS B2 words (source: 'pdf', tier: 'essential')
 * 2. MindDory 2,869 CEFR B2 words (source: 'pdf', merged without duplicating ScoreUp words)
 * 3. Curated supplemental B2 IELTS Academic words (source: 'supplemental' if not in PDFs,
 *    or enriched onto matching PDF entries without duplicating).
 */
export function buildVocabularyCatalog() {
  const catalogMap = new Map();

  // Helper to upsert by lowercase word key
  const allScoreUp = [
    ...SCOREUP_NOUNS,
    ...SCOREUP_VERBS,
    ...SCOREUP_ADJECTIVES_ADVERBS,
  ];

  // 1. Add ScoreUp PRO 500 words first (highest IELTS frequency priority)
  for (const item of allScoreUp) {
    const key = item.word.trim().toLowerCase();
    if (!key) continue;
    catalogMap.set(key, {
      id: makeWordId(key),
      word: item.word.trim(),
      banglaMeaning: '',
      englishMeaning: item.meaning,
      partOfSpeech: item.pos,
      ipa: '',
      cefrLevel: 'B2',
      tier: 'essential',
      priorityRank: 1, // Top 500 frequent IELTS B2
      source: 'pdf',
      sourceReference: 'ScoreUp PRO IELTS B2 Word list (500)',
      synonyms: [],
      relatedWords: [],
      examples: item.example ? [item.example] : [],
      ieltsApplication:
        'High-frequency IELTS B2 word from the ScoreUp PRO 500 list — suitable for IELTS Academic Writing & Speaking.',
    });
  }

  // 2. Merge MindDory 2,869 CEFR B2 words without duplicating ScoreUp entries
  for (const rawWord of MINDDORY_B2_WORDS) {
    const cleaned = rawWord.trim();
    const key = cleaned.toLowerCase();
    if (!key) continue;

    if (catalogMap.has(key)) {
      const existing = catalogMap.get(key);
      if (!existing.sourceReference.includes('MindDory')) {
        existing.sourceReference = `${existing.sourceReference} + MindDory CEFR B2`;
      }
      continue;
    }

    catalogMap.set(key, {
      id: makeWordId(key),
      word: cleaned,
      banglaMeaning: '',
      englishMeaning: '',
      partOfSpeech: inferPosFromWord(key),
      ipa: '',
      cefrLevel: 'B2',
      tier: classifyMinddoryTier(key),
      priorityRank: 2,
      source: 'pdf',
      sourceReference: 'MindDory English B2 Vocabulary List (2,869)',
      synonyms: [],
      relatedWords: [],
      examples: [],
      ieltsApplication: '',
    });
  }

  // 3. Merge curated IELTS Academic enrichment & supplemental words
  const supplementalSets = [...VOCABULARY_SEED, ...IELTS_RECENT_B2_WORDS];
  for (const seed of supplementalSets) {
    const key = seed.word.trim().toLowerCase();
    if (!key) continue;

    if (catalogMap.has(key)) {
      const existing = catalogMap.get(key);
      const mergedExamples = Array.from(
        new Set([...(existing.examples || []), ...(seed.examples || [])])
      );
      catalogMap.set(key, {
        ...existing,
        banglaMeaning: seed.banglaMeaning || existing.banglaMeaning,
        englishMeaning: seed.englishMeaning || existing.englishMeaning,
        partOfSpeech: seed.partOfSpeech || existing.partOfSpeech,
        ipa: seed.ipa || existing.ipa,
        tier: seed.tier || existing.tier,
        synonyms: seed.synonyms?.length ? seed.synonyms : existing.synonyms,
        relatedWords: seed.relatedWords?.length
          ? seed.relatedWords
          : existing.relatedWords,
        examples: mergedExamples,
        ieltsApplication: seed.ieltsApplication || existing.ieltsApplication,
      });
    } else {
      catalogMap.set(key, {
        ...seed,
        priorityRank: 3,
      });
    }
  }

  // 4. Apply full batch enrichments and curated Bangla / IPA / synonym / IELTS enrichments
  const applyEnrichmentMap = (enrichmentMap, preferExtraEnglish = false) => {
    for (const [wordKey, extra] of Object.entries(enrichmentMap)) {
      const key = wordKey.trim().toLowerCase();
      if (!catalogMap.has(key)) continue;
      const existing = catalogMap.get(key);
      const mergedExamples = Array.from(
        new Set([...(existing.examples || []), ...(extra.examples || [])])
      ).slice(0, 3);
      const resolvedPos =
        extra.partOfSpeech &&
        (!existing.partOfSpeech ||
          existing.partOfSpeech === 'vocabulary' ||
          existing.partOfSpeech !== extra.partOfSpeech)
          ? extra.partOfSpeech
          : existing.partOfSpeech;
      catalogMap.set(key, {
        ...existing,
        partOfSpeech: resolvedPos || existing.partOfSpeech,
        banglaMeaning: extra.banglaMeaning || existing.banglaMeaning,
        englishMeaning: preferExtraEnglish
          ? extra.englishMeaning || existing.englishMeaning
          : existing.englishMeaning || extra.englishMeaning,
        ipa: extra.ipa || existing.ipa,
        synonyms: extra.synonyms?.length ? extra.synonyms.slice(0, 3) : existing.synonyms,
        relatedWords: extra.relatedWords?.length
          ? extra.relatedWords.slice(0, 3)
          : existing.relatedWords,
        examples: mergedExamples,
        ieltsApplication: extra.ieltsApplication || existing.ieltsApplication,
      });
    }
  };

  applyEnrichmentMap(VOCAB_FULL_ENRICHMENTS, false);
  applyEnrichmentMap(VOCABULARY_ENRICHMENTS, false);

  return Array.from(catalogMap.values());
}

export const BASE_VOCABULARY_CATALOG = buildVocabularyCatalog();
