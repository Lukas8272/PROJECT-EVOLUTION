import { Crown, Eye, UserRound, type LucideIcon } from "lucide-react";
import type { PapelMesa } from "@/lib/db/tipos";

export const ROTULO_PAPEL: Record<PapelMesa, { texto: string; icone: LucideIcon; cor: string }> = {
  mestre: { texto: "Mestre", icone: Crown, cor: "text-ouro" },
  jogador: { texto: "Jogador", icone: UserRound, cor: "text-destaque-forte" },
  visitante: { texto: "Visitante", icone: Eye, cor: "text-texto-suave" },
};
