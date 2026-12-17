/**
 * Pure client/server-shared engine for the IELTS Language Tools page:
 * 1. Simple Spell Checker (vocabulary catalog + core dictionary + morphological stemmer + Levenshtein suggestions)
 * 2. Local Grammar Checker (rule-based IELTS ESL checks with exact offsets & 1-click fixes)
 * 3. Bilingual En <-> Bn local catalog lookup fallback
 */

import { BASE_VOCABULARY_CATALOG } from '../data/vocabularyCatalog.js';
import { GRAMMAR_SEED } from '../data/grammarSeed.js';
import { READING_SYNONYMS } from '../data/readingSynonyms.js';

export const COMMON_MISSPELLINGS = {
  recieve: ['receive'],
  recieved: ['received'],
  seperate: ['separate'],
  definately: ['definitely'],
  occured: ['occurred'],
  occurence: ['occurrence'],
  untill: ['until'],
  wich: ['which'],
  thier: ['their'],
  teh: ['the'],
  enviroment: ['environment'],
  enviromental: ['environmental'],
  goverment: ['government'],
  tecnology: ['technology'],
  technolgy: ['technology'],
  develope: ['develop'],
  developement: ['development'],
  accomodate: ['accommodate'],
  acheive: ['achieve'],
  beleive: ['believe'],
  calender: ['calendar'],
  collegue: ['colleague'],
  commited: ['committed'],
  concious: ['conscious'],
  existance: ['existence'],
  foriegn: ['foreign'],
  grammer: ['grammar'],
  independant: ['independent'],
  knowlege: ['knowledge'],
  neccessary: ['necessary'],
  necesary: ['necessary'],
  noticable: ['noticeable'],
  occassion: ['occasion'],
  persue: ['pursue'],
  posession: ['possession'],
  priviledge: ['privilege'],
  publically: ['publicly'],
  recomend: ['recommend'],
  reccomend: ['recommend'],
  refered: ['referred'],
  succesful: ['successful'],
  sucessful: ['successful'],
  tommorow: ['tomorrow'],
  tomorow: ['tomorrow'],
  truely: ['truly'],
  writting: ['writing'],
  langauge: ['language'],
  benifit: ['benefit'],
  benificial: ['beneficial'],
  resposible: ['responsible'],
  responsiblity: ['responsibility'],
  oppurtunity: ['opportunity'],
  oppertunity: ['opportunity'],
  importent: ['important'],
  studing: ['studying'],
  becuase: ['because'],
  beacuse: ['because'],
  althought: ['although'],
  probabaly: ['probably'],
  probaly: ['probably'],
  diffrent: ['different'],
  diferent: ['different'],
  effecient: ['efficient'],
  exampel: ['example'],
  explaination: ['explanation'],
  freind: ['friend'],
  happend: ['happened'],
  immediatly: ['immediately'],
  intresting: ['interesting'],
  maintainance: ['maintenance'],
  peopel: ['people'],
  peoples: ['people'],
  phychology: ['psychology'],
  questionaire: ['questionnaire'],
  realy: ['really'],
  relevent: ['relevant'],
  sentance: ['sentence'],
  similiar: ['similar'],
  speling: ['spelling'],
  speeling: ['spelling'],
  strenght: ['strength'],
  therefor: ['therefore'],
  togather: ['together'],
  understnd: ['understand'],
  unfortunatly: ['unfortunately'],
  usefull: ['useful'],
  vacum: ['vacuum'],
  wheather: ['whether', 'weather'],
  wether: ['whether', 'weather'],
  woudl: ['would'],
  shoudl: ['should'],
  coudl: ['could'],
};

