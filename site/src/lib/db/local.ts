import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  APARENCIA_PADRAO,
  normalizarNome,
  PERFIL_PADRAO,
  SEGURANCA_PADRAO,
  type Banco,
  type DadosSistema,
  type NovaRolagem,
  type PapelGlobal,
  type Mesa,
  type Participante,
  type PerfilUsuario,
  type Personagem,
  type Rolagem,
  type SegurancaUsuario,
  type Sistema,
  type Usuario,
} from "./tipos";

/**
 * Banco de desenvolvimento: um arquivo JSON em site/.dados-dev/.
 * Serve para rodar o site no PC sem conta no Supabase. Não use em produção.
 */
interface UsuarioGuardado extends Omit<Usuario, "perfil"> {
  perfil?: PerfilUsuario;
  seguranca?: SegurancaUsuario;
}

interface Arquivo {
  usuarios: UsuarioGuardado[];
  sistemas: Sistema[];
  rolagens: Rolagem[];
  personagens: Personagem[];
  mesas: Mesa[];
  participantes: Participante[];
  mapas: Record<string, unknown>;
}

// PASTA_DADOS permite rodar uma cópia (testes) sem tocar no banco de verdade.
const PASTA = process.env.PASTA_DADOS ? path.resolve(process.env.PASTA_DADOS) : path.join(process.cwd(), ".dados-dev");
const CAMINHO = path.join(PASTA, "banco.json");
/** Para o arquivo não crescer sem limite. */
/** Rolagens guardadas antes dos campos novos (fórmula, detalhe, secreta…). */
function completarRolagem(r: Rolagem): Rolagem {
  return { ...r, expressao: r.expressao ?? `d${r.lados}`, detalhe: r.detalhe ?? "", secreta: r.secreta ?? false, fisico: r.fisico ?? false };
}

const MAX_ROLAGENS = 20_000;

let fila: Promise<unknown> = Promise.resolve();

async function ler(): Promise<Arquivo> {
  try {
    const dados = JSON.parse(await readFile(CAMINHO, "utf8")) as Partial<Arquivo>;
    return {
      usuarios: dados.usuarios ?? [],
      sistemas: dados.sistemas ?? [],
      rolagens: dados.rolagens ?? [],
      // Fichas antigas não tinham arquivado/categoria.
      personagens: (dados.personagens ?? []).map((p) => ({
        ...p,
        arquivado: p.arquivado ?? false,
        categoria: p.categoria ?? "",
        bannerUrl: p.bannerUrl ?? "",
      })),
      mesas: dados.mesas ?? [],
      participantes: dados.participantes ?? [],
      mapas: dados.mapas ?? {},
    };
  } catch {
    return { usuarios: [], sistemas: [], rolagens: [], personagens: [], mesas: [], participantes: [], mapas: {} };
  }
}

/** Escritas em fila, para duas requisições não sobrescreverem uma à outra. */
function alterar<T>(fn: (dados: Arquivo) => T): Promise<T> {
  const tarefa = fila.then(async () => {
    const dados = await ler();
    const resultado = fn(dados);
    await mkdir(PASTA, { recursive: true });
    await writeFile(CAMINHO, JSON.stringify(dados, null, 2), "utf8");
    return resultado;
  });
  fila = tarefa.catch(() => undefined);
  return tarefa;
}

/** Tira os dados de segurança: só a forma pública sai daqui. */
function publico(u: UsuarioGuardado): Usuario {
  return { id: u.id, nome: u.nome, papel: u.papel, criadoEm: u.criadoEm, perfil: { ...PERFIL_PADRAO, ...u.perfil } };
}

