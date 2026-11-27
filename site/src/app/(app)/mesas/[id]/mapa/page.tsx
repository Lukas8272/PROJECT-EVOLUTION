import { PainelRolagens } from "@/components/mesa/PainelRolagens";
import { notFound } from "next/navigation";
import { MapaMesa } from "@/components/mesa/MapaMesa";
import { exigirUsuario } from "@/lib/auth/dal";
import { banco } from "@/lib/db";
import { ehMestre, papelNaMesa, podeDesenhar, podeVerMesa } from "@/lib/mesas/permissoes";
import { esquemaDefinicao } from "@/lib/sistemas/definicao";
import { agirNoCombate, lerEstadoMapa, operarMapa } from "./actions";

export default async function PaginaMapa({ params }: PageProps<"/mesas/[id]/mapa">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const db = banco();
  const mesa = await db.buscarMesa(id);
  if (!mesa) notFound();
  const participantes = await db.listarParticipantes(mesa.id);
  const papel = papelNaMesa(participantes, usuario.id);
  if (!podeVerMesa(papel)) notFound();
  const mestre = ehMestre(papel);

  const [estado, personagens, sistema] = await Promise.all([
    lerEstadoMapa(mesa.id, -1),
    db.listarPersonagensDaMesa(mesa.id),
    db.buscarSistema(mesa.sistemaId),
  ]);
  const lida = sistema ? esquemaDefinicao.safeParse(sistema.definicao) : null;
  const def = lida?.success ? lida.data : null;
  const rolagens = (def?.paginas ?? []).flatMap((p) =>
    p.blocos.flatMap((b) => (b.tipo === "rolagem" ? [{ id: b.id, rotulo: b.rotulo, formula: b.formula }] : [])),
  );
  if (!estado.mapa) notFound();

  return (
    <>
    <MapaMesa
      mesaId={mesa.id}
      nomeMesa={mesa.nome}
      inicial={{ ...estado, mapa: estado.mapa }}
      usuarioId={usuario.id}
      mestre={mestre}
      podeDesenhar={podeDesenhar(papel, mestre)}
      personagens={personagens.map((p) => ({ id: p.id, nome: p.nome, donoId: p.donoId }))}
      ler={lerEstadoMapa}
      operar={operarMapa}
      agirNoCombate={agirNoCombate}
      rolagens={rolagens}
      temIniciativa={Boolean(def?.regras.iniciativa)}
    />
    <PainelRolagens mesaId={mesa.id} alvo={papel === "mestre" || papel === "jogador" ? { mesaId: mesa.id } : null} meuId={usuario.id} />
    </>
  );
}
