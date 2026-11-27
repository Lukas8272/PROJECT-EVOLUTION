import { AlertTriangle, UserRound } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { COR_BARRA } from "@/components/ficha/FichaVisual";
import type { ResumoPersonagem } from "@/lib/mesas/resumo";

/** Retrato + nome + barras públicas. Usado na mesa (visão de todos) e no Escudo do Mestre. */
export function CartaoPersonagem({
  resumo,
  nomeDono,
  href,
  rodape,
}: {
  resumo: ResumoPersonagem;
  nomeDono?: string;
  /** Link para a ficha completa (só para quem pode abrir). */
  href?: string;
  rodape?: ReactNode;
}) {
  const alerta = resumo.barras.some((b) => b.emAlerta);
  const acento = alerta ? "var(--perigo)" : "var(--destaque)";
  const cabeca = (
    <div className="flex items-center gap-3">
      <span className="flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-borda-forte bg-fundo/70">
        {resumo.retratoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- retrato pequeno guardado no personagem
          <img src={resumo.retratoUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <UserRound className="h-7 w-7 text-texto-apagado" aria-hidden />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-titulo text-lg font-semibold">{resumo.nome}</span>
        {nomeDono && <span className="block truncate text-xs text-texto-apagado">de {nomeDono}</span>}
      </span>
      {alerta && (
        <span className="inline-flex shrink-0 animate-pulse items-center gap-1 rounded-full border border-perigo/60 bg-perigo/15 px-2 py-0.5 text-[11px] font-semibold text-perigo">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Vida baixa
        </span>
      )}
    </div>
  );
  return (
    <article className="cartao-rpg cartao-moldura p-3" style={{ "--acento": acento } as CSSProperties}>
      {href ? (
        <Link href={href} className="block rounded-md hover:text-destaque-forte">
          {cabeca}
        </Link>
      ) : (
        cabeca
      )}
      {resumo.barras.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {resumo.barras.map((b) => {
            const cor = COR_BARRA[b.cor];
            const fracao = b.maximo > 0 ? Math.max(0, Math.min(1, b.atual / b.maximo)) : 0;
            return (
              <li key={b.chave}>
                <div className="relative h-5 overflow-hidden rounded-sm border border-black/60 bg-fundo" role="meter" aria-label={b.rotulo} aria-valuenow={b.atual} aria-valuemin={0} aria-valuemax={b.maximo}>
                  <div className="h-full transition-all" style={{ width: `${fracao * 100}%`, background: b.emAlerta ? "var(--perigo)" : cor }} />
                  <span className="absolute inset-0 flex items-center justify-between px-2 text-[11px] font-semibold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.9)]">
                    <span className="truncate">{b.rotulo}</span>
                    <span className={`tabular-nums ${b.atual < 0 ? "text-red-300" : ""}`}>{b.porcentagem ? `${Math.round((b.atual / b.maximo) * 100)}%` : `${b.atual}/${b.maximo}`}</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rodape && <div className="mt-3 flex flex-wrap gap-2 border-t border-borda pt-2">{rodape}</div>}
    </article>
  );
}
