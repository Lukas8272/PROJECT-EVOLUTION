"use client";

import type { LucideIcon } from "lucide-react";

/** Controles pequenos usados pelo construtor e pelos editores de regras. */
export function BotaoIcone({
  icone: Icone,
  rotulo,
  onClick,
  desativado,
  perigo,
}: {
  icone: LucideIcon;
  rotulo: string;
  onClick: () => void;
  desativado?: boolean;
  perigo?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desativado}
      aria-label={rotulo}
      title={rotulo}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-borda text-texto-suave transition disabled:opacity-30 ${
        perigo ? "hover:border-perigo hover:text-perigo" : "hover:border-borda-forte hover:text-texto"
      }`}
    >
      <Icone className="h-4 w-4" aria-hidden />
    </button>
  );
}

export function Alternador({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition ${
        ativo ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave"
      }`}
    >
      <span className={`h-4 w-4 rounded-full border ${ativo ? "border-destaque bg-destaque" : "border-borda-forte"}`} aria-hidden />
      {children}
    </button>
  );
}
