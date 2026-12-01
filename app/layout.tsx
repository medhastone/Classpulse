import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppProvider } from '@/context/AppContext';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';

export const viewport: Viewport = {
  themeColor: '#26734D',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'ClassPulse — Every Class. Every Student. Every Parent Informed.',
  description:
    'Simple coaching attendance and parent communication app for coaching institutes in India. Manage students, teachers, and batches, take attendance in seconds, and keep parents informed.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ClassPulse',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'ClassPulse — Every Class. Every Student. Every Parent Informed.',
    description:
      'Simple coaching attendance and parent communication app for coaching institutes in India.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClassPulse — Every Class. Every Student. Every Parent Informed.',
    description:
      'Simple coaching attendance and parent communication app for coaching institutes in India.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body suppressHydrationWarning className="antialiased">
        <ErrorBoundary>
          <AppProvider>
            {children}
            <ToastContainer />
            <OfflineIndicator />
          </AppProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
