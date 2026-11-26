import { BookOpen, Dices, Plus } from "lucide-react";
import Link from "next/link";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";

export default async function PaginaJogar() {
  await exigirUsuario();
  const db = banco();
  const [sistemas, usuarios] = await Promise.all([db.listarSistemas(), db.listarUsuarios()]);
  const nomes = new Map(usuarios.map((u) => [u.id, u.nome]));

  return (
    <div className="space-y-6">
      <section className="painel flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-titulo text-3xl font-semibold">Jogar</h1>
          <p className="mt-1 text-texto-suave">Escolha um sistema para ver a ficha, as campanhas e os personagens dele.</p>
        </div>
        <Link href="/sistemas/novo" className="botao">
          <Plus className="h-4 w-4" aria-hidden /> Criar sistema
        </Link>
      </section>

      {sistemas.length === 0 ? (
        <section className="painel flex flex-col items-center gap-3 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-painel-elevado text-destaque-forte">
            <Dices className="h-7 w-7" aria-hidden />
          </span>
          <h2 className="font-titulo text-xl font-semibold">Nenhum sistema ainda</h2>
          <p className="max-w-md text-sm text-texto-suave">
            Monte a ficha do RPG de vocês no construtor: páginas, campos, barras e escolhas. Também dá para importar um
            arquivo exportado.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sistemas.map((s) => {
            const def = esquemaDefinicao.safeParse(s.definicao);
            const paginas = def.success ? def.data.paginas.length : 0;
            const campos = def.success ? def.data.paginas.reduce((n, p) => n + p.blocos.length, 0) : 0;
            return (
              <Link
                key={s.id}
                href={`/sistemas/${s.id}`}
                className="painel group flex flex-col gap-3 transition hover:border-destaque hover:shadow-[0_0_40px_-18px_var(--destaque)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-destaque/15 text-destaque-forte">
                  <BookOpen className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-titulo text-xl font-semibold group-hover:text-destaque-forte">{s.nome}</span>
                  {s.descricao && <span className="mt-1 line-clamp-2 block text-sm text-texto-suave">{s.descricao}</span>}
                </span>
                <span className="mt-auto text-xs text-texto-apagado">
                  {paginas} {paginas === 1 ? "página" : "páginas"} · {campos} campos · por {nomes.get(s.criadoPor) ?? "alguém"}
                </span>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
