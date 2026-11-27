"use client";

import { ChevronDown, Dices, Eye, EyeOff, ImageIcon, Lock, Minus, PencilRuler, Plus, Sparkle } from "lucide-react";
import type { ResultadoResolvido } from "@/lib/dados/resolver";
import { CampoCartoes } from "./CampoCartoes";
import { CampoAcao, CampoInventario, CampoLista, CampoPericias, CampoRecurso, CampoRolagem } from "./CamposExtras";
import { FolhaRolagem } from "./FolhaRolagem";
import { avisarRolagem, ContextoRolagem } from "./rolagemServidor";
import { rolarTeste } from "@/app/(app)/rolagens/actions";
import type { AlvoRolagem } from "@/lib/dados/registro";
import { LinhaBonus } from "./LinhaBonus";
import { BarraEdicao, PainelCartao, type Tamanho } from "./PainelEdicao";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { lerBarra, limitarAtual, textoBarra } from "@/lib/sistemas/barras";
import { calcularFicha, chaveBonus, type ResultadoCalculo } from "@/lib/sistemas/calculos";
import {
  COLUNAS,
  valorPadrao,
  type Bloco,
  type BlocoDe,
  type CorBarra,
  type Definicao,
  type Dispositivo,
  type ItemLayout,
  type Pagina,
  type ValorBarra,
  type ValorCampo,
  type ValoresFicha,
} from "@/lib/sistemas/definicao";
import type { AparenciaFicha, EstiloCartao } from "@/lib/db/tipos";
import { ALTURA_LINHA, ESPACO, layoutEfetivo, ordemDeLeitura, paginaPessoal } from "@/lib/sistemas/layout";

// A grade de arrastar só é carregada quando alguém entra no modo Organizar.
const GradeOrganizar = dynamic(() => import("./GradeOrganizar").then((m) => m.GradeOrganizar), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-texto-apagado">Carregando a grade…</p>,
});

/**
 * Desenha uma ficha a partir da definição do sistema.
 * Usada na prévia do construtor e (nas próximas fases) na ficha real do personagem.
 */
interface Props {
  definicao: Definicao;
  /** Sem valores/aoMudar, a ficha guarda o próprio estado (modo prévia). */
  valores?: ValoresFicha;
  aoMudar?: (chave: string, valor: ValorCampo) => void;
  papel?: "mestre" | "jogador";
  /** Página aberta controlada de fora (o construtor sincroniza com a página em edição). */
  paginaAtiva?: string;
  aoTrocarPagina?: (id: string) => void;
  blocoDestacado?: string | null;
  aoClicarBloco?: (id: string) => void;
  /** "jogar": usar a ficha. "organizar": arrastar e redimensionar os blocos. */
  modo?: "jogar" | "organizar";
  /** Força um dispositivo. Sem isso, a ficha escolhe pela largura disponível. */
  dispositivo?: Dispositivo;
  aoMudarLayout?: (paginaId: string, dispositivo: Dispositivo, itens: ItemLayout[]) => void;
  /**
   * Onde sortear e guardar as rolagens (servidor: histórico, estatísticas e painel da mesa).
   * Sem isso, rola só no navegador (prévia do construtor).
   */
  alvoRolagem?: AlvoRolagem;
  /** Guarda no navegador o modo limpo e os campos escondidos desta ficha (ex.: id do sistema). */
  chavePreferencias?: string;
  /** Aparência salva no personagem. Com ela, as preferências vão para o servidor em vez do navegador. */
  aparencia?: AparenciaFicha;
  aoMudarAparencia?: (aparencia: AparenciaFicha) => void;
}

export const COR_BARRA: Record<CorBarra, string> = {
  roxo: "#a56bff",
  verde: "#a5f36a",
  azul: "#6d9dff",
  vermelho: "#f87171",
  amarelo: "#fbbf24",
  rosa: "#e52baa",
};

