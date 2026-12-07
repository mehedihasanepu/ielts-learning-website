import { NextResponse } from 'next/server';
import { verifyAuthorizedRequest, checkRateLimit } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

/**
 * Optional Free-Tier Bangla Neural TTS Fallback (/api/tts/bangla).
 * Uses Meta's open-source `facebook/mms-tts-ben` model via Hugging Face's
 * free Inference API (only when HF_TOKEN is configured; zero paid billing).
 */
export async function POST(request) {
  const auth = await verifyAuthorizedRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status || 401 });
  }

  const rate = checkRateLimit(`tts-bn:${auth.email}`, 25, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429 }
    );
  }

  const hfToken = (process.env.HF_TOKEN || '').trim();
  if (!hfToken) {
    return NextResponse.json(
      {
        configured: false,
        error: 'Optional HF_TOKEN not configured.',
      },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const text = String(body?.text || '').trim();
  if (!text || text.length > 350) {
    return NextResponse.json({ error: 'Invalid Bangla text length.' }, { status: 400 });
  }

  try {
    const res = await fetch(
      'https://router.huggingface.co/hf-inference/models/facebook/mms-tts-ben',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Free TTS model temporarily unavailable (${res.status}): ${errText.slice(0, 120)}` },
        { status: 502 }
      );
    }

    const arrayBuffer = await res.arrayBuffer();
    const contentType = res.headers.get('content-type') || 'audio/flac';
    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Bangla TTS request failed.' },
      { status: 500 }
    );
  }
}
