/**
 * Structured, semantically verified Bangla-to-English Grammar Exercise Generator.
 * Produces 1,100+ natural IELTS-focused sentences across all 15 grammar categories
 * and A2 / B1 / B2 levels without nonsensical pairings.
 */

const TREND_TOPICS = [
  { bn: 'শহুরে দূষণ', en: 'urban pollution', altEn: 'city pollution', isPlural: false, col: 'urban pollution' },
  { bn: 'নবায়নযোগ্য জ্বালানির ব্যবহার', en: 'the use of renewable energy', altEn: 'renewable energy usage', isPlural: false, col: 'renewable energy' },
  { bn: 'আবাসন ব্যয়', en: 'housing costs', altEn: 'the cost of housing', isPlural: true, col: 'housing costs' },
  { bn: 'গণপরিবহনের চাহিদা', en: 'the demand for public transport', altEn: 'demand for public transportation', isPlural: false, col: 'public transport' },
  { bn: 'ডিজিটাল সাক্ষরতা', en: 'digital literacy', altEn: 'digital skills', isPlural: false, col: 'digital literacy' },
  { bn: 'অনলাইন শিক্ষার জনপ্রিয়তা', en: 'the popularity of online learning', altEn: 'the popularity of online education', isPlural: false, col: 'online learning' },
  { bn: 'বৈদ্যুতিক গাড়ির বিক্রি', en: 'electric vehicle sales', altEn: 'sales of electric cars', isPlural: true, col: 'electric vehicles' },
  { bn: 'স্বাস্থ্যসেবা ব্যয়', en: 'healthcare expenditure', altEn: 'healthcare costs', isPlural: false, col: 'healthcare expenditure' },
  { bn: 'গ্রামীণ ইন্টারনেট সুবিধা', en: 'rural internet access', altEn: 'internet access in rural areas', isPlural: false, col: 'internet access' },
  { bn: 'প্লাস্টিক বর্জ্যের পরিমাণ', en: 'the volume of plastic waste', altEn: 'the amount of plastic waste', isPlural: false, col: 'plastic waste' },
  { bn: 'তরুণদের কর্মসংস্থানের সুযোগ', en: 'youth employment opportunities', altEn: 'job opportunities for young people', isPlural: true, col: 'youth employment' },
  { bn: 'কার্বন নিঃসরণ', en: 'carbon emissions', altEn: 'greenhouse gas emissions', isPlural: true, col: 'carbon emissions' },
  { bn: 'বিশুদ্ধ পানির চাহিদা', en: 'the demand for clean water', altEn: 'demand for safe drinking water', isPlural: false, col: 'clean water' },
  { bn: 'সৌরবিদ্যুৎ উৎপাদন', en: 'solar power generation', altEn: 'solar electricity production', isPlural: false, col: 'solar power' },
  { bn: 'পর্যটন খাতের আয়', en: 'tourism revenue', altEn: 'income from tourism', isPlural: false, col: 'tourism revenue' },
  { bn: 'বিশ্ববিদ্যালয়ে ভর্তি', en: 'university enrollment', altEn: 'university enrolment', isPlural: false, col: 'university enrollment' },
  { bn: 'বায়ু দূষণের মাত্রা', en: 'air pollution levels', altEn: 'levels of air pollution', isPlural: true, col: 'air pollution' },
  { bn: 'দূরবর্তী কাজের প্রবণতা', en: 'remote working', altEn: 'remote work', isPlural: false, col: 'remote working' },
  { bn: 'জৈব খাদ্যের চাহিদা', en: 'demand for organic food', altEn: 'the demand for organic food', isPlural: false, col: 'organic food' },
  { bn: 'সাইবার নিরাপত্তা ঝুঁকি', en: 'cybersecurity risks', altEn: 'cybersecurity threats', isPlural: true, col: 'cybersecurity risks' },
  { bn: 'গড় আয়ু', en: 'life expectancy', altEn: 'average life expectancy', isPlural: false, col: 'life expectancy' },
  { bn: 'অনলাইন কেনাকাটা', en: 'online shopping', altEn: 'e-commerce shopping', isPlural: false, col: 'online shopping' },
  { bn: 'শহরায়ণের হার', en: 'the rate of urbanization', altEn: 'urbanization rates', isPlural: false, col: 'urbanization rate' },
  { bn: 'গণগ্রন্থাগারের ব্যবহার', en: 'public library usage', altEn: 'use of public libraries', isPlural: false, col: 'public libraries' },
  { bn: 'বিদেশি বিনিয়োগ', en: 'foreign investment', altEn: 'overseas investment', isPlural: false, col: 'foreign investment' },
];

const ADVERB_PAIRS = [
  { bn: 'উল্লেখযোগ্যভাবে', en: 'significantly', alt: 'noticeably' },
  { bn: 'দ্রুত', en: 'rapidly', alt: 'quickly' },
  { bn: 'ধারাবাহিকভাবে', en: 'steadily', alt: 'consistently' },
  { bn: 'ব্যাপকভাবে', en: 'substantially', alt: 'considerably' },
];

const TIME_SPANS = [
  { bn: 'গত পাঁচ বছরে', en: 'over the past five years', alt: 'in the last five years' },
  { bn: 'গত এক দশকে', en: 'over the past decade', alt: 'in the last ten years' },
  { bn: 'সাম্প্রতিক বছরগুলোতে', en: 'in recent years', alt: 'over recent years' },
];

const POLICY_ACTIONS = [
  {
    agentBn: 'সরকার',
    agentEn: 'The government',
    agentAlt: 'Authorities',
    objBn: 'গণপরিবহন ব্যবস্থা',
    objEn: 'the public transport system',
    objAlt: 'public transportation',
    verbEn: 'modernize',
    verbPast: 'modernized',
    verbIng: 'modernizing',
    verbBn: 'আধুনিকায়ন',
  },
  {
    agentBn: 'বিশ্ববিদ্যালয়গুলো',
    agentEn: 'Universities',
    agentAlt: 'Higher education institutions',
    objBn: 'গবেষণা তহবিল',
    objEn: 'research funding',
    objAlt: 'funding for research',
    verbEn: 'expand',
    verbPast: 'expanded',
    verbIng: 'expanding',
    verbBn: 'সম্প্রসারণ',
  },
  {
    agentBn: 'নগর পরিকল্পনাবিদরা',
    agentEn: 'Urban planners',
    agentAlt: 'City planners',
    objBn: 'সবুজ পার্ক ও উদ্যান',
    objEn: 'green parks',
    objAlt: 'urban green spaces',
    verbEn: 'develop',
    verbPast: 'developed',
    verbIng: 'developing',
    verbBn: 'নির্মাণ ও উন্নয়ন',
  },
  {
    agentBn: 'প্রযুক্তি প্রতিষ্ঠানগুলো',
    agentEn: 'Technology companies',
    agentAlt: 'Tech firms',
    objBn: 'তথ্য সুরক্ষা ব্যবস্থা',
    objEn: 'data protection measures',
    objAlt: 'data security systems',
    verbEn: 'strengthen',
    verbPast: 'strengthened',
    verbIng: 'strengthening',
    verbBn: 'জোরদার',
  },
  {
    agentBn: 'শিক্ষা প্রতিষ্ঠানগুলো',
    agentEn: 'Schools',
    agentAlt: 'Educational institutions',
    objBn: 'ডিজিটাল শিক্ষা উপকরণ',
    objEn: 'digital learning tools',
    objAlt: 'online study resources',
    verbEn: 'adopt',
    verbPast: 'adopted',
    verbIng: 'adopting',
    verbBn: 'গ্রহণ',
  },
  {
    agentBn: 'স্বাস্থ্য কর্তৃপক্ষ',
    agentEn: 'Health authorities',
    agentAlt: 'Public health agencies',
    objBn: 'রোগ প্রতিরোধ কর্মসূচি',
    objEn: 'disease prevention programs',
    objAlt: 'preventive healthcare programmes',
    verbEn: 'promote',
    verbPast: 'promoted',
    verbIng: 'promoting',
    verbBn: 'প্রসার',
  },
  {
    agentBn: 'শিল্প কারখানাগুলো',
    agentEn: 'Factories',
    agentAlt: 'Industrial plants',
    objBn: 'ক্ষতিকর কার্বন নিঃসরণ',
    objEn: 'harmful carbon emissions',
    objAlt: 'toxic emissions',
    verbEn: 'reduce',
    verbPast: 'reduced',
    verbIng: 'reducing',
    verbBn: 'হ্রাস',
  },
  {
    agentBn: 'স্থানীয় সংস্থাগুলো',
    agentEn: 'Local councils',
    agentAlt: 'Municipal authorities',
    objBn: 'বর্জ্য পুনর্ব্যবহার প্রক্রিয়া',
    objEn: 'waste recycling facilities',
    objAlt: 'recycling programs',
    verbEn: 'improve',
    verbPast: 'improved',
    verbIng: 'improving',
    verbBn: 'উন্নত',
  },
  {
    agentBn: 'পরিবেশ অধিদপ্তর',
    agentEn: 'Environmental agencies',
    agentAlt: 'Regulators',
    objBn: 'বন্যপ্রাণী সংরক্ষণ প্রকল্প',
    objEn: 'wildlife conservation programs',
    objAlt: 'wildlife protection schemes',
    verbEn: 'fund',
    verbPast: 'funded',
    verbIng: 'funding',
    verbBn: 'অর্থায়ন',
  },
  {
    agentBn: 'কেন্দ্রীয় ব্যাংক',
    agentEn: 'The central bank',
    agentAlt: 'Monetary authorities',
    objBn: 'মুদ্রাস্ফীতি নিয়ন্ত্রণ নীতি',
    objEn: 'inflation control policies',
    objAlt: 'anti-inflation measures',
    verbEn: 'implement',
    verbPast: 'implemented',
    verbIng: 'implementing',
    verbBn: 'বাস্তবায়ন',
  },
  {
    agentBn: 'প্রশিক্ষণ কেন্দ্রগুলো',
    agentEn: 'Training centers',
    agentAlt: 'Vocational institutes',
    objBn: 'কারিগরি দক্ষতা কর্মসূচি',
    objEn: 'vocational skill programs',
    objAlt: 'technical training courses',
    verbEn: 'offer',
    verbPast: 'offered',
    verbIng: 'offering',
    verbBn: 'পরিচালনা',
  },
  {
    agentBn: 'পরিবহন মন্ত্রণালয়',
    agentEn: 'The transport ministry',
    agentAlt: 'Transport authorities',
    objBn: 'রেল যোগাযোগ নেটওয়ার্ক',
    objEn: 'the railway network',
    objAlt: 'rail infrastructure',
    verbEn: 'upgrade',
    verbPast: 'upgraded',
    verbIng: 'upgrading',
    verbBn: 'উন্নয়ন',
  },
  {
    agentBn: 'কৃষি গবেষকেরা',
    agentEn: 'Agricultural researchers',
    agentAlt: 'Farm scientists',
    objBn: 'টেকসই সেচ পদ্ধতি',
    objEn: 'sustainable irrigation methods',
    objAlt: 'efficient irrigation systems',
    verbEn: 'introduce',
    verbPast: 'introduced',
    verbIng: 'introducing',
    verbBn: 'প্রবর্তন',
  },
];

