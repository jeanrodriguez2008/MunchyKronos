import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MunchyKronos',
    short_name: 'MunchyKronos',
    description:
      'Sistema de control de días compensatorios, ausentismo y KPIs de nómina — Alimentos Munchy, C.A.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#f8f6f4',
    theme_color: '#e06a1f',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
