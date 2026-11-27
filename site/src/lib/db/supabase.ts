import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  APARENCIA_PADRAO,
  normalizarNome,
  PERFIL_PADRAO,
  type BannerPerfil,
  type Banco,
  type ChaveAcesso,
  type CorPerfil,
  type AparenciaFicha,
  type PapelGlobal,
  type Mesa,
  type PapelMesa,
  type Personagem,
  type Rolagem,
  type SegurancaUsuario,
  type Sistema,
  type Usuario,
} from "./tipos";

/**
 * Banco de produção (Supabase / Postgres).
 * Só o servidor acessa, com a chave secreta. As tabelas têm RLS ligado e nenhuma
 * política pública: quem tiver só a chave pública não lê nada. As permissões do
 * site ficam na camada de acesso (src/lib/auth/dal.ts).
 */
function cliente() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("SUPABASE_URL e SUPABASE_SECRET_KEY precisam estar configuradas.");
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

// ---------- usuários ----------

const COLUNAS_USUARIO = "id, nome, papel, criado_em, descricao, avatar_url, cor, banner";

interface LinhaUsuario {
  id: string;
  nome: string;
  papel: PapelGlobal;
  criado_em: string;
  descricao: string | null;
  avatar_url: string | null;
  cor: CorPerfil | null;
  banner: BannerPerfil | null;
}

const paraUsuario = (l: LinhaUsuario): Usuario => ({
  id: l.id,
  nome: l.nome,
  papel: l.papel,
  criadoEm: l.criado_em,
  perfil: {
    descricao: l.descricao ?? PERFIL_PADRAO.descricao,
    avatarUrl: l.avatar_url ?? PERFIL_PADRAO.avatarUrl,
    cor: l.cor ?? PERFIL_PADRAO.cor,
    banner: l.banner ?? PERFIL_PADRAO.banner,
  },
});

// ---------- chaves de acesso ----------

interface LinhaChave {
  id: string;
  usuario_id: string;
  chave_publica: string;
  contador: number;
  transportes: string[];
  nome: string;
  criada_em: string;
  usada_em: string | null;
}

const paraChave = (l: LinhaChave): ChaveAcesso => ({
  id: l.id,
  chavePublica: l.chave_publica,
  contador: l.contador,
  transportes: l.transportes ?? [],
  nome: l.nome,
  criadaEm: l.criada_em,
  usadaEm: l.usada_em,
});

const deChave = (usuarioId: string, c: ChaveAcesso): LinhaChave => ({
  id: c.id,
  usuario_id: usuarioId,
  chave_publica: c.chavePublica,
  contador: c.contador,
  transportes: c.transportes,
  nome: c.nome,
  criada_em: c.criadaEm,
  usada_em: c.usadaEm,
});

// ---------- rolagens ----------

interface LinhaRolagem {
  id: string;
  usuario_id: string;
  sistema_id: string | null;
  campanha_id: string | null;
  personagem_id: string | null;
  descricao: string;
  total: number;
  expressao: string;
  detalhes: Pick<Rolagem, "regra" | "lados" | "dados" | "escolhido" | "faixa" | "especiais" | "sucesso"> &
    Partial<Pick<Rolagem, "detalhe" | "secreta" | "fisico">>;
  criado_em: string;
}

const paraRolagem = (l: LinhaRolagem): Rolagem => ({
  id: l.id,
  usuarioId: l.usuario_id,
  sistemaId: l.sistema_id,
  campanhaId: l.campanha_id,
  personagemId: l.personagem_id,
  rotulo: l.descricao,
  total: Number(l.total),
  ...l.detalhes,
  expressao: l.expressao,
  detalhe: l.detalhes.detalhe ?? "",
  secreta: l.detalhes.secreta ?? false,
  fisico: l.detalhes.fisico ?? false,
  criadoEm: l.criado_em,
});

// ---------- sistemas ----------

interface LinhaSistema {
  id: string;
  nome: string;
  descricao: string;
  definicao: Record<string, unknown>;
  versao: number;
  criado_por: string;
  criado_em: string;
  alterado_em: string;
}

