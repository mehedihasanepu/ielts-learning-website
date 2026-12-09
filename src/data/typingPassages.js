/**
 * Original IELTS-Style Academic Typing Passages.
 * Note: All passages are original practice texts tailored for computer-delivered IELTS
 * typing speed, punctuation, capitalization, and B2-C1 academic spelling fluency.
 * All text uses standard ASCII keyboard characters (straight quotes and hyphens).
 */

export const TYPING_PASSAGES = [
  // =========================================================================
  // 1. IELTS ACADEMIC WRITING TASK 1 (6 Passages: 2 Beginner, 2 Intermediate, 2 Advanced)
  // =========================================================================
  {
    id: 'wt1-beg-1',
    category: 'writing_task_1',
    difficulty: 'beginner',
    title: 'City Library Book Loans (2015-2022)',
    topic: 'Charts and Trends',
    text:
      'The bar chart illustrates annual book loans at three municipal libraries between 2015 and 2022. Overall, digital audio downloads rose steadily across all districts, whereas printed novel borrowing declined slowly. In 2015, Central Library recorded 42,000 physical checkouts, making it the busiest branch. Over the next seven years, however, digital lending nearly tripled from 11,000 to 31,000 items. Meanwhile, the Eastside branch remained relatively stable throughout the entire period, maintaining roughly 18,000 borrowers each year.',
  },
  {
    id: 'wt1-beg-2',
    category: 'writing_task_1',
    difficulty: 'beginner',
    title: 'Household Water Consumption Breakdown',
    topic: 'Pie Chart Comparison',
    text:
      'The pie chart compares average daily household water consumption across five domestic activities in 2023. Bathroom showers accounted for the largest share at 34 percent, closely followed by laundry washing at 24 percent. Toilet flushing represented 18 percent of total use, while kitchen cooking and dishwashing comprised 14 percent. Outdoor garden watering made up the smallest proportion at just 10 percent. Consequently, upgrading shower fixtures offers the most effective way to conserve urban water.',
  },
  {
    id: 'wt1-int-1',
    category: 'writing_task_1',
    difficulty: 'intermediate',
    title: 'Harbor Waterfront Redevelopment Map',
    topic: 'Maps and Urban Change',
    text:
      'The two maps compare the transformation of Northport Harbor between 2005 and 2024. Overall, the waterfront shifted from a heavy cargo dockyard into a pedestrian-friendly cultural and recreational zone. In 2005, three industrial shipping warehouses occupied the western pier, adjacent to a railway siding and an open coal yard. By 2024, those warehouses had been demolished and replaced by a maritime museum, an indoor food market, and a landscaped promenade. Furthermore, the narrow coastal road was pedestrianized, while a ferry terminal was relocated east of the lighthouse to reduce downtown traffic congestion.',
  },
  {
    id: 'wt1-int-2',
    category: 'writing_task_1',
    difficulty: 'intermediate',
    title: 'Glass Bottle Recycling Process',
    topic: 'Process Diagram',
    text:
      'The diagram outlines the circular manufacturing process used to recycle used glass containers into new bottles. Initially, households deposit empty bottles into color-sorted collection banks according to clear, green, and brown glass. Next, collection trucks transport the sorted glass to a regional treatment plant, where high-pressure water jets wash away labels and surface debris. Once cleaned, mechanical crushers break the glass into fine pieces called cullet. After passing beneath magnetic separators to remove metal caps, the cullet is melted inside a furnace at 1,500 degrees Celsius and molded into fresh bottles for retail distribution.',
  },
  {
    id: 'wt1-adv-1',
    category: 'writing_task_1',
    difficulty: 'advanced',
    title: 'Renewable vs. Fossil Electricity Output (2010-2030)',
    topic: 'Line Graph & Projections',
    text:
      'The line graph tracks actual and forecast electricity generation from four primary sources in a northern European nation from 2010 to 2030. In general, fossil fuel reliance is projected to decline dramatically, whereas wind and solar energy are expected to constitute the majority of supply by 2030. In 2010, coal and natural gas together accounted for 72 percent of national output, while wind power stood at a negligible 8 percent. Following substantial public subsidies, wind generation climbed sharply, overtaking coal in 2019 and reaching 38 percent in 2024. Conversely, coal output plummeted from 41 percent to just 6 percent and is forecast to stagnate near zero by 2028, while solar capacity doubles over the same horizon.',
  },
  {
    id: 'wt1-adv-2',
    category: 'writing_task_1',
    difficulty: 'advanced',
    title: 'Demographic Age Distribution and Household Expenditure',
    topic: 'Multi-Table Comparison',
    text:
      'The tables compare demographic age distribution and average monthly household expenditure across three metropolitan regions in 2018 and 2024. Most notably, citizens aged 65 and older outnumber children under 15 in two of the three cities, reflecting declining fertility rates and improved longevity. Housing and utility bills consistently absorbed the largest proportion of household budgets, ranging between 36 percent and 43 percent, respectively. By contrast, expenditure on printed media fell markedly below 2 percent across every demographic bracket, while spending on home broadband, healthcare insurance, and commuter transit rose substantially throughout the six-year interval.',
  },

  // =========================================================================
  // 2. IELTS ACADEMIC WRITING TASK 2 (6 Passages: 2 Beginner, 2 Intermediate, 2 Advanced)
  // =========================================================================
  {
    id: 'wt2-beg-1',
    category: 'writing_task_2',
    difficulty: 'beginner',
    title: 'Investing in Public Transport vs. Highways',
    topic: 'Environment & Government',
    text:
      'Many commuters still rely on private cars even when urban streets face heavy daily congestion. In my view, governments should invest far more in reliable buses and metro trains than in wider highways. Building extra road lanes rarely solves traffic delays for long because it encourages more households to drive. By contrast, clean electric transit lowers carbon emissions, reduces air pollution, and saves citizens both fuel costs and valuable morning time. When trains run frequently and fares stay affordable, commuters willingly leave cars at home.',
  },
  {
    id: 'wt2-beg-2',
    category: 'writing_task_2',
    difficulty: 'beginner',
    title: 'Physical Activity and Student Wellbeing',
    topic: 'Health & Education',
    text:
      'Modern schoolchildren spend many hours sitting behind classroom desks and looking at digital screens. As a result, sedentary habits are becoming a widespread health concern among teenagers. Regular sports and outdoor play improve cardiovascular fitness, strengthen immunity, and reduce academic anxiety before examinations. Schools should therefore protect daily physical education rather than cutting exercise periods to make room for extra written tests. Active students consistently demonstrate stronger focus, better sleep quality, and healthier social relationships.',
  },
  {
    id: 'wt2-int-1',
    category: 'writing_task_2',
    difficulty: 'intermediate',
    title: 'Artificial Intelligence and Workforce Adaptation',
    topic: 'Technology & Employment',
    text:
      'Rapid advances in artificial intelligence and workplace automation have sparked intense debate regarding the future of human employment. Critics contend that automated software will displace millions of clerical, retail, and customer-service workers within a single decade. However, technological revolutions historically create entirely new industries alongside efficiency gains. To ensure an equitable transition, governments and employers should collaborate to subsidize lifelong vocational training. Equipping mid-career staff with digital literacy, analytical reasoning, and human-centered caregiving skills protects household incomes while allowing societies to harness innovation responsibly.',
  },
  {
    id: 'wt2-int-2',
    category: 'writing_task_2',
    difficulty: 'intermediate',
    title: 'Globalization and Local Cultural Identity',
    topic: 'Globalization & Culture',
    text:
      'Some commentators argue that globalized media, fast-fashion brands, and international tourism are eroding local traditions and turning historic cities into identical commercial centers. While unchecked commercialism can undermine small independent artisans, global exchange also brings remarkable benefits. Online archives preserve endangered dialects, while international visitors sustain traditional craft workshops through ethical cultural tourism. Municipalities can strike a pragmatic balance by protecting heritage architecture through strict zoning laws and teaching regional arts within the core school curriculum.',
  },
  {
    id: 'wt2-adv-1',
    category: 'writing_task_2',
    difficulty: 'advanced',
    title: 'Individual Action vs. Corporate Environmental Regulation',
    topic: 'Environment & Society',
    text:
      'Although citizens can reduce their personal carbon footprints by recycling household packaging, insulating apartments, and choosing public transit, individual choices alone remain insufficient to halt climate degradation. Heavy industry, commercial aviation, and agricultural supply chains generate the overwhelming majority of global emissions, often driven by short-term profit incentives rather than ecological stewardship. Consequently, national governments must enact binding legislation, establish progressive carbon taxation, and eliminate fossil-fuel subsidies so that cleaner alternatives become economically attractive. When public infrastructure and strict corporate accountability reinforce everyday consumer awareness, meaningful environmental reform becomes genuinely achievable.',
  },
  {
    id: 'wt2-adv-2',
    category: 'writing_task_2',
    difficulty: 'advanced',
    title: 'Housing Affordability and Urban Decentralization',
    topic: 'Society & Government Policy',
    text:
      'Across rapidly growing metropolitan areas, housing costs have outpaced median wages so dramatically that essential workers, including nurses and teachers, can no longer afford apartments near their workplaces. While rent caps provide temporary relief, they fail to address the underlying shortage of residential supply. Sustainable urban policy requires reforming restrictive zoning codes to build mid-rise housing around commuter rail stations, curbing speculative property hoarding, and investing in regional universities and broadband connectivity. Decentralizing economic opportunity eases overcrowding in capital cities while revitalizing smaller provincial municipalities.',
  },

  // =========================================================================
  // 3. ACADEMIC VOCABULARY (6 Passages: 2 Beginner, 2 Intermediate, 2 Advanced)
  // =========================================================================
  {
    id: 'av-beg-1',
    category: 'academic_vocabulary',
    difficulty: 'beginner',
    title: 'Core B2 Verbs for Academic Writing',
    topic: 'Essential IELTS Verbs',
    text:
      'Strong academic essays rely on precise verbs rather than vague informal phrases. Researchers investigate evidence to establish clear conclusions, while policymakers evaluate data before implementing reforms. Instead of saying a problem gets worse, writers note that delays exacerbate congestion or undermine public confidence. Likewise, clean energy projects mitigate pollution, preserve scarce habitats, and sustain long-term economic stability. Practising accurate spelling for verbs such as acquire, accommodate, acknowledge, and emphasize builds instant confidence.',
  },
  {
    id: 'av-beg-2',
    category: 'academic_vocabulary',
    difficulty: 'beginner',
    title: 'High-Frequency Cause and Effect Collocations',
    topic: 'Common IELTS Collocations',
    text:
      'Natural collocations lift Lexical Resource scores immediately in both Writing and Speaking. For example, writers pair words carefully: significant impact, substantial evidence, viable alternative, and sustainable development. Rather than saying big traffic problems, aim for severe traffic congestion. When describing solutions, strong pairings include allocate public resources, enforce strict regulations, raise public awareness, and bridge the digital divide. Consistent typing drills anchor these collocations directly into muscle memory.',
  },
  {
    id: 'av-int-1',
    category: 'academic_vocabulary',
    difficulty: 'intermediate',
    title: 'Academic Word List Fluency Paragraph',
    topic: 'AWL Sublist Integration',
    text:
      'Comprehensive empirical analysis indicates a strong correlation between early literacy access and lifelong career adaptability. Although technological innovation yields considerable productivity gains, rapid automation can inadvertently widen income disparity across regions. Therefore, institutions must establish transparent assessment criteria, prioritize vocational competence, and foster critical inquiry. Furthermore, longitudinal surveys reveal that individuals who cultivate diverse problem-solving skills remain far more resilient during economic recessions and shifting labor markets.',
  },
  {
    id: 'av-int-2',
    category: 'academic_vocabulary',
    difficulty: 'intermediate',
    title: 'Tricky IELTS Spelling & Double-Letter Drill',
    topic: 'Orthography & Precision',
    text:
      'Even fluent English speakers lose marks in IELTS Listening and Writing through small spelling slips on double letters and silent consonants. Take careful aim at tricky B2 words: accommodation, environment, government, curriculum, consecutive, conscientious, millennium, psychological, and necessary. Notice the exact sequence in independent, occurrence, discrepancy, maintenance, questionnaire, and entrepreneurship. Typing full academic sentences at steady speed trains your fingers to spell complex words automatically without hesitation.',
  },
  {
    id: 'av-adv-1',
    category: 'academic_vocabulary',
    difficulty: 'advanced',
    title: 'Complex Concession & Contrast Structures',
    topic: 'Complex Academic Sentences',
    text:
      'While proponents contend that ubiquitous digital connectivity streamlines international collaboration, skeptics argue that algorithmic feeds exacerbate social isolation and erode sustained concentration. Admittedly, remote infrastructure lowers commercial overhead and eliminates exhausting commutes; nevertheless, an uncritical reliance on automated workflows risks diminishing essential interpersonal mentoring. Rather than framing technology and human judgment as a false dichotomy, pragmatic organizations integrate empirical data tools while preserving ethical oversight and employee wellbeing.',
  },
  {
    id: 'av-adv-2',
    category: 'academic_vocabulary',
    difficulty: 'advanced',
    title: 'Band 8 Academic Expressions in Context',
    topic: 'Precision & Formal Register',
    text:
      'To mitigate environmental degradation without triggering precarious unemployment, regulators must balance fiscal prudence with ambitious decarbonization milestones. Empirical evidence compiled over three consecutive decades demonstrates that targeted renewable subsidies act as a catalyst for private innovation, driving solar and battery costs downward at an unprecedented pace. Under rigorous independent scrutiny, outdated fossil-fuel incentives appear increasingly untenable, underscoring why equitable green transition frameworks remain of paramount importance.',
  },

  // =========================================================================
  // 4. ACADEMIC READING PASSAGES (6 Passages: 2 Beginner, 2 Intermediate, 2 Advanced)
  // =========================================================================
  {
    id: 'ar-beg-1',
    category: 'academic_reading',
    difficulty: 'beginner',
    title: 'Urban Forests and City Cooling',
    topic: 'Environmental Science',
    text:
      'Dark asphalt roads and concrete rooftops absorb intense summer sunlight, making crowded city centers noticeably warmer than surrounding countryside villages. Urban ecologists refer to this pattern as the heat-island effect. Fortunately, planting diverse native street trees offers a simple, low-cost cooling remedy. Broad tree canopies shade sidewalks directly while releasing cool moisture through their leaves. Field measurements show that tree-lined boulevards can stay up to four degrees cooler during afternoon heatwaves, lowering household air-conditioning demand and protecting elderly pedestrians.',
  },
  {
    id: 'ar-beg-2',
    category: 'academic_reading',
    difficulty: 'beginner',
    title: 'Early Papermaking and Knowledge Sharing',
    topic: 'Historical Passage',
    text:
      'Before lightweight paper spread across Eurasia, scholars recorded laws, medical recipes, and trade accounts on heavy clay tablets, fragile papyrus reeds, or expensive animal parchment. Early artisans discovered that soaking mulberry bark, hemp fibers, and recycled linen rags in water created a durable, flexible writing sheet. As papermaking workshops traveled along overland caravan routes, books became far cheaper to copy and store. Libraries expanded rapidly, allowing ordinary merchants, teachers, and students to preserve everyday scientific observations.',
  },
  {
    id: 'ar-int-1',
    category: 'academic_reading',
    difficulty: 'intermediate',
    title: 'Bioluminescence in Deep Ocean Ecosystems',
    topic: 'Scientific Research',
    text:
      'Beneath two hundred meters of seawater, sunlight fades completely into permanent darkness, yet the deep ocean is far from lifeless. Marine biologists estimate that more than seventy percent of deep-sea organisms produce their own cold light through a chemical reaction called bioluminescence. When an enzyme known as luciferase oxidizes a light-emitting molecule, energy escapes as crisp blue-green illumination with virtually zero wasted heat. Creatures deploy these living lanterns for diverse survival purposes: tiny squid release glowing clouds to confuse predators, anglerfish attract curious prey, and lanternfish recognize potential mates across vast pelagic depths.',
  },
  {
    id: 'ar-int-2',
    category: 'academic_reading',
    difficulty: 'intermediate',
    title: 'Architectural Acoustics in Modern Classrooms',
    topic: 'Social Science & Design',
    text:
      'When architects design open-plan schools using polished concrete floors and tall glass walls, classrooms often look spacious yet suffer from distracting background echo. Educational psychologists studying classroom acoustics found that excessive reverberation forces young pupils to expend extra cognitive effort simply decoding a teacher\'s spoken consonants. Over an entire school day, elevated ambient noise accelerates listening fatigue and widens comprehension gaps for second-language learners. Installing porous ceiling tiles, felt wall panels, and rubber chair glides dramatically lowers echo without requiring structural demolition.',
  },
  {
    id: 'ar-adv-1',
    category: 'academic_reading',
    difficulty: 'advanced',
    title: 'Coastal Mangrove Forests as Natural Engineering',
    topic: 'Ecological Research',
    text:
      'For decades, coastal engineers favored concrete seawalls to defend low-lying ports against seasonal storm surges, often overlooking the extraordinary resilience of intertidal mangrove forests. Recent hydrodynamic field studies demonstrate that dense tangles of stilt-like mangrove roots dissipate up to sixty percent of incoming wave energy within a single hundred-meter belt. Unlike rigid masonry walls, which require costly repairs after severe storms and gradually erode neighboring beaches, living mangrove ecosystems trap river silt, elevate coastal soil organically, and sequester carbon at rates exceeding upland rainforests. Replanting native mangroves alongside selective dikes exemplifies cost-effective climate adaptation.',
  },
  {
    id: 'ar-adv-2',
    category: 'academic_reading',
    difficulty: 'advanced',
    title: 'The Evolution of Polynesian Wayfinding',
    topic: 'Historical Anthropology',
    text:
      'Long before magnetic compasses or satellite navigation reached the Pacific, Polynesian wayfinders piloted twin-hulled voyaging canoes across thousands of kilometers of open ocean with remarkable precision. Anthropological research confirms that these migrations were deliberate expeditions rather than accidental drifts. Navigators memorized rising and setting star paths along the horizon, tracked subtle ocean swell refractions bouncing off unseen atolls, and monitored seabird flight patterns at dusk. By integrating empirical environmental cues into oral stick charts and shared chants, island communities sustained interconnected trade and kinship networks spanning an oceanic triangle larger than continental Europe.',
  },

  // =========================================================================
  // 5. GENERAL ACADEMIC ENGLISH (6 Passages: 2 Beginner, 2 Intermediate, 2 Advanced)
  // =========================================================================
  {
    id: 'ga-beg-1',
    category: 'general_academic',
    difficulty: 'beginner',
    title: 'Effective Note-Taking in University Lectures',
    topic: 'Study Skills',
    text:
      'Successful university students rarely try to copy every word a lecturer speaks onto their laptop screen. Verbatim transcription leaves little mental space to evaluate central ideas or notice supporting examples. Instead, active listeners organize notes into concise headings, bullet points, and brief summary questions in the margin. Reviewing those notes within twenty-four hours transfers fresh terminology from temporary memory into long-term understanding and highlights unclear concepts before weekly seminars.',
  },
  {
    id: 'ga-beg-2',
    category: 'general_academic',
    difficulty: 'beginner',
    title: 'Formal Email to an Academic Supervisor',
    topic: 'Formal Correspondence',
    text:
      'Dear Professor Rahman, Thank you very much for your helpful feedback on my preliminary literature review. Following your advice, I have narrowed my research focus to public library services in rural municipalities and added three recent survey reports. Could I schedule a brief fifteen-minute meeting next Tuesday afternoon to verify my questionnaire design before collecting student responses? Please let me know which time slot works best with your schedule. Best regards, Nadia Karim.',
  },
  {
    id: 'ga-int-1',
    category: 'general_academic',
    difficulty: 'intermediate',
    title: 'Time Management During Computer-Delivered IELTS',
    topic: 'Exam Readiness',
    text:
      'Preparing effectively for the computer-delivered IELTS Writing module requires balancing typing speed with deliberate structural planning. Spending the first four minutes outlining thesis statements, topic sentences, and balanced examples prevents disorganized paragraphs later. Rather than rushing blindly at sixty words per minute and introducing messy spelling typos, aiming for a steady forty-five Net WPM with ninety-six percent accuracy leaves ample time to verify verb tenses, singular-plural agreement, and punctuation before the sixty-minute timer expires.',
  },
  {
    id: 'ga-int-2',
    category: 'general_academic',
    difficulty: 'intermediate',
    title: 'Mixed-Methods Research Seminar Summary',
    topic: 'Research Methodology',
    text:
      'During Friday\'s seminar, Dr. Alvarez contrasted quantitative survey metrics with qualitative interview transcripts across public health studies. Quantitative questionnaires effectively reveal broad population percentages, such as vaccine uptake across age brackets or regional clinic waiting times. However, numbers alone rarely explain why certain households hesitate to schedule preventative checkups. Combining large-scale statistics with structured community interviews yields deeper insight, ensuring medical recommendations remain culturally sensitive, practical, and trustworthy.',
  },
  {
    id: 'ga-adv-1',
    category: 'general_academic',
    difficulty: 'advanced',
    title: 'Peer Review and Scientific Reproducibility',
    topic: 'Academic Discourse',
    text:
      'Independent peer review serves as a vital quality-control mechanism across contemporary scientific publishing, yet its limitations demand continual reform. Because journals historically favored dramatic positive discoveries over null outcomes, subtle statistical anomalies occasionally passed unnoticed into public headlines. To strengthen methodological transparency, leading research consortia now encourage pre-registered study protocols, open-access datasets, and replication funding. When independent laboratories verify experimental findings openly, public confidence in empirical science grows substantially more durable.',
  },
  {
    id: 'ga-adv-2',
    category: 'general_academic',
    difficulty: 'advanced',
    title: 'Critical Media Literacy in the Information Age',
    topic: 'Public Discourse & Analysis',
    text:
      'As synthetic imagery and automated news summaries proliferate across digital platforms, critical media literacy has evolved from a specialized journalism skill into an indispensable civic competence. Discerning readers routinely inspect primary data citations, distinguish empirical reporting from sponsored commentary, and remain alert to emotionally manipulative framing. Universities and secondary schools alike play a decisive role by embedding source verification exercises throughout history, science, and civics seminars, thereby cultivating an informed public capable of resisting algorithmic misinformation.',
  },
];

export function selectTypingPassages({ category, difficulty } = {}) {
  return TYPING_PASSAGES.filter((p) => {
    if (category && category !== 'all' && p.category !== category) return false;
    if (difficulty && difficulty !== 'all' && p.difficulty !== difficulty) return false;
    return true;
  });
}
