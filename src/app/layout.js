import './globals.css';
import { LearningProvider } from '@/context/LearningContext';
import AppShell from '@/components/AppShell';

export const metadata = {
  title: 'IELTS Mastery Platform | CEFR B2 Vocabulary & Grammar',
  description:
    'Personal IELTS Academic Vocabulary Spelling, Pronunciation, and Bangla-to-English Grammar Mastery Platform.',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <LearningProvider>
          <AppShell>{children}</AppShell>
        </LearningProvider>
      </body>
    </html>
  );
}