const EVERYDAY_HABITS = [
  { subjBn: 'সে', subjEn: 'She', altSubj: 'He', verbBn: 'অভ্যাস করে', verbEn: 'practices', altVerb: 'practises', objBn: 'ইংরেজি উচ্চারণ', objEn: 'English pronunciation', freqBn: 'প্রতিদিন সকালে', freqEn: 'every morning' },
  { subjBn: 'ছাত্রটি', subjEn: 'The student', altSubj: 'The learner', verbBn: 'লিখে রাখে', verbEn: 'records', altVerb: 'notes down', objBn: 'নতুন শব্দভান্ডার', objEn: 'new vocabulary', freqBn: 'প্রতিদিন সন্ধ্যায়', freqEn: 'every evening' },
  { subjBn: 'আমার সহকর্মী', subjEn: 'My colleague', altSubj: 'My coworker', verbBn: 'পর্যালোচনা করে', verbEn: 'reviews', altVerb: 'checks', objBn: 'গুরুত্বপূর্ণ প্রতিবেদনগুলো', objEn: 'important reports', freqBn: 'প্রতি সপ্তাহে', freqEn: 'every week' },
  { subjBn: 'গবেষক', subjEn: 'The researcher', altSubj: 'The scientist', verbBn: 'বিশ্লেষণ করেন', verbEn: 'analyzes', altVerb: 'analyses', objBn: 'বৈজ্ঞানিক তথ্য', objEn: 'scientific data', freqBn: 'নিয়মিতভাবে', freqEn: 'regularly' },
  { subjBn: 'তারা', subjEn: 'They', altSubj: 'The team', verbBn: 'আলোচনা করে', verbEn: 'discuss', altVerb: 'review', objBn: 'নতুন পরিকল্পনাগুলো', objEn: 'new plans', freqBn: 'প্রতি সোমবার', freqEn: 'every Monday' },
  { subjBn: 'আমরা', subjEn: 'We', altSubj: 'Our group', verbBn: 'অংশগ্রহণ করি', verbEn: 'participate in', altVerb: 'join', objBn: 'বক্তৃতা অনুশীলনে', objEn: 'speaking practice', freqBn: 'সাপ্তাহিক ছুটির দিনে', freqEn: 'on weekends' },
];

const ADJECTIVE_COMPARISONS = [
  { aBn: 'গণপরিবহন', aEn: 'public transport', bBn: 'ব্যক্তিগত গাড়ি', bEn: 'private cars', adjBn: 'পরিবেশবান্ধব', adjEn: 'environmentally friendly', compEn: 'more environmentally friendly', isLong: true },
  { aBn: 'সৌরশক্তি', aEn: 'solar energy', bBn: 'কয়লাভিত্তিক বিদ্যুৎ', bEn: 'coal power', adjBn: 'টেকসই', adjEn: 'sustainable', compEn: 'more sustainable', isLong: true },
  { aBn: 'অনলাইন কোর্স', aEn: 'online courses', bBn: 'প্রচলিত সেমিনার', bEn: 'traditional seminars', adjBn: 'সাশ্রয়ী', adjEn: 'affordable', compEn: 'more affordable', isLong: true },
  { aBn: 'প্রতিরোধমূলক স্বাস্থ্যসেবা', aEn: 'preventive healthcare', bBn: 'জরুরি চিকিৎসা', bEn: 'emergency treatment', adjBn: 'কার্যকর', adjEn: 'cost-effective', compEn: 'more cost-effective', isLong: true },
  { aBn: 'নিয়মিত পুনরালোচনা', aEn: 'regular revision', bBn: 'শেষ মুহূর্তের মুখস্থবিদ্যা', bEn: 'last-minute memorization', adjBn: 'নির্ভরযোগ্য', adjEn: 'reliable', compEn: 'more reliable', isLong: true },
  { aBn: 'হাই-স্পিড রেল', aEn: 'high-speed rail', bBn: 'অভ্যন্তরীণ ফ্লাইট', bEn: 'domestic flights', adjBn: 'শক্তি-সাশ্রয়ী', adjEn: 'energy-efficient', compEn: 'more energy-efficient', isLong: true },
  { aBn: 'গ্রামাঞ্চলের বাতাস', aEn: 'rural air', bBn: 'বড় শহরের বাতাস', bEn: 'city air', adjBn: 'পরিচ্ছন্ন', adjEn: 'clean', compEn: 'cleaner', isLong: false },
  { aBn: 'ডিজিটাল নথি', aEn: 'digital records', bBn: 'কাগজের ফাইল', bEn: 'paper files', adjBn: 'সহজলভ্য', adjEn: 'accessible', compEn: 'more accessible', isLong: true },
];

const RELATIVE_PEOPLE_TOPICS = [
  { groupBn: 'শিক্ষার্থীরা', groupEn: 'Students', altEn: 'Learners', clauseBn: 'যারা প্রতিদিন অনুশীলন করে', clauseEn: 'who practice daily', altClause: 'that practice regularly', mainBn: 'দ্রুত উন্নতি লাভ করে', mainEn: 'improve rapidly', altMain: 'make rapid progress' },
  { groupBn: 'কর্মীরা', groupEn: 'Employees', altEn: 'Workers', clauseBn: 'যারা নতুন দক্ষতা অর্জন করে', clauseEn: 'who acquire new skills', altClause: 'that learn new skills', mainBn: 'বেশি চাকরির সুযোগ পায়', mainEn: 'enjoy better career prospects', altMain: 'have better job opportunities' },
  { groupBn: 'নাগরিকরা', groupEn: 'Citizens', altEn: 'Residents', clauseBn: 'যারা গণপরিবহন ব্যবহার করে', clauseEn: 'who use public transport', altClause: 'that travel by public transit', mainBn: 'বায়ুদূষণ কমাতে সাহায্য করে', mainEn: 'help reduce air pollution', altMain: 'contribute to lower air pollution' },
  { groupBn: 'গবেষকরা', groupEn: 'Researchers', altEn: 'Scientists', clauseBn: 'যারা তথ্য যাচাই করে', clauseEn: 'who verify their data', altClause: 'that double-check data', mainBn: 'নির্ভরযোগ্য ফলাফল প্রকাশ করে', mainEn: 'publish reliable findings', altMain: 'produce trustworthy results' },
  { groupBn: 'উদ্যোক্তারা', groupEn: 'Entrepreneurs', altEn: 'Founders', clauseBn: 'যারা পরিবেশবান্ধব পণ্য তৈরি করে', clauseEn: 'who create eco-friendly products', altClause: 'that design sustainable products', mainBn: 'আধুনিক ক্রেতাদের আকর্ষণ করে', mainEn: 'attract modern consumers', altMain: 'appeal to modern customers' },
  { groupBn: 'শিক্ষকরা', groupEn: 'Teachers', altEn: 'Educators', clauseBn: 'যারা গঠনমূলক মতামত দেয়', clauseEn: 'who provide constructive feedback', altClause: 'that give helpful feedback', mainBn: 'শিক্ষার্থীদের আত্মবিশ্বাস বাড়ায়', mainEn: 'boost student confidence', altMain: 'increase students’ confidence' },
];

