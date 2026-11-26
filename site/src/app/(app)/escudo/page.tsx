import { AlertTriangle, Map as IconeMapa, Shield, Swords } from "lucide-react";
import Link from "next/link";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { Atualizador } from "@/components/mesa/Atualizador";
import { CartaoPersonagem } from "@/components/mesa/CartaoPersonagem";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { resumirPersonagem } from "@/lib/mesas/resumo";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";

/** Escudo do Mestre: todas as fichas das mesas em que você é mestre, com alerta de vida baixa. */
export default async function PaginaEscudo({ searchParams }: PageProps<"/escudo">) {
  const usuario = await exigirUsuario();
  const db = banco();
  const minhas = (await db.listarMesasDoUsuario(usuario.id)).filter((m) => m.papel === "mestre").map((m) => m.mesa);
  const pedida = (await searchParams).mesa;
  const mesa = minhas.find((m) => m.id === pedida) ?? minhas[0];

  if (!mesa) {
    return (
      <div className="space-y-6">
        <CabecalhoPagina acento="var(--ouro)" titulo="Escudo do Mestre" subtitulo="Aqui ficam as fichas das mesas que você mestra." />
        <section className="painel flex flex-col items-center gap-3 py-12 text-center">
          <Shield className="h-10 w-10 text-ouro" aria-hidden />
          <p className="text-texto-suave">Você ainda não é mestre de nenhuma mesa.</p>
          <Link href="/mesas" className="botao">
            <Swords className="h-4 w-4" aria-hidden /> Abrir uma mesa
          </Link>
        </section>
      </div>
    );
  }

  const [sistema, personagens, usuarios] = await Promise.all([
    db.buscarSistema(mesa.sistemaId),
    db.listarPersonagensDaMesa(mesa.id),
    db.listarUsuarios(),
  ]);
  const lida = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
  const definicao = lida?.success ? lida.data : null;
  const nome = new Map(usuarios.map((u) => [u.id, u.nome]));
  const resumos = personagens.map((p) => resumirPersonagem(p, definicao));
  const emAlerta = resumos.filter((r) => r.barras.some((b) => b.emAlerta));
  // Quem está em perigo aparece primeiro.
  const ordenados = [...resumos].sort((a, b) => Number(b.barras.some((x) => x.emAlerta)) - Number(a.barras.some((x) => x.emAlerta)));

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        acento="var(--ouro)"
        etiquetas={[sistema?.nome ?? "sistema removido", `${personagens.length} personagens`]}
        titulo="Escudo do Mestre"
        subtitulo={<>Mesa <strong className="text-texto">{mesa.nome}</strong>. Toque num personagem para abrir e editar a ficha completa.</>}
        acoes={
          <Link href={`/mesas/${mesa.id}/mapa`} className="botao-secundario">
            <IconeMapa className="h-4 w-4" aria-hidden /> Mapa
          </Link>
        }
      />

      {minhas.length > 1 && (
        <nav aria-label="Mesas que você mestra" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {minhas.map((m) => (
            <Link
              key={m.id}
              href={`/escudo?mesa=${m.id}`}
              aria-current={m.id === mesa.id ? "page" : undefined}
              className={`shrink-0 border-b-2 px-3 py-2 text-sm transition ${
                m.id === mesa.id ? "border-ouro text-ouro" : "border-transparent text-texto-suave hover:text-texto"
              }`}
            >
              {m.nome}
            </Link>
          ))}
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {emAlerta.length > 0 ? (
          <p role="alert" className="inline-flex items-center gap-2 rounded-lg border border-perigo/60 bg-perigo/10 px-3 py-2 text-sm text-perigo">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            {emAlerta.length === 1 ? `${emAlerta[0].nome} está com vida baixa.` : `${emAlerta.length} personagens com vida baixa: ${emAlerta.map((r) => r.nome).join(", ")}.`}
          </p>
        ) : (
          <p className="text-sm text-texto-suave">Ninguém em perigo agora.</p>
        )}
        <span className="ml-auto">
          <Atualizador />
        </span>
      </div>

      {ordenados.length === 0 ? (
        <p className="painel text-sm text-texto-suave">
          Nenhum personagem nesta mesa. Os jogadores levam os personagens pela <Link href={`/mesas/${mesa.id}`} className="underline">página da mesa</Link>.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ordenados.map((r) => (
            <CartaoPersonagem key={r.id} resumo={r} nomeDono={nome.get(r.donoId)} href={`/personagens/${r.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}
