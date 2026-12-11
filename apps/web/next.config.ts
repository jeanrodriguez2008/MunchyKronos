import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Mantiene en el cliente (Router Cache) el contenido de una ruta dinámica
    // durante 30 s: volver a una pantalla ya visitada es instantáneo en vez de
    // volver a pedirla al servidor en cada clic del menú.
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },
};

export default nextConfig;