const CORE_COMMON_WORDS = [
  'a', 'an', 'the', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'his', 'its', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs',
  'this', 'that', 'these', 'those', 'who', 'whom', 'whose', 'which', 'what', 'where', 'when', 'why', 'how',
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'having', 'do', 'does', 'did', 'done', 'doing',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'and', 'or', 'but', 'nor', 'so', 'yet', 'for', 'if', 'unless', 'until', 'till', 'while', 'whilst',
  'although', 'though', 'even', 'because', 'since', 'as', 'whereas', 'therefore', 'however', 'moreover',
  'furthermore', 'nevertheless', 'nonetheless', 'consequently', 'meanwhile', 'instead', 'otherwise',
  'in', 'on', 'at', 'to', 'from', 'by', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'under', 'over', 'again', 'further', 'then', 'once',
  'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'others', 'some',
  'such', 'no', 'not', 'only', 'own', 'same', 'than', 'too', 'very', 'just', 'also', 'already', 'still',
  'always', 'often', 'sometimes', 'never', 'usually', 'generally', 'typically', 'frequently', 'rarely',
  'yes', 'ok', 'okay', 'well', 'now', 'today', 'yesterday', 'tomorrow', 'soon', 'early', 'late',
  'good', 'better', 'best', 'bad', 'worse', 'worst', 'big', 'large', 'small', 'little', 'long', 'short',
  'high', 'low', 'new', 'old', 'young', 'great', 'right', 'wrong', 'true', 'false', 'real', 'sure',
  'first', 'second', 'third', 'last', 'next', 'many', 'much', 'several', 'every', 'everyone', 'everybody',
  'everything', 'someone', 'somebody', 'something', 'anyone', 'anybody', 'anything', 'nobody', 'nothing',
  'none', 'neither', 'either', 'enough', 'less', 'least', 'fewer', 'fewest',
  'go', 'goes', 'going', 'went', 'gone', 'come', 'comes', 'coming', 'came',
  'get', 'gets', 'getting', 'got', 'gotten', 'make', 'makes', 'making', 'made',
  'know', 'knows', 'knowing', 'knew', 'known', 'think', 'thinks', 'thinking', 'thought',
  'take', 'takes', 'taking', 'took', 'taken', 'see', 'sees', 'seeing', 'saw', 'seen',
  'say', 'says', 'saying', 'said', 'tell', 'tells', 'telling', 'told',
  'give', 'gives', 'giving', 'gave', 'given', 'find', 'finds', 'finding', 'found',
  'feel', 'feels', 'feeling', 'felt', 'become', 'becomes', 'becoming', 'became',
  'leave', 'leaves', 'leaving', 'left', 'put', 'puts', 'putting',
  'mean', 'means', 'meaning', 'meant', 'keep', 'keeps', 'keeping', 'kept',
  'let', 'lets', 'letting', 'begin', 'begins', 'beginning', 'began', 'begun',
  'seem', 'seems', 'seeming', 'seemed', 'help', 'helps', 'helping', 'helped',
  'talk', 'talks', 'talking', 'talked', 'turn', 'turns', 'turning', 'turned',
  'start', 'starts', 'starting', 'started', 'show', 'shows', 'showing', 'showed', 'shown',
  'hear', 'hears', 'hearing', 'heard', 'play', 'plays', 'playing', 'played',
  'run', 'runs', 'running', 'ran', 'move', 'moves', 'moving', 'moved',
  'like', 'likes', 'liking', 'liked', 'live', 'lives', 'living', 'lived',
  'believe', 'believes', 'believing', 'believed', 'hold', 'holds', 'holding', 'held',
  'bring', 'brings', 'bringing', 'brought', 'happen', 'happens', 'happening', 'happened',
  'write', 'writes', 'writing', 'wrote', 'written', 'read', 'reads', 'reading',
  'speak', 'speaks', 'speaking', 'spoke', 'spoken', 'learn', 'learns', 'learning', 'learned', 'learnt',
  'study', 'studies', 'studying', 'studied', 'understand', 'understands', 'understanding', 'understood',
  'use', 'uses', 'using', 'used', 'work', 'works', 'working', 'worked',
  'need', 'needs', 'needing', 'needed', 'want', 'wants', 'wanting', 'wanted',
  'try', 'tries', 'trying', 'tried', 'ask', 'asks', 'asking', 'asked',
  'man', 'men', 'woman', 'women', 'child', 'children', 'person', 'people', 'student', 'students',
  'teacher', 'teachers', 'country', 'countries', 'city', 'cities', 'world', 'life', 'lives',
  'year', 'years', 'month', 'months', 'week', 'weeks', 'day', 'days', 'hour', 'hours', 'minute', 'minutes',
  'way', 'ways', 'thing', 'things', 'time', 'times', 'place', 'places', 'problem', 'problems',
  'solution', 'solutions', 'reason', 'reasons', 'result', 'results', 'fact', 'facts', 'idea', 'ideas',
  'english', 'bengali', 'bangla', 'bangladesh', 'dhaka', 'ielts', 'academic', 'university', 'internet',
  'percent', 'percentage', 'online', 'offline', 'grammar', 'spelling', 'vocabulary', 'sentence', 'paragraph',
  'essay', 'hello', 'please', 'thank', 'thanks', 'sorry', 'welcome',
];

