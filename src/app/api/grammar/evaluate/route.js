import { NextResponse } from 'next/server';
import { verifyAuthorizedRequest, checkRateLimit } from '@/lib/authGuard';
import { evaluateTranslationLocal } from '@/lib/grammarEvaluator';

export const dynamic = 'force-dynamic';

/**
 * Protected Grammar Evaluation API Route.
 * - Uses free local grammar & semantic validation first.
 * - Optionally calls Gemini API ONLY if GEMINI_API_KEY is configured and local check is inconclusive.
 * - Rate-limited and protected by Firebase ID token verification when Firebase is enabled.
 */
export async function POST(request) {
  const auth = await verifyAuthorizedRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
  }

  const rate = checkRateLimit(`grammar-eval:${auth.email}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please pause briefly before trying again.' },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const { userInput, item } = body || {};
  if (typeof userInput !== 'string' || !item || typeof item.correctSentence !== 'string') {
    return NextResponse.json({ error: 'Missing required evaluation payload.' }, { status: 400 });
  }

  if (userInput.length > 500) {
    return NextResponse.json({ error: 'Input sentence is too long.' }, { status: 400 });
  }

  // 1. Always run fast, zero-cost local evaluation first
  const localResult = evaluateTranslationLocal(userInput, item);
  if (localResult.isCorrect || !process.env.GEMINI_API_KEY) {
    return NextResponse.json({
      isCorrect: localResult.isCorrect,
      matchType: localResult.matchType,
      score: localResult.score,
      engine: 'local',
    });
  }

  // 2. Optional Gemini API fallback for ambiguous non-exact natural paraphrases
  // Never expose internal model correction text before completion!
  try {
    const prompt = [
      'You are a strict IELTS English grammar evaluator.',
      `Bangla sentence: "${item.banglaSentence}"`,
      `Reference English translation: "${item.correctSentence}"`,
      `Grammar focus: "${item.category}" (${item.level})`,
      `Student English translation: "${userInput}"`,
      'Decide if the student translation is BOTH:',
      '1. An accurate, natural English translation of the Bangla sentence, AND',
      '2. Free of grammar and spelling errors.',
      'Reply with ONLY valid JSON: {"isCorrect": true|false, "reason": "short_code"}',
    ].join('\n');

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        process.env.GEMINI_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 60,
          },
        }),
      }
    );

    if (geminiRes.ok) {
      const data = await geminiRes.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json({
          isCorrect: Boolean(parsed.isCorrect),
          matchType: parsed.isCorrect ? 'ai_accepted' : 'ai_rejected',
          score: parsed.isCorrect ? 0.92 : localResult.score,
          engine: 'gemini',
        });
      }
    }
  } catch (err) {
    console.warn('Optional Gemini grammar evaluation failed; using local result:', err?.message);
  }

  return NextResponse.json({
    isCorrect: localResult.isCorrect,
    matchType: localResult.matchType,
    score: localResult.score,
    engine: 'local',
  });
}
