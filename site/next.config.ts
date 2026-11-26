import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  experimental: {
    serverActions: {
      // Fundo do mapa (até 3 MB) e banner da ficha em GIF (até ~2 MB) vão por ações do servidor.
      bodySizeLimit: "4mb",
      // Site hospedado no PC e aberto pela internet com o túnel da Cloudflare (ferramentas/hospedar.ps1).
      allowedOrigins: ["*.trycloudflare.com"],
    },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