const CONTRACTION_BASE_WORDS = new Set([
  "i'm", "i've", "i'll", "i'd", "you're", "you've", "you'll", "you'd",
  "he's", "he'll", "he'd", "she's", "she'll", "she'd", "it's", "it'll",
  "we're", "we've", "we'll", "we'd", "they're", "they've", "they'll", "they'd",
  "that's", "there's", "here's", "what's", "who's", "where's", "when's", "how's",
  "isn't", "aren't", "wasn't", "weren't", "don't", "doesn't", "didn't",
  "can't", "couldn't", "won't", "wouldn't", "shan't", "shouldn't", "mustn't",
  "hasn't", "haven't", "hadn't", "let's", "cannot",
]);

let cachedDictionary = null;
let cachedWordList = null;

function buildDictionary() {
  if (cachedDictionary) return cachedDictionary;

  const set = new Set(CORE_COMMON_WORDS);
  for (const c of CONTRACTION_BASE_WORDS) set.add(c);

  const addPhraseTokens = (phrase) => {
    if (!phrase) return;
    const matches = String(phrase).toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g);
    if (!matches) return;
    for (const token of matches) {
      if (token.length >= 2 || token === 'a' || token === 'i') {
        set.add(token);
      }
    }
  };

  for (const entry of BASE_VOCABULARY_CATALOG) {
    addPhraseTokens(entry.word);
    for (const syn of entry.synonyms || []) addPhraseTokens(syn);
    for (const rel of entry.relatedWords || []) addPhraseTokens(rel);
    for (const ex of entry.examples || []) addPhraseTokens(ex);
  }

  for (const item of GRAMMAR_SEED) {
    addPhraseTokens(item.correctSentence);
  }

  for (const item of READING_SYNONYMS) {
    addPhraseTokens(item.word);
    for (const syn of item.synonyms || []) addPhraseTokens(syn);
  }

  cachedDictionary = set;
  cachedWordList = Array.from(set);
  return cachedDictionary;
}

export function isKnownEnglishWord(rawWord) {
  const dict = buildDictionary();
  const w = String(rawWord || '').toLowerCase().trim();
  if (!w) return true;
  if (COMMON_MISSPELLINGS[w]) return false;
  if (dict.has(w)) return true;

  // Handle possessive 's / s'
  if (w.endsWith("'s") && w.length > 3) {
    return isKnownEnglishWord(w.slice(0, -2));
  }
  if (w.endsWith("s'") && w.length > 3) {
    return isKnownEnglishWord(w.slice(0, -1));
  }

  // Handle hyphenated words
  if (w.includes('-')) {
    const parts = w.split('-').filter(Boolean);
    if (parts.length > 1 && parts.every((p) => isKnownEnglishWord(p))) {
      return true;
    }
  }

  // Common productive prefixes
  for (const prefix of ['un', 're', 'dis', 'non', 'over', 'under', 'mis', 'pre']) {
    if (w.startsWith(prefix) && w.length > prefix.length + 3 && dict.has(w.slice(prefix.length))) {
      return true;
    }
  }

  // Regular plural & inflection rules from dictionary stems
  if (w.endsWith('ies') && w.length > 4 && dict.has(`${w.slice(0, -3)}y`)) return true;
  if (w.endsWith('ves') && w.length > 4 && (dict.has(`${w.slice(0, -3)}f`) || dict.has(`${w.slice(0, -3)}fe`))) return true;
  if (w.endsWith('es') && w.length > 3 && dict.has(w.slice(0, -2))) return true;
  if (w.endsWith('s') && w.length > 2 && !w.endsWith('ss') && dict.has(w.slice(0, -1))) return true;

  if (w.endsWith('ied') && w.length > 4 && dict.has(`${w.slice(0, -3)}y`)) return true;
  if (w.endsWith('ed') && w.length > 3) {
    const base = w.slice(0, -2);
    if (dict.has(base) || dict.has(`${base}e`)) return true;
    if (base.length >= 3 && base[base.length - 1] === base[base.length - 2] && dict.has(base.slice(0, -1))) {
      return true;
    }
  }

  if (w.endsWith('ing') && w.length > 4) {
    const base = w.slice(0, -3);
    if (dict.has(base) || dict.has(`${base}e`) || (w.length > 5 && base.endsWith('y') && dict.has(`${base.slice(0, -1)}ie`))) {
      return true;
    }
    if (base.length >= 3 && base[base.length - 1] === base[base.length - 2] && dict.has(base.slice(0, -1))) {
      return true;
    }
  }

  if (w.endsWith('ily') && w.length > 4 && dict.has(`${w.slice(0, -3)}y`)) return true;
  if (w.endsWith('ly') && w.length > 3 && (dict.has(w.slice(0, -2)) || dict.has(`${w.slice(0, -2)}e`))) return true;
  if (w.endsWith('er') && w.length > 3 && (dict.has(w.slice(0, -2)) || dict.has(`${w.slice(0, -2)}e`))) return true;
  if (w.endsWith('est') && w.length > 4 && (dict.has(w.slice(0, -3)) || dict.has(`${w.slice(0, -3)}e`))) return true;
  if (w.endsWith('ness') && w.length > 5 && dict.has(w.slice(0, -4))) return true;
  if (w.endsWith('ment') && w.length > 5 && dict.has(w.slice(0, -4))) return true;

  return false;
}

