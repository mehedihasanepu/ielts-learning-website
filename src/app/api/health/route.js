import { NextResponse } from 'next/server';
import { verifyAuthorizedRequest } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await verifyAuthorizedRequest(request);
  return NextResponse.json({
    ok: true,
    firebaseConfigured: Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    authMode: auth.ok ? auth.mode : 'unauthenticated',
    timestamp: new Date().toISOString(),
  });
}
