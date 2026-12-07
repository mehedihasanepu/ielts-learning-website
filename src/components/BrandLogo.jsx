'use client';

import React from 'react';

export default function BrandLogo({ size = 34, showText = true, subtitle = 'CEFR B2 Studio' }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 shadow-sm rounded-xl"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="brand-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="brand-accent" x1="20" y1="16" x2="48" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#A5B4FC" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#brand-bg)" />
        <path
          d="M15 21.5C15 19.8 16.4 18.5 18.1 18.6C23.5 18.9 28.4 20.6 32 23.2C35.6 20.6 40.5 18.9 45.9 18.6C47.6 18.5 49 19.8 49 21.5V43.5C49 45.1 47.7 46.4 46.1 46.5C41 46.8 36 48.2 32 50.5C28 48.2 23 46.8 17.9 46.5C16.3 46.4 15 45.1 15 43.5V21.5Z"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M32 23.2V50.2" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M20.5 27.5C23.2 28 25.6 28.8 27.6 29.8" stroke="#C7D2FE" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M20.5 34C23.2 34.4 25.6 35.1 27.6 36" stroke="#C7D2FE" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M43.5 27.5C40.8 28 38.4 28.8 36.4 29.8" stroke="url(#brand-accent)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M43.5 34C40.8 34.4 38.4 35.1 36.4 36" stroke="url(#brand-accent)" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M32 9.5L33.6 13.4L37.5 15L33.6 16.6L32 20.5L30.4 16.6L26.5 15L30.4 13.4L32 9.5Z"
          fill="#38BDF8"
        />
      </svg>

      {showText && (
        <div className="leading-tight">
          <span className="font-semibold text-sm tracking-tight text-slate-900 dark:text-white block">
            IELTS Mastery
          </span>
          {subtitle && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
