# IELTS Vocabulary & Grammar Mastery Platform

A personal, zero-monthly-cost CEFR B2 & IELTS Academic learning platform built with **Next.js (App Router, JavaScript)**, **Tailwind CSS**, **Firebase Authentication**, **Cloud Firestore (Spark Free Tier)**, **PDF.js**, and the **Browser Web Speech API**.

## Architecture (Zero Paid Services)

```
Next.js (App Router, JS) -> Firebase Auth (Google Sign-In) -> Cloud Firestore (Spark) -> Vercel Hobby
```

- **Frontend**: Next.js 15, React 19, JavaScript, Tailwind CSS, Lucide Icons
- **Authentication**: Firebase Auth Google Sign-In restricted to a single authorized personal email (`NEXT_PUBLIC_ALLOWED_EMAIL` / `ALLOWED_USER_EMAIL`)
- **Database**: Firebase Cloud Firestore (`users/{uid}/platform/state`) with strict `firestore.rules` (plus automatic browser `localStorage` fallback when Firebase keys are not yet configured)
- **PDF Import**: 100% browser-local parsing via `pdfjs-dist` (no Firebase Storage, no external AI upload)
- **Pronunciation**: Native Browser Web Speech API (`en-GB`, `en-US`, `en-AU`) with honest voice availability reporting and slow playback (`0.65x`)
- **Grammar Evaluation**: Local semantic, contraction, and structural grammar evaluator with curated accepted translations + optional rate-limited Gemini API hook (`GEMINI_API_KEY`, optional)

## Quick Start (Local)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the development server:
   ```bash
   npm run dev
   ```
3. Run the acceptance test suite:
   ```bash
   npm run test:engines
   ```

## Enabling Firebase Spark & Google Sign-In

1. Create a free Firebase project on the **Spark Plan** (no billing account required).
2. Enable **Authentication -> Sign-in method -> Google**.
3. Create a **Cloud Firestore** database in production mode.
4. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_ALLOWED_EMAIL` (your Google email)
   - `ALLOWED_USER_EMAIL` (same Google email)
5. Edit `firestore.rules` to replace `YOUR_GOOGLE_EMAIL@gmail.com` with your Gmail address and deploy the rules in Firebase Console.

## Deploying to Vercel Hobby (Free)

1. Push this repository to GitHub (`.gitignore` automatically excludes `.env.local` and `firestore.rules` so private credentials and your personal email stay out of GitHub; only `.env.example` and `firestore.rules.example` are committed).
2. Import the GitHub repository in [Vercel](https://vercel.com) under the **Hobby** plan (Framework Preset: **Next.js**).
3. Copy your environment variables from `.env.local` into **Vercel Project Settings -> Environment Variables** (`NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_ALLOWED_EMAIL`, `ALLOWED_USER_EMAIL`, and optional `GEMINI_API_KEY` / `HF_TOKEN`).
4. Deploy on Vercel, then add your live `*.vercel.app` domain to **Firebase Console -> Authentication -> Settings -> Authorized domains**.
