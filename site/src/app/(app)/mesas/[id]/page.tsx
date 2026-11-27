import { PainelRolagens } from "@/components/mesa/PainelRolagens";
import { LogOut, Map as IconeMapa, Shield, Trash2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormConfirmar } from "@/components/FormConfirmar";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioAcao } from "@/components/FormularioAcao";
import { CartaoPersonagem } from "@/components/mesa/CartaoPersonagem";
import { ROTULO_PAPEL } from "@/components/mesa/papeis";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco, PAPEIS_MESA } from "@/lib/db";
import { ehMestre, papelNaMesa, podeAbrirFicha, podeVerMesa } from "@/lib/mesas/permissoes";
import { resumirPersonagem } from "@/lib/mesas/resumo";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";
import { atualizarMesa, convidar, levarPersonagem, mudarPapel, removerMesa, tirarDaMesa, tirarPersonagem } from "../actions";

export default async function PaginaMesa({ params }: PageProps<"/mesas/[id]">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const db = banco();
  const mesa = await db.buscarMesa(id);
  if (!mesa) notFound();
  const participantes = await db.listarParticipantes(mesa.id);
  const papel = papelNaMesa(participantes, usuario.id);
  if (!podeVerMesa(papel)) notFound();
  const mestre = ehMestre(papel);

  const [sistema, usuarios, personagens, meus] = await Promise.all([
    db.buscarSistema(mesa.sistemaId),
    db.listarUsuarios(),
    db.listarPersonagensDaMesa(mesa.id),
    db.listarPersonagensDoUsuario(usuario.id),
  ]);
  const lida = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
  const definicao = lida?.success ? lida.data : null;
  const nome = new Map(usuarios.map((u) => [u.id, u.nome]));
  const naMesa = new Set(participantes.map((p) => p.usuarioId));
  const convidaveis = usuarios.filter((u) => !naMesa.has(u.id));
  const levaveis = meus.filter((p) => p.sistemaId === mesa.sistemaId && p.campanhaId !== mesa.id);
  const meuPapel = papel ? ROTULO_PAPEL[papel] : null;
  const ordemPapel = { mestre: 0, jogador: 1, visitante: 2 } as const;

  return (
    <div className="space-y-6">
      <PainelRolagens mesaId={mesa.id} alvo={papel === "mestre" || papel === "jogador" ? { mesaId: mesa.id } : null} meuId={usuario.id} />
      <CabecalhoPagina
        voltar={<Link href="/mesas" className="text-texto-suave hover:text-texto">← Mesas</Link>}
        etiquetas={[
          sistema?.nome ?? "sistema removido",
          meuPapel ? (
            <span className={`inline-flex items-center gap-1 ${meuPapel.cor}`}>
              <meuPapel.icone className="h-3 w-3" aria-hidden /> {meuPapel.texto}
            </span>
          ) : (
            "dono do site"
          ),
          `${participantes.length} na mesa`,
        ]}
        titulo={mesa.nome}
        subtitulo={mesa.descricao || undefined}
        acoes={
          <>
            <Link href={`/mesas/${mesa.id}/mapa`} className="botao">
              <IconeMapa className="h-4 w-4" aria-hidden /> Abrir mapa
            </Link>
            {mestre && (
              <Link href={`/escudo?mesa=${mesa.id}`} className="botao-secundario border-ouro/60 text-ouro">
                <Shield className="h-4 w-4" aria-hidden /> Escudo
              </Link>
            )}
          </>
        }
      />

      {/* ---------- Personagens ---------- */}
      <section className="space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="rotulo-lateral">Personagens</h2>
          <div className="divisor-secao flex-1" />
        </div>
        {personagens.length === 0 ? (
          <p className="painel text-sm text-texto-suave">Ninguém trouxe um personagem ainda.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {personagens.map((p) => {
              const podeAbrir = podeAbrirFicha(p, usuario.id, papel);
              const podeTirar = p.donoId === usuario.id || mestre;
              return (
                <CartaoPersonagem
                  key={p.id}
                  resumo={resumirPersonagem(p, definicao)}
                  nomeDono={nome.get(p.donoId)}
                  href={podeAbrir ? `/personagens/${p.id}` : undefined}
                  rodape={
                    podeTirar ? (
                      <form action={tirarPersonagem.bind(null, p.id)}>
                        <button type="submit" className="inline-flex items-center gap-1 text-xs text-texto-suave hover:text-perigo">
                          <X className="h-3.5 w-3.5" aria-hidden /> Tirar da mesa
                        </button>
                      </form>
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        )}
        {(papel === "jogador" || papel === "mestre") && levaveis.length > 0 && (
          <FormularioAcao acao={levarPersonagem.bind(null, mesa.id)} botao="Levar para a mesa" className="painel flex flex-col gap-2 sm:flex-row sm:items-center" avisoOk="Personagem na mesa.">
            <select name="personagemId" className="campo sm:flex-1" aria-label="Personagem" defaultValue={levaveis[0].id}>
              {levaveis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.campanhaId ? " (sai da outra mesa)" : ""}
                </option>
              ))}
            </select>
          </FormularioAcao>
        )}
        {(papel === "jogador" || papel === "mestre") && levaveis.length === 0 && (
          <p className="text-xs text-texto-apagado">
            Para trazer um personagem, crie um em <Link href="/personagens" className="underline">Fichas</Link> com o sistema {sistema?.nome}.
          </p>
        )}
      </section>

      {/* ---------- Quem está na mesa ---------- */}
      <section className="painel space-y-3">
        <h2 className="rotulo-lateral">Quem está na mesa</h2>
        <ul className="divide-y divide-borda">
          {[...participantes]
            .sort((a, b) => ordemPapel[a.papel] - ordemPapel[b.papel])
            .map((p) => {
              const r = ROTULO_PAPEL[p.papel];
              const souEu = p.usuarioId === usuario.id;
              return (
                <li key={p.usuarioId} className="flex flex-wrap items-center gap-2 py-2">
                  <r.icone className={`h-4 w-4 ${r.cor}`} aria-hidden />
                  <span className="font-medium">{nome.get(p.usuarioId) ?? "alguém"}</span>
                  {souEu && <span className="text-xs text-texto-apagado">(você)</span>}
                  <span className="ml-auto flex items-center gap-2">
                    {mestre ? (
                      <form
                        action={async (fd: FormData) => {
                          "use server";
                          await mudarPapel(mesa.id, p.usuarioId, String(fd.get("papel")));
                        }}
                        className="flex gap-1"
                      >
                        <select name="papel" defaultValue={p.papel} className="campo py-1.5 text-sm" aria-label={`Papel de ${nome.get(p.usuarioId)}`}>
                          {PAPEIS_MESA.map((x) => (
                            <option key={x} value={x}>
                              {ROTULO_PAPEL[x].texto}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="botao-secundario px-2 py-1.5 text-xs">
                          Mudar
                        </button>
                      </form>
                    ) : (
                      <span className={`text-xs ${r.cor}`}>{r.texto}</span>
                    )}
                    {(mestre || souEu) && (
                      <form action={tirarDaMesa.bind(null, mesa.id, p.usuarioId)}>
                        <button
                          type="submit"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-texto-apagado hover:text-perigo"
                          aria-label={souEu ? "Sair da mesa" : `Tirar ${nome.get(p.usuarioId)} da mesa`}
                          title={souEu ? "Sair da mesa" : "Tirar da mesa"}
                        >
                          {souEu ? <LogOut className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
                        </button>
                      </form>
                    )}
                  </span>
                </li>
              );
            })}
        </ul>
        {mestre && convidaveis.length > 0 && (
          <FormularioAcao
            acao={convidar.bind(null, mesa.id)}
            botao={<><UserPlus className="h-4 w-4" aria-hidden /> Convidar</>}
            className="flex flex-col gap-2 border-t border-borda pt-3 sm:flex-row"
            avisoOk="Convidado."
          >
            <select name="usuarioId" className="campo sm:flex-1" aria-label="Quem convidar" defaultValue={convidaveis[0].id}>
              {convidaveis.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
            <select name="papel" className="campo sm:w-40" aria-label="Papel" defaultValue="jogador">
              {PAPEIS_MESA.map((x) => (
                <option key={x} value={x}>
                  {ROTULO_PAPEL[x].texto}
                </option>
              ))}
            </select>
          </FormularioAcao>
        )}
      </section>

      {/* ---------- Configurar (mestre) ---------- */}
      {mestre && (
        <section className="painel space-y-3">
          <h2 className="rotulo-lateral">Configurar mesa</h2>
          <FormularioAcao acao={atualizarMesa.bind(null, mesa.id)} botao="Salvar" className="grid gap-2" avisoOk="Salvo.">
            <input name="nome" className="campo" defaultValue={mesa.nome} maxLength={80} required aria-label="Nome da mesa" />
            <textarea name="descricao" className="campo min-h-20" defaultValue={mesa.descricao} maxLength={500} aria-label="Descrição" />
          </FormularioAcao>
          <div className="border-t border-borda pt-3">
            <FormConfirmar
              acao={removerMesa.bind(null, mesa.id)}
              mensagem={`Apagar a mesa "${mesa.nome}"? Os personagens continuam existindo, só saem da mesa.`}
              className="botao-secundario text-perigo"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Apagar mesa
            </FormConfirmar>
          </div>
        </section>
      )}
    </div>
  );
}
