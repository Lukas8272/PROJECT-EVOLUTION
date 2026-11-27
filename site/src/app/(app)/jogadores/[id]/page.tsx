import { ArrowLeft, Crown, Dices, Flame, Skull, Sparkles, Swords, Trophy } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { exigirUsuario } from "@/lib/auth/dal";
import { BANNER_PERFIL, COR_PERFIL } from "@/lib/conta/aparencia";
import { calcularEstatisticas } from "@/lib/conta/estatisticas";
import { banco } from "@/lib/db";

const ROTULO_PAPEL = { mestre: "Mestre", jogador: "Jogador", visitante: "Visitante" } as const;

/**
 * Perfil de outra pessoa do grupo. Mostra só o que é público: foto, descrição, cores,
 * estatísticas de dados (sem rolagens secretas do mestre) e as mesas que vocês dividem.
 * Fichas continuam privadas e não aparecem aqui.
 */
export default async function PaginaJogador({ params }: PageProps<"/jogadores/[id]">) {
  const { id } = await params;
  const eu = await exigirUsuario();
  if (id === eu.id) redirect("/conta");
  const db = banco();
  const pessoa = await db.buscarUsuarioPorId(id);
  if (!pessoa) notFound();

  const [rolagens, mesasDela, minhasMesas] = await Promise.all([
    db.listarRolagensDoUsuario(pessoa.id),
    db.listarMesasDoUsuario(pessoa.id),
    db.listarMesasDoUsuario(eu.id),
  ]);
  const est = calcularEstatisticas(rolagens.filter((r) => !r.secreta));
  const minhas = new Set(minhasMesas.map((m) => m.mesa.id));
  const emComum = mesasDela.filter((m) => minhas.has(m.mesa.id));
  const cor = COR_PERFIL[pessoa.perfil.cor];

  return (
    <div className="space-y-4" style={{ ["--cor-perfil" as string]: cor }}>
      <Link href="/jogadores" className="inline-flex items-center gap-1 text-sm text-texto-suave hover:text-texto">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Jogadores
      </Link>

      <section className="relative overflow-hidden rounded-3xl border border-borda-forte" style={{ background: BANNER_PERFIL[pessoa.perfil.banner].css }}>
        <div className="absolute inset-0 bg-gradient-to-t from-fundo/80 via-fundo/10 to-transparent" aria-hidden />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          <Avatar nome={pessoa.nome} perfil={pessoa.perfil} tamanho={104} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-titulo text-3xl font-semibold sm:text-4xl">{pessoa.nome}</h1>
              {pessoa.papel === "dono" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-aviso/50 bg-fundo/50 px-2.5 py-0.5 text-xs text-aviso">
                  <Crown className="h-3 w-3" aria-hidden /> dono
                </span>
              )}
            </div>
            <p className="mt-2 max-w-2xl rounded-xl bg-fundo/40 px-3 py-2 text-sm text-texto backdrop-blur-sm">
              {pessoa.perfil.descricao || "Sem descrição ainda."}
            </p>
            <p className="mt-2 text-xs text-texto-suave">
              Na mesa desde {new Date(pessoa.criadoEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Cartao icone={Dices} rotulo="Rolagens" valor={est.total} />
        <Cartao icone={Flame} rotulo="Críticos" valor={est.criticos} detalhe="dado no valor máximo" cor="var(--aviso)" />
        <Cartao icone={Skull} rotulo="Desastres" valor={est.desastres} detalhe="dado saiu 1" cor="var(--perigo)" />
        <Cartao icone={Sparkles} rotulo="Sorte" valor={est.indiceSorte ?? "—"} detalhe={est.rotuloSorte} />
        <Cartao icone={Trophy} rotulo="Maior total" valor={est.maiorTotal?.total ?? "—"} detalhe={est.maiorTotal?.rotulo} />
        <Cartao icone={Swords} rotulo="Atributo favorito" valor={est.favorito?.rotulo ?? "—"} detalhe={est.favorito ? `${est.favorito.vezes} rolagens` : undefined} />
      </section>

      <section className="painel space-y-3">
        <h2 className="rotulo-secao">Mesas em comum</h2>
        {emComum.length === 0 ? (
          <p className="text-sm text-texto-suave">Vocês ainda não jogam juntos em nenhuma mesa.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {emComum.map(({ mesa, papel }) => (
              <li key={mesa.id}>
                <Link href={`/mesas/${mesa.id}`} className="etiqueta hover:border-destaque">
                  {mesa.nome} · {ROTULO_PAPEL[papel]}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Cartao({
  icone: Icone,
  rotulo,
  valor,
  detalhe,
  cor = "var(--cor-perfil)",
}: {
  icone: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  cor?: string;
}) {
  return (
    <div className="painel flex flex-col gap-1 p-4">
      <span className="flex items-center gap-2 text-xs text-texto-suave">
        <span style={{ color: cor }}>
          <Icone className="h-4 w-4" aria-hidden />
        </span>
        {rotulo}
      </span>
      <span className="truncate font-titulo text-2xl font-semibold tabular-nums">{valor}</span>
      {detalhe && <span className="truncate text-xs text-texto-apagado">{detalhe}</span>}
    </div>
  );
}