const COLUNAS_SISTEMA = "id, nome, descricao, definicao, versao, criado_por, criado_em, alterado_em";

const paraSistema = (l: LinhaSistema): Sistema => ({
  id: l.id,
  nome: l.nome,
  descricao: l.descricao,
  definicao: l.definicao,
  versao: l.versao,
  criadoPor: l.criado_por,
  criadoEm: l.criado_em,
  alteradoEm: l.alterado_em,
});

// ---------- personagens ----------

interface LinhaPersonagem {
  id: string;
  dono_id: string;
  sistema_id: string;
  versao_sistema: number;
  campanha_id: string | null;
  nome: string;
  retrato_url: string | null;
  banner_url: string | null;
  valores: Record<string, unknown> | null;
  aparencia: Partial<AparenciaFicha> | null;
  arquivado: boolean | null;
  categoria: string | null;
  criado_em: string;
  alterado_em: string;
}

const COLUNAS_PERSONAGEM =
  "id, dono_id, sistema_id, versao_sistema, campanha_id, nome, retrato_url, banner_url, valores, aparencia, arquivado, categoria, criado_em, alterado_em";

const paraPersonagem = (l: LinhaPersonagem): Personagem => ({
  id: l.id,
  donoId: l.dono_id,
  sistemaId: l.sistema_id,
  versaoSistema: l.versao_sistema,
  campanhaId: l.campanha_id,
  nome: l.nome,
  retratoUrl: l.retrato_url ?? "",
  bannerUrl: l.banner_url ?? "",
  valores: l.valores ?? {},
  aparencia: { ...APARENCIA_PADRAO, ...l.aparencia },
  arquivado: l.arquivado ?? false,
  categoria: l.categoria ?? "",
  criadoEm: l.criado_em,
  alteradoEm: l.alterado_em,
});

// ---------- mesas (tabela "campanhas") ----------

interface LinhaMesa {
  id: string;
  nome: string;
  descricao: string;
  sistema_id: string;
  criado_por: string;
  criado_em: string;
}

const COLUNAS_MESA = "id, nome, descricao, sistema_id, criado_por, criado_em";

const paraMesa = (l: LinhaMesa): Mesa => ({
  id: l.id,
  nome: l.nome,
  descricao: l.descricao,
  sistemaId: l.sistema_id,
  criadoPor: l.criado_por,
  criadoEm: l.criado_em,
});