function editDistanceLimited(a, b, maxDist = 2) {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const m = a.length;
  const n = b.length;
  const prev = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i += 1) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      curr.push(val);
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= n; j += 1) prev[j] = curr[j];
  }

  return prev[n];
}

function matchCase(original, suggestion) {
  if (!suggestion) return suggestion;
  if (original === original.toUpperCase() && original.length > 1) {
    return suggestion.toUpperCase();
  }
  if (original[0] === original[0].toUpperCase()) {
    return suggestion[0].toUpperCase() + suggestion.slice(1);
  }
  return suggestion;
}

export function getSpellingSuggestions(rawWord, limit = 4) {
  buildDictionary();
  const w = String(rawWord || '').toLowerCase().trim();
  if (!w) return [];

  const direct = COMMON_MISSPELLINGS[w] ? [...COMMON_MISSPELLINGS[w]] : [];
  const candidates = [];

  for (const dictWord of cachedWordList) {
    if (direct.includes(dictWord)) continue;
    const dist = editDistanceLimited(w, dictWord, 2);
    if (dist <= 2) {
      const prefixBonus = dictWord[0] === w[0] ? -0.25 : 0;
      candidates.push({ word: dictWord, score: dist + prefixBonus + Math.abs(dictWord.length - w.length) * 0.05 });
    }
  }

  candidates.sort((a, b) => a.score - b.score || a.word.localeCompare(b.word));

  const merged = [...direct];
  for (const c of candidates) {
    if (!merged.includes(c.word)) {
      merged.push(c.word);
      if (merged.length >= limit) break;
    }
  }
  return merged.slice(0, limit).map((s) => matchCase(rawWord, s));
}

/**
 * Checks spelling of an English text locally.
 */
