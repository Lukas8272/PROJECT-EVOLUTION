import { notFound } from "next/navigation";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { papelNaMesa, podeAbrirFicha } from "@/lib/mesas/permissoes";
import { esquemaAparencia, valoresSeguros } from "@/lib/personagens/validacao";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";
import { lerFichaAoVivo, removerPersonagem, salvarPersonagem } from "../actions";
import { EditorPersonagem } from "./EditorPersonagem";
import { PainelRolagens } from "@/components/mesa/PainelRolagens";
import { APARENCIA_PADRAO } from "@/lib/db/tipos";

export default async function PaginaPersonagem({ params }: PageProps<"/personagens/[id]">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const db = banco();
  const personagem = await db.buscarPersonagem(id);
  if (!personagem) notFound();
  // Fichas são privadas: só o dono e o mestre da mesa do personagem abrem.
  const papel = personagem.campanhaId ? papelNaMesa(await db.listarParticipantes(personagem.campanhaId), usuario.id) : null;
  if (!podeAbrirFicha(personagem, usuario.id, papel)) notFound();
  const ehDono = personagem.donoId === usuario.id;

  const sistema = await db.buscarSistema(personagem.sistemaId);
  if (!sistema) notFound();
  const definicao = esquemaDefinicao.safeParse(sistema.definicao);
  if (!definicao.success) {
    return <p className="painel text-sm text-texto-suave">A ficha deste sistema está com erro. Peça para quem criou abrir o construtor.</p>;
  }
  const aparencia = esquemaAparencia.safeParse(personagem.aparencia);

  return (
    <>
    <EditorPersonagem
      id={personagem.id}
      sistemaId={sistema.id}
      nomeSistema={sistema.nome}
      definicao={definicao.data}
      inicial={{
        nome: personagem.nome,
        retratoUrl: personagem.retratoUrl,
        bannerUrl: personagem.bannerUrl,
        valores: valoresSeguros(personagem.valores),
        aparencia: aparencia.success ? aparencia.data : APARENCIA_PADRAO,
        alteradoEm: personagem.alteradoEm,
      }}
      lerAoVivo={lerFichaAoVivo}
      salvar={salvarPersonagem}
      remover={ehDono ? removerPersonagem.bind(null, personagem.id) : undefined}
      // Mestre da mesa do personagem (mesmo sendo o dono) edita os campos e bônus "só do mestre".
      papel={papel === "mestre" ? "mestre" : "jogador"}
      voltarPara={personagem.campanhaId && !ehDono ? `/mesas/${personagem.campanhaId}` : `/sistemas/${sistema.id}`}
    />
    {/* Dados avulsos e rolagens de todos da mesa (se o personagem estiver em uma). */}
    <PainelRolagens mesaId={personagem.campanhaId} alvo={{ personagemId: personagem.id }} meuId={usuario.id} naFicha />
    </>
  );
}
