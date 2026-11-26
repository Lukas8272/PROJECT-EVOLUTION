"use client";

import {
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Calculator,
  Check,
  GalleryVerticalEnd,
  ChevronDown,
  Copy,
  Diamond,
  Dice5,
  Dices,
  Download,
  Eye,
  Gauge,
  Hash,
  Heading,
  ImageIcon,
  LayoutGrid,
  List,
  ListChecks,
  Lock,
  Monitor,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { COR_BARRA, FichaVisual } from "@/components/ficha/FichaVisual";
import {
  alvosDeAcao,
  chaveUnica,
  CORES_BARRA,
  novoAtributo,
  esquemaDefinicao,
  gerarChave,
  INFO_TIPOS,
  novaPagina,
  novoBloco,
  novoId,
  primeiroErro,
  todasAsChaves,
  TIPOS_BLOCO,
  type ArquivoSistema,
  type Dispositivo,
  type ItemLayout,
  type Bloco,
  type Definicao,
  type Pagina,
  type TipoBloco,
} from "@/lib/sistemas/definicao";
import { chavesNumericas } from "@/lib/sistemas/calculos";
import { temLayoutPersonalizado } from "@/lib/sistemas/layout";
import { Alternador, BotaoIcone } from "./controles";
import { ConfigAcao, ConfigCalculado, ConfigCartoes, ConfigInventario, ConfigRecurso, ConfigRolagem, FormulaMaximo } from "./EditoresBlocos";
import { ConfigAtributos, PainelRegras } from "./EditoresRegras";
import { salvarSistema } from "../../actions";

const ICONES: Record<TipoBloco, LucideIcon> = {
  atributos: Dices,
  titulo: Heading,
  texto: Type,
  texto_longo: AlignLeft,
  numero: Hash,
  escolha: ListChecks,
  barra: Gauge,
  imagem: ImageIcon,
  pericias: Sparkles,
  recurso: Diamond,
  lista: List,
  inventario: Backpack,
  rolagem: Dice5,
  acao: Zap,
  calculado: Calculator,
  cartoes: GalleryVerticalEnd,
};

interface Props {
  sistema: { id: string; nome: string; descricao: string; definicao: Definicao; versao: number };
}

type Status = { tipo: "salvo" | "alterado" | "salvando" } | { tipo: "erro"; mensagem: string };

export function Construtor({ sistema }: Props) {
  const [nome, setNome] = useState(sistema.nome);
  const [descricao, setDescricao] = useState(sistema.descricao);
  const [def, setDef] = useState<Definicao>(sistema.definicao);
  const [versao, setVersao] = useState(sistema.versao);
  const [paginaId, setPaginaId] = useState(sistema.definicao.paginas[0].id);
  const [aberto, setAberto] = useState<string | null>(null);
  const [aba, setAba] = useState<"editar" | "previa">("editar");
  const [modoPrevia, setModoPrevia] = useState<"jogar" | "organizar">("jogar");
  const [dispositivo, setDispositivo] = useState<Dispositivo>("computador");
  const [status, setStatus] = useState<Status>({ tipo: "salvo" });
  const [, iniciar] = useTransition();

  const pagina = def.paginas.find((p) => p.id === paginaId) ?? def.paginas[0];
  const indicePagina = def.paginas.indexOf(pagina);
  const alterado = status.tipo === "alterado" || status.tipo === "erro";

  // Avisa antes de sair com alterações não salvas.
  useEffect(() => {
    if (!alterado) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [alterado]);

  function mudarDef(fn: (d: Definicao) => Definicao) {
    setDef((d) => fn(d));
    setStatus({ tipo: "alterado" });
  }

  function mudarPagina(id: string, fn: (p: Pagina) => Pagina) {
    mudarDef((d) => ({ ...d, paginas: d.paginas.map((p) => (p.id === id ? fn(p) : p)) }));
  }

  function mudarBloco(id: string, patch: Partial<Bloco>) {
    mudarPagina(pagina.id, (p) => ({
      ...p,
      blocos: p.blocos.map((b) => (b.id === id ? ({ ...b, ...patch } as Bloco) : b)),
    }));
  }

  function adicionarBloco(tipo: TipoBloco) {
    const bloco = novoBloco(tipo, todasAsChaves(def));
    mudarPagina(pagina.id, (p) => ({ ...p, blocos: [...p.blocos, bloco] }));
    setAberto(bloco.id);
  }

  function moverBloco(id: string, passo: -1 | 1) {
    mudarPagina(pagina.id, (p) => {
      const i = p.blocos.findIndex((b) => b.id === id);
      const j = i + passo;
      if (i < 0 || j < 0 || j >= p.blocos.length) return p;
      const blocos = [...p.blocos];
      [blocos[i], blocos[j]] = [blocos[j], blocos[i]];
      return { ...p, blocos };
    });
  }

  function duplicarBloco(bloco: Bloco) {
    const copia = {
      ...bloco,
      id: novoId(),
      rotulo: `${bloco.rotulo} (cópia)`,
      chave: chaveUnica(bloco.chave, todasAsChaves(def)),
    } as Bloco;
    if (copia.tipo === "atributos" || copia.tipo === "pericias") {
      const usadas = [...todasAsChaves(def), copia.chave];
      copia.itens = copia.itens.map((item) => {
        const novo = { ...novoAtributo(item.rotulo, usadas), categoria: item.categoria };
        usadas.push(novo.chave);
        return novo;
      });
    }
    mudarPagina(pagina.id, (p) => {
      const i = p.blocos.findIndex((b) => b.id === bloco.id);
      const blocos = [...p.blocos];
      blocos.splice(i + 1, 0, copia);
      return { ...p, blocos };
    });
    setAberto(copia.id);
  }

  function mudarLayout(idPagina: string, disp: Dispositivo, itens: ItemLayout[]) {
    mudarPagina(idPagina, (p) => ({ ...p, layout: { ...p.layout, [disp]: itens } }));
  }

  function restaurarLayout() {
    mudarPagina(pagina.id, (p) => {
      const layout = { ...p.layout };
      delete layout[dispositivo];
      return { ...p, layout };
    });
  }

  function removerBloco(id: string) {
    const semBloco = (itens?: ItemLayout[]) => itens?.filter((i) => i.i !== id);
    mudarPagina(pagina.id, (p) => ({
      ...p,
      blocos: p.blocos.filter((b) => b.id !== id),
      layout: p.layout && { computador: semBloco(p.layout.computador), celular: semBloco(p.layout.celular) },
    }));
    if (aberto === id) setAberto(null);
  }

  function adicionarPagina() {
    const nova = novaPagina(`Página ${def.paginas.length + 1}`);
    mudarDef((d) => ({ ...d, paginas: [...d.paginas, nova] }));
    setPaginaId(nova.id);
    setAberto(null);
  }

  function moverPagina(passo: -1 | 1) {
    const j = indicePagina + passo;
    if (j < 0 || j >= def.paginas.length) return;
    mudarDef((d) => {
      const paginas = [...d.paginas];
      [paginas[indicePagina], paginas[j]] = [paginas[j], paginas[indicePagina]];
      return { ...d, paginas };
    });
  }

  function removerPagina() {
    if (def.paginas.length === 1) return;
    if (pagina.blocos.length > 0 && !window.confirm(`Apagar a página "${pagina.titulo}" e os ${pagina.blocos.length} campos dela?`)) {
      return;
    }
    const restantes = def.paginas.filter((p) => p.id !== pagina.id);
    mudarDef((d) => ({ ...d, paginas: d.paginas.filter((p) => p.id !== pagina.id) }));
    setPaginaId(restantes[Math.max(0, indicePagina - 1)].id);
  }

  function salvar() {
    const validacao = esquemaDefinicao.safeParse(def);
    if (!validacao.success) {
      setStatus({ tipo: "erro", mensagem: primeiroErro(validacao.error) });
      return;
    }
    setStatus({ tipo: "salvando" });
    iniciar(async () => {
      const r = await salvarSistema(sistema.id, { nome, descricao, definicao: validacao.data });
      if (r.ok) {
        setVersao(r.versao);
        setStatus({ tipo: "salvo" });
      } else {
        setStatus({ tipo: "erro", mensagem: r.erro });
      }
    });
  }

  function exportar() {
    const arquivo: ArquivoSistema = { tipo: "sistema-rpg", nome, descricao, definicao: def };
    const blob = new Blob([JSON.stringify(arquivo, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${gerarChave(nome) || "sistema"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCampos = useMemo(() => def.paginas.reduce((n, p) => n + p.blocos.length, 0), [def]);

  return (
    <div className="space-y-4">
      {/* Cabeçalho: nome, descrição, salvar */}
      <section className="painel space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/sistemas/${sistema.id}`} className="text-sm text-texto-suave hover:text-texto">
            ← Voltar ao sistema
          </Link>
          <span className="ml-auto text-xs text-texto-apagado">
            versão {versao} · {def.paginas.length} {def.paginas.length === 1 ? "página" : "páginas"} · {totalCampos} campos
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
          <label className="block space-y-1.5">
            <span className="text-xs text-texto-suave">Nome do sistema</span>
            <input
              className="campo font-titulo text-lg"
              value={nome}
              maxLength={80}
              onChange={(e) => {
                setNome(e.target.value);
                setStatus({ tipo: "alterado" });
              }}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-texto-suave">Descrição (aparece no card da tela Jogar)</span>
            <input
              className="campo"
              value={descricao}
              maxLength={300}
              onChange={(e) => {
                setDescricao(e.target.value);
                setStatus({ tipo: "alterado" });
              }}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="botao" onClick={salvar} disabled={status.tipo === "salvando" || status.tipo === "salvo"}>
            <Save className="h-4 w-4" aria-hidden />
            {status.tipo === "salvando" ? "Salvando…" : "Salvar"}
          </button>
          <button type="button" className="botao-secundario" onClick={exportar}>
            <Download className="h-4 w-4" aria-hidden />
            Exportar
          </button>
          <span role="status" className="text-sm">
            {status.tipo === "salvo" && (
              <span className="inline-flex items-center gap-1 text-sucesso">
                <Check className="h-4 w-4" aria-hidden /> Tudo salvo
              </span>
            )}
            {status.tipo === "alterado" && <span className="text-aviso">Alterações não salvas</span>}
            {status.tipo === "erro" && <span className="text-perigo">{status.mensagem}</span>}
          </span>
        </div>
      </section>

      {/* Celular: alterna entre editar e prévia */}
      <div className="grid grid-cols-2 gap-1 rounded-full border border-borda bg-painel p-1 xl:hidden" role="tablist">
        {(["editar", "previa"] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-sm ${
              aba === a ? "bg-destaque text-destaque-texto" : "text-texto-suave"
            }`}
          >
            {a === "editar" ? <Pencil className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            {a === "editar" ? "Editar" : "Prévia"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* ---------- Editor ---------- */}
        <section className={`space-y-4 ${aba === "previa" ? "hidden xl:block" : ""}`} aria-label="Editor">
          <PainelRegras
            regras={def.regras}
            mudar={(patch) => mudarDef((d) => ({ ...d, regras: { ...d.regras, ...patch } }))}
          />

          <div className="painel space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Páginas">
              {def.paginas.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={p.id === pagina.id}
                  onClick={() => {
                    setPaginaId(p.id);
                    setAberto(null);
                  }}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm ${
                    p.id === pagina.id ? "border-destaque bg-destaque/20 text-texto" : "border-borda text-texto-suave"
                  }`}
                >
                  {p.titulo || "Sem título"}
                </button>
              ))}
              <button type="button" onClick={adicionarPagina} className="botao-secundario shrink-0 rounded-full px-3 py-2 text-sm">
                <Plus className="h-4 w-4" aria-hidden /> Página
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label className="block min-w-40 flex-1 space-y-1.5">
                <span className="text-xs text-texto-suave">Título da página</span>
                <input
                  className="campo"
                  value={pagina.titulo}
                  maxLength={40}
                  onChange={(e) => mudarPagina(pagina.id, (p) => ({ ...p, titulo: e.target.value }))}
                />
              </label>
              <BotaoIcone icone={ArrowLeft} rotulo="Mover página para a esquerda" onClick={() => moverPagina(-1)} desativado={indicePagina === 0} />
              <BotaoIcone
                icone={ArrowRight}
                rotulo="Mover página para a direita"
                onClick={() => moverPagina(1)}
                desativado={indicePagina === def.paginas.length - 1}
              />
              <BotaoIcone icone={Trash2} rotulo="Apagar página" onClick={removerPagina} desativado={def.paginas.length === 1} perigo />
            </div>
          </div>

          <div className="space-y-2">
            {pagina.blocos.length === 0 && (
              <p className="painel text-center text-sm text-texto-suave">
                Esta página ainda não tem campos. Escolha um tipo abaixo para começar.
              </p>
            )}
            {pagina.blocos.map((bloco, i) => (
              <ItemBloco
                key={bloco.id}
                bloco={bloco}
                aberto={aberto === bloco.id}
                primeiro={i === 0}
                ultimo={i === pagina.blocos.length - 1}
                chavesOutras={todasAsChaves(def, bloco.id)}
                numericas={chavesNumericas(def, bloco.id)}
                alvos={alvosDeAcao(def).map((b) => ({ chave: b.chave, rotulo: b.rotulo }))}
                alternar={() => setAberto(aberto === bloco.id ? null : bloco.id)}
                mudar={(patch) => mudarBloco(bloco.id, patch)}
                mover={(passo) => moverBloco(bloco.id, passo)}
                duplicar={() => duplicarBloco(bloco)}
                remover={() => removerBloco(bloco.id)}
              />
            ))}
          </div>

          <div className="painel space-y-3">
            <h2 className="rotulo-secao">Adicionar campo</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TIPOS_BLOCO.map((tipo) => {
                const Icone = ICONES[tipo];
                return (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => adicionarBloco(tipo)}
                    className="flex min-h-14 items-start gap-2 rounded-xl border border-borda bg-painel-elevado/60 p-3 text-left transition hover:border-destaque"
                  >
                    <Icone className="mt-0.5 h-4 w-4 shrink-0 text-destaque-forte" aria-hidden />
                    <span>
                      <span className="block text-sm font-semibold">{INFO_TIPOS[tipo].nome}</span>
                      <span className="block text-xs text-texto-apagado">{INFO_TIPOS[tipo].descricao}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-texto-apagado">
              Em breve: grupos de atributos roláveis, listas de habilidades/itens, fórmulas e regras de dado.
            </p>
          </div>
        </section>

        {/* ---------- Prévia ---------- */}
        <section className={`${aba === "editar" ? "hidden xl:block" : ""}`} aria-label="Prévia da ficha">
          <div className={`painel space-y-4 ${modoPrevia === "jogar" ? "xl:sticky xl:top-6" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="rotulo-secao mr-auto">Ficha</h2>
              <Segmentado
                rotulo="Modo da ficha"
                valor={modoPrevia}
                opcoes={[
                  { valor: "jogar", texto: "Jogar", icone: Eye },
                  { valor: "organizar", texto: "Organizar", icone: LayoutGrid },
                ]}
                aoMudar={setModoPrevia}
              />
              <Segmentado
                rotulo="Dispositivo"
                valor={dispositivo}
                opcoes={[
                  { valor: "computador", texto: "PC", icone: Monitor },
                  { valor: "celular", texto: "Celular", icone: Smartphone },
                ]}
                aoMudar={setDispositivo}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-texto-apagado">
              {modoPrevia === "organizar" ? (
                <span>Arraste pela alça ⠿ no canto de cada bloco e puxe as bordas (canto de baixo, lado direito, base) para mudar o tamanho. Toque no bloco para editar o campo.</span>
              ) : (
                <span>Teste a ficha como o jogador verá. Toque num campo para editá-lo.</span>
              )}
              {modoPrevia === "organizar" && (
                <Alternador
                  ativo={pagina.layout?.encaixe !== false}
                  onClick={() =>
                    mudarPagina(pagina.id, (p) => ({ ...p, layout: { ...p.layout, encaixe: p.layout?.encaixe === false } }))
                  }
                >
                  Grade (encaixar blocos)
                </Alternador>
              )}
              <span className="ml-auto inline-flex items-center gap-2">
                {temLayoutPersonalizado(pagina, dispositivo) ? (
                  <>
                    <span className="text-destaque-forte">layout personalizado</span>
                    <button type="button" className="underline hover:text-texto" onClick={restaurarLayout}>
                      <RotateCcw className="mr-1 inline h-3 w-3" aria-hidden />
                      voltar ao automático
                    </button>
                  </>
                ) : (
                  <span>layout automático</span>
                )}
              </span>
            </div>

            <div className={dispositivo === "celular" && modoPrevia === "jogar" ? "mx-auto max-w-[360px]" : ""}>
              <FichaVisual
                definicao={def}
                paginaAtiva={pagina.id}
                aoTrocarPagina={(id) => {
                  setPaginaId(id);
                  setAberto(null);
                }}
                blocoDestacado={aberto}
                aoClicarBloco={(id) => {
                  setAberto(id);
                  setAba("editar");
                }}
                modo={modoPrevia}
                dispositivo={dispositivo}
                aoMudarLayout={mudarLayout}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Segmentado<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; texto: string; icone: LucideIcon }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="inline-flex rounded-full border border-borda bg-fundo/60 p-0.5">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs transition ${
            valor === o.valor ? "bg-destaque text-destaque-texto" : "text-texto-suave hover:text-texto"
          }`}
        >
          <o.icone className="h-3.5 w-3.5" aria-hidden />
          {o.texto}
        </button>
      ))}
    </div>
  );
}


function ItemBloco({
  bloco,
  aberto,
  primeiro,
  ultimo,
  chavesOutras,
  numericas,
  alvos,
  alternar,
  mudar,
  mover,
  duplicar,
  remover,
}: {
  bloco: Bloco;
  aberto: boolean;
  primeiro: boolean;
  ultimo: boolean;
  chavesOutras: string[];
  numericas: string[];
  alvos: { chave: string; rotulo: string }[];
  alternar: () => void;
  mudar: (patch: Partial<Bloco>) => void;
  mover: (passo: -1 | 1) => void;
  duplicar: () => void;
  remover: () => void;
}) {
  const Icone = ICONES[bloco.tipo];
  const chaveRepetida = bloco.tipo !== "titulo" && chavesOutras.includes(bloco.chave);
  const chaveInvalida = !/^[a-z_][a-z0-9_]{0,39}$/.test(bloco.chave);

  return (
    <div className={`rounded-2xl border bg-painel/80 transition ${aberto ? "border-destaque" : "border-borda"}`}>
      <div className="flex items-center gap-2 p-2 pl-3">
        <button type="button" onClick={alternar} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={aberto}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-painel-elevado text-destaque-forte">
            <Icone className="h-4 w-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{bloco.rotulo || "Sem nome"}</span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-texto-apagado">
              {INFO_TIPOS[bloco.tipo].nome}
              {bloco.largura === "metade" && <Etiqueta>meia largura</Etiqueta>}
              {bloco.soMestre && (
                <Etiqueta>
                  <Lock className="h-3 w-3" aria-hidden /> mestre
                </Etiqueta>
              )}
              {bloco.noCard && <Etiqueta>no card</Etiqueta>}
              {(chaveRepetida || chaveInvalida) && <span className="text-perigo">nome de campo inválido</span>}
            </span>
          </span>
          <ChevronDown className={`ml-auto h-4 w-4 shrink-0 text-texto-apagado transition ${aberto ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </div>

      {aberto && (
        <div className="space-y-4 border-t border-borda p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs text-texto-suave">Nome que aparece na ficha</span>
              <input
                className="campo"
                value={bloco.rotulo}
                maxLength={60}
                autoFocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const rotulo = e.target.value;
                  // Enquanto a chave seguir o rótulo, ela acompanha a mudança.
                  const seguia = bloco.chave === chaveUnica(gerarChave(bloco.rotulo), chavesOutras);
                  mudar(seguia ? { rotulo, chave: chaveUnica(gerarChave(rotulo), chavesOutras) } : { rotulo });
                }}
              />
            </label>
            {bloco.tipo !== "titulo" && (
              <label className="block space-y-1.5">
                <span className="text-xs text-texto-suave">Nome nas fórmulas</span>
                <input
                  className={`campo font-mono text-sm ${chaveRepetida || chaveInvalida ? "border-perigo" : ""}`}
                  value={bloco.chave}
                  maxLength={40}
                  onChange={(e) => mudar({ chave: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_") })}
                />
                {chaveRepetida && <span className="text-xs text-perigo">Outro campo já usa esse nome.</span>}
              </label>
            )}
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs text-texto-suave">Texto de ajuda (opcional)</span>
            <input
              className="campo"
              value={bloco.ajuda}
              maxLength={200}
              placeholder="Ex.: nome do primeiro personagem criado na mesa"
              onChange={(e) => mudar({ ajuda: e.target.value })}
            />
          </label>

          <ConfigTipo bloco={bloco} mudar={mudar} chavesOutras={chavesOutras} numericas={numericas} alvos={alvos} />

          <div className="flex flex-wrap gap-2">
            <Alternador
              ativo={bloco.largura === "metade"}
              onClick={() => mudar({ largura: bloco.largura === "metade" ? "inteira" : "metade" })}
            >
              Meia largura (layout automático)
            </Alternador>
            {bloco.tipo !== "titulo" && (
              <>
                <Alternador ativo={bloco.soMestre} onClick={() => mudar({ soMestre: !bloco.soMestre })}>
                  Só o mestre edita
                </Alternador>
                <Alternador ativo={bloco.noCard} onClick={() => mudar({ noCard: !bloco.noCard })}>
                  Aparece no card
                </Alternador>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-borda pt-3">
            <BotaoIcone icone={ArrowUp} rotulo="Mover para cima" onClick={() => mover(-1)} desativado={primeiro} />
            <BotaoIcone icone={ArrowDown} rotulo="Mover para baixo" onClick={() => mover(1)} desativado={ultimo} />
            <BotaoIcone icone={Copy} rotulo="Duplicar campo" onClick={duplicar} />
            <span className="flex-1" />
            <BotaoIcone icone={Trash2} rotulo="Apagar campo" onClick={remover} perigo />
          </div>
        </div>
      )}
    </div>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full border border-borda px-1.5 py-px">{children}</span>;
}


function ConfigTipo({
  bloco,
  mudar,
  chavesOutras,
  numericas,
  alvos,
}: {
  bloco: Bloco;
  mudar: (patch: Partial<Bloco>) => void;
  /** Chaves do sistema fora deste bloco (inclui os atributos deste bloco). */
  chavesOutras: string[];
  /** Campos que um botão de ação pode mudar. */
  alvos: { chave: string; rotulo: string }[];
  /** Campos que viram número nas fórmulas. */
  numericas: string[];
}) {
  const numeroOuNulo = (v: string) => (v.trim() === "" ? null : Number(v));

  switch (bloco.tipo) {
    case "atributos":
    case "pericias":
      return <ConfigAtributos bloco={bloco} mudar={mudar} chavesOutras={chavesOutras} numeroOuNulo={numeroOuNulo} />;
    case "recurso":
      return <ConfigRecurso bloco={bloco} mudar={mudar} />;
    case "inventario":
      return <ConfigInventario bloco={bloco} mudar={mudar} />;
    case "rolagem":
      return <ConfigRolagem bloco={bloco} mudar={mudar} chaves={numericas} />;
    case "acao":
      return <ConfigAcao bloco={bloco} mudar={mudar} alvos={alvos.filter((a) => a.chave !== bloco.chave)} />;
    case "cartoes":
      return <ConfigCartoes bloco={bloco} mudar={mudar} />;
    case "calculado":
      return <ConfigCalculado bloco={bloco} mudar={mudar} chaves={numericas} />;
    case "numero":
      return (
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-xs text-texto-suave">Mínimo</span>
            <input
              type="number"
              className="campo"
              value={bloco.min ?? ""}
              placeholder="sem limite"
              onChange={(e) => mudar({ min: numeroOuNulo(e.target.value) })}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-texto-suave">Máximo</span>
            <input
              type="number"
              className="campo"
              value={bloco.max ?? ""}
              placeholder="sem limite"
              onChange={(e) => mudar({ max: numeroOuNulo(e.target.value) })}
            />
          </label>
        </div>
      );
    case "escolha":
      return (
        <label className="block space-y-1.5">
          <span className="text-xs text-texto-suave">Opções (uma por linha)</span>
          <textarea
            className="campo min-h-28"
            value={bloco.opcoes.join("\n")}
            onChange={(e) => mudar({ opcoes: e.target.value.split("\n").map((o) => o.slice(0, 60)).slice(0, 50) })}
            onBlur={(e) =>
              mudar({ opcoes: [...new Set(e.target.value.split("\n").map((o) => o.trim()).filter(Boolean))] })
            }
          />
        </label>
      );
    case "barra":
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block w-32 space-y-1.5">
              <span className="text-xs text-texto-suave">Máximo inicial</span>
              <input
                type="number"
                className="campo"
                min={1}
                value={bloco.maximo}
                disabled={bloco.porcentagem}
                onChange={(e) => mudar({ maximo: Math.max(1, Number(e.target.value) || 1) })}
              />
            </label>
            <Alternador
              ativo={bloco.porcentagem}
              onClick={() => mudar({ porcentagem: !bloco.porcentagem, maximo: !bloco.porcentagem ? 100 : bloco.maximo })}
            >
              Mostrar em %
            </Alternador>
            <label className="block w-40 space-y-1.5">
              <span className="text-xs text-texto-suave">Avisar o mestre abaixo de (%)</span>
              <input
                type="number"
                className="campo"
                min={0}
                max={100}
                value={bloco.alerta}
                onChange={(e) => mudar({ alerta: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
              />
            </label>
          </div>
          <div>
            <span className="mb-1.5 block text-xs text-texto-suave">Cor</span>
            <div className="flex gap-2">
              {CORES_BARRA.map((cor) => (
                <button
                  key={cor}
                  type="button"
                  onClick={() => mudar({ cor })}
                  aria-label={`Cor ${cor}`}
                  aria-pressed={bloco.cor === cor}
                  className={`h-9 w-9 rounded-full border-2 transition ${bloco.cor === cor ? "scale-110 border-texto" : "border-transparent"}`}
                  style={{ background: COR_BARRA[cor] }}
                />
              ))}
            </div>
          </div>
          <FormulaMaximo bloco={bloco} mudar={mudar} chaves={numericas} />
        </div>
      );
    default:
      return null;
  }
}
