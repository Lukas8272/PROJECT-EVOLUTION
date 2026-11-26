"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { itemAtivo, ITENS_NAVEGACAO } from "./navegacao";

/**
 * Navegação do celular: abas fixas no rodapé, ao alcance do polegar.
 * Some a partir de 1024px, onde entra o MenuLateral.
 */
export function BarraInferior({ ehDono }: { ehDono: boolean }) {
  const caminho = usePathname();
  const itens = ITENS_NAVEGACAO.filter((i) => (!i.soDono || ehDono) && !i.soComputador);

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-borda bg-painel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {itens.map((item) => {
          const ativo = itemAtivo(item.href, caminho);
          const conteudo = (
            <>
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                  ativo ? "bg-destaque text-destaque-texto shadow-[0_0_18px_-4px_var(--destaque)]" : ""
                }`}
              >
                <item.icone className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-[11px] leading-none">{item.curto}</span>
            </>
          );
          return (
            <li key={item.href} className="flex-1">
              {item.emBreve ? (
                <span
                  className="flex min-h-16 flex-col items-center justify-center gap-1 text-texto-apagado/70"
                  title={`${item.rotulo} (em breve)`}
                >
                  {conteudo}
                </span>
              ) : (
                <Link
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 ${ativo ? "text-texto" : "text-texto-suave"}`}
                >
                  {conteudo}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
