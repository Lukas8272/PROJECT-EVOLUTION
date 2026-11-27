# Backlog

Base: `construtor-de-sistemas.md` e `acesso.md`. Caso de teste: Metrish System (`sistemas/metrish/`).

## Fase 0 — Base do site
- [x] Escolher a stack e a hospedagem (`stack.md`)
- [x] Login: nome cadastrado + senha do grupo; dono criado no primeiro acesso
- [x] Tela para o dono cadastrar e remover usuários
- [x] Layout no estilo ICON: menu lateral (computador) + abas no rodapé (celular)
- [x] Módulo de dados e fórmulas com testes (`site/src/lib/dados/`)
- [x] Schema inicial do banco (`site/supabase/migrations/0001_inicial.sql`)
- [ ] Criar projeto no Supabase, rodar o schema e configurar as variáveis
- [ ] Subir para o GitHub e publicar na Vercel
- [ ] Seletor de sistema no cabeçalho (entra junto com o construtor)
- [x] Confirmação antes de remover um usuário

## Conta (26/11/2026)
- [x] Tela Conta: banner, avatar, descrição, cor de destaque; abas Resumo · Perfil · Segurança
- [x] Rolagens gravadas (por usuário e sistema) + estatísticas: críticos, desastres, especiais, testes, maior total, sequência de críticos, atributo favorito, índice de sorte
- [x] Senha própria (scrypt), e-mail, verificação em duas etapas (TOTP), chaves de acesso (passkeys)
- [x] Dono redefine a segurança de quem perdeu o acesso
- [x] Personagens na Conta · [ ] campanhas na Conta (depende do pilar 2)
- [ ] Verificação de e-mail e recuperação de senha (serviço de envio)
- [ ] Envio de foto de perfil (Supabase Storage)

## Ideias do pacote "editor-rpg-profissional" (26/11/2026)
- [ ] Tema por personagem (cor de destaque, fundo, arredondamento)
- [ ] Galeria de modelos prontos de sistema/ficha ("Fantasia clássica", "Minimalista", "Narrativo")
- [ ] Salvamento automático no construtor (com aviso de conflito)

## Fase 1 — Construtor mínimo + campanha
- [x] Criar sistema: nome e descrição (imagem do card depois)
- [x] Páginas da ficha + blocos simples (título, texto, texto longo, número, escolha, barra, imagem por link)
- [x] Marcar campos "só mestre", "aparece no card" e meia largura
- [x] Prévia ao vivo da ficha; no celular, abas Editar | Prévia
- [x] Exportar e importar sistema (.json); teste do Metrish em `sistemas/metrish/metrish-teste.json`
- [x] Tela **Jogar**: um card por sistema
- [x] **Layout em grade** (estilo LICH): arrastar e redimensionar blocos; layout de computador (12 colunas) × celular (4 colunas), por página
- [x] Modos da ficha no construtor: Jogar × Organizar; "voltar ao automático"
- [ ] Layout próprio por personagem (entra junto com os personagens)
- [ ] Modo "blocos livres" (sem encaixe automático para cima)
- [ ] Envio de imagem (precisa do Supabase Storage)
- [x] Criar personagem a partir do sistema e preencher a ficha (salvamento automático; aparência separada dos valores)
- [ ] Criar campanha (sistema + mestre + jogadores)
- [ ] Página da campanha com os cards dos personagens → abre a ficha
- [ ] Adicionar à campanha um personagem meu do mesmo sistema
- [ ] **Teste**: montar as páginas 1 e 2 da ficha do Metrish

## Fase 2 — Atributos e rolagem
- [x] Bloco "grupo de atributos" (valor inicial, mín/máx, cada atributo com nome nas fórmulas)
- [x] Regras de rolagem do sistema: qualquer dN, somar ao dado / rolar abaixo
- [x] Faixas de leitura (no dado ou no total) + valores especiais (naturais ou no total)
- [x] Rolar tocando no atributo; "rolar só o dado"; dado físico (digitar) ou virtual
- [x] Vantagem/desvantagem (no "rolar abaixo", vantagem fica com o menor)
- [x] Cadência (bônus acumulativo) configurável
- [x] **Teste**: página 3 do Metrish (34 atributos em 6 grupos) + d100 com faixas, 69/99 e cadência
- [ ] Log de rolagens **da campanha** ao vivo (hoje o histórico fica só na ficha aberta; precisa das campanhas)
- [ ] Guardar a cadência no personagem (hoje some ao recarregar)

