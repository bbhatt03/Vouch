import type { Metadata, Viewport } from 'next';
import { MotionProvider } from '@/components/ui/motion';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vouch',
  description: 'Verified peer resume reviews, $15 flat.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f5f7' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
