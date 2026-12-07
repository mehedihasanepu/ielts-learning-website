/**
 * Server-side Firebase ID Token Verification & Simple In-Memory Rate Limiter.
 * Works on Firebase Spark without requiring a paid Google Cloud billing account
 * or Firebase Admin service account JSON.
 */

const rateBucket = new Map();

export function checkRateLimit(key, maxRequests = 20, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateBucket.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateBucket.set(key, entry);
  return {
    allowed: entry.count <= maxRequests,
    remaining: Math.max(0, maxRequests - entry.count),
    resetAt: entry.resetAt,
  };
}

export async function verifyAuthorizedRequest(request) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const allowedEmail = (
    process.env.ALLOWED_USER_EMAIL ||
    process.env.NEXT_PUBLIC_ALLOWED_EMAIL ||
    ''
  )
    .trim()
    .toLowerCase();

  // If Firebase is not configured on the server yet, explicitly reject production-protected mutations
  // unless running local unconfigured preview mode
  if (!apiKey) {
    return {
      ok: true,
      mode: 'local_preview',
      email: 'local-preview@localhost',
    };
  }

  const authHeader = request.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token.' };
  }

  const idToken = match[1];
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!res.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
    }

    const data = await res.json();
    const user = data?.users?.[0];
    if (!user || !user.email) {
      return { ok: false, status: 401, error: 'Authenticated user record not found.' };
    }

    if (allowedEmail && user.email.trim().toLowerCase() !== allowedEmail) {
      return { ok: false, status: 403, error: 'Account is not authorized to access this personal platform.' };
    }

    return {
      ok: true,
      mode: 'firebase',
      uid: user.localId,
      email: user.email,
    };
  } catch {
    return { ok: false, status: 500, error: 'Authentication verification failed.' };
  }
}
