import { Archive, ArchiveRestore, BookOpen, Plus, Swords, Tag } from "lucide-react";
import Link from "next/link";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { CartaoPersonagem } from "@/components/mesa/CartaoPersonagem";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco, type Personagem } from "@/lib/db";
import { resumirPersonagem } from "@/lib/mesas/resumo";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";
import { arquivarPersonagem, criarPersonagemEscolhendo, definirCategoria } from "./actions";

const SEM_CATEGORIA = "Sem categoria";

export default async function PaginaFichas({ searchParams }: PageProps<"/personagens">) {
  const usuario = await exigirUsuario();
  const verArquivadas = (await searchParams).ver === "arquivadas";
  const db = banco();
  const [todos, sistemas, mesas] = await Promise.all([
    db.listarPersonagensDoUsuario(usuario.id),
    db.listarSistemas(),
    db.listarMesasDoUsuario(usuario.id),
  ]);
  const definicoes = new Map(
    sistemas.map((s) => {
      const lida = esquemaDefinicao.safeParse(s.definicao);
      return [s.id, lida.success ? lida.data : null];
    }),
  );
  const nomeSistema = new Map(sistemas.map((s) => [s.id, s.nome]));
  const nomeMesa = new Map(mesas.map((m) => [m.mesa.id, m.mesa.nome]));
  const ativas = todos.filter((p) => !p.arquivado);
  const arquivadas = todos.filter((p) => p.arquivado);
  const lista = verArquivadas ? arquivadas : ativas;
  const categorias = [...new Set(todos.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

  // Agrupa por categoria; "Sem categoria" fica por último.
  const grupos = new Map<string, Personagem[]>();
  for (const p of lista) {
    const chave = p.categoria || SEM_CATEGORIA;
    grupos.set(chave, [...(grupos.get(chave) ?? []), p]);
  }
  const ordem = [...grupos.keys()].sort((a, b) => (a === SEM_CATEGORIA ? 1 : b === SEM_CATEGORIA ? -1 : a.localeCompare(b, "pt-BR")));

  const aba = (ativa: boolean) =>
    `shrink-0 border-b-2 px-3 py-2 text-sm transition ${ativa ? "border-destaque text-texto" : "border-transparent text-texto-suave hover:text-texto"}`;

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        etiquetas={[`${ativas.length} ativas`, `${arquivadas.length} arquivadas`]}
        titulo="Fichas"
        subtitulo="Seus personagens de todos os sistemas. Cada ficha é privada: só você e o mestre da mesa em que ela estiver podem abrir."
      />

      {!verArquivadas && (
        <section className="painel space-y-3">
          <h2 className="rotulo-lateral">Novo personagem</h2>
          {sistemas.length === 0 ? (
            <p className="text-sm text-texto-suave">
              Ainda não há sistemas. <Link href="/sistemas/novo" className="text-destaque-forte underline">Crie um no construtor</Link>.
            </p>
          ) : (
            <form action={criarPersonagemEscolhendo} className="flex flex-col gap-2 sm:flex-row">
              <select name="sistemaId" className="campo sm:w-64" aria-label="Sistema" required defaultValue="">
                <option value="" disabled>
                  Escolha o sistema…
                </option>
                {sistemas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
              <input name="nome" className="campo sm:flex-1" placeholder="Nome do personagem" maxLength={80} aria-label="Nome do personagem" />
              <button type="submit" className="botao">
                <Plus className="h-4 w-4" aria-hidden /> Criar
              </button>
            </form>
          )}
        </section>
      )}

      <nav aria-label="Filtro das fichas" className="flex gap-1 border-b border-borda">
        <Link href="/personagens" aria-current={!verArquivadas ? "page" : undefined} className={aba(!verArquivadas)}>
          Ativas ({ativas.length})
        </Link>
        <Link href="/personagens?ver=arquivadas" aria-current={verArquivadas ? "page" : undefined} className={aba(verArquivadas)}>
          <Archive className="mr-1 inline h-4 w-4 align-[-3px]" aria-hidden /> Arquivadas ({arquivadas.length})
        </Link>
      </nav>

      {/* Sugestões de categoria (as que você já usa). */}
      <datalist id="categorias-fichas">
        {categorias.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {lista.length === 0 ? (
        <section className="painel flex flex-col items-center gap-3 py-12 text-center">
          <BookOpen className="h-10 w-10 text-destaque-forte" aria-hidden />
          <p className="text-texto-suave">{verArquivadas ? "Nenhuma ficha arquivada." : "Nenhum personagem ainda. Escolha um sistema acima e crie o primeiro."}</p>
        </section>
      ) : (
        ordem.map((categoria) => (
          <section key={categoria} className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="rotulo-lateral">
                <Tag className="h-3.5 w-3.5" aria-hidden /> {categoria}
              </h2>
              <span className="text-xs text-texto-apagado">{grupos.get(categoria)!.length}</span>
              <div className="divisor-secao flex-1" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {grupos.get(categoria)!.map((p) => (
                <CartaoPersonagem
                  key={p.id}
                  resumo={resumirPersonagem(p, definicoes.get(p.sistemaId) ?? null)}
                  href={`/personagens/${p.id}`}
                  rodape={
                    <div className="w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="etiqueta">{nomeSistema.get(p.sistemaId) ?? "sistema removido"}</span>
                        {p.campanhaId && nomeMesa.has(p.campanhaId) ? (
                          <Link href={`/mesas/${p.campanhaId}`} className="etiqueta hover:text-texto">
                            <Swords className="h-3 w-3" aria-hidden /> {nomeMesa.get(p.campanhaId)}
                          </Link>
                        ) : (
                          <span className="etiqueta">Sem mesa</span>
                        )}
                        <form action={arquivarPersonagem.bind(null, p.id, !p.arquivado)} className="ml-auto">
                          <button type="submit" className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-texto">
                            {p.arquivado ? (
                              <>
                                <ArchiveRestore className="h-3.5 w-3.5" aria-hidden /> Desarquivar
                              </>
                            ) : (
                              <>
                                <Archive className="h-3.5 w-3.5" aria-hidden /> Arquivar
                              </>
                            )}
                          </button>
                        </form>
                      </div>
                      <details className="group">
                        <summary className="cursor-pointer list-none text-xs text-texto-suave hover:text-texto">
                          <Tag className="mr-1 inline h-3.5 w-3.5 align-[-3px]" aria-hidden />
                          {p.categoria ? `Categoria: ${p.categoria}` : "Pôr numa categoria"}
                        </summary>
                        <form action={definirCategoria.bind(null, p.id)} className="mt-2 flex gap-1.5">
                          <input
                            name="categoria"
                            list="categorias-fichas"
                            defaultValue={p.categoria}
                            maxLength={40}
                            placeholder="Ex.: Campanha de terror"
                            className="campo py-1.5 text-sm"
                            aria-label={`Categoria de ${p.nome}`}
                          />
                          <button type="submit" className="botao-secundario shrink-0 px-3 py-1.5 text-xs">
                            Salvar
                          </button>
                        </form>
                      </details>
                    </div>
                  }
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
