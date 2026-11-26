import { Plus, Swords } from "lucide-react";
import Link from "next/link";
import { CabecalhoPagina } from "@/components/CabecalhoPagina";
import { FormularioAcao } from "@/components/FormularioAcao";
import { exigirUsuario } from "@/lib/auth/dal";
import { ROTULO_PAPEL } from "@/components/mesa/papeis";
import { banco } from "@/lib/db";
import { criarMesa } from "./actions";


export default async function PaginaMesas() {
  const usuario = await exigirUsuario();
  const db = banco();
  const [mesas, sistemas] = await Promise.all([db.listarMesasDoUsuario(usuario.id), db.listarSistemas()]);
  const nomeSistema = new Map(sistemas.map((s) => [s.id, s.nome]));

  return (
    <div className="space-y-6">
      <CabecalhoPagina
        etiquetas={[`${mesas.length} ${mesas.length === 1 ? "mesa" : "mesas"}`]}
        titulo="Mesas"
        subtitulo="Cada mesa é uma campanha: um sistema, um mestre, os jogadores e seus personagens, e o mapa."
      />

      {mesas.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mesas.map(({ mesa, papel }) => {
            const p = ROTULO_PAPEL[papel];
            return (
              <Link
                key={mesa.id}
                href={`/mesas/${mesa.id}`}
                className="cartao-rpg cartao-moldura group flex flex-col gap-3 p-4 transition hover:border-destaque"
              >
                <span className="flex items-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-destaque/15 text-destaque-forte">
                    <Swords className="h-5 w-5" aria-hidden />
                  </span>
                  <span className={`etiqueta ml-auto ${p.cor}`}>
                    <p.icone className="h-3 w-3" aria-hidden /> {p.texto}
                  </span>
                </span>
                <span>
                  <span className="block font-titulo text-xl font-semibold group-hover:text-destaque-forte">{mesa.nome}</span>
                  {mesa.descricao && <span className="mt-1 line-clamp-2 block text-sm text-texto-suave">{mesa.descricao}</span>}
                </span>
                <span className="mt-auto text-xs text-texto-apagado">{nomeSistema.get(mesa.sistemaId) ?? "sistema removido"}</span>
              </Link>
            );
          })}
        </section>
      )}

      <section className="painel space-y-3">
        <h2 className="rotulo-lateral">Abrir uma mesa nova</h2>
        <p className="text-sm text-texto-suave">Você vira o mestre e depois convida os amigos cadastrados.</p>
        {sistemas.length === 0 ? (
          <p className="text-sm text-texto-suave">Crie um sistema primeiro.</p>
        ) : (
          <FormularioAcao acao={criarMesa} botao={<><Plus className="h-4 w-4" aria-hidden /> Criar mesa</>} className="grid gap-2 sm:grid-cols-2">
            <input name="nome" className="campo" placeholder="Nome da mesa" maxLength={80} required aria-label="Nome da mesa" />
            <select name="sistemaId" className="campo" required defaultValue="" aria-label="Sistema">
              <option value="" disabled>
                Sistema…
              </option>
              {sistemas.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
            <textarea name="descricao" className="campo min-h-20 sm:col-span-2" placeholder="Sobre a mesa (opcional)" maxLength={500} aria-label="Descrição" />
          </FormularioAcao>
        )}
      </section>
    </div>
  );
}