## Fase 3 — Listas, fórmulas e habilidades com efeito
- [ ] Bloco "lista repetível" (habilidades, itens, proficiências)
- [ ] Fórmulas (dano, defesa, vida por classe) e campos calculados
- [ ] Rolar a fórmula de uma habilidade com um clique
- [ ] Habilidade com efeito: ataque/cura/escudo, alvo, defesa (CD) e barras afetadas
- [ ] Inventário em seções configuráveis (dinheiro, arsenal, mochila…)
- [ ] Fichas de criatura/NPC usando o mesmo construtor
- [ ] Árvore de habilidades (nós, pré-requisitos, custo)
- [ ] **Teste**: páginas 4 e 5 do Metrish + dano de Bruto/Cirurgia

## Fase 4 — Variantes e mestre
- [ ] Variante por campanha: renomear / esconder / acrescentar campos
- [ ] **Teste**: NS Dawn × Black Clover (Aurea → Magia, Soul Essence → Mana)
- [ ] **Escudo do Mestre**: fichas lado a lado, log, edição rápida
- [ ] Seletor de sistema lembrando o último + "Continuar onde parei"
- [ ] Versão do sistema: editar sem quebrar fichas antigas

## Fase 5 — Regras avançadas
- [ ] Regras de criação: pontos a distribuir (com rolagem), limite por atributo
- [ ] Bônus acumulativo (Cadência)
- [ ] Condições automáticas (penalidades do Food)
- [ ] Bloco Party puxando os personagens da campanha

## Fase 6 — Módulos inspirados no ICON
- [ ] Inventário em espaços (bolsos, mochila, casa) e dinheiro transferível
- [ ] Cena: imagem de fundo + tokens ao vivo
- [ ] Diário da campanha + anotações privadas
- [ ] NPCs e relações
- [ ] Loja, emblemas e gacha como módulos opcionais por sistema

## Ideias soltas
- Duplicar um sistema existente como ponto de partida
- Exportar/importar sistema em arquivo para compartilhar com outro mestre
- Versão boa no celular para jogar presencialmente com o dado físico

## Editor de fichas Dark Fantasy (pedido de 26/11/2026)
- [x] Etapa 1: personagens salvos + paleta Dark Fantasy, cartões com cantos decorados, faixas em pincelada, barras novas
- [x] Etapa 2: componentes lista, inventário, perícias (busca/ordem/categorias), recurso, botão de rolagem e de ação
- [x] Bloco "Habilidades" (via bloco Cartões: nome, categoria, custo, recarga, efeito, descrição)
- [ ] Etapa 3: barra de personalização (Concluir, compacto, grade, sobreposição, restaurar) + minimizar cartões
- [ ] Etapa 4: estilo por cartão (cor, borda, brilho, cabeçalho, espaçamento, moldura) + tamanhos P/M/G/total
- [ ] Etapa 5: adicionar/duplicar/renomear/excluir seções do jogador
- [ ] Etapa 6: bandeja de dados livre (d4–d100, quantidade, modificador, histórico)
- [ ] Etapa 7: exportar/importar personagem em JSON com versão
- [ ] Etapa 8: celular/tablet + testes

## Ideias do modelo Torre do Pesadelo (ver referencias/torre-do-pesadelo/analise.md)
- [ ] Assistente de criação de personagem com passos definidos no construtor e rascunho salvo
- [ ] Bloco "trilha com estágios" (sanidade, corrupção, morrendo) com nomes por faixa
- [ ] XP com tabela de níveis do construtor + histórico de sessões
- [ ] Glossário de variáveis em chips no editor de fórmulas, com "testar"
- [ ] Livro do sistema/campanha (regras e lore) com editor de blocos, leitura para visitantes
- [ ] Mural da campanha (posts, curtidas, ranking opcional controlado pelo mestre)
- [ ] Favoritar/reordenar atributos na ficha (preferência do jogador)
- [ ] Janela de crítico/falha usando os valores especiais das regras

