import { Pencil, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FichaVisual } from "@/components/ficha/FichaVisual";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";
import { podeEditarSistema } from "@/lib/sistemas/permissoes";
import { criarPersonagem } from "../../personagens/actions";
import { registrarRolagem } from "../../rolagens/actions";

export default async function PaginaSistema({ params }: PageProps<"/sistemas/[id]">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const db = banco();
  const sistema = await db.buscarSistema(id);
  if (!sistema) notFound();

  const criador = await db.buscarUsuarioPorId(sistema.criadoPor);
  const lida = esquemaDefinicao.safeParse(sistema.definicao);
  const podeEditar = podeEditarSistema(usuario, sistema);
  const meus = (await db.listarPersonagensDoUsuario(usuario.id)).filter((p) => p.sistemaId === sistema.id);

  return (
    <div className="space-y-4">
      <section className="painel flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 sm:flex-1">
          <Link href="/" className="text-sm text-texto-suave hover:text-texto">
            ← Jogar
          </Link>
          <h1 className="mt-1 font-titulo text-3xl font-semibold">{sistema.nome}</h1>
          {sistema.descricao && <p className="mt-1 text-texto-suave">{sistema.descricao}</p>}
          <p className="mt-2 text-xs text-texto-apagado">
            Criado por {criador?.nome ?? "alguém"} · versão {sistema.versao}
          </p>
        </div>
        {podeEditar && (
          <Link href={`/sistemas/${sistema.id}/editar`} className="botao">
            <Pencil className="h-4 w-4" aria-hidden /> Abrir construtor
          </Link>
        )}
      </section>

      <section className="painel space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="rotulo-secao">Meus personagens</h2>
          {lida.success && (
            <form action={criarPersonagem.bind(null, sistema.id)} className="ml-auto flex gap-2">
              <input name="nome" className="campo w-44 py-2 text-sm" placeholder="Nome" maxLength={80} aria-label="Nome do personagem" />
              <button type="submit" className="botao min-h-10 px-3 py-1.5 text-sm">
                <Plus className="h-4 w-4" aria-hidden /> Criar
              </button>
            </form>
          )}
        </div>
        {meus.length === 0 ? (
          <p className="text-sm text-texto-suave">Nenhum personagem neste sistema ainda.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {meus.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/personagens/${p.id}`}
                  className="cartao-rpg flex items-center gap-3 p-3 transition hover:border-destaque"
                >
                  <span className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-borda bg-fundo/70">
                    {p.retratoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- retrato pequeno guardado no personagem
                      <img src={p.retratoUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <UserRound className="h-6 w-6 text-texto-apagado" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-titulo text-lg font-semibold">{p.nome}</span>
                    <span className="block text-xs text-texto-apagado">
                      Alterado em {new Date(p.alteradoEm).toLocaleDateString("pt-BR")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="painel space-y-3">
        <div>
          <h2 className="rotulo-secao">Ficha em branco</h2>
          <p className="mt-1 text-sm text-texto-suave">
            É assim que a ficha aparece para os jogadores. Dá para testar à vontade: nada aqui é salvo.
          </p>
        </div>
        {lida.success ? (
          <FichaVisual
            definicao={lida.data}
            papel={podeEditar ? "mestre" : "jogador"}
            registrarRolagem={registrarRolagem.bind(null, sistema.id)}
            chavePreferencias={sistema.id}
          />
        ) : (
          <p className="text-sm text-texto-suave">Este sistema ainda não tem ficha montada.</p>
        )}
      </section>

      <section className="painel text-sm text-texto-suave">Campanhas deste sistema chegam na próxima etapa.</section>
    </div>
  );
}