export function checkSpellingLocal(text) {
  const source = String(text || '');
  if (!source.trim()) {
    return { wordCount: 0, misspelledCount: 0, issues: [], fixedText: source };
  }

  buildDictionary();
  const regex = /\b[A-Za-z]+(?:'[A-Za-z]+)?\b/g;
  const issues = [];
  let wordCount = 0;
  let match;

  while ((match = regex.exec(source)) !== null) {
    const token = match[0];
    wordCount += 1;

    // Ignore all-caps acronyms of length <= 4 (e.g. UK, USA, IELTS) unless longer
    if (token === token.toUpperCase() && token.length <= 5) {
      continue;
    }

    // Ignore proper nouns in mid-sentence? No, still check unless capitalized inside sentence and > 2 chars?
    // Actually in a spell checker, flag unknown capitalized words too unless they are standard words.
    if (isKnownEnglishWord(token)) {
      continue;
    }

    const suggestions = getSpellingSuggestions(token, 4);
    issues.push({
      id: `sp-${match.index}-${token}`,
      word: token,
      cleanWord: token.toLowerCase(),
      start: match.index,
      end: match.index + token.length,
      suggestions,
      note: suggestions.length
        ? `Did you mean "${suggestions[0]}"?`
        : 'Word not found in IELTS academic & core dictionary.',
    });
  }

  const fixPairs = issues
    .filter((i) => i.suggestions.length > 0)
    .map((i) => ({ start: i.start, end: i.end, replacement: i.suggestions[0] }));

  return {
    wordCount,
    misspelledCount: issues.length,
    issues,
    fixedText: applyTextFixes(source, fixPairs),
  };
}

export function applyTextFixes(source, replacements) {
  const sorted = [...(replacements || [])].sort((a, b) => b.start - a.start);
  let output = String(source || '');
  let lastStart = Infinity;

  for (const item of sorted) {
    if (item.end <= lastStart && item.start >= 0 && item.end <= output.length) {
      output = output.slice(0, item.start) + item.replacement + output.slice(item.end);
      lastStart = item.start;
    }
  }
  return output;
}

/**
 * Rule-based local grammar checker catching frequent IELTS & ESL errors with exact offsets.
 */
export function checkGrammarLocal(text) {
  const source = String(text || '');
  if (!source.trim()) {
    return { issues: [], correctedText: source, summary: 'Enter English text to inspect grammar.' };
  }

  const issues = [];
  const addIssue = (start, end, original, suggestion, category, explanation) => {
    issues.push({
      id: `gr-${start}-${end}-${category}`,
      start,
      end,
      original,
      suggestion,
      category,
      explanation,
    });
  };

  // 1. Lowercase standalone pronoun 'i' / i'm / i've / i'll / i'd
  for (const m of source.matchAll(/(^|[^A-Za-z0-9'])(i(?:'m|'ve|'ll|'d)?)(?![A-Za-z0-9'])/g)) {
    const token = m[2];
    const start = m.index + m[1].length;
    addIssue(
      start,
      start + token.length,
      token,
      'I' + token.slice(1),
      'Capitalization',
      'Always capitalize the pronoun "I" in English.'
    );
  }

  // 2. Sentence-start lowercase letter
  for (const m of source.matchAll(/(^|[.!?]\s+)([a-z][a-z']*)/g)) {
    const token = m[2];
    if (token === 'i' || token.startsWith("i'")) continue; // handled above
    const start = m.index + m[1].length;
    addIssue(
      start,
      start + token.length,
      token,
      token[0].toUpperCase() + token.slice(1),
      'Capitalization',
      'Start every sentence with a capital letter.'
    );
  }

  // 3. Repeated consecutive words ("the the", "is is")
  for (const m of source.matchAll(/\b([A-Za-z]+)\s+\1\b/gi)) {
    const word = m[1].toLowerCase();
    if (word === 'had' || word === 'that') continue;
    addIssue(
      m.index,
      m.index + m[0].length,
      m[0],
      m[1],
      'Repeated Word',
      `Duplicate word "${m[1]}" appears twice in a row.`
    );
  }

  // 4. Double conjunction "although/though/even though ... ,? but"
  for (const m of source.matchAll(/\b(?:although|even though|though)\b[^.!?]{3,100}?,?\s+\b(but|yet)\b\s*/gi)) {
    const conjWord = m[1];
    const relIdx = m[0].lastIndexOf(conjWord);
    const start = m.index + relIdx;
    addIssue(
      start,
      start + conjWord.length,
      conjWord,
      '',
      'Conjunction Error',
      `Do not use "${conjWord}" in the same sentence after "although / though / even though".`
    );
  }

  // 5. Article a / an mismatches
  const A_SPECIAL_AN = new Set(['hour', 'hours', 'honest', 'honor', 'honour', 'heir']);
  const AN_SPECIAL_A = /^(?:uni(?:versit|que|form|on|t)|euro|use(?:ful|r|less)|one-)/i;
  for (const m of source.matchAll(/\b(a|an)\s+([A-Za-z]+)\b/gi)) {
    const article = m[1];
    const nextWord = m[2];
    const lowerNext = nextWord.toLowerCase();
    const startsVowel = /^[aeiou]/i.test(nextWord);
    const needsAn = (startsVowel && !AN_SPECIAL_A.test(nextWord)) || A_SPECIAL_AN.has(lowerNext);
    const articleLower = article.toLowerCase();

    if (articleLower === 'a' && needsAn) {
      const rep = article === 'A' ? 'An' : 'an';
      addIssue(
        m.index,
        m.index + m[0].length,
        m[0],
        `${rep} ${nextWord}`,
        'Article Usage',
        `Use "${rep}" before "${nextWord}" because it begins with a vowel sound.`
      );
    } else if (articleLower === 'an' && !needsAn) {
      const rep = article === 'An' ? 'A' : 'a';
      addIssue(
        m.index,
        m.index + m[0].length,
        m[0],
        `${rep} ${nextWord}`,
        'Article Usage',
        `Use "${rep}" before "${nextWord}" because it begins with a consonant sound.`
      );
    }
  }

  // 6. Common Subject-Verb agreement & IELTS collocation mistakes
  const PATTERN_FIXES = [
    {
      regex: /\b(he|she|it)\s+(are|were|have|do|go)\b/gi,
      category: 'Subject-Verb Agreement',
      make: (m) => {
        const sub = m[1];
        const v = m[2].toLowerCase();
        const map = { are: 'is', were: 'was', have: 'has', do: 'does', go: 'goes' };
        return `${sub} ${map[v] || v}`;
      },
      explanation: 'Singular third-person subjects (he/she/it) require singular verbs (is/was/has/does/goes).',
    },
    {
      regex: /\b(they|we|you|people|children|students)\s+(is|was|has|does)\b/gi,
      category: 'Subject-Verb Agreement',
      make: (m) => {
        const sub = m[1];
        const v = m[2].toLowerCase();
        const map = { is: 'are', was: 'were', has: 'have', does: 'do' };
        return `${sub} ${map[v] || v}`;
      },
      explanation: 'Plural subjects require plural verbs (are/were/have/do).',
    },
    {
      regex: /\bthere\s+is\s+(many|several|numerous|two|three|four|five|some)\b/gi,
      category: 'Subject-Verb Agreement',
      make: (m) => `${m[0].slice(0, 5)} are ${m[1]}`,
      explanation: 'Use "there are" before plural quantifiers and plural nouns.',
    },
    {
      regex: /\b(informations|advices|equipments|furnitures|homeworks|knowledges|researches)\b/gi,
      category: 'Uncountable Noun',
      make: (m) => m[1].slice(0, -1),
      explanation: 'This noun is uncountable in academic English and has no plural "-s" form.',
    },
    {
      regex: /\b(discuss|emphasize|explain|describe)\s+about\b/gi,
      category: 'Preposition Usage',
      make: (m) => m[1],
      explanation: `"${'$1'}" does not take the preposition "about" before an object (e.g., "discuss the issue").`,
    },
    {
      regex: /\bcomprise\s+of\b/gi,
      category: 'Preposition Usage',
      make: (m) => `${m[0].slice(0, 8)}`,
      explanation: 'Use "comprise" without "of" (or "is comprised of" in passive voice).',
    },
    {
      regex: /\bcope\s+up\s+with\b/gi,
      category: 'Idiomatic Usage',
      make: () => 'cope with',
      explanation: 'The correct IELTS expression is "cope with", not "cope up with".',
    },
    {
      regex: /\b(return\s+back|repeat\s+again)\b/gi,
      category: 'Redundancy',
      make: (m) => m[1].split(/\s+/)[0],
      explanation: 'Avoid redundant modifiers ("return" already means go back; "repeat" means say again).',
    },
    {
      regex: /\bmore\s+(better|easier|faster|higher|greater|larger|worse)\b/gi,
      category: 'Comparative Error',
      make: (m) => m[1],
      explanation: `Do not combine "more" with an "-er" / irregular comparative ("${'$1'}").`,
    },
    {
      regex: /\b(did not|didn't)\s+(went|saw|knew|wrote|took|came|made|gave|spoke|ate|fell|became)\b/gi,
      category: 'Verb Tense',
      make: (m) => {
        const baseMap = {
          went: 'go', saw: 'see', knew: 'know', wrote: 'write', took: 'take', came: 'come',
          made: 'make', gave: 'give', spoke: 'speak', ate: 'eat', fell: 'fall', became: 'become',
        };
        return `${m[1]} ${baseMap[m[2].toLowerCase()] || m[2]}`;
      },
      explanation: 'After "did not / didn\'t", always use the base infinitive form of the verb.',
    },
    {
      regex: /\b(less)\s+(people|students|cars|trees|books|jobs|problems)\b/gi,
      category: 'Quantifier Precision',
      make: (m) => `fewer ${m[2]}`,
      explanation: 'Use "fewer" with countable plural nouns (use "less" only with uncountable nouns).',
    },
  ];

  for (const rule of PATTERN_FIXES) {
    for (const m of source.matchAll(rule.regex)) {
      const replacement = rule.make(m);
      const explanation = rule.explanation.replace('$1', m[1] || '');
      addIssue(m.index, m.index + m[0].length, m[0], replacement, rule.category, explanation);
    }
  }

  // Deduplicate overlapping issues by preferring earlier / longer matches
  issues.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping = [];
  let cursor = 0;
  for (const issue of issues) {
    if (issue.start >= cursor) {
      nonOverlapping.push(issue);
      cursor = issue.end;
    }
  }

  const correctedText = applyTextFixes(
    source,
    nonOverlapping.map((i) => ({ start: i.start, end: i.end, replacement: i.suggestion }))
  ).replace(/\s{2,}/g, ' ').trim();

  return {
    issues: nonOverlapping,
    correctedText,
    summary:
      nonOverlapping.length === 0
        ? 'No local grammar errors detected. Use AI Deep Check for nuanced phrasing & IELTS Band feedback.'
        : `Found ${nonOverlapping.length} grammar or style issue${nonOverlapping.length > 1 ? 's' : ''}.`,
  };
}

/**
 * Detects whether text is primarily Bengali script or English Latin script.
 */
export function detectDominantScript(text) {
  const bnMatches = String(text || '').match(/[\u0980-\u09FF]/g) || [];
  const enMatches = String(text || '').match(/[A-Za-z]/g) || [];
  return bnMatches.length > enMatches.length ? 'bn' : 'en';
}

/**
 * Fast local translation lookup across the existing 3,273 vocabulary catalog,
 * 200 reading synonyms, and 1,050 grammar sentences when exact/known items match.
 */
export function lookupLocalTranslation(text, direction = 'en-to-bn') {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return null;
  const lower = clean.toLowerCase();

  if (direction === 'en-to-bn') {
    const vocabMatch = BASE_VOCABULARY_CATALOG.find((w) => w.word.toLowerCase() === lower);
    if (vocabMatch?.banglaMeaning) {
      return {
        translatedText: vocabMatch.banglaMeaning,
        formalAlternative: vocabMatch.synonyms?.length
          ? `Synonyms: ${vocabMatch.synonyms.join(', ')}`
          : '',
        note: vocabMatch.englishMeaning || '',
        source: 'local_catalog',
      };
    }

    const synMatch = READING_SYNONYMS.find((s) => s.word.toLowerCase() === lower);
    if (synMatch?.bangla) {
      return {
        translatedText: synMatch.bangla,
        formalAlternative: `IELTS Reading synonyms: ${synMatch.synonyms.join(', ')}`,
        note: synMatch.readingCue || '',
        source: 'local_catalog',
      };
    }

    const sentMatch = GRAMMAR_SEED.find(
      (g) => g.correctSentence.toLowerCase().replace(/[.!?]+$/, '') === lower.replace(/[.!?]+$/, '')
    );
    if (sentMatch?.banglaSentence) {
      return {
        translatedText: sentMatch.banglaSentence,
        formalAlternative: '',
        note: `Grammar focus: ${sentMatch.category} (${sentMatch.level})`,
        source: 'local_catalog',
      };
    }
  } else {
    const vocabMatch = BASE_VOCABULARY_CATALOG.find(
      (w) => w.banglaMeaning && w.banglaMeaning.includes(clean)
    );
    if (vocabMatch) {
      return {
        translatedText: vocabMatch.word,
        formalAlternative: vocabMatch.synonyms?.length
          ? `Academic alternatives: ${vocabMatch.synonyms.join(', ')}`
          : '',
        note: vocabMatch.englishMeaning || '',
        source: 'local_catalog',
      };
    }

    const sentMatch = GRAMMAR_SEED.find(
      (g) => g.banglaSentence.replace(/[।.!?]+$/, '') === clean.replace(/[।.!?]+$/, '')
    );
    if (sentMatch) {
      return {
        translatedText: sentMatch.correctSentence,
        formalAlternative: sentMatch.acceptedVariants?.[0] || '',
        note: `Grammar focus: ${sentMatch.category} (${sentMatch.level})`,
        source: 'local_catalog',
      };
    }
  }

  return null;
}
