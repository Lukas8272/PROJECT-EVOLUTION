"use client";

import { LogOut, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sair } from "@/app/login/actions";
import { Marca } from "./Marca";
import { itemAtivo, ITENS_NAVEGACAO } from "./navegacao";

function Icone({ icone: I, ativo }: { icone: LucideIcon; ativo: boolean }) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
        ativo
          ? "bg-destaque text-destaque-texto shadow-[0_0_22px_-2px_var(--destaque)]"
          : "bg-painel-elevado text-destaque-forte group-hover:bg-borda"
      }`}
    >
      <I className="h-[18px] w-[18px]" aria-hidden />
    </span>
  );
}

/** Menu lateral do computador/tablet deitado (≥ 1024px). No celular quem aparece é a BarraInferior. */
export function MenuLateral({ ehDono }: { ehDono: boolean }) {
  const caminho = usePathname();
  const itens = ITENS_NAVEGACAO.filter((i) => !i.soDono || ehDono);

  return (
    <nav className="flex h-full flex-col gap-1 p-5" aria-label="Menu principal">
      <div className="mb-6 px-1">
        <Marca pequena />
      </div>

      {itens.map((item) => {
        const ativo = itemAtivo(item.href, caminho);
        if (item.emBreve) {
          return (
            <span key={item.href} className="flex items-center gap-3 rounded-xl px-1 py-1.5 text-texto-apagado" title="Em breve">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-painel-elevado/50">
                <item.icone className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <span className="text-sm whitespace-nowrap">{item.rotulo}</span>
              <span className="ml-auto shrink-0 rounded-full border border-borda px-2 py-0.5 text-[10px] whitespace-nowrap uppercase tracking-wider">
                em breve
              </span>
            </span>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className="group flex items-center gap-3 rounded-xl px-1 py-1.5 text-sm text-texto"
          >
            <Icone icone={item.icone} ativo={ativo} />
            {item.rotulo}
          </Link>
        );
      })}

      <form action={sair} className="mt-auto">
        <button type="submit" className="group flex w-full items-center gap-3 rounded-xl px-1 py-1.5 text-sm text-texto">
          <Icone icone={LogOut} ativo={false} />
          Sair
        </button>
      </form>
    </nav>
  );
}
