/**
 * Curated Bangla-to-English Grammar Practice Dataset.
 * Covers all 15 required grammar categories across A2, B1, and B2 (default B2).
 */

import { generateGrammarExercises } from './grammarGenerator.js';

export const GRAMMAR_CATEGORIES = [
  'Tenses',
  'Articles',
  'Prepositions',
  'Subject-Verb Agreement',
  'Active and Passive Voice',
  'Conditionals',
  'Relative Clauses',
  'Modal Verbs',
  'Sentence Structure',
  'Complex Sentences',
  'Conjunctions',
  'Gerunds and Infinitives',
  'Comparative and Superlative Structures',
  'Reported Speech',
  'IELTS Academic Sentence Construction',
];

export const CURATED_GRAMMAR_SEED = [
  // 1. Tenses
  {
    id: 'gram-tenses-b2-1',
    category: 'Tenses',
    level: 'B2',
    banglaSentence: 'গত পাঁচ বছরে শহুরে দূষণ উল্লেখযোগ্যভাবে বৃদ্ধি পেয়েছে।',
    correctSentence: 'Urban pollution has increased significantly over the past five years.',
    acceptedAnswers: [
      'Urban pollution has risen significantly over the past five years.',
      'Urban pollution has grown significantly in the last five years.',
      'Over the past five years, urban pollution has increased significantly.',
      'City pollution has increased significantly over the last five years.',
    ],
    grammarStructure: 'Subject + has/have + past participle + adverb + time phrase (Present Perfect)',
    tenseIdentification: 'Present Perfect Simple (has increased)',
    svoBreakdown: {
      subject: 'Urban pollution',
      verb: 'has increased',
      object: 'No direct object (intransitive verb modified by "significantly")',
    },
    ruleExplanation:
      'Use Present Perfect ("has increased") with time expressions like "over the past five years" or "in the last decade" because the period connects the past to the present.',
    collocations: ['urban pollution', 'increase significantly', 'over the past five years'],
    additionalExample: 'Renewable energy production has expanded rapidly over the last decade.',
  },
  {
    id: 'gram-tenses-b1-1',
    category: 'Tenses',
    level: 'B1',
    banglaSentence: 'আমি বিশ্ববিদ্যালয়ে পৌঁছানোর আগেই ক্লাস শুরু হয়ে গিয়েছিল।',
    correctSentence: 'The class had already started before I reached the university.',
    acceptedAnswers: [
      'Before I reached the university, the class had already started.',
      'The class had started before I arrived at the university.',
      'Before I arrived at the university, the class had already begun.',
    ],
    grammarStructure: 'Past Perfect (had + V3) + before + Past Simple (V2)',
    tenseIdentification: 'Past Perfect & Past Simple',
    svoBreakdown: {
      subject: 'The class / I',
      verb: 'had started / reached',
      object: 'the university',
    },
    ruleExplanation:
      'When two actions happened in the past, the earlier action takes Past Perfect ("had started") and the later action takes Past Simple ("reached").',
    collocations: ['reach the university', 'arrive at', 'already started'],
    additionalExample: 'The train had departed before we arrived at the station.',
  },
  {
    id: 'gram-tenses-a2-1',
    category: 'Tenses',
    level: 'A2',
    banglaSentence: 'সে প্রতিদিন সকালে ইংরেজি সংবাদপত্র পড়ে।',
    correctSentence: 'She reads an English newspaper every morning.',
    acceptedAnswers: [
      'He reads an English newspaper every morning.',
      'She reads the English newspaper every morning.',
      'He reads English newspapers every morning.',
      'She reads English newspapers every morning.',
    ],
    grammarStructure: 'Subject + V1(s/es) + Object + Frequency/Time Expression',
    tenseIdentification: 'Present Simple (habitual action)',
    svoBreakdown: {
      subject: 'She / He',
      verb: 'reads',
      object: 'an English newspaper',
    },
    ruleExplanation:
      'Third-person singular subjects (he, she, it) take "-s" or "-es" on the base verb in Present Simple for daily habits.',
    collocations: ['every morning', 'English newspaper'],
    additionalExample: 'He listens to British podcasts every evening.',
  },

  // 2. Articles
  {
    id: 'gram-articles-b2-1',
    category: 'Articles',
    level: 'B2',
    banglaSentence: 'একজন সৎ নেতা একটি জাতির ভবিষ্যৎ পরিবর্তন করতে পারেন।',
    correctSentence: 'An honest leader can change the future of a nation.',
    acceptedAnswers: [
      'An honest leader can transform the future of a nation.',
      'An honest leader can change a nation’s future.',
      'An honest leader is able to change the future of a nation.',
    ],
    grammarStructure: 'An (before silent h) + adjective + singular countable noun + modal + the + noun',
    tenseIdentification: 'Present Modal Ability (can change)',
    svoBreakdown: {
      subject: 'An honest leader',
      verb: 'can change',
      object: 'the future of a nation',
    },
    ruleExplanation:
      'Use "an" before "honest" because the "h" is silent and the word starts with a vowel sound. Use "the" before "future of a nation" because it is made specific by the "of" phrase.',
    collocations: ['an honest leader', 'the future of a nation'],
    additionalExample: 'An hour of focused study is better than three hours of distracted reading.',
  },
  {
    id: 'gram-articles-b1-1',
    category: 'Articles',
    level: 'B1',
    banglaSentence: 'তথ্যপ্রযুক্তি আধুনিক শিক্ষায় একটি গুরুত্বপূর্ণ ভূমিকা পালন করে।',
    correctSentence: 'Information technology plays an important role in modern education.',
    acceptedAnswers: [
      'Information technology plays a crucial role in modern education.',
      'Information technology plays a significant role in modern education.',
      'IT plays an important role in modern education.',
    ],
    grammarStructure: 'Uncountable Noun (no article) + verb + a/an + adjective + singular noun',
    tenseIdentification: 'Present Simple (general truth)',
    svoBreakdown: {
      subject: 'Information technology',
      verb: 'plays',
      object: 'an important role',
    },
    ruleExplanation:
      'Abstract uncountable nouns like "information technology" and "modern education" take zero article in general statements, while singular countable "role" requires "an" before "important".',
    collocations: ['play an important role in', 'modern education'],
    additionalExample: 'Public libraries play a vital role in lifelong learning.',
  },

  // 3. Prepositions
  {
    id: 'gram-prep-b2-1',
    category: 'Prepositions',
    level: 'B2',
    banglaSentence: 'বয়স্ক নাগরিকরা চরম তাপপ্রবাহের ঝুঁকিতে বিশেষভাবে সংবেদনশীল।',
    correctSentence: 'Elderly citizens are particularly vulnerable to extreme heatwaves.',
    acceptedAnswers: [
      'Older citizens are particularly vulnerable to extreme heatwaves.',
      'Elderly people are especially vulnerable to extreme heatwaves.',
      'Senior citizens are particularly vulnerable to severe heatwaves.',
    ],
    grammarStructure: 'Subject + be + adverb + adjective + "to" + noun phrase',
    tenseIdentification: 'Present Simple (state description)',
    svoBreakdown: {
      subject: 'Elderly citizens',
      verb: 'are (linking verb)',
      object: 'vulnerable to extreme heatwaves (subject complement)',
    },
    ruleExplanation:
      'The adjective "vulnerable" always collocates with the preposition "to" (never "for" or "with").',
    collocations: ['vulnerable to', 'elderly citizens', 'extreme heatwaves'],
    additionalExample: 'Coastal villages are vulnerable to seasonal cyclones.',
  },
  {
    id: 'gram-prep-b2-2',
    category: 'Prepositions',
    level: 'B2',
    banglaSentence: 'অর্থনৈতিক মন্দা সত্ত্বেও কোম্পানিটি নতুন কর্মী নিয়োগ দিয়েছে।',
    correctSentence: 'Despite the economic downturn, the company hired new employees.',
    acceptedAnswers: [
      'In spite of the economic downturn, the company hired new employees.',
      'Despite the economic recession, the company recruited new staff.',
      'The company hired new employees despite the economic downturn.',
    ],
    grammarStructure: 'Despite / In spite of + Noun Phrase, Subject + Verb + Object',
    tenseIdentification: 'Past Simple (hired)',
    svoBreakdown: {
      subject: 'the company',
      verb: 'hired',
      object: 'new employees',
    },
    ruleExplanation:
      'Use "despite" (without "of") or "in spite of" before a noun phrase. Never write "despite of".',
    collocations: ['despite the economic downturn', 'hire new employees'],
    additionalExample: 'Despite strict deadlines, the team delivered high-quality work.',
  },

  // 4. Subject-Verb Agreement
  {
    id: 'gram-sva-b2-1',
    category: 'Subject-Verb Agreement',
    level: 'B2',
    banglaSentence: 'দূষিত পানির কারণে সৃষ্ট রোগের সংখ্যা দ্রুত বাড়ছে।',
    correctSentence: 'The number of diseases caused by polluted water is rising rapidly.',
    acceptedAnswers: [
      'The number of illnesses caused by polluted water is increasing rapidly.',
      'The number of diseases caused by contaminated water is rising rapidly.',
      'The number of waterborne diseases is increasing rapidly.',
    ],
    grammarStructure: '"The number of" + plural noun + singular verb ("is rising")',
    tenseIdentification: 'Present Continuous (is rising)',
    svoBreakdown: {
      subject: 'The number of diseases caused by polluted water',
      verb: 'is rising',
      object: 'No direct object',
    },
    ruleExplanation:
      '"The number of + plural noun" always takes a singular verb ("is"), whereas "A number of + plural noun" takes a plural verb ("are").',
    collocations: ['the number of', 'caused by', 'rise rapidly'],
    additionalExample: 'The number of international applicants has doubled since 2022.',
  },
  {
    id: 'gram-sva-b2-2',
    category: 'Subject-Verb Agreement',
    level: 'B2',
    banglaSentence: 'শুধু শিক্ষার্থীরা নয়, শিক্ষকও নতুন নিয়মটির সাথে একমত।',
    correctSentence: 'Not only the students but also the teacher agrees with the new rule.',
    acceptedAnswers: [
      'Not only the students but also the teacher agrees with the new regulation.',
      'Not only the students, but also the teacher agrees with the new rule.',
    ],
    grammarStructure: 'Not only + Subject 1 + but also + Subject 2 + Verb (agrees with Subject 2)',
    tenseIdentification: 'Present Simple (agrees)',
    svoBreakdown: {
      subject: 'Not only the students but also the teacher',
      verb: 'agrees',
      object: 'with the new rule (prepositional object)',
    },
    ruleExplanation:
      'With "not only... but also..." (and "neither... nor..."), the verb agrees with the nearer subject ("the teacher" -> singular "agrees").',
    collocations: ['not only... but also', 'agree with'],
    additionalExample: 'Neither the manager nor the assistants were informed about the delay.',
  },

  // 5. Active and Passive Voice
  {
    id: 'gram-passive-b2-1',
    category: 'Active and Passive Voice',
    level: 'B2',
    banglaSentence: 'আগামী বছরের মধ্যে শহরজুড়ে নতুন সাইকেল লেন নির্মাণ করা হবে।',
    correctSentence: 'New cycle lanes will be constructed across the city by next year.',
    acceptedAnswers: [
      'New bicycle lanes will be built across the city by next year.',
      'New cycle lanes will be built throughout the city by next year.',
      'By next year, new cycle lanes will be constructed across the city.',
    ],
    grammarStructure: 'Subject (receiver) + will be + past participle (Future Passive)',
    tenseIdentification: 'Future Simple Passive (will be constructed)',
    svoBreakdown: {
      subject: 'New cycle lanes (grammatical subject / semantic object)',
      verb: 'will be constructed',
      object: 'Agent omitted (passive focus on action)',
    },
    ruleExplanation:
      'In IELTS Writing Task 1 maps/processes and Task 2 policy proposals, passive voice ("will be constructed") keeps focus on the infrastructure rather than the unknown builder.',
    collocations: ['cycle lanes', 'be constructed', 'across the city'],
    additionalExample: 'Solar panels are being installed on all government buildings.',
  },
  {
    id: 'gram-passive-b1-1',
    category: 'Active and Passive Voice',
    level: 'B1',
    banglaSentence: 'প্রতি বছর লক্ষ লক্ষ টন প্লাস্টিক সমুদ্রে ফেলা হয়।',
    correctSentence: 'Millions of tons of plastic are dumped into the ocean every year.',
    acceptedAnswers: [
      'Millions of tonnes of plastic are thrown into the ocean every year.',
      'Millions of tons of plastic are dumped into the sea each year.',
    ],
    grammarStructure: 'Plural Subject + are + past participle + prepositional phrase',
    tenseIdentification: 'Present Simple Passive (are dumped)',
    svoBreakdown: {
      subject: 'Millions of tons of plastic',
      verb: 'are dumped',
      object: 'into the ocean (prepositional phrase)',
    },
    ruleExplanation:
      'Use Present Simple Passive ("are dumped") for recurring facts when the focus is on the material affected rather than who throws it.',
    collocations: ['millions of tons of', 'dumped into the ocean'],
    additionalExample: 'Glass bottles are collected and recycled at local centers.',
  },

  // 6. Conditionals
  {
    id: 'gram-cond-b2-1',
    category: 'Conditionals',
    level: 'B2',
    banglaSentence: 'সরকার গণপরিবহনে বিনিয়োগ করলে যানজট উল্লেখযোগ্যভাবে কমে যেত।',
    correctSentence: 'If the government invested in public transport, traffic congestion would decrease significantly.',
    acceptedAnswers: [
      'If the government invested in public transportation, traffic congestion would decrease significantly.',
      'If the government invested in public transport, traffic congestion would drop significantly.',
      'Traffic congestion would decrease significantly if the government invested in public transport.',
    ],
    grammarStructure: 'If + Subject + Past Simple, Subject + would + base verb (Second Conditional)',
    tenseIdentification: 'Second Conditional (hypothetical present/future)',
    svoBreakdown: {
      subject: 'the government / traffic congestion',
      verb: 'invested / would decrease',
      object: 'in public transport',
    },
    ruleExplanation:
      'Use the Second Conditional ("If + past simple, ... would + V1") to discuss hypothetical policy outcomes in IELTS Writing Task 2.',
    collocations: ['invest in public transport', 'traffic congestion', 'decrease significantly'],
    additionalExample: 'If schools taught financial literacy, young adults would manage debt better.',
  },
  {
    id: 'gram-cond-b2-2',
    category: 'Conditionals',
    level: 'B2',
    banglaSentence: 'তারা আগে সতর্কতা ব্যবস্থা গ্রহণ করলে ক্ষয়ক্ষতি এড়ানো যেত।',
    correctSentence: 'If they had taken preventive measures earlier, the damage could have been avoided.',
    acceptedAnswers: [
      'If they had taken preventive measures earlier, the damage would have been avoided.',
      'Had they taken preventive measures earlier, the damage could have been avoided.',
      'The damage could have been avoided if they had taken preventive measures earlier.',
    ],
    grammarStructure: 'If + Subject + had + V3, Subject + could/would have been + V3 (Third Conditional Passive)',
    tenseIdentification: 'Third Conditional (unreal past)',
    svoBreakdown: {
      subject: 'they / the damage',
      verb: 'had taken / could have been avoided',
      object: 'preventive measures',
    },
    ruleExplanation:
      'Third Conditional expresses an unreal past condition and its imagined past consequence ("had + V3" -> "would/could have + V3").',
    collocations: ['take preventive measures', 'avoid damage'],
    additionalExample: 'If the city had upgraded its drainage system, the flood would not have occurred.',
  },

  // 7. Relative Clauses
  {
    id: 'gram-rel-b2-1',
    category: 'Relative Clauses',
    level: 'B2',
    banglaSentence: 'যেসব শিক্ষার্থী নিয়মিত অনুশীলন করে তারা পরীক্ষায় বেশি আত্মবিশ্বাসী বোধ করে।',
    correctSentence: 'Students who practice regularly feel more confident during exams.',
    acceptedAnswers: [
      'Students who practise regularly feel more confident during exams.',
      'Students that practice regularly feel more confident in exams.',
      'Learners who practice regularly feel more confident during examinations.',
    ],
    grammarStructure: 'Noun + defining relative clause ("who + verb") + main verb',
    tenseIdentification: 'Present Simple with Defining Relative Clause',
    svoBreakdown: {
      subject: 'Students who practice regularly',
      verb: 'feel',
      object: 'more confident (subject complement)',
    },
    ruleExplanation:
      'Defining relative clauses ("who practice regularly") identify which students we mean, so no comma is used before "who". Both US "practice" and UK "practise" are valid verbs.',
    collocations: ['practice regularly', 'feel confident', 'during exams'],
    additionalExample: 'Employees who adapt quickly to new tools remain competitive.',
  },
  {
    id: 'gram-rel-b2-2',
    category: 'Relative Clauses',
    level: 'B2',
    banglaSentence: 'নবায়নযোগ্য জ্বালানি, যা পরিবেশের কোনো ক্ষতি করে না, দ্রুত জনপ্রিয় হচ্ছে।',
    correctSentence: 'Renewable energy, which causes no harm to the environment, is becoming popular rapidly.',
    acceptedAnswers: [
      'Renewable energy, which does not harm the environment, is rapidly becoming popular.',
      'Renewable energy, which causes no damage to the environment, is becoming popular quickly.',
    ],
    grammarStructure: 'Noun, + non-defining relative clause ("which..."), + main verb',
    tenseIdentification: 'Present Simple & Present Continuous',
    svoBreakdown: {
      subject: 'Renewable energy',
      verb: 'is becoming',
      object: 'popular (complement)',
    },
    ruleExplanation:
      'A non-defining relative clause adds extra information about an already clear noun ("Renewable energy") and must be separated by commas; "that" cannot replace "which" here.',
    collocations: ['renewable energy', 'cause harm to', 'become popular'],
    additionalExample: 'Remote work, which saves commuting time, has reshaped office culture.',
  },

  // 8. Modal Verbs
  {
    id: 'gram-modal-b2-1',
    category: 'Modal Verbs',
    level: 'B2',
    banglaSentence: 'পরিবেশ রক্ষার জন্য কর্তৃপক্ষকে অবশ্যই কঠোর আইন প্রণয়ন করতে হবে।',
    correctSentence: 'Authorities must enact stricter laws to protect the environment.',
    acceptedAnswers: [
      'The authorities must pass stricter laws to protect the environment.',
      'Authorities must enforce stricter laws in order to protect the environment.',
      'The government must introduce stricter laws to protect the environment.',
    ],
    grammarStructure: 'Subject + must + base verb + object + infinitive of purpose',
    tenseIdentification: 'Present Modal Obligation (must enact)',
    svoBreakdown: {
      subject: 'Authorities',
      verb: 'must enact',
      object: 'stricter laws',
    },
    ruleExplanation:
      'Modal verbs ("must", "should", "can") are always followed directly by the bare infinitive (base form without "to"). Never write "must to enact".',
    collocations: ['enact stricter laws', 'protect the environment'],
    additionalExample: 'Companies should reduce single-use plastic packaging immediately.',
  },
  {
    id: 'gram-modal-b2-2',
    category: 'Modal Verbs',
    level: 'B2',
    banglaSentence: 'তাদের প্রকল্পটি সময়মতো শেষ করা উচিত ছিল।',
    correctSentence: 'They should have completed the project on time.',
    acceptedAnswers: [
      'They should have finished the project on time.',
      'They ought to have completed their project on time.',
      'They should have completed their project on schedule.',
    ],
    grammarStructure: 'Subject + should have + past participle (past regret/criticism)',
    tenseIdentification: 'Modal Perfect (should have completed)',
    svoBreakdown: {
      subject: 'They',
      verb: 'should have completed',
      object: 'the project',
    },
    ruleExplanation:
      'Use "should have + past participle" to say that an expected action in the past did not happen.',
    collocations: ['complete on time', 'on schedule'],
    additionalExample: 'Urban planners should have expanded the railway network ten years ago.',
  },

  // 9. Sentence Structure
  {
    id: 'gram-struct-b2-1',
    category: 'Sentence Structure',
    level: 'B2',
    banglaSentence: 'সময়মতো ঘুম এবং সুষম খাদ্য উভয়ই মানসিক স্বাস্থ্যের জন্য অপরিহার্য।',
    correctSentence: 'Both timely sleep and a balanced diet are essential for mental health.',
    acceptedAnswers: [
      'Both adequate sleep and a balanced diet are essential for mental health.',
      'Both sufficient sleep and a balanced diet are vital for mental health.',
      'Timely sleep and a balanced diet are both essential for mental health.',
    ],
    grammarStructure: 'Both [Noun Phrase A] and [Noun Phrase B] + plural verb + adjective + for + Noun',
    tenseIdentification: 'Present Simple (Parallel Structure)',
    svoBreakdown: {
      subject: 'Both timely sleep and a balanced diet',
      verb: 'are',
      object: 'essential for mental health (complement)',
    },
    ruleExplanation:
      'Correlative conjunction "Both A and B" joins grammatically parallel noun phrases and always takes a plural verb ("are").',
    collocations: ['a balanced diet', 'essential for', 'mental health'],
    additionalExample: 'Both theoretical knowledge and practical experience are valued by employers.',
  },

  // 10. Complex Sentences
  {
    id: 'gram-complex-b2-1',
    category: 'Complex Sentences',
    level: 'B2',
    banglaSentence: 'যদিও অনলাইন শিক্ষা সুবিধাজনক, তবুও এটি সরাসরি শ্রেণিকক্ষের পাঠদানের বিকল্প হতে পারে না।',
    correctSentence: 'Although online education is convenient, it cannot replace face-to-face classroom instruction.',
    acceptedAnswers: [
      'Even though online education is convenient, it cannot replace face-to-face classroom teaching.',
      'Though online learning is convenient, it cannot replace in-person classroom instruction.',
      'While online education is convenient, it cannot replace traditional classroom teaching.',
    ],
    grammarStructure: 'Although + Dependent Clause, + Independent Main Clause (NO "but"!)',
    tenseIdentification: 'Present Simple + Modal Negative',
    svoBreakdown: {
      subject: 'online education / it',
      verb: 'is / cannot replace',
      object: 'face-to-face classroom instruction',
    },
    ruleExplanation:
      'In English, never use "but" after an "Although / Even though / Though" clause. Contrast is already expressed by the subordinating conjunction.',
    collocations: ['online education', 'face-to-face instruction', 'cannot replace'],
    additionalExample: 'Although technology boosts efficiency, it can also create distractions.',
  },

  // 11. Conjunctions
  {
    id: 'gram-conj-b2-1',
    category: 'Conjunctions',
    level: 'B2',
    banglaSentence: 'যানবাহনের সংখ্যা বেড়েছে; ফলে, শহরের বায়ুর মান খারাপ হয়েছে।',
    correctSentence: 'The number of vehicles has increased; consequently, air quality in the city has deteriorated.',
    acceptedAnswers: [
      'The number of vehicles has risen; therefore, urban air quality has worsened.',
      'The number of vehicles has increased, so the city’s air quality has deteriorated.',
      'Because the number of vehicles has increased, air quality in the city has deteriorated.',
    ],
    grammarStructure: 'Clause 1; + conjunctive adverb (consequently/therefore), + Clause 2',
    tenseIdentification: 'Present Perfect (cause & effect)',
    svoBreakdown: {
      subject: 'The number of vehicles / air quality',
      verb: 'has increased / has deteriorated',
      object: 'No direct object',
    },
    ruleExplanation:
      'Conjunctive adverbs like "consequently" and "therefore" require a semicolon (or period) before them and a comma after them when joining two independent clauses.',
    collocations: ['air quality', 'deteriorate', 'consequently'],
    additionalExample: 'Housing costs have surged; therefore, many families are moving to suburbs.',
  },

  // 12. Gerunds and Infinitives
  {
    id: 'gram-gerund-b2-1',
    category: 'Gerunds and Infinitives',
    level: 'B2',
    banglaSentence: 'নিয়মিত বই পড়া শিক্ষার্থীদের সমালোচনামূলক চিন্তাশক্তি বিকাশে সাহায্য করে।',
    correctSentence: 'Reading books regularly helps students develop critical thinking skills.',
    acceptedAnswers: [
      'Reading books regularly helps students to develop critical thinking skills.',
      'Regular reading helps students develop their critical thinking skills.',
      'Reading regularly helps learners build critical thinking skills.',
    ],
    grammarStructure: 'Gerund Subject ("Reading...") + singular verb + object + bare/to infinitive',
    tenseIdentification: 'Present Simple (Gerund Subject)',
    svoBreakdown: {
      subject: 'Reading books regularly',
      verb: 'helps',
      object: 'students (develop critical thinking skills)',
    },
    ruleExplanation:
      'A gerund phrase ("Reading books regularly") functioning as the subject always takes a singular verb ("helps"). "Help" can be followed by either bare infinitive ("develop") or "to develop".',
    collocations: ['critical thinking skills', 'reading regularly'],
    additionalExample: 'Learning a second language improves cognitive flexibility.',
  },
  {
    id: 'gram-gerund-b1-1',
    category: 'Gerunds and Infinitives',
    level: 'B1',
    banglaSentence: 'তরুণদের অস্বাস্থ্যকর ফাস্ট ফুড খাওয়া এড়িয়ে চলা উচিত।',
    correctSentence: 'Young people should avoid eating unhealthy fast food.',
    acceptedAnswers: [
      'Youth should avoid consuming unhealthy fast food.',
      'Young people ought to avoid eating unhealthy fast food.',
    ],
    grammarStructure: 'Subject + should + avoid + Gerund (V-ing)',
    tenseIdentification: 'Present Modal Recommendation',
    svoBreakdown: {
      subject: 'Young people',
      verb: 'should avoid',
      object: 'eating unhealthy fast food (gerund phrase)',
    },
    ruleExplanation:
      'The verb "avoid" is always followed by a gerund (-ing form), never an infinitive ("avoid to eat" is incorrect).',
    collocations: ['avoid eating', 'unhealthy fast food'],
    additionalExample: 'Writers should avoid repeating the exact same vocabulary.',
  },

  // 13. Comparative and Superlative Structures
  {
    id: 'gram-comp-b2-1',
    category: 'Comparative and Superlative Structures',
    level: 'B2',
    banglaSentence: 'আমরা যত বেশি সবুজ জ্বালানিতে বিনিয়োগ করব, আমাদের শহরগুলো তত বেশি পরিচ্ছন্ন হবে।',
    correctSentence: 'The more we invest in green energy, the cleaner our cities will become.',
    acceptedAnswers: [
      'The more we invest in renewable energy, the cleaner our cities will become.',
      'The more we invest in green energy, the cleaner our cities become.',
    ],
    grammarStructure: 'The + comparative..., the + comparative... (Double Comparative)',
    tenseIdentification: 'Present Simple & Future Simple',
    svoBreakdown: {
      subject: 'we / our cities',
      verb: 'invest / will become',
      object: 'in green energy / cleaner',
    },
    ruleExplanation:
      'Use "The more..., the + comparative..." to express proportional cause-and-effect in high-band IELTS sentences.',
    collocations: ['green energy', 'invest in', 'double comparative'],
    additionalExample: 'The earlier children start reading, the stronger their vocabulary becomes.',
  },

  // 14. Reported Speech
  {
    id: 'gram-rep-b2-1',
    category: 'Reported Speech',
    level: 'B2',
    banglaSentence: 'গবেষকরা জানিয়েছেন যে জলবায়ু পরিবর্তন কৃষি উৎপাদনে মারাত্মক প্রভাব ফেলছে।',
    correctSentence: 'Researchers reported that climate change was severely affecting agricultural production.',
    acceptedAnswers: [
      'Researchers stated that climate change is severely affecting agricultural production.',
      'The researchers reported that climate change was having a severe impact on agricultural production.',
      'Researchers reported that climate change had a severe impact on agricultural output.',
    ],
    grammarStructure: 'Subject + reporting verb (reported) + that + backshifted clause',
    tenseIdentification: 'Past Simple Reporting + Past Continuous (backshift)',
    svoBreakdown: {
      subject: 'Researchers / climate change',
      verb: 'reported / was affecting',
      object: 'that-clause / agricultural production',
    },
    ruleExplanation:
      'In reported speech after a past reporting verb ("reported"), Present Continuous usually backshifts to Past Continuous ("was affecting"), though Present Continuous is also accepted for ongoing universal facts.',
    collocations: ['agricultural production', 'climate change', 'severely affect'],
    additionalExample: 'The ministry announced that new scholarships would open in September.',
  },

  // 15. IELTS Academic Sentence Construction
  {
    id: 'gram-ielts-b2-1',
    category: 'IELTS Academic Sentence Construction',
    level: 'B2',
    banglaSentence: 'জনসংখ্যা বৃদ্ধির পাশাপাশি সাশ্রয়ী আবাসনের চাহিদাও দ্রুত বাড়ছে।',
    correctSentence: 'Alongside population growth, the demand for affordable housing is rising rapidly.',
    acceptedAnswers: [
      'Along with population growth, the demand for affordable housing is increasing rapidly.',
      'As the population grows, the demand for affordable housing is rising rapidly.',
      'The demand for affordable housing is growing rapidly alongside population growth.',
    ],
    grammarStructure: 'Prepositional Phrase ("Alongside + Noun") + , + Subject + Present Continuous',
    tenseIdentification: 'Present Continuous Academic Trend',
    svoBreakdown: {
      subject: 'the demand for affordable housing',
      verb: 'is rising',
      object: 'No direct object (modified by "rapidly")',
    },
    ruleExplanation:
      'Nominalization ("population growth", "demand for affordable housing") paired with "Alongside..." produces concise, Band 8 IELTS Academic prose.',
    collocations: ['population growth', 'demand for', 'affordable housing'],
    additionalExample: 'Alongside technological innovation, the need for cybersecurity specialists has surged.',
  },
  {
    id: 'gram-ielts-b2-2',
    category: 'IELTS Academic Sentence Construction',
    level: 'B2',
    banglaSentence: 'অর্থনৈতিক উন্নয়ন কেবল প্রাকৃতিক সম্পদের ওপর নয়, বরং দক্ষ মানবসম্পদের ওপরও নির্ভর করে।',
    correctSentence: 'Economic development depends not only on natural resources but also on skilled human capital.',
    acceptedAnswers: [
      'Economic development depends not only on natural resources, but also on skilled human resources.',
      'Economic growth relies not only on natural resources but also on a skilled workforce.',
    ],
    grammarStructure: 'Subject + verb + not only + prep phrase + but also + parallel prep phrase',
    tenseIdentification: 'Present Simple Academic Argument',
    svoBreakdown: {
      subject: 'Economic development',
      verb: 'depends',
      object: 'on natural resources and skilled human capital',
    },
    ruleExplanation:
      'Notice the parallel prepositions: because "depends" requires "on", put "on" after both "not only" and "but also" (or place "on" before "not only").',
    collocations: ['economic development', 'natural resources', 'skilled human capital'],
    additionalExample: 'Academic success relies not only on intelligence but also on consistent effort.',
  },
  // Additional exercises so every category has rich B2/B1/A2 coverage
  {
    id: 'gram-struct-b1-1',
    category: 'Sentence Structure',
    level: 'B1',
    banglaSentence: 'শিক্ষকরা শিক্ষার্থীদের কেবল পাঠ্যবই পড়তেই নয়, বরং সমালোচনামূলকভাবে চিন্তা করতেও উৎসাহিত করেন।',
    correctSentence: 'Teachers encourage students not only to read textbooks but also to think critically.',
    acceptedAnswers: [
      'Teachers encourage students not only to read textbooks, but also to think critically.',
      'Educators encourage learners not only to read textbooks but also to think critically.',
    ],
    grammarStructure: 'Subject + verb + object + not only to + V1 + but also to + V1',
    tenseIdentification: 'Present Simple (Parallel Infinitives)',
    svoBreakdown: {
      subject: 'Teachers',
      verb: 'encourage',
      object: 'students (to read textbooks and to think critically)',
    },
    ruleExplanation:
      'Keep both parts after "not only" and "but also" grammatically parallel ("to read... but also to think...").',
    collocations: ['encourage students', 'think critically'],
    additionalExample: 'Universities aim not only to impart knowledge but also to foster independence.',
  },
  {
    id: 'gram-complex-b2-2',
    category: 'Complex Sentences',
    level: 'B2',
    banglaSentence: 'যেহেতু শহরগুলোতে জীবনযাত্রার ব্যয় দ্রুত বাড়ছে, তাই অনেক তরুণ প্রান্তিক এলাকায় বসবাস করতে পছন্দ করছে।',
    correctSentence: 'Since the cost of living in cities is rising rapidly, many young people prefer to live in suburban areas.',
    acceptedAnswers: [
      'Because the cost of living in cities is rising rapidly, many young people prefer living in suburban areas.',
      'As living costs in cities are increasing rapidly, many young adults prefer to live in the suburbs.',
    ],
    grammarStructure: 'Subordinating Conjunction (Since/Because/As) + Dependent Clause, + Main Clause',
    tenseIdentification: 'Present Continuous & Present Simple',
    svoBreakdown: {
      subject: 'the cost of living / many young people',
      verb: 'is rising / prefer',
      object: 'to live in suburban areas',
    },
    ruleExplanation:
      'Never combine "Since/Because" with "so" in the same sentence in English. One subordinating conjunction connects both clauses.',
    collocations: ['cost of living', 'suburban areas', 'rise rapidly'],
    additionalExample: 'Since remote work has expanded, many professionals relocate to quieter towns.',
  },
  {
    id: 'gram-conj-b1-1',
    category: 'Conjunctions',
    level: 'B1',
    banglaSentence: 'যতক্ষণ না আমরা প্লাস্টিকের ব্যবহার কমাই, ততক্ষণ সামুদ্রিক বাস্তুতন্ত্রের ক্ষতি অব্যাহত থাকবে।',
    correctSentence: 'Unless we reduce plastic consumption, marine ecosystems will continue to suffer damage.',
    acceptedAnswers: [
      'Unless we reduce the use of plastic, marine ecosystems will continue to be damaged.',
      'Marine ecosystems will continue to suffer damage unless we reduce plastic consumption.',
    ],
    grammarStructure: 'Unless + Present Simple (positive verb), + Future Simple ("will")',
    tenseIdentification: 'Present Simple & Future Simple (Negative Condition)',
    svoBreakdown: {
      subject: 'we / marine ecosystems',
      verb: 'reduce / will continue to suffer',
      object: 'plastic consumption / damage',
    },
    ruleExplanation:
      '"Unless" means "if... not", so never use a negative verb ("do not reduce") inside the "unless" clause.',
    collocations: ['plastic consumption', 'marine ecosystems', 'suffer damage'],
    additionalExample: 'Unless governments invest in railways, highway congestion will worsen.',
  },
  {
    id: 'gram-comp-b1-1',
    category: 'Comparative and Superlative Structures',
    level: 'B1',
    banglaSentence: 'আধুনিক গণপরিবহন ব্যক্তিগত গাড়ির চেয়ে অনেক বেশি পরিবেশবান্ধব।',
    correctSentence: 'Modern public transport is far more environmentally friendly than private cars.',
    acceptedAnswers: [
      'Modern public transportation is much more environmentally friendly than private cars.',
      'Modern public transport is significantly more eco-friendly than private vehicles.',
    ],
    grammarStructure: 'Subject + linking verb + intensifier (far/much) + more + long adjective + than + noun',
    tenseIdentification: 'Present Simple Comparison',
    svoBreakdown: {
      subject: 'Modern public transport',
      verb: 'is',
      object: 'far more environmentally friendly than private cars',
    },
    ruleExplanation:
      'Use "far" or "much" (not "very") to modify comparative adjectives ("far more effective", not "very more effective").',
    collocations: ['environmentally friendly', 'public transport', 'private cars'],
    additionalExample: 'Digital textbooks are far more portable than heavy printed volumes.',
  },
  {
    id: 'gram-rep-b1-1',
    category: 'Reported Speech',
    level: 'B1',
    banglaSentence: 'পরিচালক উল্লেখ করেছেন যে কোম্পানি আগামী মাসে নতুন কর্মী নিয়োগ দেবে।',
    correctSentence: 'The director mentioned that the company would recruit new staff the following month.',
    acceptedAnswers: [
      'The director noted that the company would hire new employees next month.',
      'The director stated that the company will recruit new staff next month.',
    ],
    grammarStructure: 'Subject + reporting verb (mentioned) + that + Subject + would + V1',
    tenseIdentification: 'Past Simple Reporting + Future-in-the-Past ("would")',
    svoBreakdown: {
      subject: 'The director / the company',
      verb: 'mentioned / would recruit',
      object: 'that-clause / new staff',
    },
    ruleExplanation:
      'When reporting a future statement made in the past, "will" backshifts to "would" and "next month" shifts to "the following month".',
    collocations: ['recruit new staff', 'the following month'],
    additionalExample: 'The minister promised that new schools would open the following year.',
  },
  {
    id: 'gram-articles-a2-1',
    category: 'Articles',
    level: 'A2',
    banglaSentence: 'নতুন লাইব্রেরিটি শহরের কেন্দ্রস্থলে অবস্থিত।',
    correctSentence: 'The new library is located in the center of the city.',
    acceptedAnswers: [
      'The new library is located in the centre of the city.',
      'The new library is situated in the city center.',
      'The new library is in the city centre.',
    ],
    grammarStructure: '"The" + specific noun + passive/location verb + "in the center of the city"',
    tenseIdentification: 'Present Simple Passive Location',
    svoBreakdown: {
      subject: 'The new library',
      verb: 'is located',
      object: 'in the center of the city (adverbial of place)',
    },
    ruleExplanation:
      'Use "the" for a specific known building ("The new library") and a unique city area ("the center of the city"). Both US "center" and UK "centre" are accepted.',
    collocations: ['located in', 'the center of the city'],
    additionalExample: 'The main train station is located near the river.',
  },
];

function buildFullGrammarDataset() {
  const seenBangla = new Set();
  const combined = [];
  for (const item of [...CURATED_GRAMMAR_SEED, ...generateGrammarExercises()]) {
    const key = item.banglaSentence.trim();
    if (seenBangla.has(key)) continue;
    seenBangla.add(key);
    combined.push(item);
  }
  return combined;
}

export const GRAMMAR_SEED = buildFullGrammarDataset();
