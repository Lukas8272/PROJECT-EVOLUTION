"use client";

import { GripVertical } from "lucide-react";
import { useMemo } from "react";
import ReactGridLayout, { getCompactor, useContainerWidth, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { COLUNAS, type Bloco, type Dispositivo, type ItemLayout, type Pagina } from "@/lib/sistemas/definicao";
import { ALTURA_LINHA, ESPACO, layoutEfetivo, limparItens, mesmoLayout } from "@/lib/sistemas/layout";

/** Largura da "tela de celular" usada para organizar o layout do celular no computador. */
const LARGURA_CELULAR = 360;

interface Props {
  pagina: Pagina;
  dispositivo: Dispositivo;
  /** false = blocos livres. */
  encaixe?: boolean;
  /** Blocos podem ficar uns sobre os outros. */
  sobreposicao?: boolean;
  blocoDestacado: string | null;
  aoClicarBloco?: (id: string) => void;
  aoMudarLayout: (itens: ItemLayout[]) => void;
  renderizar: (bloco: Bloco) => React.ReactNode;
}

/**
 * Modo Organizar: cada bloco pode ser arrastado pela barra de cima e
 * redimensionado pelas alças (canto, lateral e base). Os blocos se encaixam
 * para cima, sem buracos.
 */
export function GradeOrganizar({ pagina, dispositivo, encaixe = true, sobreposicao = false, blocoDestacado, aoClicarBloco, aoMudarLayout, renderizar }: Props) {
  // Mede antes de desenhar: sem isso a grade nasce com 1280px e anima até a largura real.
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  const atual = useMemo(() => layoutEfetivo(pagina, dispositivo), [pagina, dispositivo]);
  const blocos = useMemo(() => new Map(pagina.blocos.map((b) => [b.id, b])), [pagina.blocos]);
  const larguraGrade = dispositivo === "celular" ? Math.min(LARGURA_CELULAR, width) : width;

  function mudou(novo: Layout) {
    const itens = limparItens(novo);
    // A biblioteca avisa também quando nada mudou (ao montar); só repassa mudanças reais.
    if (!mesmoLayout(itens, atual)) aoMudarLayout(itens);
  }

  return (
    <div ref={containerRef} className={`grade-organizar ${encaixe ? "" : "grade-livre"}`}>
      {mounted && (
        <div
          className={dispositivo === "celular" ? "mx-auto rounded-[28px] border-4 border-borda-forte bg-fundo/60 p-0" : ""}
          style={dispositivo === "celular" ? { width: larguraGrade + 8 } : undefined}
        >
          <ReactGridLayout
            width={larguraGrade}
            layout={atual}
            gridConfig={{
              cols: COLUNAS[dispositivo],
              rowHeight: ALTURA_LINHA,
              margin: [ESPACO, ESPACO],
              containerPadding: dispositivo === "celular" ? [ESPACO, ESPACO] : [0, 0],
            }}
            dragConfig={{ enabled: true, handle: ".alca-arrastar", threshold: 4 }}
            resizeConfig={{ enabled: true, handles: ["se", "e", "s"] }}
            compactor={getCompactor(encaixe ? "vertical" : null, sobreposicao)}
            onLayoutChange={mudou}
          >
            {atual.map((item) => {
              const bloco = blocos.get(item.i);
              if (!bloco) return <div key={item.i} />;
              const destacado = blocoDestacado === bloco.id;
              return (
                <div
                  key={item.i}
                  className={`group rounded-xl outline-dashed outline-1 outline-offset-2 ${
                    destacado ? "outline-2 outline-destaque" : "outline-borda-forte"
                  }`}
                >
                  {/* Conteúdo no tamanho real, só de amostra; tocar abre a edição do campo. */}
                  <div
                    role="button"
                    tabIndex={0}
                    className="absolute inset-0 cursor-pointer overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-destaque"
                    onClick={() => aoClicarBloco?.(bloco.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        aoClicarBloco?.(bloco.id);
                      }
                    }}
                    aria-label={`Editar ${bloco.rotulo}`}
                  >
                    <div className="pointer-events-none h-full opacity-85" inert>
                      {renderizar(bloco)}
                    </div>
                  </div>
                  {/* Alça de arrastar no canto: o resto do bloco continua deixando a página rolar no celular. */}
                  <span
                    className="alca-arrastar absolute top-1 right-1 flex h-8 cursor-grab touch-none items-center gap-1 rounded-lg border border-borda-forte bg-painel/95 px-1.5 text-[11px] text-texto-suave shadow active:cursor-grabbing"
                    title={`Arrastar ${bloco.rotulo}`}
                  >
                    <GripVertical className="h-4 w-4" aria-hidden />
                    <span className="tabular-nums">
                      {item.w}×{item.h}
                    </span>
                  </span>
                </div>
              );
            })}
          </ReactGridLayout>
        </div>
      )}
    </div>
  );
}
