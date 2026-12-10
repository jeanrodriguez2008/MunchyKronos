import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MunchyKronos',
  description:
    'Sistema de control de días compensatorios, ausentismo y KPIs de nómina — Alimentos Munchy, C.A.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
