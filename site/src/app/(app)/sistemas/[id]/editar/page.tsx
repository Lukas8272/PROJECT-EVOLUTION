import { notFound, redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { definicaoInicial, esquemaDefinicao } from "@/lib/sistemas/definicao";
import { podeEditarSistema } from "@/lib/sistemas/permissoes";
import { Construtor } from "./Construtor";

export default async function PaginaEditarSistema({ params }: PageProps<"/sistemas/[id]/editar">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const sistema = await banco().buscarSistema(id);
  if (!sistema) notFound();
  if (!podeEditarSistema(usuario, sistema)) redirect(`/sistemas/${id}`);

  // Sistema novo e vazio começa com uma página; definição salva por versões antigas é completada com os padrões atuais.
  const vazio = Object.keys(sistema.definicao).length === 0;
  const lida = esquemaDefinicao.safeParse(vazio ? definicaoInicial() : sistema.definicao);
  if (!lida.success) {
    // Nunca abrir o editor com uma definição substituta: salvar apagaria o sistema real.
    return (
      <section className="painel space-y-2">
        <h1 className="font-titulo text-2xl font-semibold">Não foi possível abrir o construtor</h1>
        <p className="text-texto-suave">A definição salva deste sistema não passou na validação: {lida.error.issues[0]?.message}</p>
      </section>
    );
  }

  return (
    <Construtor
      sistema={{ id: sistema.id, nome: sistema.nome, descricao: sistema.descricao, definicao: lida.data, versao: sistema.versao }}
    />
  );
}
