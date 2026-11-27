import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { ListaJogadores } from "./ListaJogadores";

/** Aba "Jogadores": todo mundo do grupo, com busca por nome, para abrir o perfil de cada um. */
export default async function PaginaJogadores() {
  const usuario = await exigirUsuario();
  const usuarios = await banco().listarUsuarios();
  // Só o que já é público no perfil: nada de e-mail, senha ou segurança.
  const jogadores = usuarios
    .map((u) => ({ id: u.id, nome: u.nome, dono: u.papel === "dono", perfil: u.perfil, eu: u.id === usuario.id }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        titulo="Jogadores"
        subtitulo="Procure alguém do grupo pelo nome e veja o perfil: foto, descrição, estatísticas de dados e mesas em comum."
        etiquetas={[`${jogadores.length} no grupo`]}
      />
      <ListaJogadores jogadores={jogadores} />
    </div>
  );
}