export const bancoLocal: Banco = {
  async buscarUsuarioPorNome(nome) {
    const alvo = normalizarNome(nome);
    const u = (await ler()).usuarios.find((x) => normalizarNome(x.nome) === alvo);
    return u ? publico(u) : null;
  },
  async buscarUsuarioPorId(id) {
    const u = (await ler()).usuarios.find((x) => x.id === id);
    return u ? publico(u) : null;
  },
  async listarUsuarios() {
    return (await ler()).usuarios.map(publico).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
  criarUsuario(nome: string, papel: PapelGlobal) {
    return alterar((dados) => {
      const limpo = nome.trim().replace(/\s+/g, " ");
      if (dados.usuarios.some((u) => normalizarNome(u.nome) === normalizarNome(limpo))) {
        throw new Error("NOME_EM_USO");
      }
      const usuario: UsuarioGuardado = { id: randomUUID(), nome: limpo, papel, criadoEm: new Date().toISOString() };
      dados.usuarios.push(usuario);
      return publico(usuario);
    });
  },
  async removerUsuario(id) {
    await alterar((dados) => {
      dados.usuarios = dados.usuarios.filter((u) => u.id !== id);
    });
  },
  async atualizarPerfil(id, perfil) {
    await alterar((dados) => {
      const u = dados.usuarios.find((x) => x.id === id);
      if (!u) throw new Error("USUARIO_NAO_ENCONTRADO");
      u.perfil = perfil;
    });
  },

  async buscarSeguranca(id) {
    const u = (await ler()).usuarios.find((x) => x.id === id);
    return { ...SEGURANCA_PADRAO, ...u?.seguranca, chaves: u?.seguranca?.chaves ?? [] };
  },
  async atualizarSeguranca(id, patch) {
    await alterar((dados) => {
      const u = dados.usuarios.find((x) => x.id === id);
      if (!u) throw new Error("USUARIO_NAO_ENCONTRADO");
      u.seguranca = { ...SEGURANCA_PADRAO, ...u.seguranca, ...patch };
    });
  },
  async buscarPorChaveAcesso(idCredencial) {
    for (const u of (await ler()).usuarios) {
      const chave = u.seguranca?.chaves.find((c) => c.id === idCredencial);
      if (chave) return { usuario: publico(u), chave };
    }
    return null;
  },

  registrarRolagem(nova: NovaRolagem) {
    return alterar((dados) => {
      const rolagem: Rolagem = { ...nova, id: randomUUID(), criadoEm: new Date().toISOString() };
      dados.rolagens.push(rolagem);
      if (dados.rolagens.length > MAX_ROLAGENS) dados.rolagens.splice(0, dados.rolagens.length - MAX_ROLAGENS);
      return rolagem;
    });
  },
  async listarRolagensDoUsuario(usuarioId) {
    return (await ler()).rolagens.filter((r) => r.usuarioId === usuarioId).reverse().map(completarRolagem);
  },
  async listarRolagensDaMesa(mesaId, limite) {
    const saida: Rolagem[] = [];
    const todas = (await ler()).rolagens;
    for (let i = todas.length - 1; i >= 0 && saida.length < limite; i--) {
      if (todas[i].campanhaId === mesaId) saida.push(completarRolagem(todas[i]));
    }
    return saida;
  },

  async listarSistemas() {
    return (await ler()).sistemas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
  async buscarSistema(id) {
    return (await ler()).sistemas.find((s) => s.id === id) ?? null;
  },
  criarSistema(dados: DadosSistema, criadoPor: string) {
    return alterar((arquivo) => {
      const agora = new Date().toISOString();
      const sistema: Sistema = { id: randomUUID(), ...dados, versao: 1, criadoPor, criadoEm: agora, alteradoEm: agora };
      arquivo.sistemas.push(sistema);
      return sistema;
    });
  },
  atualizarSistema(id: string, dados: DadosSistema) {
    return alterar((arquivo) => {
      const sistema = arquivo.sistemas.find((s) => s.id === id);
      if (!sistema) throw new Error("SISTEMA_NAO_ENCONTRADO");
      Object.assign(sistema, dados, { versao: sistema.versao + 1, alteradoEm: new Date().toISOString() });
      return sistema;
    });
  },

  async listarPersonagensDoUsuario(donoId) {
    return (await ler()).personagens
      .filter((p) => p.donoId === donoId)
      .sort((a, b) => b.alteradoEm.localeCompare(a.alteradoEm));
  },
  async buscarPersonagem(id) {
    return (await ler()).personagens.find((p) => p.id === id) ?? null;
  },
  criarPersonagem(dados) {
    return alterar((arquivo) => {
      const agora = new Date().toISOString();
      const personagem: Personagem = {
        id: randomUUID(),
        ...dados,
        campanhaId: null,
        retratoUrl: "",
        bannerUrl: "",
        valores: {},
        aparencia: APARENCIA_PADRAO,
        arquivado: false,
        categoria: "",
        criadoEm: agora,
        alteradoEm: agora,
      };
      arquivo.personagens.push(personagem);
      return personagem;
    });
  },
  atualizarPersonagem(id, mudanca) {
    return alterar((arquivo) => {
      const p = arquivo.personagens.find((x) => x.id === id);
      if (!p) throw new Error("PERSONAGEM_NAO_ENCONTRADO");
      Object.assign(p, mudanca, { alteradoEm: new Date().toISOString() });
      return p;
    });
  },
  async removerPersonagem(id) {
    await alterar((arquivo) => {
      arquivo.personagens = arquivo.personagens.filter((p) => p.id !== id);
    });
  },
  async listarPersonagensDaMesa(mesaId) {
    return (await ler()).personagens.filter((p) => p.campanhaId === mesaId).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  },
  async definirMesaDoPersonagem(id, mesaId) {
    await alterar((arquivo) => {
      const p = arquivo.personagens.find((x) => x.id === id);
      if (!p) throw new Error("PERSONAGEM_NAO_ENCONTRADO");
      p.campanhaId = mesaId;
    });
  },

  async listarMesasDoUsuario(usuarioId) {
    const dados = await ler();
    return dados.participantes
      .filter((p) => p.usuarioId === usuarioId)
      .flatMap((p) => {
        const mesa = dados.mesas.find((m) => m.id === p.mesaId);
        return mesa ? [{ mesa, papel: p.papel }] : [];
      })
      .sort((a, b) => a.mesa.nome.localeCompare(b.mesa.nome, "pt-BR"));
  },
  async buscarMesa(id) {
    return (await ler()).mesas.find((m) => m.id === id) ?? null;
  },
  criarMesa(dados) {
    return alterar((arquivo) => {
      const mesa: Mesa = { id: randomUUID(), ...dados, criadoEm: new Date().toISOString() };
      arquivo.mesas.push(mesa);
      arquivo.participantes.push({ mesaId: mesa.id, usuarioId: dados.criadoPor, papel: "mestre" });
      return mesa;
    });
  },
  async atualizarMesa(id, dados) {
    await alterar((arquivo) => {
      const mesa = arquivo.mesas.find((m) => m.id === id);
      if (!mesa) throw new Error("MESA_NAO_ENCONTRADA");
      Object.assign(mesa, dados);
    });
  },
  async removerMesa(id) {
    await alterar((arquivo) => {
      arquivo.mesas = arquivo.mesas.filter((m) => m.id !== id);
      arquivo.participantes = arquivo.participantes.filter((p) => p.mesaId !== id);
      for (const p of arquivo.personagens) if (p.campanhaId === id) p.campanhaId = null;
      delete arquivo.mapas[id];
    });
  },
  async listarParticipantes(mesaId) {
    return (await ler()).participantes.filter((p) => p.mesaId === mesaId);
  },
  async definirParticipante(mesaId, usuarioId, papel) {
    await alterar((arquivo) => {
      const atual = arquivo.participantes.find((p) => p.mesaId === mesaId && p.usuarioId === usuarioId);
      if (atual) atual.papel = papel;
      else arquivo.participantes.push({ mesaId, usuarioId, papel });
    });
  },
  async removerParticipante(mesaId, usuarioId) {
    await alterar((arquivo) => {
      arquivo.participantes = arquivo.participantes.filter((p) => !(p.mesaId === mesaId && p.usuarioId === usuarioId));
      // Os personagens de quem saiu deixam a mesa.
      for (const p of arquivo.personagens) if (p.campanhaId === mesaId && p.donoId === usuarioId) p.campanhaId = null;
    });
  },

  async buscarMapa(mesaId) {
    return (await ler()).mapas[mesaId] ?? null;
  },
  alterarMapa(mesaId, fn) {
    // A fila de escrita já garante uma alteração por vez.
    return alterar((arquivo) => {
      const { mapa, resultado } = fn(arquivo.mapas[mesaId] ?? null);
      arquivo.mapas[mesaId] = mapa;
      return resultado;
    });
  },
};