export const bancoSupabase: Banco = {
  async buscarUsuarioPorNome(nome) {
    const { data, error } = await cliente()
      .from("usuarios")
      .select(COLUNAS_USUARIO)
      .eq("nome_normalizado", normalizarNome(nome))
      .maybeSingle<LinhaUsuario>();
    if (error) throw error;
    return data ? paraUsuario(data) : null;
  },
  async buscarUsuarioPorId(id) {
    const { data, error } = await cliente().from("usuarios").select(COLUNAS_USUARIO).eq("id", id).maybeSingle<LinhaUsuario>();
    if (error) throw error;
    return data ? paraUsuario(data) : null;
  },
  async listarUsuarios() {
    const { data, error } = await cliente().from("usuarios").select(COLUNAS_USUARIO).order("nome").returns<LinhaUsuario[]>();
    if (error) throw error;
    return data.map(paraUsuario);
  },
  async criarUsuario(nome, papel) {
    const limpo = nome.trim().replace(/\s+/g, " ");
    const { data, error } = await cliente()
      .from("usuarios")
      .insert({ nome: limpo, nome_normalizado: normalizarNome(limpo), papel })
      .select(COLUNAS_USUARIO)
      .single<LinhaUsuario>();
    if (error) {
      if (error.code === "23505") throw new Error("NOME_EM_USO");
      throw error;
    }
    return paraUsuario(data);
  },
  async removerUsuario(id) {
    const { error } = await cliente().from("usuarios").delete().eq("id", id);
    if (error) throw error;
  },
  async atualizarPerfil(id, perfil) {
    const { error } = await cliente()
      .from("usuarios")
      .update({ descricao: perfil.descricao, avatar_url: perfil.avatarUrl, cor: perfil.cor, banner: perfil.banner })
      .eq("id", id);
    if (error) throw error;
  },

  async buscarSeguranca(id) {
    const db = cliente();
    const [u, c] = await Promise.all([
      db.from("usuarios").select("email, senha_hash, totp_segredo").eq("id", id).maybeSingle<{
        email: string | null;
        senha_hash: string | null;
        totp_segredo: string | null;
      }>(),
      db.from("chaves_acesso").select("*").eq("usuario_id", id).order("criada_em").returns<LinhaChave[]>(),
    ]);
    if (u.error) throw u.error;
    if (c.error) throw c.error;
    return {
      email: u.data?.email ?? null,
      senhaHash: u.data?.senha_hash ?? null,
      totpSegredo: u.data?.totp_segredo ?? null,
      chaves: c.data.map(paraChave),
    };
  },
  async atualizarSeguranca(id, patch: Partial<SegurancaUsuario>) {
    const db = cliente();
    const colunas: Record<string, string | null> = {};
    if ("email" in patch) colunas.email = patch.email ?? null;
    if ("senhaHash" in patch) colunas.senha_hash = patch.senhaHash ?? null;
    if ("totpSegredo" in patch) colunas.totp_segredo = patch.totpSegredo ?? null;
    if (Object.keys(colunas).length) {
      const { error } = await db.from("usuarios").update(colunas).eq("id", id);
      if (error) throw error;
    }
    if (patch.chaves) {
      // Substitui o conjunto de chaves do usuário pelo informado.
      const ids = patch.chaves.map((c) => c.id);
      const apagar = db.from("chaves_acesso").delete().eq("usuario_id", id);
      const { error: e1 } = ids.length ? await apagar.not("id", "in", `(${ids.map((x) => `"${x}"`).join(",")})`) : await apagar;
      if (e1) throw e1;
      if (patch.chaves.length) {
        const { error: e2 } = await db.from("chaves_acesso").upsert(patch.chaves.map((c) => deChave(id, c)));
        if (e2) throw e2;
      }
    }
  },
  async buscarPorChaveAcesso(idCredencial) {
    const db = cliente();
    const { data, error } = await db.from("chaves_acesso").select("*").eq("id", idCredencial).maybeSingle<LinhaChave>();
    if (error) throw error;
    if (!data) return null;
    const usuario = await bancoSupabase.buscarUsuarioPorId(data.usuario_id);
    return usuario ? { usuario, chave: paraChave(data) } : null;
  },

  async registrarRolagem(nova) {
    const { rotulo, total, usuarioId, sistemaId, campanhaId, personagemId, expressao, ...detalhes } = nova;
    const { data, error } = await cliente()
      .from("rolagens")
      .insert({
        usuario_id: usuarioId,
        sistema_id: sistemaId,
        campanha_id: campanhaId,
        personagem_id: personagemId,
        descricao: rotulo,
        expressao,
        total,
        detalhes,
      })
      .select("*")
      .single<LinhaRolagem>();
    if (error) throw error;
    return paraRolagem(data);
  },
  async listarRolagensDoUsuario(usuarioId) {
    const { data, error } = await cliente()
      .from("rolagens")
      .select("*")
      .eq("usuario_id", usuarioId)
      .order("criado_em", { ascending: false })
      .limit(5000)
      .returns<LinhaRolagem[]>();
    if (error) throw error;
    return data.map(paraRolagem);
  },
  async listarRolagensDaMesa(mesaId, limite) {
    const { data, error } = await cliente()
      .from("rolagens")
      .select("*")
      .eq("campanha_id", mesaId)
      .order("criado_em", { ascending: false })
      .limit(limite)
      .returns<LinhaRolagem[]>();
    if (error) throw error;
    return data.map(paraRolagem);
  },

  async listarSistemas() {
    const { data, error } = await cliente().from("sistemas").select(COLUNAS_SISTEMA).order("nome").returns<LinhaSistema[]>();
    if (error) throw error;
    return data.map(paraSistema);
  },
  async buscarSistema(id) {
    const { data, error } = await cliente().from("sistemas").select(COLUNAS_SISTEMA).eq("id", id).maybeSingle<LinhaSistema>();
    if (error) throw error;
    return data ? paraSistema(data) : null;
  },
  async criarSistema(dados, criadoPor) {
    const { data, error } = await cliente()
      .from("sistemas")
      .insert({ ...dados, criado_por: criadoPor })
      .select(COLUNAS_SISTEMA)
      .single<LinhaSistema>();
    if (error) throw error;
    return paraSistema(data);
  },
  async atualizarSistema(id, dados) {
    const db = cliente();
    const atual = await db.from("sistemas").select("versao").eq("id", id).maybeSingle<{ versao: number }>();
    if (atual.error) throw atual.error;
    if (!atual.data) throw new Error("SISTEMA_NAO_ENCONTRADO");
    const { data, error } = await db
      .from("sistemas")
      .update({ ...dados, versao: atual.data.versao + 1, alterado_em: new Date().toISOString() })
      .eq("id", id)
      .select(COLUNAS_SISTEMA)
      .single<LinhaSistema>();
    if (error) throw error;
    return paraSistema(data);
  },

  async listarPersonagensDoUsuario(donoId) {
    const { data, error } = await cliente()
      .from("personagens")
      .select(COLUNAS_PERSONAGEM)
      .eq("dono_id", donoId)
      .order("alterado_em", { ascending: false })
      .returns<LinhaPersonagem[]>();
    if (error) throw error;
    return data.map(paraPersonagem);
  },
  async buscarPersonagem(id) {
    const { data, error } = await cliente()
      .from("personagens")
      .select(COLUNAS_PERSONAGEM)
      .eq("id", id)
      .maybeSingle<LinhaPersonagem>();
    if (error) throw error;
    return data ? paraPersonagem(data) : null;
  },
  async criarPersonagem(dados) {
    const { data, error } = await cliente()
      .from("personagens")
      .insert({
        dono_id: dados.donoId,
        sistema_id: dados.sistemaId,
        versao_sistema: dados.versaoSistema,
        nome: dados.nome,
        aparencia: APARENCIA_PADRAO,
      })
      .select(COLUNAS_PERSONAGEM)
      .single<LinhaPersonagem>();
    if (error) throw error;
    return paraPersonagem(data);
  },
  async atualizarPersonagem(id, m) {
    const linha: Record<string, unknown> = { alterado_em: new Date().toISOString() };
    if (m.nome !== undefined) linha.nome = m.nome;
    if (m.retratoUrl !== undefined) linha.retrato_url = m.retratoUrl;
    if (m.bannerUrl !== undefined) linha.banner_url = m.bannerUrl;
    if (m.valores !== undefined) linha.valores = m.valores;
    if (m.aparencia !== undefined) linha.aparencia = m.aparencia;
    if (m.versaoSistema !== undefined) linha.versao_sistema = m.versaoSistema;
    if (m.arquivado !== undefined) linha.arquivado = m.arquivado;
    if (m.categoria !== undefined) linha.categoria = m.categoria;
    const { data, error } = await cliente()
      .from("personagens")
      .update(linha)
      .eq("id", id)
      .select(COLUNAS_PERSONAGEM)
      .single<LinhaPersonagem>();
    if (error) throw error;
    return paraPersonagem(data);
  },
  async removerPersonagem(id) {
    const { error } = await cliente().from("personagens").delete().eq("id", id);
    if (error) throw error;
  },
  async listarPersonagensDaMesa(mesaId) {
    const { data, error } = await cliente()
      .from("personagens")
      .select(COLUNAS_PERSONAGEM)
      .eq("campanha_id", mesaId)
      .order("nome")
      .returns<LinhaPersonagem[]>();
    if (error) throw error;
    return data.map(paraPersonagem);
  },
  async definirMesaDoPersonagem(id, mesaId) {
    const { error } = await cliente().from("personagens").update({ campanha_id: mesaId }).eq("id", id);
    if (error) throw error;
  },

  async listarMesasDoUsuario(usuarioId) {
    const { data, error } = await cliente()
      .from("participantes")
      .select(`papel, campanhas (${COLUNAS_MESA})`)
      .eq("usuario_id", usuarioId)
      .returns<{ papel: PapelMesa; campanhas: LinhaMesa | null }[]>();
    if (error) throw error;
    return data
      .flatMap((l) => (l.campanhas ? [{ mesa: paraMesa(l.campanhas), papel: l.papel }] : []))
      .sort((a, b) => a.mesa.nome.localeCompare(b.mesa.nome, "pt-BR"));
  },
  async buscarMesa(id) {
    const { data, error } = await cliente().from("campanhas").select(COLUNAS_MESA).eq("id", id).maybeSingle<LinhaMesa>();
    if (error) throw error;
    return data ? paraMesa(data) : null;
  },
  async criarMesa(dados) {
    const db = cliente();
    const { data, error } = await db
      .from("campanhas")
      .insert({ nome: dados.nome, descricao: dados.descricao, sistema_id: dados.sistemaId, criado_por: dados.criadoPor })
      .select(COLUNAS_MESA)
      .single<LinhaMesa>();
    if (error) throw error;
    const p = await db.from("participantes").insert({ campanha_id: data.id, usuario_id: dados.criadoPor, papel: "mestre" });
    if (p.error) throw p.error;
    return paraMesa(data);
  },
  async atualizarMesa(id, dados) {
    const { error } = await cliente().from("campanhas").update(dados).eq("id", id);
    if (error) throw error;
  },
  async removerMesa(id) {
    // participantes saem em cascata; personagens ficam sem mesa (on delete set null).
    const { error } = await cliente().from("campanhas").delete().eq("id", id);
    if (error) throw error;
  },
  async listarParticipantes(mesaId) {
    const { data, error } = await cliente()
      .from("participantes")
      .select("campanha_id, usuario_id, papel")
      .eq("campanha_id", mesaId)
      .returns<{ campanha_id: string; usuario_id: string; papel: PapelMesa }[]>();
    if (error) throw error;
    return data.map((l) => ({ mesaId: l.campanha_id, usuarioId: l.usuario_id, papel: l.papel }));
  },
  async definirParticipante(mesaId, usuarioId, papel) {
    const { error } = await cliente()
      .from("participantes")
      .upsert({ campanha_id: mesaId, usuario_id: usuarioId, papel }, { onConflict: "campanha_id,usuario_id" });
    if (error) throw error;
  },
  async removerParticipante(mesaId, usuarioId) {
    const db = cliente();
    const { error } = await db.from("participantes").delete().eq("campanha_id", mesaId).eq("usuario_id", usuarioId);
    if (error) throw error;
    const p = await db.from("personagens").update({ campanha_id: null }).eq("campanha_id", mesaId).eq("dono_id", usuarioId);
    if (p.error) throw p.error;
  },

  async buscarMapa(mesaId) {
    const { data, error } = await cliente().from("mapas").select("dados").eq("mesa_id", mesaId).maybeSingle<{ dados: unknown }>();
    if (error) throw error;
    return data?.dados ?? null;
  },
  async alterarMapa(mesaId, fn) {
    const db = cliente();
    // Concorrência otimista: só grava se a revisão não mudou desde a leitura.
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      const atual = await db.from("mapas").select("dados, revisao").eq("mesa_id", mesaId).maybeSingle<{ dados: unknown; revisao: number }>();
      if (atual.error) throw atual.error;
      const { mapa, resultado } = fn(atual.data?.dados ?? null);
      if (!atual.data) {
        const ins = await db.from("mapas").insert({ mesa_id: mesaId, dados: mapa, revisao: 1 });
        if (!ins.error) return resultado;
        if (ins.error.code !== "23505") throw ins.error; // outro criou ao mesmo tempo: tenta de novo
        continue;
      }
      const upd = await db
        .from("mapas")
        .update({ dados: mapa, revisao: atual.data.revisao + 1, alterado_em: new Date().toISOString() })
        .eq("mesa_id", mesaId)
        .eq("revisao", atual.data.revisao)
        .select("mesa_id");
      if (upd.error) throw upd.error;
      if (upd.data.length === 1) return resultado;
    }
    throw new Error("O mapa está muito movimentado. Tente de novo.");
  },
};