export function FichaVisual({
  definicao,
  valores: valoresExternos,
  aoMudar,
  papel = "mestre",
  paginaAtiva,
  aoTrocarPagina,
  blocoDestacado,
  aoClicarBloco,
  modo = "jogar",
  dispositivo,
  aoMudarLayout,
  alvoRolagem,
  chavePreferencias,
  aparencia,
  aoMudarAparencia,
}: Props) {
  const [valoresLocais, setValoresLocais] = useState<ValoresFicha>({});
  const [paginaLocal, setPaginaLocal] = useState<string | undefined>(undefined);
  const [rolando, setRolando] = useState<{ rotulo: string; atributo: number | null } | null>(null);
  const [historico, setHistorico] = useState<ResultadoResolvido[]>([]);
  // Bônus de cadência acumulado (Metrish). Fica na ficha aberta; vai para o personagem quando houver personagens salvos.
  const [cadencia, setCadencia] = useState(0);
  // Preferências de quem está jogando: modo limpo (sem textos de ajuda) e campos escondidos.
  const [limpo, setLimpo] = useState(aparencia?.limpo ?? false);
  const [ocultos, setOcultos] = useState<string[]>(aparencia?.ocultos ?? []);
  const [escondendo, setEscondendo] = useState(false);
  // Organização própria do personagem (modo "Editar ficha").
  type Pessoal = Omit<AparenciaFicha, "formato" | "limpo" | "ocultos">;
  const [pessoal, setPessoal] = useState<Pessoal>(() => ({
    layouts: aparencia?.layouts,
    encaixe: aparencia?.encaixe,
    sobreposicao: aparencia?.sobreposicao,
    compacto: aparencia?.compacto,
    estilos: aparencia?.estilos,
    minimizados: aparencia?.minimizados,
    banner: aparencia?.banner,
  }));
  const [editando, setEditando] = useState(false);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [dispEdicao, setDispEdicao] = useState<Dispositivo>("computador");
  const podePersonalizar = Boolean(aoMudarAparencia);
  const chaveLocal = chavePreferencias ? `ficha:${chavePreferencias}` : null;
  useEffect(() => {
    if (!chaveLocal) return;
    try {
      const salvo = JSON.parse(localStorage.getItem(chaveLocal) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lê preferência salva só ao abrir
      if (typeof salvo.limpo === "boolean") setLimpo(salvo.limpo);
      if (Array.isArray(salvo.ocultos)) setOcultos(salvo.ocultos.filter((x: unknown) => typeof x === "string"));
    } catch {}
  }, [chaveLocal]);
  /** Guarda qualquer mudança de aparência (no personagem ou, na prévia, no navegador). */
  const salvarAparencia = (mudanca: Partial<AparenciaFicha>) => {
    const novoLimpo = mudanca.limpo ?? limpo;
    const novosOcultos = mudanca.ocultos ?? ocultos;
    const novoPessoal: Pessoal = { ...pessoal };
    for (const k of ["layouts", "encaixe", "sobreposicao", "compacto", "estilos", "minimizados"] as const) {
      if (k in mudanca) Object.assign(novoPessoal, { [k]: mudanca[k] });
    }
    setLimpo(novoLimpo);
    setOcultos(novosOcultos);
    setPessoal(novoPessoal);
    guardarFora(novoLimpo, novosOcultos, novoPessoal);
  };
  const guardar = (novoLimpo: boolean, novosOcultos: string[]) => salvarAparencia({ limpo: novoLimpo, ocultos: novosOcultos });
  const guardarFora = (novoLimpo: boolean, novosOcultos: string[], novoPessoal: Pessoal) => {
    if (aoMudarAparencia) {
      // Campos indefinidos não vão para o servidor.
      const limpoPessoal = Object.fromEntries(Object.entries(novoPessoal).filter(([, v]) => v !== undefined));
      aoMudarAparencia({ formato: 1, limpo: novoLimpo, ocultos: novosOcultos, ...limpoPessoal });
    } else if (chaveLocal) {
      try {
        localStorage.setItem(chaveLocal, JSON.stringify({ limpo: novoLimpo, ocultos: novosOcultos }));
      } catch {}
    }
  };
  const alternarOculto = (id: string) =>
    guardar(limpo, ocultos.includes(id) ? ocultos.filter((x) => x !== id) : [...ocultos, id]);

  const valores = valoresExternos ?? valoresLocais;
  // Totais, campos calculados e máximos por fórmula, refeitos a cada mudança.
  const calculo = useMemo(() => calcularFicha(definicao, valores), [definicao, valores]);
  const mudar = (chave: string, valor: ValorCampo) => {
    if (aoMudar) aoMudar(chave, valor);
    else setValoresLocais((v) => ({ ...v, [chave]: valor }));
  };

  const idPagina = paginaAtiva ?? paginaLocal ?? definicao.paginas[0]?.id;
  const paginaCompleta = definicao.paginas.find((p) => p.id === idPagina) ?? definicao.paginas[0];
  // No modo Jogar, os campos escondidos somem (no modo "esconder" aparecem apagados para poder voltar)
  // e a organização pessoal do personagem (layout, recolhidos, encaixe) é aplicada.
  const pagina =
    modo === "jogar" && paginaCompleta && !escondendo && !editando
      ? paginaPessoal(paginaCompleta, pessoal, ocultos)
      : paginaCompleta;
  // No modo "Editar ficha": todos os cartões (escondidos aparecem apagados), com o layout pessoal.
  const paginaEdicao = paginaCompleta
    ? { ...paginaCompleta, layout: { ...paginaCompleta.layout, ...pessoal.layouts?.[paginaCompleta.id] } }
    : undefined;
  const encaixePessoal = pessoal.encaixe ?? paginaCompleta?.layout?.encaixe !== false;
  const estiloDe = (id: string): EstiloCartao => pessoal.estilos?.[id] ?? {};
  const varsEstilo = (id: string): CSSProperties => {
    const e = estiloDe(id);
    return {
      ...(e.cor ? { "--acento-bloco": e.cor } : {}),
      ...(e.brilho !== undefined ? { "--brilho": e.brilho } : {}),
      ...(e.cantos === false ? { "--cantos": 0 } : {}),
    } as CSSProperties;
  };
  const alternarLista = (lista: string[] | undefined, id: string) =>
    (lista ?? []).includes(id) ? (lista ?? []).filter((x) => x !== id) : [...(lista ?? []), id];
  function mudarLayoutPessoal(itens: ItemLayout[], disp: Dispositivo) {
    if (!paginaCompleta) return;
    const atual = pessoal.layouts?.[paginaCompleta.id] ?? {};
    salvarAparencia({ layouts: { ...pessoal.layouts, [paginaCompleta.id]: { ...atual, [disp]: itens } } });
  }
  function mudarTamanho(id: string, t: Tamanho) {
    if (!paginaEdicao) return;
    const colunas = COLUNAS[dispEdicao];
    const w = { P: Math.ceil(colunas / 4), M: colunas / 2, G: Math.round((colunas * 3) / 4), T: colunas }[t];
    const itens = layoutEfetivo(paginaEdicao, dispEdicao).map((i) => (i.i === id ? { ...i, w, x: Math.min(i.x, colunas - w) } : i));
    mudarLayoutPessoal(itens, dispEdicao);
  }
  const trocarPagina = (id: string) => (aoTrocarPagina ? aoTrocarPagina(id) : setPaginaLocal(id));

  if (!pagina) return null;

  const abrirRolagem = (rotulo: string, atributo: number | null) => setRolando({ rotulo, atributo });

  return (
    <ContextoRolagem.Provider value={alvoRolagem ?? null}>
    <div className={`space-y-4 ${pessoal.compacto && !editando ? "ficha-compacta" : ""}`}>
      {modo === "jogar" && !editando && (
        <div className="flex flex-wrap items-center gap-2" data-sem-selecao>
          <button type="button" className="botao-secundario min-h-10 px-3 py-1.5 text-sm" onClick={() => abrirRolagem("Só o dado", null)}>
            <Dices className="h-4 w-4" aria-hidden /> Rolar só o dado (d{definicao.regras.dado})
          </button>
          {historico[0] && (
            <button
              type="button"
              className="min-h-10 truncate rounded-xl px-2 text-sm text-texto-suave hover:text-texto"
              onClick={() => abrirRolagem(historico[0].rotulo, historico[0].atributo)}
              title="Abrir a última rolagem"
            >
              Última: <strong className="text-texto">{historico[0].total}</strong> em {historico[0].rotulo}
              {historico[0].leitura.faixa && ` · ${historico[0].leitura.faixa}`}
            </button>
          )}
          <span className="ml-auto flex flex-wrap gap-1">
            {podePersonalizar && !editando && (
              <button
                type="button"
                onClick={() => {
                  setDispEdicao(window.innerWidth >= 768 ? "computador" : "celular");
                  setEscondendo(false);
                  setEditando(true);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-destaque/60 bg-destaque/10 px-3 text-sm text-texto"
                title="Arrastar, redimensionar, recolher e mudar as cores dos cartões desta ficha"
              >
                <PencilRuler className="h-4 w-4" aria-hidden /> Editar ficha
              </button>
            )}
            <button
              type="button"
              aria-pressed={limpo}
              onClick={() => guardar(!limpo, ocultos)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-sm ${limpo ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave"}`}
              title="Esconde textos de ajuda e enfeites"
            >
              <Sparkle className="h-4 w-4" aria-hidden /> Modo limpo
            </button>
            {!podePersonalizar && (
            <button
              type="button"
              aria-pressed={escondendo}
              onClick={() => setEscondendo(!escondendo)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-sm ${escondendo ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave"}`}
            >
              <EyeOff className="h-4 w-4" aria-hidden /> {escondendo ? "Pronto" : `Esconder campos${ocultos.length ? ` (${ocultos.length})` : ""}`}
            </button>
            )}
          </span>
          {definicao.regras.cadencia.ativo && cadencia > 0 && (
            <span className="rounded-full border border-aviso/40 px-2.5 py-1 text-xs text-aviso">cadência +{cadencia}</span>
          )}
        </div>
      )}

      {rolando && (
        <FolhaRolagem
          regras={definicao.regras}
          rotulo={rolando.rotulo}
          atributo={rolando.atributo}
          cadencia={cadencia}
          historico={historico}
          aoRolar={(r) => {
            setHistorico((h) => [r, ...h].slice(0, 30));
            setCadencia(r.proximaCadencia);
            if (alvoRolagem) avisarRolagem();
          }}
          rolarNoServidor={alvoRolagem ? (pedido) => rolarTeste(alvoRolagem, pedido) : undefined}
          aoFechar={() => setRolando(null)}
        />
      )}

      {definicao.paginas.length > 1 && (
        <div role="tablist" aria-label="Páginas da ficha" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {definicao.paginas.map((p) => (
            <button
              key={p.id}
              role="tab"
              type="button"
              aria-selected={p.id === pagina.id}
              onClick={() => trocarPagina(p.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${
                p.id === pagina.id
                  ? "border-destaque bg-destaque text-destaque-texto"
                  : "border-borda text-texto-suave hover:border-borda-forte hover:text-texto"
              }`}
            >
              {p.titulo}
            </button>
          ))}
        </div>
      )}

      {editando && paginaEdicao ? (
        <div className="space-y-3">
          <BarraEdicao
            compacto={Boolean(pessoal.compacto)}
            encaixe={encaixePessoal}
            sobreposicao={Boolean(pessoal.sobreposicao)}
            dispositivo={dispEdicao}
            aoConcluir={() => {
              setEditando(false);
              setEscolhido(null);
            }}
            aoMudar={(m) => salvarAparencia(m)}
            aoTrocarDispositivo={setDispEdicao}
            aoRestaurar={() => {
              setEscolhido(null);
              salvarAparencia({ layouts: undefined, encaixe: undefined, sobreposicao: undefined, compacto: undefined, estilos: undefined, minimizados: undefined, ocultos: [] });
            }}
          />
          <p className="text-xs text-texto-suave">
            Arraste pela alça <span className="text-texto">⋮⋮</span>, puxe as bordas para mudar o tamanho e toque num cartão para mudar cor, brilho e mais. Só a sua ficha muda.
          </p>
          {escolhido && paginaEdicao.blocos.some((b) => b.id === escolhido) && (
            <PainelCartao
              bloco={paginaEdicao.blocos.find((b) => b.id === escolhido)!}
              estilo={estiloDe(escolhido)}
              minimizado={(pessoal.minimizados ?? []).includes(escolhido)}
              oculto={ocultos.includes(escolhido)}
              aoTamanho={(t) => mudarTamanho(escolhido, t)}
              aoEstilo={(e) => {
                const estilos = { ...pessoal.estilos };
                if (e === null || Object.values(e).every((v) => v === undefined)) delete estilos[escolhido];
                else estilos[escolhido] = Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
                salvarAparencia({ estilos });
              }}
              aoMinimizar={() => salvarAparencia({ minimizados: alternarLista(pessoal.minimizados, escolhido) })}
              aoOcultar={() => salvarAparencia({ ocultos: alternarLista(ocultos, escolhido) })}
              aoFechar={() => setEscolhido(null)}
            />
          )}
          <GradeOrganizar
            pagina={paginaEdicao}
            dispositivo={dispEdicao}
            encaixe={encaixePessoal}
            sobreposicao={Boolean(pessoal.sobreposicao)}
            blocoDestacado={escolhido}
            aoClicarBloco={setEscolhido}
            aoMudarLayout={(itens) => mudarLayoutPessoal(itens, dispEdicao)}
            renderizar={(bloco) => (
              <div className={`h-full ${ocultos.includes(bloco.id) ? "opacity-35" : ""}`} style={varsEstilo(bloco.id)}>
                {(pessoal.minimizados ?? []).includes(bloco.id) ? (
                  <CartaoRecolhido rotulo={bloco.rotulo} />
                ) : (
                  <ComFundo ativo={Boolean(estiloDe(bloco.id).fundo)}>
                    <Campo
                      bloco={bloco}
                      valor={valores[bloco.chave] ?? valorPadrao(bloco)}
                      valores={valores}
                      travado
                      mudar={() => {}}
                      definicao={definicao}
                      limpo={limpo}
                      calculo={calculo}
                    />
                  </ComFundo>
                )}
              </div>
            )}
          />
        </div>
      ) : pagina.blocos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-borda px-4 py-10 text-center text-sm text-texto-apagado">
          Página vazia. Adicione campos no construtor.
        </p>
      ) : modo === "organizar" && dispositivo ? (
        <GradeOrganizar
          pagina={pagina}
          dispositivo={dispositivo}
          encaixe={pagina.layout?.encaixe !== false}
          blocoDestacado={blocoDestacado ?? null}
          aoClicarBloco={aoClicarBloco}
          aoMudarLayout={(itens) => aoMudarLayout?.(pagina.id, dispositivo, itens)}
          renderizar={(bloco) => (
            <Campo
              bloco={bloco}
              valor={valores[bloco.chave] ?? valorPadrao(bloco)}
              valores={valores}
              travado
              mudar={() => {}}
              definicao={definicao}
              calculo={calculo}
            />
          )}
        />
      ) : dispositivo ? (
        <GradeJogar
          pagina={pagina}
          dispositivo={dispositivo}
          renderizar={(bloco, sufixo) => renderizarBloco(bloco, sufixo)}
        />
      ) : (
        // Sem dispositivo forçado: escolhe pela largura do espaço disponível (container query).
        <div className="@container">
          <div className="@2xl:hidden">
            <GradeJogar pagina={pagina} dispositivo="celular" renderizar={(b, s) => renderizarBloco(b, s)} />
          </div>
          <div className="hidden @2xl:block">
            <GradeJogar pagina={pagina} dispositivo="computador" renderizar={(b, s) => renderizarBloco(b, s)} />
          </div>
        </div>
      )}
    </div>
    </ContextoRolagem.Provider>
  );

  function renderizarBloco(bloco: Bloco, sufixo: string) {
    const travado = bloco.soMestre && papel === "jogador";
    const destacado = blocoDestacado === bloco.id;
    const oculto = ocultos.includes(bloco.id);
    return (
      <div className={`relative h-full ${escondendo && oculto ? "opacity-30" : ""}`} style={varsEstilo(bloco.id)}>
        {escondendo && (
          <button
            type="button"
            data-sem-selecao
            onClick={() => alternarOculto(bloco.id)}
            className="absolute top-1 right-1 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-borda-forte bg-painel text-texto"
            aria-label={oculto ? `Mostrar ${bloco.rotulo}` : `Esconder ${bloco.rotulo}`}
          >
            {oculto ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        )}
      <div
        className={`h-full rounded-xl transition ${destacado ? "ring-2 ring-destaque ring-offset-2 ring-offset-painel" : ""} ${
          aoClicarBloco ? "cursor-pointer" : ""
        }`}
        onClickCapture={
          aoClicarBloco
            ? (e) => {
                // Botões de rolar não selecionam o bloco no construtor (senão a prévia some no celular).
                if (!(e.target as HTMLElement).closest("[data-sem-selecao]")) aoClicarBloco(bloco.id);
              }
            : undefined
        }
      >
        {(pessoal.minimizados ?? []).includes(bloco.id) ? (
          <CartaoRecolhido
            rotulo={bloco.rotulo}
            aoAbrir={() => salvarAparencia({ minimizados: alternarLista(pessoal.minimizados, bloco.id) })}
          />
        ) : (
          <ComFundo ativo={Boolean(estiloDe(bloco.id).fundo)}>
            <Campo
              bloco={bloco}
              valor={valores[bloco.chave] ?? valorPadrao(bloco)}
              valores={valores}
              travado={travado}
              mudar={mudar}
              sufixoId={sufixo}
              aoRolar={abrirRolagem}
              limpo={limpo}
              definicao={definicao}
              calculo={calculo}
              mestre={papel === "mestre"}
            />
          </ComFundo>
        )}
      </div>
      </div>
    );
  }
}

/** Cartão recolhido: só o título; tocar abre de novo. */
function CartaoRecolhido({ rotulo, aoAbrir }: { rotulo: string; aoAbrir?: () => void }) {
  const conteudo = (
    <>
      <span className="min-w-0 flex-1 truncate font-titulo font-semibold">{rotulo}</span>
      <ChevronDown className="h-4 w-4 shrink-0 -rotate-90 text-texto-suave" aria-hidden />
    </>
  );
  return aoAbrir ? (
    <button type="button" data-sem-selecao onClick={aoAbrir} className="cartao-rpg flex h-full w-full items-center gap-2 px-3 text-left" aria-label={`Abrir ${rotulo}`}>
      {conteudo}
    </button>
  ) : (
    <div className="cartao-rpg flex h-full items-center gap-2 px-3">{conteudo}</div>
  );
}

/** Fundo de cartão opcional para campos simples. */
function ComFundo({ ativo, children }: { ativo: boolean; children: React.ReactNode }) {
  return ativo ? <div className="cartao-rpg cartao-moldura h-full p-2.5">{children}</div> : <>{children}</>;
}

/** Grade estática com CSS grid: mesma geometria do modo Organizar, sem JavaScript de arrastar. */
function GradeJogar({
  pagina,
  dispositivo,
  renderizar,
}: {
  pagina: Pagina;
  dispositivo: Dispositivo;
  renderizar: (bloco: Bloco, sufixoId: string) => React.ReactNode;
}) {
  const blocos = new Map(pagina.blocos.map((b) => [b.id, b]));
  const itens = ordemDeLeitura(layoutEfetivo(pagina, dispositivo));
  const estilo: CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${COLUNAS[dispositivo]}, minmax(0, 1fr))`,
    gridAutoRows: `${ALTURA_LINHA}px`,
    gap: `${ESPACO}px`,
  };
  return (
    <div style={estilo}>
      {itens.map((item) => {
        const bloco = blocos.get(item.i);
        if (!bloco) return null;
        return (
          <div
            key={item.i}
            className="min-h-0 min-w-0"
            style={{ gridColumn: `${item.x + 1} / span ${item.w}`, gridRow: `${item.y + 1} / span ${item.h}` }}
          >
            {renderizar(bloco, dispositivo)}
          </div>
        );
      })}
    </div>
  );
}

function Rotulo({ bloco, travado, htmlFor }: { bloco: Bloco; travado: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-center gap-1.5 text-xs tracking-wide text-texto-suave">
      {bloco.rotulo}
      {bloco.soMestre && (
        <Lock className="h-3 w-3 text-aviso" aria-label={travado ? "Só o mestre edita" : "Campo do mestre"} />
      )}
    </label>
  );
}

export function Campo({
  bloco,
  valor,
  travado,
  mudar,
  sufixoId = "",
  valores = {},
  aoRolar,
  limpo = false,
  definicao,
  calculo,
  mestre = false,
}: {
  bloco: Bloco;
  valor: ValorCampo;
  travado: boolean;
  mudar: (chave: string, valor: ValorCampo) => void;
  /** A ficha pode desenhar o mesmo campo duas vezes (celular e computador); o sufixo evita ids repetidos. */
  sufixoId?: string;
  /** Todos os valores da ficha (grupos de atributos guardam um valor por atributo). */
  valores?: ValoresFicha;
  aoRolar?: (rotulo: string, atributo: number | null) => void;
  /** Modo limpo: sem textos de ajuda. */
  limpo?: boolean;
  /** Definição do sistema: os botões de rolagem e de ação leem outros campos. */
  definicao?: Definicao;
  /** Resultado dos cálculos da ficha (totais, campos calculados, máximos por fórmula). */
  calculo?: ResultadoCalculo;
  /** Quem está vendo é o mestre (edita os bônus "só do mestre"). */
  mestre?: boolean;
}) {
  const idCampo = `campo-${bloco.id}${sufixoId ? `-${sufixoId}` : ""}`;
  const ajuda = bloco.ajuda && !limpo ? <p className="mt-1 text-xs text-texto-apagado">{bloco.ajuda}</p> : null;

  switch (bloco.tipo) {
    case "atributos":
      return (
        <GrupoAtributos
          bloco={bloco}
          valores={valores}
          travado={travado}
          mudar={mudar}
          sufixoId={sufixoId}
          aoRolar={aoRolar}
          ajuda={ajuda}
          bonusTravado={travado || (bloco.bonusSoMestre && !mestre)}
        />
      );
    case "titulo":
      return (
        <div className="pt-1">
          <h3 className="faixa-rpg" style={{ "--acento": "var(--acento-bloco, var(--destaque))" } as CSSProperties}>
            {bloco.rotulo}
          </h3>
          {ajuda}
        </div>
      );
    case "texto":
      return (
        <div>
          <Rotulo bloco={bloco} travado={travado} htmlFor={idCampo} />
          <input
            id={idCampo}
            className="campo"
            value={String(valor ?? "")}
            disabled={travado}
            onChange={(e) => mudar(bloco.chave, e.target.value)}
          />
          {ajuda}
        </div>
      );
    case "texto_longo":
      return (
        <div className="flex h-full flex-col">
          <Rotulo bloco={bloco} travado={travado} htmlFor={idCampo} />
          <textarea
            id={idCampo}
            className="campo min-h-0 flex-1 resize-none"
            value={String(valor ?? "")}
            disabled={travado}
            onChange={(e) => mudar(bloco.chave, e.target.value)}
          />
          {ajuda}
        </div>
      );
    case "numero":
      return (
        <div>
          <Rotulo bloco={bloco} travado={travado} htmlFor={idCampo} />
          <input
            id={idCampo}
            type="number"
            inputMode="decimal"
            className="campo text-center"
            value={typeof valor === "number" ? valor : ""}
            min={bloco.min ?? undefined}
            max={bloco.max ?? undefined}
            disabled={travado}
            onChange={(e) => mudar(bloco.chave, e.target.value === "" ? null : Number(e.target.value))}
          />
          {ajuda}
        </div>
      );
    case "escolha":
      return (
        <div>
          <Rotulo bloco={bloco} travado={travado} htmlFor={idCampo} />
          <select
            id={idCampo}
            className="campo"
            value={String(valor ?? "")}
            disabled={travado}
            onChange={(e) => mudar(bloco.chave, e.target.value)}
          >
            <option value="">—</option>
            {bloco.opcoes.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          {ajuda}
        </div>
      );
    case "barra":
      return <CampoBarra bloco={bloco} valor={valor} travado={travado} mudar={mudar} ajuda={ajuda} maximoCalculado={calculo?.maximos[bloco.chave]} />;
    case "cartoes":
      return <CampoCartoes bloco={bloco} valor={valor} valores={valores} definicao={definicao} travado={travado} mudar={mudar} ajuda={ajuda} />;
    case "calculado": {
      const r = calculo?.calculados[bloco.chave];
      return (
        <div className="cartao-rpg flex h-full flex-col justify-center px-3 py-2" title={limpo ? undefined : bloco.formula}>
          <span className="truncate text-xs tracking-wide text-texto-suave">{bloco.rotulo}</span>
          {r && "valor" in r ? (
            <span className="font-titulo text-2xl leading-tight font-semibold tabular-nums">{r.valor.toLocaleString("pt-BR")}</span>
          ) : (
            <span className="text-xs text-perigo" title={r && "erro" in r ? r.erro : undefined}>
              — {r && "erro" in r ? r.erro : "sem cálculo"}
            </span>
          )}
          {ajuda}
        </div>
      );
    }
    case "pericias":
      return (
        <CampoPericias
          bloco={bloco}
          valores={valores}
          travado={travado}
          mudar={mudar}
          sufixoId={sufixoId}
          aoRolar={aoRolar}
          ajuda={ajuda}
          bonusTravado={travado || (bloco.bonusSoMestre && !mestre)}
        />
      );
    case "recurso":
      return (
        <CampoRecurso bloco={bloco} valor={valor} travado={travado} mudar={mudar} ajuda={ajuda} cor={`var(--acento-bloco, ${COR_BARRA[bloco.cor]})`} />
      );
    case "lista":
      return <CampoLista bloco={bloco} valor={valor} travado={travado} mudar={mudar} ajuda={ajuda} />;
    case "inventario":
      return <CampoInventario bloco={bloco} valor={valor} travado={travado} mudar={mudar} ajuda={ajuda} />;
    case "rolagem":
      return <CampoRolagem bloco={bloco} definicao={definicao} valores={valores} ajuda={ajuda} />;
    case "acao":
      return <CampoAcao bloco={bloco} definicao={definicao} valores={valores} travado={travado} mudar={mudar} ajuda={ajuda} />;
    case "imagem":
      return (
        <div className="flex h-full flex-col">
          <Rotulo bloco={bloco} travado={travado} htmlFor={idCampo} />
          <div className="flex min-h-0 flex-1 gap-3">
            <div className="flex aspect-square h-full max-h-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-borda bg-fundo/70">
              {typeof valor === "string" && /^https:\/\//.test(valor) ? (
                // eslint-disable-next-line @next/next/no-img-element -- imagem externa colada pelo jogador
                <img src={valor} alt={bloco.rotulo} className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-texto-apagado" aria-hidden />
              )}
            </div>
            <div className="flex-1 space-y-1">
              <input
                id={idCampo}
                className="campo text-sm"
                placeholder="Cole o link da imagem (https://…)"
                value={String(valor ?? "")}
                disabled={travado}
                onChange={(e) => mudar(bloco.chave, e.target.value)}
              />
              <p className="text-xs text-texto-apagado">Envio de arquivo chega junto com o Supabase.</p>
            </div>
          </div>
          {ajuda}
        </div>
      );
  }
}

/**
 * Grupo de atributos: cada atributo é um cartão com o valor e o botão de rolar.
 * Os cartões se ajustam à largura (cabem mais por linha no computador).
 */
function GrupoAtributos({
  bloco,
  valores,
  travado,
  mudar,
  sufixoId,
  aoRolar,
  ajuda,
  bonusTravado,
}: {
  bloco: BlocoDe<"atributos">;
  valores: ValoresFicha;
  travado: boolean;
  mudar: (chave: string, valor: ValorCampo) => void;
  sufixoId: string;
  aoRolar?: (rotulo: string, atributo: number | null) => void;
  ajuda: React.ReactNode;
  bonusTravado: boolean;
}) {
  const limitar = (n: number) => Math.min(bloco.max ?? Infinity, Math.max(bloco.min ?? -Infinity, n));
  return (
    <div className="cartao-rpg cartao-moldura flex h-full flex-col p-3" style={{ "--acento": "var(--acento-bloco, var(--sucesso))" } as CSSProperties}>
      <div className="mb-2 flex items-center gap-1.5">
        <h3 className="faixa-rpg" style={{ "--acento": "var(--acento-bloco, var(--sucesso))" } as CSSProperties}>
          {bloco.rotulo}
        </h3>
        {bloco.soMestre && <Lock className="h-3 w-3 text-aviso" aria-label="Só o mestre edita" />}
      </div>
      {ajuda}
      {bloco.bonus && (
        <div className="mb-1 grid grid-cols-[1fr_3rem_2.75rem_2.75rem] gap-1 px-1 text-[10px] tracking-wider text-texto-apagado uppercase" aria-hidden>
          <span>Atributo</span>
          <span className="text-center">Base</span>
          <span className="text-center">Bônus</span>
          <span className="text-center">Total</span>
        </div>
      )}
      <div
        className={`mt-1 grid min-h-0 flex-1 auto-rows-min gap-2 overflow-y-auto ${
          bloco.bonus ? "grid-cols-1" : "grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]"
        }`}
      >
        {bloco.itens.map((item) => {
          const bruto = valores[item.chave];
          const base = typeof bruto === "number" ? bruto : bloco.padrao;
          const brutoBonus = valores[chaveBonus(item.chave)];
          const bonus = bloco.bonus && typeof brutoBonus === "number" ? brutoBonus : 0;
          // O total (base + bônus) é o que vale na rolagem.
          const valor = base + bonus;
          if (bloco.bonus) {
            return (
              <LinhaBonus
                key={item.id}
                rotulo={item.rotulo}
                base={base}
                bonus={bonus}
                travado={travado}
                bonusTravado={bonusTravado}
                aoBase={(n) => mudar(item.chave, limitar(n))}
                aoBonus={(n) => mudar(chaveBonus(item.chave), n)}
                aoRolar={bloco.rolavel && aoRolar ? () => aoRolar(item.rotulo, valor) : undefined}
                idCampo={`atr-${item.id}${sufixoId ? `-${sufixoId}` : ""}`}
              />
            );
          }
          const idCampo = `atr-${item.id}${sufixoId ? `-${sufixoId}` : ""}`;
          return (
            <div key={item.id} className="flex h-12 items-stretch overflow-hidden rounded-md border border-borda bg-fundo/60">
              {bloco.rolavel && aoRolar ? (
                <button
                  type="button"
                  data-sem-selecao
                  onClick={() => aoRolar(item.rotulo, valor)}
                  className="flex min-w-0 flex-1 items-center gap-2 px-2.5 text-left transition hover:bg-destaque/15"
                  aria-label={`Rolar ${item.rotulo} (${valor})`}
                  title={`Rolar ${item.rotulo}`}
                >
                  <Dices className="h-4 w-4 shrink-0 text-sucesso" aria-hidden />
                  <span className="truncate text-sm font-semibold">{item.rotulo}</span>
                </button>
              ) : (
                <label htmlFor={idCampo} className="flex min-w-0 flex-1 items-center px-2.5 text-sm font-semibold">
                  <span className="truncate">{item.rotulo}</span>
                </label>
              )}
              <input
                id={idCampo}
                type="number"
                inputMode="numeric"
                aria-label={`Valor de ${item.rotulo}`}
                className="w-14 shrink-0 border-l border-borda bg-painel-elevado/60 text-center font-titulo text-lg font-semibold text-texto outline-none focus:bg-destaque/20 disabled:opacity-70"
                value={base}
                min={bloco.min ?? undefined}
                max={bloco.max ?? undefined}
                disabled={travado}
                onChange={(e) => mudar(item.chave, e.target.value === "" ? bloco.padrao : limitar(Number(e.target.value)))}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CampoBarra({
  bloco,
  valor,
  travado,
  mudar,
  ajuda,
  maximoCalculado,
}: {
  bloco: BlocoDe<"barra">;
  valor: ValorCampo;
  travado: boolean;
  mudar: (chave: string, valor: ValorCampo) => void;
  ajuda: React.ReactNode;
  /** Máximo vindo da fórmula do construtor (a barra segue sozinha). */
  maximoCalculado?: number;
}) {
  const leitura = lerBarra(bloco, valor, maximoCalculado);
  const { atual, maximo, fracao, negativo } = leitura;
  const cor = `var(--acento-bloco, ${COR_BARRA[bloco.cor]})`;
  const definir = (novo: Partial<ValorBarra>) => {
    const max = Math.max(1, novo.maximo ?? maximo);
    mudar(bloco.chave, { maximo: max, atual: limitarAtual(novo.atual ?? atual, max) });
  };
  const texto = textoBarra(leitura, bloco.porcentagem);

  return (
    <div className="cartao-rpg h-full overflow-hidden p-3" style={{ "--acento": cor } as CSSProperties}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <Rotulo bloco={bloco} travado={travado} />
        <span className="flex items-center gap-1 text-sm">
          <NumeroBarra rotulo={`${bloco.rotulo} atual`} valor={atual} travado={travado} negativo={negativo} aoMudar={(n) => definir({ atual: n })} />
          <span className="text-texto-apagado">/</span>
          {maximoCalculado !== undefined ? (
            <span className="w-14 text-center font-semibold tabular-nums" title={`Calculado: ${bloco.formulaMaximo}`}>
              {maximo}
            </span>
          ) : (
            <NumeroBarra rotulo={`${bloco.rotulo} máximo`} valor={maximo} travado={travado} minimo={1} aoMudar={(n) => definir({ maximo: n })} />
          )}
          {bloco.porcentagem && (
            <strong className={`ml-1 min-w-11 text-right tabular-nums ${negativo ? "text-perigo" : ""}`}>{leitura.porcento}%</strong>
          )}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-painel-elevado text-texto disabled:opacity-40"
          aria-label={`Diminuir ${bloco.rotulo}`}
          disabled={travado}
          onClick={() => definir({ atual: atual - 1 })}
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <div
          className={`relative h-7 flex-1 overflow-hidden rounded-sm border bg-fundo ${negativo ? "border-perigo/80" : "border-black/60"}`}
          role="meter"
          aria-label={bloco.rotulo}
          aria-valuemin={Math.min(0, atual)}
          aria-valuemax={maximo}
          aria-valuenow={atual}
          aria-valuetext={texto}
        >
          <div
            className="h-full transition-all"
            style={{
              width: `${fracao * 100}%`,
              background: `linear-gradient(180deg, color-mix(in srgb, ${cor} 75%, white), ${cor} 45%, color-mix(in srgb, ${cor} 70%, black))`,
              boxShadow: `0 0 14px -2px ${cor}`,
            }}
          />
          <span
            className={`absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums [text-shadow:0_1px_2px_rgb(0_0_0/0.9)] ${negativo ? "text-perigo" : "text-white"}`}
          >
            {texto}
          </span>
        </div>
        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-painel-elevado text-texto disabled:opacity-40"
          aria-label={`Aumentar ${bloco.rotulo}`}
          disabled={travado || atual >= maximo}
          onClick={() => definir({ atual: atual + 1 })}
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {ajuda}
    </div>
  );
}

/**
 * Campo numérico da barra que aceita digitar "-" antes do número (negativo):
 * guarda o texto enquanto a pessoa digita e só manda números válidos.
 */
function NumeroBarra({
  rotulo,
  valor,
  travado,
  negativo = false,
  minimo,
  aoMudar,
}: {
  rotulo: string;
  valor: number;
  travado: boolean;
  negativo?: boolean;
  minimo?: number;
  aoMudar: (n: number) => void;
}) {
  const [texto, setTexto] = useState(String(valor));
  const [focado, setFocado] = useState(false);
  const mostrado = focado ? texto : String(valor);
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={rotulo}
      className={`campo w-14 px-1 py-1 text-center text-sm tabular-nums ${negativo ? "text-perigo" : ""}`}
      value={mostrado}
      disabled={travado}
      onFocus={() => {
        setTexto(String(valor));
        setFocado(true);
      }}
      onBlur={() => setFocado(false)}
      onChange={(e) => {
        const limpo = e.target.value.replace(/[^\d-]/g, "").replace(/(?!^)-/g, "").slice(0, 8);
        setTexto(limpo);
        const n = Number(limpo);
        if (limpo !== "" && limpo !== "-" && Number.isFinite(n)) aoMudar(minimo !== undefined ? Math.max(minimo, n) : n);
      }}
    />
  );
}
