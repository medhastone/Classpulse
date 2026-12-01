import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'ClassPulse — Coaching Attendance & Parent Updates',
    short_name: 'ClassPulse',
    description:
      'Every Class. Every Student. Every Parent Informed. Simple attendance and parent communication for coaching institutes.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F7F8F6',
    theme_color: '#26734D',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