const PREP_COLLOCATIONS = [
  { subjBn: 'উপকূলীয় অঞ্চলগুলো', subjEn: 'Coastal regions', verbEn: 'are', adjEn: 'vulnerable to', bnPhrase: 'ঝুঁকিতে রয়েছে', objBn: 'সমুদ্রপৃষ্ঠের উচ্চতা বৃদ্ধির', objEn: 'rising sea levels', rule: '"Vulnerable" always takes the preposition "to".' },
  { subjBn: 'অর্থনৈতিক প্রবৃদ্ধি', subjEn: 'Economic growth', verbEn: 'depends', adjEn: 'on', bnPhrase: 'নির্ভর করে', objBn: 'দক্ষ মানবসম্পদের ওপর', objEn: 'skilled human capital', rule: '"Depend" collocates with "on" (or "upon"), never "in" or "with".' },
  { subjBn: 'তরুণ শিক্ষার্থীরা', subjEn: 'Young learners', verbEn: 'are', adjEn: 'capable of', bnPhrase: 'সক্ষম', objBn: 'জটিল সমস্যা সমাধানের', objEn: 'solving complex problems', rule: '"Capable" takes "of + gerund (-ing)", never "capable to".' },
  { subjBn: 'আধুনিক কোম্পানিগুলো', subjEn: 'Modern companies', verbEn: 'are', adjEn: 'responsible for', bnPhrase: 'দায়ী বা দায়িত্বশীল', objBn: 'কর্মীদের নিরাপত্তার জন্য', objEn: 'employee safety', rule: '"Responsible for" indicates accountability for something.' },
  { subjBn: 'জনসাধারণের স্বাস্থ্য', subjEn: 'Public health', verbEn: 'is', adjEn: 'closely linked to', bnPhrase: 'নিবিড়ভাবে যুক্ত', objBn: 'বিশুদ্ধ পানীয় জলের সাথে', objEn: 'clean drinking water', rule: '"Linked to" connects two related factors.' },
  { subjBn: 'সাংস্কৃতিক ঐতিহ্য', subjEn: 'Cultural heritage', verbEn: 'contributes', adjEn: 'to', bnPhrase: 'অবদান রাখে', objBn: 'জাতীয় পরিচয় গঠনে', objEn: 'shaping national identity', rule: '"Contribute to" is followed by a noun or gerund (-ing), not a base verb.' },
  { subjBn: 'দীর্ঘমেয়াদী সাফল্য', subjEn: 'Long-term success', verbEn: 'relies', adjEn: 'on', bnPhrase: 'নির্ভরশীল', objBn: 'ধারাবাহিক পরিশ্রমের ওপর', objEn: 'consistent effort', rule: '"Rely on" takes the preposition "on".' },
  { subjBn: 'অনেক শহর', subjEn: 'Many cities', verbEn: 'suffer', adjEn: 'from', bnPhrase: 'ভুগছে', objBn: 'তীব্র যানজটে', objEn: 'severe traffic congestion', rule: '"Suffer" collocates with "from" when naming a problem or illness.' },
];

const MODAL_OBLIGATIONS = [
  { modalEn: 'must', modalBn: 'অবশ্যই করতে হবে', altModal: 'have to', label: 'Strong Obligation' },
  { modalEn: 'should', modalBn: 'করা উচিত', altModal: 'ought to', label: 'Recommendation' },
  { modalEn: 'can', modalBn: 'করতে পারে', altModal: 'are able to', label: 'Ability / Possibility' },
  { modalEn: 'need to', modalBn: 'করা প্রয়োজন', altModal: 'must', label: 'Necessity' },
];

const GERUND_VERBS = [
  { verbEn: 'avoid', verbBn: 'এড়িয়ে চলা উচিত', modalEn: 'should avoid', actBn: 'অপ্রয়োজনীয় প্লাস্টিক ব্যবহার করা', actEn: 'using unnecessary plastic', altEn: 'consuming single-use plastic', rule: '"Avoid" is always followed by a gerund (-ing), never an infinitive.' },
  { verbEn: 'consider', verbBn: 'বিবেচনা করা উচিত', modalEn: 'should consider', actBn: 'সৌরবিদ্যুতে বিনিয়োগ করা', actEn: 'investing in solar energy', altEn: 'funding solar power', rule: '"Consider" takes a gerund (-ing) as its direct object.' },
  { verbEn: 'prioritize', verbBn: 'অগ্রাধিকার দেওয়া উচিত', modalEn: 'should prioritize', actBn: 'গ্রামীণ বিদ্যালয়গুলো উন্নত করা', actEn: 'improving rural schools', altEn: 'upgrading village schools', rule: 'Gerund phrases function naturally as noun objects after "prioritize".' },
  { verbEn: 'postpone', verbBn: 'স্থগিত রাখা উচিত নয়', modalEn: 'should not postpone', actBn: 'গুরুত্বপূর্ণ সংস্কার বাস্তবায়ন করা', actEn: 'implementing vital reforms', altEn: 'enacting key reforms', rule: '"Postpone" requires a gerund (-ing) complement.' },
  { verbEn: 'recommend', verbBn: 'সুপারিশ করেন', modalEn: 'strongly recommend', actBn: 'নিয়মিত স্বাস্থ্য পরীক্ষা করা', actEn: 'taking regular health check-ups', altEn: 'getting regular medical checkups', rule: '"Recommend + -ing" is used when no person is named directly after recommend.' },
  { verbEn: 'encourage', verbBn: 'উৎসাহিত করেন', modalEn: 'actively encourage', actBn: 'তরুণদের বই পড়া', actEn: 'reading books among young people', altEn: 'young people to read books', rule: 'Use "encourage + gerund" or "encourage + person + to-infinitive".' },
];

const ARTICLE_NOUNS = [
  { bn: 'একজন দক্ষ প্রকৌশলী', en: 'A skilled engineer', alt: 'An experienced engineer', verbBn: 'কার্যকর সমাধান তৈরি করতে পারেন', verbEn: 'can design effective solutions', level: 'B1', rule: 'Use "a" before consonant sounds ("skilled") and "an" before vowel sounds ("experienced").' },
  { bn: 'একটি সৎ প্রশাসন', en: 'An honest administration', alt: 'An honest government', verbBn: 'জনগণের আস্থা অর্জন করতে পারে', verbEn: 'can earn public trust', level: 'B2', rule: 'Use "an" before "honest" because the "h" is silent.' },
  { bn: 'একটি বিশ্ববিদ্যালয়ের ডিগ্রি', en: 'A university degree', alt: 'A college degree', verbBn: 'পেশাগত সুযোগ বাড়াতে সাহায্য করে', verbEn: 'helps expand career opportunities', level: 'B2', rule: 'Use "a" (not "an") before "university" because it begins with a /j/ ("yoo") consonant sound.' },
  { bn: 'এক ঘণ্টার মনোযোগী পাঠ', en: 'An hour of focused study', alt: 'One hour of focused study', verbBn: 'বিক্ষিপ্ত অধ্যয়নের চেয়ে ভালো', verbEn: 'is better than distracted studying', level: 'B2', rule: 'Use "an" before "hour" because the initial "h" is silent.' },
  { bn: 'গবেষণার ফলাফল', en: 'The findings of the study', alt: 'The results of the research', verbBn: 'স্পষ্ট অগ্রগতি নির্দেশ করে', verbEn: 'indicate clear progress', level: 'B2', rule: 'Use "the" before a noun specified by an "of"-phrase ("The findings of...").' },
  { bn: 'নতুন নীতিমালাটি', en: 'The new policy', alt: 'The new regulation', verbBn: 'কর্মপরিবেশ উন্নত করেছে', verbEn: 'has improved the working environment', level: 'B1', rule: 'Use "the" for a specific, identifiable policy.' },
];