## Mesas, Fichas, Escudo e Mapa (26/11/2026)
- [x] Aba Fichas: personagens de todos os sistemas, categorias livres, arquivar/desarquivar
- [x] Aba Mesas: criar mesa, convidar (mestre/jogador/visitante), levar personagem, sair, apagar
- [x] Ficha privada: só o dono e o mestre da mesa do personagem abrem (sem exceção para o dono do site)
- [x] Aba Escudo: fichas das mesas que você mestra, alerta de vida baixa (limite por barra no construtor), atualiza a cada 10 s
- [x] Mapa da mesa: fundo (envio ou link), grade, tokens com retrato e barra, mover (jogador só o seu), caneta/linha/seta/retângulo/círculo/borracha, tokens escondidos, zoom e pinça
- [ ] Mapa e Escudo em tempo real com Supabase Realtime (hoje: consulta a cada 2 s / 10 s)
- [x] Combate no mapa: iniciativa (fórmula do sistema ou digitada), ordem, rodada, passar turno, ações da ficha e fórmula livre rolando no servidor, dano/cura na barra de vida (personagem) ou vida do token (monstro), log, números flutuantes
- [ ] Combate: condições/efeitos com duração, desfazer última ação, bloco "Habilidades" com custo/recarga
- [ ] Névoa de guerra e várias cenas por mesa

## ICON (26/11/2026)
- [x] Modelo de ficha ICON importado (docs/sistemas/icon/icon.json): Ficha (perfil, status 0–10, recursos, atributos, talento, classe e emblemas), Inventário (bolsos, mochila, casa), NPCs
- [x] Mesa "Icon" com Victor como mestre; ficha do Otso Laska preenchida e na mesa
- [ ] Regras do ICON não implementadas (pedido do usuário): bônus automático de classe/emblemas, gacha, loja, limite de espaços do inventário

## Ficha dinâmica (26/11/2026)
- [x] Modo "Editar ficha" na própria ficha: arrastar, redimensionar, tamanhos P/M/G/Total, grade liga/desliga, sobreposição, compacto, restaurar padrão, organizar para computador e celular — só na ficha daquele personagem
- [x] Estilo por cartão: cor, brilho, cantos decorados, fundo de cartão; recolher e esconder cartões
- [x] Banner da ficha: foto ou GIF (envio ou link), posição, altura, escurecer, desfoque, "só no topo" ou "ficha inteira"
- [x] Campos calculados: bloco "Campo calculado" (fórmula sem dados, encadeável, detecta círculo), Base + Bônus = Total em atributos/perícias (bônus só do mestre opcional), máximo de barra por fórmula, glossário de variáveis em chips no construtor
- [x] Bloco "Cartões": o mestre define os campos (texto, descrição, número, escolha, fórmula); o jogador cria, duplica, busca, filtra por categoria e rola; cartões com fórmula viram ações no combate (sorteio e fórmula lidos no servidor; só dono e mestre recebem)
- [x] Ficha ao vivo: consulta a cada 3 s (aba visível), junta o que mudou no servidor sem apagar o que o jogador está digitando, aviso na tela; com Supabase Realtime vira instantâneo
- [ ] Banner no cartão do personagem em Fichas/Mesas

## Segurança (auditoria de 26/11/2026 — ver security-audit/)
- [x] AUD-001: tokens com chave e audiência por finalidade (pre_sessao não vale como sessão).
- [x] AUD-002: senha própria obrigatória em produção (tela /criar-senha).
- [ ] AUD-003 a AUD-013 (limite por cf-connecting-ip e por conta, versão de sessão, reautenticação, bônus no servidor, backup, cabeçalhos, origem fixa).

## Mesa e fichas (26/11/2026)
- [x] Painel "Dados & rolagens" (botão flutuante na ficha, na mesa e no mapa): d4 a d100, quantidade, modificador, fórmula livre (na ficha aceita campos), rolagem secreta do mestre
- [x] Rolagens sorteadas no servidor e visíveis para todos da mesa (aviso quando alguém rola); fecha AUD-011
- [x] Barras: atual e máximo digitáveis também em porcentagem; vida/vitais podem ficar negativos (ficha, combate, tokens, Escudo)
- [x] Aba Jogadores: busca por nome e perfil público (estatísticas sem rolagens secretas, mesas em comum)
