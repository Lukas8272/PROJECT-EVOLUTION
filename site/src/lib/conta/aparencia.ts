import type { BannerPerfil, CorPerfil } from "@/lib/db/tipos";

/** Cores de destaque do perfil. */
export const COR_PERFIL: Record<CorPerfil, string> = {
  roxo: "#a78bfa",
  vermelho: "#f87171",
  rosa: "#f472b6",
  azul: "#60a5fa",
  turquesa: "#2dd4bf",
  verde: "#4ade80",
  amarelo: "#facc15",
  laranja: "#fb923c",
  cinza: "#a1a1aa",
};

/** Banners do perfil: gradientes próprios, leves e sem imagem externa. */
export const BANNER_PERFIL: Record<BannerPerfil, { nome: string; css: string }> = {
  nebulosa: {
    nome: "Nebulosa",
    css: "radial-gradient(circle at 78% 30%, #c084fc55 0, transparent 40%), radial-gradient(circle at 20% 80%, #6366f155 0, transparent 45%), linear-gradient(120deg, #3b0764, #6d28d9 55%, #1e1b4b)",
  },
  brasa: {
    nome: "Brasa",
    css: "radial-gradient(circle at 80% 20%, #fbbf2466 0, transparent 40%), linear-gradient(120deg, #450a0a, #b91c1c 50%, #7c2d12)",
  },
  abismo: {
    nome: "Abismo",
    css: "radial-gradient(circle at 70% 40%, #38bdf844 0, transparent 45%), linear-gradient(120deg, #020617, #1e3a8a 55%, #0f172a)",
  },
  floresta: {
    nome: "Floresta",
    css: "radial-gradient(circle at 25% 30%, #86efac44 0, transparent 40%), linear-gradient(120deg, #052e16, #15803d 50%, #022c22)",
  },
  aurora: {
    nome: "Aurora",
    css: "linear-gradient(115deg, #0f172a 0%, #0e7490 30%, #7c3aed 60%, #db2777 85%, #0f172a 100%)",
  },
  pergaminho: {
    nome: "Pergaminho",
    css: "radial-gradient(circle at 70% 30%, #fde68a55 0, transparent 45%), linear-gradient(120deg, #422006, #a16207 55%, #3f2a0a)",
  },
};