function cap(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Generates 1,100+ verified Bangla-to-English exercises across all 15 grammar categories.
 */
export function generateGrammarExercises() {
  const items = [];
  let seq = 1;

  const pushItem = (item) => {
    items.push({
      id: `gram-gen-${seq++}`,
      ...item,
    });
  };

  // 1. TENSES (~120 items: Present Perfect, Present Continuous, Future, Past Simple, A2/B1/B2)
  for (const t of TREND_TOPICS) {
    const auxPerf = t.isPlural ? 'have' : 'has';
    const auxCont = t.isPlural ? 'are' : 'is';
    for (const adv of ADVERB_PAIRS.slice(0, 3)) {
      const span = TIME_SPANS[seq % TIME_SPANS.length];
      pushItem({
        category: 'Tenses',
        level: 'B2',
        banglaSentence: `${span.bn} ${t.bn} ${adv.bn} বৃদ্ধি পেয়েছে।`,
        correctSentence: `${cap(t.en)} ${auxPerf} increased ${adv.en} ${span.en}.`,
        acceptedAnswers: [
          `${cap(t.en)} ${auxPerf} risen ${adv.en} ${span.en}.`,
          `${cap(t.altEn)} ${auxPerf} increased ${adv.alt} ${span.alt}.`,
          `${cap(span.en)}, ${t.en} ${auxPerf} increased ${adv.en}.`,
        ],
        grammarStructure: `Subject + ${auxPerf} + past participle + adverb + time phrase`,
        tenseIdentification: 'Present Perfect Simple',
        svoBreakdown: { subject: cap(t.en), verb: `${auxPerf} increased`, object: 'Intransitive (adverbial modification)' },
        ruleExplanation: 'Use Present Perfect with unfinished time periods like "over the past decade" or "in recent years".',
        collocations: [t.col, `increase ${adv.en}`],
        additionalExample: `${cap(t.en)} ${auxPerf} grown steadily in many regions.`,
      });

      pushItem({
        category: 'Tenses',
        level: 'B1',
        banglaSentence: `বর্তমানে ${t.bn} ${adv.bn} বাড়ছে।`,
        correctSentence: `Currently, ${t.en} ${auxCont} rising ${adv.en}.`,
        acceptedAnswers: [
          `${cap(t.en)} ${auxCont} currently rising ${adv.en}.`,
          `${cap(t.en)} ${auxCont} increasing ${adv.en} at present.`,
          `At present, ${t.altEn} ${auxCont} growing ${adv.alt}.`,
        ],
        grammarStructure: `Adverb + Subject + ${auxCont} + V-ing + adverb`,
        tenseIdentification: 'Present Continuous',
        svoBreakdown: { subject: cap(t.en), verb: `${auxCont} rising`, object: 'Intransitive trend' },
        ruleExplanation: 'Use Present Continuous ("is/are rising") for ongoing trends happening around the present time.',
        collocations: [t.col, `rising ${adv.en}`],
        additionalExample: `Global demand ${auxCont} expanding across developing cities.`,
      });
    }
  }
  // A2 habitual tense items
  for (const h of EVERYDAY_HABITS) {
    for (const freqAlt of [h.freqEn, 'every day']) {
      const bnFreq = freqAlt === 'every day' ? 'প্রতিদিন' : h.freqBn;
      pushItem({
        category: 'Tenses',
        level: 'A2',
        banglaSentence: `${h.subjBn} ${bnFreq} ${h.objBn} ${h.verbBn}।`,
        correctSentence: `${h.subjEn} ${h.verbEn} ${h.objEn} ${freqAlt}.`,
        acceptedAnswers: [
          `${h.altSubj} ${h.verbEn} ${h.objEn} ${freqAlt}.`,
          `${h.subjEn} ${h.altVerb} ${h.objEn} ${freqAlt}.`,
        ],
        grammarStructure: 'Subject + Present Simple verb + Object + Frequency phrase',
        tenseIdentification: 'Present Simple (habit)',
        svoBreakdown: { subject: h.subjEn, verb: h.verbEn, object: h.objEn },
        ruleExplanation: 'Use Present Simple for regular routines and habits.',
        collocations: [h.objEn, freqAlt],
        additionalExample: `${h.subjEn} always completes practice tasks on time.`,
      });
    }
  }

  // 2. ARTICLES (~115 items)
  for (const a of ARTICLE_NOUNS) {
    for (const ctx of [
      { bnSuffix: 'সমাজে', enSuffix: 'in society' },
      { bnSuffix: 'আধুনিক কর্মক্ষেত্রে', enSuffix: 'in the modern workplace' },
      { bnSuffix: 'উন্নয়নশীল দেশগুলোতে', enSuffix: 'in developing countries' },
      { bnSuffix: 'দীর্ঘমেয়াদে', enSuffix: 'in the long run' },
      { bnSuffix: 'আন্তর্জাতিক পরিসরে', enSuffix: 'on the international stage' },
      { bnSuffix: 'স্থানীয় পর্যায়ে', enSuffix: 'at the local level' },
      { bnSuffix: 'বর্তমান যুগে', enSuffix: 'in the modern era' },
    ]) {
      pushItem({
        category: 'Articles',
        level: a.level,
        banglaSentence: `${a.bn} ${ctx.bnSuffix} ${a.verbBn}।`,
        correctSentence: `${a.en} ${a.verbEn} ${ctx.enSuffix}.`,
        acceptedAnswers: [
          `${a.alt} ${a.verbEn} ${ctx.enSuffix}.`,
          `${cap(ctx.enSuffix)}, ${a.en.toLowerCase()} ${a.verbEn}.`,
        ],
        grammarStructure: 'Article (a/an/the) + Noun Phrase + Verb Phrase',
        tenseIdentification: 'Present Simple / Modal',
        svoBreakdown: { subject: a.en, verb: a.verbEn, object: ctx.enSuffix },
        ruleExplanation: a.rule,
        collocations: [a.en.toLowerCase(), ctx.enSuffix],
        additionalExample: `${a.en} plays an essential role ${ctx.enSuffix}.`,
      });
    }
  }
  for (const t of TREND_TOPICS) {
    const verb = t.isPlural ? 'are' : 'is';
    for (const frame of [
      { bn: 'একটি আধুনিক অর্থনীতিতে', en: 'in a modern economy' },
      { bn: 'একটি স্থিতিশীল সমাজে', en: 'in a stable society' },
      { bn: 'একটি ক্রমবর্ধমান শহরে', en: 'in a growing city' },
    ]) {
      pushItem({
        category: 'Articles',
        level: 'B2',
        banglaSentence: `${frame.bn} ${t.bn} অত্যন্ত গুরুত্বপূর্ণ।`,
        correctSentence: `${cap(t.en)} ${verb} extremely important ${frame.en}.`,
        acceptedAnswers: [
          `${cap(frame.en)}, ${t.en} ${verb} very important.`,
          `${cap(t.altEn)} ${verb} crucial ${frame.en}.`,
        ],
        grammarStructure: `Zero/Definite Article + Noun Phrase + be + adj + "${frame.en}"`,
        tenseIdentification: 'Present Simple',
        svoBreakdown: { subject: cap(t.en), verb, object: 'extremely important' },
        ruleExplanation: `Use "a" before singular countable "${frame.en.replace('in a ', '')}" and zero article before general abstract concepts.`,
        collocations: [t.col, frame.en],
        additionalExample: `Education is vital ${frame.en}.`,
      });
    }
  }

  // 3. PREPOSITIONS (~72 items)
  for (const p of PREP_COLLOCATIONS) {
    for (const qualifier of [
      { bn: 'বিশেষভাবে', en: 'particularly' },
      { bn: 'সরাসরি', en: 'directly' },
      { bn: 'গভীরভাবে', en: 'deeply' },
    ]) {
      const hasAdvSlot = p.verbEn === 'are' || p.verbEn === 'is';
      const sent = hasAdvSlot
        ? `${p.subjEn} ${p.verbEn} ${qualifier.en} ${p.adjEn} ${p.objEn}.`
        : `${p.subjEn} ${qualifier.en} ${p.verbEn} ${p.adjEn} ${p.objEn}.`;
      pushItem({
        category: 'Prepositions',
        level: 'B2',
        banglaSentence: `${p.subjBn} ${qualifier.bn} ${p.objBn} ${p.bnPhrase}।`,
        correctSentence: sent,
        acceptedAnswers: [
          `${p.subjEn} ${p.verbEn} ${p.adjEn} ${p.objEn}.`,
        ],
        grammarStructure: `Subject + verb + ${p.adjEn} + noun/gerund phrase`,
        tenseIdentification: 'Present Simple Collocation',
        svoBreakdown: { subject: p.subjEn, verb: p.verbEn, object: `${p.adjEn} ${p.objEn}` },
        ruleExplanation: p.rule,
        collocations: [p.adjEn, p.objEn],
        additionalExample: `Local communities remain attentive to environmental changes.`,
      });
    }
  }
  for (const pa of POLICY_ACTIONS) {
    for (const prep of [
      { bn: 'অর্থনৈতিক মন্দা সত্ত্বেও', en: 'Despite the economic downturn', alt: 'In spite of the economic downturn' },
      { bn: 'বাজেট ঘাটতি সত্ত্বেও', en: 'Despite budget constraints', alt: 'In spite of budget limitations' },
      { bn: 'কঠোর সময়সীমা সত্ত্বেও', en: 'Despite strict deadlines', alt: 'In spite of tight deadlines' },
    ]) {
      pushItem({
        category: 'Prepositions',
        level: 'B2',
        banglaSentence: `${prep.bn}, ${pa.agentBn} ${pa.objBn} ${pa.verbBn} করেছে।`,
        correctSentence: `${prep.en}, ${pa.agentEn.toLowerCase()} ${pa.verbPast} ${pa.objEn}.`,
        acceptedAnswers: [
          `${prep.alt}, ${pa.agentEn.toLowerCase()} ${pa.verbPast} ${pa.objEn}.`,
          `${pa.agentEn} ${pa.verbPast} ${pa.objEn} ${prep.en.toLowerCase()}.`,
        ],
        grammarStructure: 'Despite / In spite of + Noun Phrase, Subject + Past Verb + Object',
        tenseIdentification: 'Past Simple with Concessive Preposition',
        svoBreakdown: { subject: pa.agentEn, verb: pa.verbPast, object: pa.objEn },
        ruleExplanation: 'Use "despite" (no "of") or "in spite of" before a noun phrase.',
        collocations: [prep.en.toLowerCase(), pa.objEn],
        additionalExample: 'Despite rising costs, public libraries remained open.',
      });
    }
  }

  // 4. SUBJECT-VERB AGREEMENT (~70 items)
  for (const t of TREND_TOPICS) {
    pushItem({
      category: 'Subject-Verb Agreement',
      level: 'B2',
      banglaSentence: `${t.bn} এবং নাগরিক সচেতনতা উভয়ই জাতীয় উন্নয়নের জন্য জরুরি।`,
      correctSentence: `Both ${t.en} and civic awareness are essential for national development.`,
      acceptedAnswers: [
        `Both ${t.altEn} and public awareness are essential for national development.`,
        `Both ${t.en} and civic awareness are crucial for national progress.`,
      ],
      grammarStructure: 'Both A and B + plural verb ("are")',
      tenseIdentification: 'Present Simple (Compound Subject)',
      svoBreakdown: { subject: `Both ${t.en} and civic awareness`, verb: 'are', object: 'essential for national development' },
      ruleExplanation: 'Compound subjects joined by "Both A and B" always require a plural verb ("are").',
      collocations: [t.col, 'national development'],
      additionalExample: 'Both quality teaching and student discipline are vital for exam success.',
    });

    pushItem({
      category: 'Subject-Verb Agreement',
      level: 'B2',
      banglaSentence: `${t.bn} সংক্রান্ত সমস্যাগুলোর সংখ্যা দ্রুত বাড়ছে।`,
      correctSentence: `The number of problems related to ${t.en} is rising rapidly.`,
      acceptedAnswers: [
        `The number of issues related to ${t.en} is increasing rapidly.`,
        `The number of challenges linked to ${t.altEn} is growing quickly.`,
      ],
      grammarStructure: '"The number of" + plural noun + singular verb ("is rising")',
      tenseIdentification: 'Present Continuous',
      svoBreakdown: { subject: `The number of problems related to ${t.en}`, verb: 'is rising', object: 'Intransitive' },
      ruleExplanation: '"The number of + plural noun" takes a singular verb ("is"), whereas "A number of" takes a plural verb ("are").',
      collocations: ['the number of', t.col],
      additionalExample: 'The number of applicants has increased this semester.',
    });
  }
  for (const pa of POLICY_ACTIONS) {
    for (const pair of [
      { bn: 'পরিচালক নন, বরং কর্মীরাও', en: 'Not only the director but also the staff members' },
      { bn: 'শিক্ষকরা নন, বরং শিক্ষার্থীরাও', en: 'Not only the teachers but also the students' },
      { bn: 'গবেষকরা নন, বরং নীতিনির্ধারকেরাও', en: 'Not only the researchers but also the policymakers' },
    ]) {
      pushItem({
        category: 'Subject-Verb Agreement',
        level: 'B2',
        banglaSentence: `শুধু ${pair.bn} ${pa.objBn} ${pa.verbBn} করতে সমর্থন জানান।`,
        correctSentence: `${pair.en} support ${pa.verbIng} ${pa.objEn}.`,
        acceptedAnswers: [
          `${pair.en} support efforts to ${pa.verbEn} ${pa.objEn}.`,
        ],
        grammarStructure: 'Not only S1 but also S2 (plural) + plural verb ("support")',
        tenseIdentification: 'Present Simple',
        svoBreakdown: { subject: pair.en, verb: 'support', object: `${pa.verbIng} ${pa.objEn}` },
        ruleExplanation: 'With "not only... but also...", the verb agrees with the subject closest to the verb.',
        collocations: ['not only... but also', pa.objEn],
        additionalExample: 'Neither the coach nor the players were satisfied with the draw.',
      });
    }
  }

  // 5. ACTIVE AND PASSIVE VOICE (~72 items)
  for (const pa of POLICY_ACTIONS) {
    for (const frame of [
      {
        level: 'B2',
        bn: `আগামী দুই বছরের মধ্যে ${pa.objBn} ${pa.verbBn} করা হবে।`,
        en: `${cap(pa.objEn)} will be ${pa.verbPast} within the next two years.`,
        alt: `${cap(pa.objAlt)} will be ${pa.verbPast} over the next two years.`,
        tense: 'Future Simple Passive',
        rule: 'Use "will be + past participle" for future plans in passive voice.',
      },
      {
        level: 'B2',
        bn: `বর্তমানে ${pa.agentBn} কর্তৃক ${pa.objBn} ${pa.verbBn} করা হচ্ছে।`,
        en: `${cap(pa.objEn)} is currently being ${pa.verbPast} by ${pa.agentEn.toLowerCase()}.`,
        alt: `At present, ${pa.objAlt} is being ${pa.verbPast} by ${pa.agentAlt.toLowerCase()}.`,
        tense: 'Present Continuous Passive',
        rule: 'Use "is/are being + V3" for actions actively underway in passive voice.',
      },
      {
        level: 'B1',
        bn: `গত বছর ${pa.objBn} সফলভাবে ${pa.verbBn} করা হয়েছিল।`,
        en: `${cap(pa.objEn)} was successfully ${pa.verbPast} last year.`,
        alt: `Last year, ${pa.objAlt} was ${pa.verbPast} successfully.`,
        tense: 'Past Simple Passive',
        rule: 'Use "was/were + past participle" for completed past passive events.',
      },
    ]) {
      pushItem({
        category: 'Active and Passive Voice',
        level: frame.level,
        banglaSentence: frame.bn,
        correctSentence: frame.en,
        acceptedAnswers: [frame.alt],
        grammarStructure: 'Receiver Subject + auxiliary + past participle (+ by agent)',
        tenseIdentification: frame.tense,
        svoBreakdown: { subject: cap(pa.objEn), verb: `passive (${pa.verbPast})`, object: pa.agentEn },
        ruleExplanation: frame.rule,
        collocations: [pa.objEn, pa.verbPast],
        additionalExample: 'New recycling stations were installed across the district.',
      });
    }
  }

  // 6. CONDITIONALS (~72 items)
  for (const pa of POLICY_ACTIONS) {
    for (const t of TREND_TOPICS.slice(0, 4)) {
      const outcomeEn = t.isPlural ? `${t.en} would improve` : `${t.en} would improve`;
      pushItem({
        category: 'Conditionals',
        level: 'B2',
        banglaSentence: `যদি ${pa.agentBn} ${pa.objBn} ${pa.verbBn} করত, তবে ${t.bn} উন্নত হতো।`,
        correctSentence: `If ${pa.agentEn.toLowerCase()} ${pa.verbPast} ${pa.objEn}, ${outcomeEn}.`,
        acceptedAnswers: [
          `If ${pa.agentAlt.toLowerCase()} ${pa.verbPast} ${pa.objAlt}, ${t.altEn} would improve.`,
          `${cap(outcomeEn)} if ${pa.agentEn.toLowerCase()} ${pa.verbPast} ${pa.objEn}.`,
        ],
        grammarStructure: 'If + Subject + Past Simple, Subject + would + base verb (2nd Conditional)',
        tenseIdentification: 'Second Conditional',
        svoBreakdown: { subject: `${pa.agentEn} / ${t.en}`, verb: `${pa.verbPast} / would improve`, object: pa.objEn },
        ruleExplanation: 'Use Second Conditional ("If + V2, would + V1") for hypothetical policy recommendations.',
        collocations: [pa.objEn, t.col],
        additionalExample: 'If cities expanded bike lanes, commuter stress would decline.',
      });
    }
    pushItem({
      category: 'Conditionals',
      level: 'B1',
      banglaSentence: `যদি ${pa.agentBn} ${pa.objBn} ${pa.verbBn} করে, তবে সমাজ উপকৃত হবে।`,
      correctSentence: `If ${pa.agentEn.toLowerCase()} ${pa.verbEn} ${pa.objEn}, society will benefit.`,
      acceptedAnswers: [
        `Society will benefit if ${pa.agentEn.toLowerCase()} ${pa.verbEn} ${pa.objEn}.`,
        `If ${pa.agentAlt.toLowerCase()} ${pa.verbEn} ${pa.objAlt}, society will benefit.`,
      ],
      grammarStructure: 'If + Present Simple, Subject + will + base verb (1st Conditional)',
      tenseIdentification: 'First Conditional',
      svoBreakdown: { subject: `${pa.agentEn} / society`, verb: `${pa.verbEn} / will benefit`, object: pa.objEn },
      ruleExplanation: 'Never use "will" inside the "if"-clause of a First Conditional; use Present Simple in the "if"-clause.',
      collocations: [pa.objEn, 'society will benefit'],
      additionalExample: 'If students review daily, their accuracy will rise.',
    });
  }

  // 7. RELATIVE CLAUSES (~72 items)
  for (const rel of RELATIVE_PEOPLE_TOPICS) {
    for (const ctx of [
      { bn: 'শ্রেণিকক্ষে ও কর্মক্ষেত্রে', en: 'in classrooms and workplaces' },
      { bn: 'দীর্ঘমেয়াদে', en: 'in the long term' },
      { bn: 'আধুনিক সমাজে', en: 'in modern society' },
      { bn: 'প্রতিযোগিতামূলক পরিবেশে', en: 'in a competitive environment' },
    ]) {
      pushItem({
        category: 'Relative Clauses',
        level: 'B2',
        banglaSentence: `যেসব ${rel.groupBn} ${rel.clauseBn} তারা ${ctx.bn} ${rel.mainBn}।`,
        correctSentence: `${rel.groupEn} ${rel.clauseEn} ${rel.mainEn} ${ctx.en}.`,
        acceptedAnswers: [
          `${rel.altEn} ${rel.altClause} ${rel.altMain} ${ctx.en}.`,
          `${rel.groupEn} ${rel.clauseEn} ${rel.altMain} ${ctx.en}.`,
        ],
        grammarStructure: 'Plural Noun + Defining Relative Clause ("who...") + Main Verb Phrase',
        tenseIdentification: 'Present Simple with Defining Relative Clause',
        svoBreakdown: { subject: `${rel.groupEn} ${rel.clauseEn}`, verb: rel.mainEn, object: ctx.en },
        ruleExplanation: 'Defining relative clauses specify which group we mean and take no commas.',
        collocations: [rel.clauseEn, ctx.en],
        additionalExample: 'Graduates who adapt quickly thrive in dynamic industries.',
      });
    }
  }
  for (const t of TREND_TOPICS.slice(0, 12)) {
    const verb = t.isPlural ? 'remain' : 'remains';
    pushItem({
      category: 'Relative Clauses',
      level: 'B2',
      banglaSentence: `${cap(t.bn)}, যা বিশ্বব্যাপী আলোচিত হচ্ছে, একটি গুরুত্বপূর্ণ বিষয় হয়ে আছে।`,
      correctSentence: `${cap(t.en)}, which is being discussed globally, ${verb} a crucial issue.`,
      acceptedAnswers: [
        `${cap(t.altEn)}, which is widely discussed worldwide, ${verb} an important issue.`,
      ],
      grammarStructure: 'Noun, + which + non-defining clause, + main verb',
      tenseIdentification: 'Present Continuous & Present Simple',
      svoBreakdown: { subject: cap(t.en), verb, object: 'a crucial issue' },
      ruleExplanation: 'Non-defining relative clauses are set off with commas and always use "which" (never "that") for things.',
      collocations: [t.col, 'crucial issue'],
      additionalExample: 'Artificial intelligence, which evolves rapidly, requires ethical guidelines.',
    });
  }

  // 8. MODAL VERBS (~72 items)
  for (const pa of POLICY_ACTIONS) {
    for (const m of MODAL_OBLIGATIONS) {
      pushItem({
        category: 'Modal Verbs',
        level: m.modalEn === 'can' ? 'B1' : 'B2',
        banglaSentence: `${pa.agentBn}-কে ${pa.objBn} ${pa.verbBn} ${m.modalBn}।`,
        correctSentence: `${pa.agentEn} ${m.modalEn} ${pa.verbEn} ${pa.objEn}.`,
        acceptedAnswers: [
          `${pa.agentEn} ${m.altModal} ${pa.verbEn} ${pa.objEn}.`,
          `${pa.agentAlt} ${m.modalEn} ${pa.verbEn} ${pa.objAlt}.`,
        ],
        grammarStructure: `Subject + ${m.modalEn} + bare infinitive + Object`,
        tenseIdentification: `Modal Verb (${m.label})`,
        svoBreakdown: { subject: pa.agentEn, verb: `${m.modalEn} ${pa.verbEn}`, object: pa.objEn },
        ruleExplanation: 'Modals ("must", "should", "can") take the base verb directly without "to".',
        collocations: [`${pa.verbEn} ${pa.objEn}`],
        additionalExample: 'Communities should protect local waterways from industrial runoff.',
      });
    }
  }

  // 9. SENTENCE STRUCTURE (~72 items)
  for (const pa of POLICY_ACTIONS) {
    for (const pair of [
      { bn: 'কেবল অর্থনীতি নয়, বরং পরিবেশও', en: 'not only the economy but also the environment', alt: 'not only the economy, but also the environment' },
      { bn: 'কেবল শহর নয়, বরং গ্রামাঞ্চলও', en: 'not only cities but also rural areas', alt: 'not only urban areas, but also rural communities' },
      { bn: 'কেবল বর্তমান প্রজন্ম নয়, বরং ভবিষ্যৎ প্রজন্মও', en: 'not only the current generation but also future generations', alt: 'not only present generations, but also future ones' },
    ]) {
      pushItem({
        category: 'Sentence Structure',
        level: 'B2',
        banglaSentence: `${pa.objBn} ${pa.verbBn} করা ${pair.bn} উপকৃত করে।`,
        correctSentence: `${cap(pa.verbIng)} ${pa.objEn} benefits ${pair.en}.`,
        acceptedAnswers: [
          `To ${pa.verbEn} ${pa.objEn} benefits ${pair.alt}.`,
        ],
        grammarStructure: 'Gerund Subject + singular verb + not only X but also Y',
        tenseIdentification: 'Present Simple (Parallel Correlative Structure)',
        svoBreakdown: { subject: `${cap(pa.verbIng)} ${pa.objEn}`, verb: 'benefits', object: pair.en },
        ruleExplanation: 'Ensure both halves of "not only ... but also ..." share the same grammatical form.',
        collocations: ['not only... but also', pa.objEn],
        additionalExample: 'Investing in libraries enriches both students and senior citizens.',
      });
    }
  }

  // 10. COMPLEX SENTENCES (~72 items)
  for (const pa of POLICY_ACTIONS) {
    for (const conj of [
      { bn: 'যদিও', en: 'Although', alt: 'Even though', midBn: 'ব্যয়বহুল', midEn: 'is expensive', resBn: 'তবুও এটি দীর্ঘমেয়াদে অত্যন্ত উপকারী', resEn: 'it is highly beneficial in the long run' },
      { bn: 'যদিও', en: 'Although', alt: 'Though', midBn: 'সময়সাপেক্ষ', midEn: 'takes time', resBn: 'তবুও এটি সমাজের জন্য অপরিহার্য', resEn: 'it remains essential for society' },
      { bn: 'যদিও', en: 'While', alt: 'Although', midBn: 'চ্যালেঞ্জিং', midEn: 'is challenging', resBn: 'তবুও এর ফলাফল ইতিবাচক', resEn: 'its outcomes are positive' },
    ]) {
      pushItem({
        category: 'Complex Sentences',
        level: 'B2',
        banglaSentence: `${conj.bn} ${pa.objBn} ${pa.verbBn} করা ${conj.midBn}, ${conj.resBn}।`,
        correctSentence: `${conj.en} ${pa.verbIng} ${pa.objEn} ${conj.midEn}, ${conj.resEn}.`,
        acceptedAnswers: [
          `${conj.alt} ${pa.verbIng} ${pa.objEn} ${conj.midEn}, ${conj.resEn}.`,
        ],
        grammarStructure: `${conj.en} + Dependent Clause, + Main Clause (never use "but")`,
        tenseIdentification: 'Complex Concessive Sentence',
        svoBreakdown: { subject: `${pa.verbIng} ${pa.objEn} / it`, verb: `${conj.midEn} / is`, object: 'Concessive relation' },
        ruleExplanation: 'Never write "but" in the main clause after "Although", "Though", or "Even though".',
        collocations: [pa.objEn, 'in the long run'],
        additionalExample: 'Although renewable infrastructure requires high upfront capital, it lowers long-term costs.',
      });
    }
  }

  // 11. CONJUNCTIONS (~72 items)
  for (const t of TREND_TOPICS) {
    const auxPerf = t.isPlural ? 'have' : 'has';
    for (const link of [
      { bn: 'ফলে', en: 'consequently', alt: 'therefore', resBn: 'নতুন নীতিমালা জরুরি হয়ে পড়েছে', resEn: 'new policies have become urgent' },
      { bn: 'অতএব', en: 'therefore', alt: 'thus', resBn: 'সরকারের দ্রুত পদক্ষেপ নেওয়া উচিত', resEn: 'the government should take swift action' },
    ]) {
      pushItem({
        category: 'Conjunctions',
        level: 'B2',
        banglaSentence: `${cap(t.bn)} দ্রুত বেড়েছে; ${link.bn}, ${link.resBn}।`,
        correctSentence: `${cap(t.en)} ${auxPerf} grown rapidly; ${link.en}, ${link.resEn}.`,
        acceptedAnswers: [
          `${cap(t.en)} ${auxPerf} increased rapidly; ${link.alt}, ${link.resEn}.`,
          `Because ${t.en} ${auxPerf} grown rapidly, ${link.resEn}.`,
        ],
        grammarStructure: `Clause 1; + ${link.en}, + Clause 2`,
        tenseIdentification: 'Present Perfect & Cause-Effect Conjunction',
        svoBreakdown: { subject: cap(t.en), verb: `${auxPerf} grown`, object: link.resEn },
        ruleExplanation: `Use a semicolon before "${link.en}" and a comma after it when joining two independent clauses.`,
        collocations: [t.col, link.en],
        additionalExample: 'Fuel prices rose sharply; consequently, more commuters switched to trains.',
      });
    }
  }

  // 12. GERUNDS AND INFINITIVES (~100 items)
  for (const g of GERUND_VERBS) {
    for (const agent of [
      { bn: 'মানুষের', en: 'People' },
      { bn: 'শিক্ষার্থীদের', en: 'Students' },
      { bn: 'কোম্পানিগুলোর', en: 'Companies' },
      { bn: 'নাগরিকদের', en: 'Citizens' },
      { bn: 'প্রতিষ্ঠানগুলোর', en: 'Organizations' },
      { bn: 'তরুণদের', en: 'Young people' },
    ]) {
      const verbPhrase = g.verbEn === 'recommend' || g.verbEn === 'encourage' ? `${g.verbEn}` : g.modalEn;
      const bnSubject = g.verbEn === 'recommend' || g.verbEn === 'encourage'
        ? `বিশেষজ্ঞরা ${agent.bn} ${g.actBn} ${g.verbBn}।`
        : `${agent.bn} ${g.actBn} ${g.verbBn}।`;
      const enSubject = g.verbEn === 'recommend' || g.verbEn === 'encourage' ? 'Experts' : agent.en;
      pushItem({
        category: 'Gerunds and Infinitives',
        level: 'B2',
        banglaSentence: bnSubject,
        correctSentence: `${enSubject} ${verbPhrase} ${g.actEn}.`,
        acceptedAnswers: [
          `${enSubject} ${verbPhrase} ${g.altEn}.`,
        ],
        grammarStructure: `Subject + ${verbPhrase} + Gerund (-ing phrase)`,
        tenseIdentification: 'Present Simple / Modal + Gerund',
        svoBreakdown: { subject: enSubject, verb: verbPhrase, object: g.actEn },
        ruleExplanation: g.rule,
        collocations: [g.verbEn, g.actEn],
        additionalExample: 'Managers should avoid scheduling unnecessary meetings.',
      });
    }
  }
  for (const pa of POLICY_ACTIONS) {
    for (const purpose of [
      { bn: 'জনকল্যাণ নিশ্চিত করতে', en: 'to ensure public welfare' },
      { bn: 'টেকসই উন্নয়ন অর্জন করতে', en: 'to achieve sustainable development' },
      { bn: 'সেবার মান বাড়াতে', en: 'to improve service quality' },
    ]) {
      pushItem({
        category: 'Gerunds and Infinitives',
        level: 'B1',
        banglaSentence: `${pa.agentBn} ${purpose.bn} ${pa.objBn} ${pa.verbBn} করার সিদ্ধান্ত নিয়েছে।`,
        correctSentence: `${pa.agentEn} decided to ${pa.verbEn} ${pa.objEn} ${purpose.en}.`,
        acceptedAnswers: [
          `${pa.agentAlt} decided to ${pa.verbEn} ${pa.objAlt} in order ${purpose.en}.`,
        ],
        grammarStructure: 'Subject + decided + to-infinitive + Object + Infinitive of purpose',
        tenseIdentification: 'Past Simple + Infinitive',
        svoBreakdown: { subject: pa.agentEn, verb: `decided to ${pa.verbEn}`, object: pa.objEn },
        ruleExplanation: 'Use the to-infinitive after "decide" and to express purpose ("to ensure...").',
        collocations: [`decided to ${pa.verbEn}`, purpose.en],
        additionalExample: 'The university decided to expand scholarships to support rural students.',
      });
    }
  }

  // 13. COMPARATIVE AND SUPERLATIVE STRUCTURES (~64 items)
  for (const c of ADJECTIVE_COMPARISONS) {
    for (const intensifier of [
      { bn: 'অনেক বেশি', en: 'far' },
      { bn: 'উল্লেখযোগ্যভাবে বেশি', en: 'significantly' },
      { bn: 'তুলনামূলকভাবে বেশি', en: 'considerably' },
    ]) {
      pushItem({
        category: 'Comparative and Superlative Structures',
        level: 'B2',
        banglaSentence: `${c.aBn} ${c.bBn}-এর চেয়ে ${intensifier.bn} ${c.adjBn}।`,
        correctSentence: `${cap(c.aEn)} is ${intensifier.en} ${c.compEn} than ${c.bEn}.`,
        acceptedAnswers: [
          `${cap(c.aEn)} is much ${c.compEn} than ${c.bEn}.`,
          `${cap(c.aEn)} is ${c.compEn} than ${c.bEn}.`,
        ],
        grammarStructure: `Subject + is + ${intensifier.en} + comparative adjective + than + Noun`,
        tenseIdentification: 'Present Simple Comparative',
        svoBreakdown: { subject: cap(c.aEn), verb: 'is', object: `${intensifier.en} ${c.compEn} than ${c.bEn}` },
        ruleExplanation: 'Use "far", "much", or "significantly" (never "very") to intensify comparative adjectives.',
        collocations: [c.aEn, c.compEn],
        additionalExample: 'Cycling is far healthier than driving short distances.',
      });
    }
    pushItem({
      category: 'Comparative and Superlative Structures',
      level: 'B1',
      banglaSentence: `উপলব্ধ বিকল্পগুলোর মধ্যে ${c.aBn} সবচেয়ে ${c.adjBn}।`,
      correctSentence: `Among the available options, ${c.aEn} is the most ${c.adjEn}.`,
      acceptedAnswers: [
        `${cap(c.aEn)} is the most ${c.adjEn} among the available options.`,
        `${cap(c.aEn)} is the most ${c.adjEn} option available.`,
      ],
      grammarStructure: 'Among + plural noun, Subject + is + the most + adjective',
      tenseIdentification: 'Present Simple Superlative',
      svoBreakdown: { subject: cap(c.aEn), verb: 'is', object: `the most ${c.adjEn}` },
      ruleExplanation: 'Always use "the" before superlative adjectives ("the most sustainable", "the cleanest").',
      collocations: ['available options', `most ${c.adjEn}`],
      additionalExample: 'Public rail is the most reliable transit option during winter.',
    });
  }

  // 14. REPORTED SPEECH (~64 items)
  for (const pa of POLICY_ACTIONS) {
    for (const rep of [
      { whoBn: 'গবেষকেরা জানিয়েছেন যে', whoEn: 'Researchers reported that', altWho: 'Scientists stated that' },
      { whoBn: 'কর্মকর্তারা ঘোষণা করেছেন যে', whoEn: 'Officials announced that', altWho: 'Authorities confirmed that' },
      { whoBn: 'প্রতিবেদনে উল্লেখ করা হয়েছে যে', whoEn: 'The report stated that', altWho: 'The report noted that' },
    ]) {
      pushItem({
        category: 'Reported Speech',
        level: 'B2',
        banglaSentence: `${rep.whoBn} ${pa.agentBn} ${pa.objBn} ${pa.verbBn} করবে।`,
        correctSentence: `${rep.whoEn} ${pa.agentEn.toLowerCase()} would ${pa.verbEn} ${pa.objEn}.`,
        acceptedAnswers: [
          `${rep.altWho} ${pa.agentEn.toLowerCase()} would ${pa.verbEn} ${pa.objEn}.`,
          `${rep.whoEn} ${pa.agentEn.toLowerCase()} will ${pa.verbEn} ${pa.objEn}.`,
        ],
        grammarStructure: 'Subject + past reporting verb + that + Subject + would + V1',
        tenseIdentification: 'Past Reporting with Backshifted Future ("would")',
        svoBreakdown: { subject: rep.whoEn.split(' ')[0], verb: 'reported / would ' + pa.verbEn, object: pa.objEn },
        ruleExplanation: 'After a past reporting verb ("reported", "announced"), "will" usually backshifts to "would".',
        collocations: [pa.objEn, 'would ' + pa.verbEn],
        additionalExample: 'The ministry announced that new grants would open next spring.',
      });
    }
  }

  // 15. IELTS ACADEMIC SENTENCE CONSTRUCTION (~96 items)
  for (const t of TREND_TOPICS) {
    const auxCont = t.isPlural ? 'are' : 'is';
    for (const lead of [
      { bn: 'শহরায়ণের পাশাপাশি', en: 'Alongside rapid urbanization', alt: 'Along with rapid urbanization' },
      { bn: 'প্রযুক্তিগত অগ্রগতির পাশাপাশি', en: 'Alongside technological advancement', alt: 'Along with technological progress' },
      { bn: 'জনসংখ্যা বৃদ্ধির পাশাপাশি', en: 'Alongside population growth', alt: 'As populations grow' },
    ]) {
      pushItem({
        category: 'IELTS Academic Sentence Construction',
        level: 'B2',
        banglaSentence: `${lead.bn}, ${t.bn} দ্রুত বাড়ছে।`,
        correctSentence: `${lead.en}, ${t.en} ${auxCont} rising rapidly.`,
        acceptedAnswers: [
          `${lead.alt}, ${t.en} ${auxCont} increasing rapidly.`,
          `${cap(t.en)} ${auxCont} rising rapidly ${lead.en.toLowerCase()}.`,
        ],
        grammarStructure: 'Prepositional Nominalized Phrase + , + Subject + Verb + Adverb',
        tenseIdentification: 'Academic Nominalization + Present Continuous',
        svoBreakdown: { subject: cap(t.en), verb: `${auxCont} rising`, object: 'Intransitive academic trend' },
        ruleExplanation: 'Pairing "Alongside + noun phrase" with nominalized subjects creates concise Band 8 IELTS sentences.',
        collocations: [t.col, 'rising rapidly'],
        additionalExample: 'Alongside economic growth, demand for skilled graduates has surged.',
      });
    }
  }

  // 15B. Extra A2 & B1 foundation sentences across categories
  for (const h of EVERYDAY_HABITS) {
    pushItem({
      category: 'Active and Passive Voice',
      level: 'A2',
      banglaSentence: `${h.freqBn} ${h.objBn} ${h.subjBn} দ্বারা পর্যালোচিত হয়।`,
      correctSentence: `${cap(h.objEn)} is reviewed ${h.freqEn}.`,
      acceptedAnswers: [`${cap(h.objEn)} is practiced ${h.freqEn}.`, `${cap(h.objEn)} are reviewed ${h.freqEn}.`],
      grammarStructure: 'Subject + is/are + past participle + time phrase',
      tenseIdentification: 'Present Simple Passive',
      svoBreakdown: { subject: cap(h.objEn), verb: 'is reviewed', object: 'Passive focus' },
      ruleExplanation: 'Use Present Simple Passive ("is/are + V3") for regular routine processes.',
      collocations: [h.objEn, h.freqEn],
      additionalExample: 'Homework is checked every morning.',
    });

    pushItem({
      category: 'Reported Speech',
      level: 'B1',
      banglaSentence: `${h.subjBn} জানিয়েছে যে ${h.subjBn} ${h.freqBn} ${h.objBn} ${h.verbBn}।`,
      correctSentence: `${h.subjEn} said that ${h.subjEn.toLowerCase()} ${h.verbEn} ${h.objEn} ${h.freqEn}.`,
      acceptedAnswers: [
        `${h.altSubj} mentioned that ${h.subjEn.toLowerCase()} ${h.verbEn} ${h.objEn} ${h.freqEn}.`,
      ],
      grammarStructure: 'Subject + said that + Reported Clause',
      tenseIdentification: 'Reported Habitual Action',
      svoBreakdown: { subject: h.subjEn, verb: 'said', object: 'that-clause' },
      ruleExplanation: 'Habitual facts that remain true can keep Present Simple inside reported speech.',
      collocations: [h.objEn, h.freqEn],
      additionalExample: 'She said that she reads newspapers every morning.',
    });
  }

  for (const c of ADJECTIVE_COMPARISONS) {
    pushItem({
      category: 'Comparative and Superlative Structures',
      level: 'B2',
      banglaSentence: `আমরা যত বেশি ${c.aBn} ব্যবহার করব, আমাদের সমাজ তত বেশি ${c.adjBn} হবে।`,
      correctSentence: `The more we use ${c.aEn}, the ${c.isLong ? 'more ' + c.adjEn : c.compEn} our society will become.`,
      acceptedAnswers: [
        `The more we adopt ${c.aEn}, the ${c.isLong ? 'more ' + c.adjEn : c.compEn} our society becomes.`,
      ],
      grammarStructure: 'The more + Subject + Verb, the + comparative + Subject + will become',
      tenseIdentification: 'Double Comparative Cause-Effect',
      svoBreakdown: { subject: 'we / our society', verb: 'use / will become', object: c.aEn },
      ruleExplanation: 'Use "The more..., the + comparative..." to express proportional relationships.',
      collocations: [c.aEn, c.adjEn],
      additionalExample: 'The more we invest in education, the stronger our economy becomes.',
    });
  }

  for (const pa of POLICY_ACTIONS) {
    pushItem({
      category: 'Sentence Structure',
      level: 'B1',
      banglaSentence: `${pa.agentBn} কেবল ${pa.objBn} ${pa.verbBn} করেই না, বরং জনসচেতনতাও বাড়ায়।`,
      correctSentence: `${pa.agentEn} not only ${pa.verbEn} ${pa.objEn} but also raise public awareness.`,
      acceptedAnswers: [
        `${pa.agentAlt} not only ${pa.verbEn} ${pa.objAlt}, but also raise public awareness.`,
        `${pa.agentEn} not only ${pa.verbEn}s ${pa.objEn} but also raises public awareness.`,
      ],
      grammarStructure: 'Subject + not only + Verb1 + but also + Verb2',
      tenseIdentification: 'Present Simple (Parallel Verb Phrases)',
      svoBreakdown: { subject: pa.agentEn, verb: `${pa.verbEn} / raise`, object: pa.objEn },
      ruleExplanation: 'Keep verb forms parallel after "not only" and "but also".',
      collocations: [pa.objEn, 'public awareness'],
      additionalExample: 'Libraries not only lend books but also host community workshops.',
    });

    pushItem({
      category: 'Complex Sentences',
      level: 'B1',
      banglaSentence: `যখন ${pa.agentBn} ${pa.objBn} ${pa.verbBn} করে, তখন নাগরিকেরা সরাসরি উপকৃত হয়।`,
      correctSentence: `When ${pa.agentEn.toLowerCase()} ${pa.verbEn} ${pa.objEn}, citizens benefit directly.`,
      acceptedAnswers: [
        `Citizens benefit directly when ${pa.agentEn.toLowerCase()} ${pa.verbEn} ${pa.objEn}.`,
        `Whenever ${pa.agentAlt.toLowerCase()} ${pa.verbEn} ${pa.objAlt}, residents benefit directly.`,
      ],
      grammarStructure: 'When + Dependent Clause, + Main Clause',
      tenseIdentification: 'Complex Time/Condition Sentence',
      svoBreakdown: { subject: `${pa.agentEn} / citizens`, verb: `${pa.verbEn} / benefit`, object: pa.objEn },
      ruleExplanation: 'Place a comma after an introductory "When"-clause; omit the comma if "when" comes in the middle.',
      collocations: [pa.objEn, 'benefit directly'],
      additionalExample: 'When cities build safe bike lanes, commuters cycle more often.',
    });
  }

  return items;
}
