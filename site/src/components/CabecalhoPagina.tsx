import type { CSSProperties, ReactNode } from "react";

/** Cabeçalho das páginas principais: etiquetas, título grande e ações à direita. */
export function CabecalhoPagina({
  titulo,
  subtitulo,
  etiquetas = [],
  acoes,
  acento,
  voltar,
}: {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  etiquetas?: ReactNode[];
  acoes?: ReactNode;
  /** Cor do brilho (ex.: "var(--ouro)" no Escudo). */
  acento?: string;
  voltar?: ReactNode;
}) {
  return (
    <section className="cabecalho-hero p-5 sm:p-7" style={acento ? ({ "--acento": acento } as CSSProperties) : undefined}>
      {voltar && <div className="mb-3 text-sm">{voltar}</div>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          {etiquetas.length > 0 && <div className="mb-3 flex flex-wrap gap-2">{etiquetas.map((e, i) => <span key={i} className="etiqueta">{e}</span>)}</div>}
          <h1 className="font-titulo text-3xl font-semibold sm:text-4xl">{titulo}</h1>
          {subtitulo && <p className="mt-2 max-w-2xl text-texto-suave">{subtitulo}</p>}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
      </div>
    </section>
  );
}
