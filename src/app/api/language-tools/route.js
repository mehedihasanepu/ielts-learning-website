import { NextResponse } from 'next/server';
import { verifyAuthorizedRequest, checkRateLimit } from '@/lib/authGuard';
import {
  checkGrammarLocal,
  checkSpellingLocal,
  lookupLocalTranslation,
} from '@/lib/languageToolsEngine';

export const dynamic = 'force-dynamic';

async function callGeminiJson(prompt, maxOutputTokens = 700) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.15,
          maxOutputTokens,
        },
      }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = rawText.match(/\{[\s\S]*\}/);
  if (!match) return null;
  return JSON.parse(match[0]);
}

async function callMyMemoryFallback(text, direction) {
  const langpair = direction === 'bn-to-en' ? 'bn|en' : 'en|bn';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        text
      )}&langpair=${encodeURIComponent(langpair)}`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const translated = String(data?.responseData?.translatedText || '').trim();
    if (!translated) return null;
    return {
      translatedText: translated,
      formalAlternative: '',
      note: 'Translated via fallback translation service.',
      source: 'mymemory',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request) {
  const auth = await verifyAuthorizedRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
  }

  const rate = checkRateLimit(`lang-tools:${auth.email}`, 45, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please pause a moment before checking again.' },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const { mode, text, direction = 'en-to-bn', useAi = true } = body || {};
  const cleanText = String(text || '');
  if (!cleanText.trim()) {
    return NextResponse.json({ error: 'Please enter text first.' }, { status: 400 });
  }
  if (cleanText.length > 3000) {
    return NextResponse.json(
      { error: 'Text exceeds the 3,000-character limit per check.' },
      { status: 400 }
    );
  }

  // --- MODE 1: SPELL CHECKER ---
  if (mode === 'spell') {
    const local = checkSpellingLocal(cleanText);
    if (!useAi || !process.env.GEMINI_API_KEY) {
      return NextResponse.json({ ...local, engine: 'local' });
    }

    try {
      const prompt = [
        'You are an IELTS English spell checker (flag genuine misspellings, typos, and wrong homophones like there/their).',
        'Preserve British English (colour, analyse, programme) as valid.',
        `Input text:\n"""\n${cleanText}\n"""`,
        'Return ONLY valid JSON matching:',
        '{"fixedText":"...","issues":[{"word":"exact wrong token from text","suggestions":["fix1","fix2"],"note":"short reason"}]}',
      ].join('\n');

      const ai = await callGeminiJson(prompt, 700);
      if (ai && Array.isArray(ai.issues)) {
        return NextResponse.json({
          wordCount: local.wordCount,
          misspelledCount: ai.issues.length,
          issues: ai.issues.map((item, idx) => ({
            id: `ai-sp-${idx}-${item.word}`,
            word: item.word,
            suggestions: Array.isArray(item.suggestions) ? item.suggestions.slice(0, 4) : [],
            note: item.note || 'Suggested spelling correction',
          })),
          fixedText: typeof ai.fixedText === 'string' && ai.fixedText.trim() ? ai.fixedText : cleanText,
          engine: 'gemini',
        });
      }
    } catch (err) {
      console.warn('Gemini spell check fallback to local:', err?.message);
    }

    return NextResponse.json({ ...local, engine: 'local' });
  }

  // --- MODE 2: GRAMMAR CHECKER ---
  if (mode === 'grammar') {
    const local = checkGrammarLocal(cleanText);
    if (!useAi || !process.env.GEMINI_API_KEY) {
      return NextResponse.json({ ...local, engine: 'local' });
    }

    try {
      const prompt = [
        'You are an expert IELTS Writing & English Grammar Checker.',
        'Inspect the input text for grammar, tense, subject-verb agreement, articles, prepositions, word form, punctuation, and sentence structure mistakes.',
        `Input text:\n"""\n${cleanText}\n"""`,
        'Return ONLY valid JSON matching:',
        '{"correctedText":"complete corrected text","summary":"1 concise summary sentence","bandTip":"1 short IELTS Band improvement tip","issues":[{"original":"exact faulty phrase from input","suggestion":"corrected phrase","category":"Grammar category","explanation":"clear 1-sentence reason"}]}',
      ].join('\n');

      const ai = await callGeminiJson(prompt, 900);
      if (ai && typeof ai.correctedText === 'string') {
        return NextResponse.json({
          correctedText: ai.correctedText,
          summary: ai.summary || (ai.issues?.length ? `Found ${ai.issues.length} improvement(s).` : 'Looks grammatically accurate!'),
          bandTip: ai.bandTip || '',
          issues: Array.isArray(ai.issues)
            ? ai.issues.map((issue, idx) => ({
                id: `ai-gr-${idx}`,
                original: issue.original || '',
                suggestion: issue.suggestion ?? '',
                category: issue.category || 'Grammar',
                explanation: issue.explanation || '',
              }))
            : local.issues,
          engine: 'gemini',
        });
      }
    } catch (err) {
      console.warn('Gemini grammar check fallback to local:', err?.message);
    }

    return NextResponse.json({ ...local, engine: 'local' });
  }

  // --- MODE 3: TRANSLATE (EN <-> BN) ---
  if (mode === 'translate') {
    const dir = direction === 'bn-to-en' ? 'bn-to-en' : 'en-to-bn';
    const localHit = lookupLocalTranslation(cleanText, dir);

    if (process.env.GEMINI_API_KEY) {
      try {
        const prompt =
          dir === 'en-to-bn'
            ? [
                'You are a bilingual English-to-Bengali (Bangla) translator for IELTS learners.',
                'Translate the English text accurately into natural, idiomatic standard Bengali (বাংলা).',
                `English text:\n"""\n${cleanText}\n"""`,
                'Return ONLY valid JSON:',
                '{"translatedText":"natural Bengali translation","formalAlternative":"optional formal/literary Bengali phrasing or empty string","note":"helpful usage/grammar note in English or empty string"}',
              ].join('\n')
            : [
                'You are a bilingual Bengali-to-English translator helping an IELTS Academic student.',
                'Translate the Bengali text into clear, natural, grammatically accurate English.',
                `Bengali text:\n"""\n${cleanText}\n"""`,
                'Return ONLY valid JSON:',
                '{"translatedText":"natural standard English translation","formalAlternative":"IELTS Band 7.5+ academic alternative phrasing","note":"short grammar/vocabulary explanation"}',
              ].join('\n');

        const ai = await callGeminiJson(prompt, 700);
        if (ai && typeof ai.translatedText === 'string' && ai.translatedText.trim()) {
          return NextResponse.json({
            translatedText: ai.translatedText.trim(),
            formalAlternative: ai.formalAlternative || '',
            note: ai.note || '',
            source: 'gemini',
          });
        }
      } catch (err) {
        console.warn('Gemini translation failed, checking fallbacks:', err?.message);
      }
    }

    if (localHit) {
      return NextResponse.json(localHit);
    }

    const mm = await callMyMemoryFallback(cleanText, dir);
    if (mm) {
      return NextResponse.json(mm);
    }

    return NextResponse.json(
      { error: 'Translation service is temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }

  return NextResponse.json({ error: 'Unsupported language tool mode.' }, { status: 400 });
}
