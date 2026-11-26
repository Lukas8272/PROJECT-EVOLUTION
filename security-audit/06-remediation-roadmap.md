# Roteiro de correção (ordenado por redução de risco)

| Ordem | Achado | Prazo | Esforço | Responsável | Teste de aceitação |
|---|---|---|---|---|---|
| 1 | AUD-001 — Cookie da etapa intermediária do login vira sessão completa (pula a verificação em duas etapas) | URGENTE (24–48h) | pequeno (1 h) | Backend / autenticação | Teste unitário: o token de gravarTemporario('pre_sessao') deve dar null em lerToken; o de desafio_chave também; o de criarSessao deve funcionar. Teste manual: copiar pre_sessao para 'sessao' deve levar ao /login. |
| 2 | AUD-002 — Senha do grupo autentica como qualquer usuário sem senha própria, inclusive o dono | CURTO (até 7 dias) | médio (meio dia) | Dono do site / produto | Teste: o dono com senhaHash nulo não consegue entrar com SENHA_GRUPO em NODE_ENV=production. Um usuário sem senha própria que entra com a senha do grupo é redirecionado para /conta e não consegue chamar outras ações até criar a sua. |
| 3 | AUD-005 — Ativar 2FA, cadastrar chave de acesso e mudar e-mail não pedem a senha de novo | CURTO (até 7 dias) | pequeno | Backend / autenticação | Teste: finalizarCadastroDeChave sem senha recente → erro; com a senha confirmada há 2 minutos → sucesso. |
| 4 | AUD-003 — Limite de tentativas de login usa o IP informado pelo próprio cliente | CURTO (até 7 dias) | pequeno | Backend / autenticação | Teste: 9 tentativas erradas com X-Forwarded-For diferentes e o mesmo cf-connecting-ip → a 9ª deve ser bloqueada. 11 erros para o mesmo nome vindos de IPs diferentes → bloqueado. |
| 5 | AUD-007 — Sem backup do banco local; segredos de 2FA guardados em texto puro no disco | CURTO (até 7 dias) | pequeno | Dono do site / operação | Restaurar uma cópia num diretório de teste e entrar no site. Ler banco.json e confirmar que totpSegredo não aparece legível. |
| 6 | AUD-004 — Sessões de 30 dias não podem ser revogadas (sair, trocar a senha ou redefinir não derruba outros aparelhos) | MÉDIO (até 30 dias) | médio | Backend / autenticação | Teste: sessão A criada → trocarSenha → token A rejeitado; token novo aceito. |
| 7 | AUD-006 — Bônus 'só o mestre' e limites da ficha são aplicados só na tela | MÉDIO (até 30 dias) | médio | Backend / fichas | Teste: o dono-jogador envia forca__bonus → recusado ou ignorado; o mestre da mesa envia → aceito; um atributo acima do max → preso no limite. |
| 8 | AUD-008 — Origens aceitas pelas ações do servidor incluem qualquer túnel *.trycloudflare.com | MÉDIO (até 30 dias) | pequeno | Backend / configuração | Teste dinâmico local: um POST de ação do servidor com Origin https://outro.trycloudflare.com deve ser rejeitado. |
| 9 | AUD-009 — Sem cabeçalhos de segurança (CSP, proteção contra iframe, nosniff, Referrer-Policy) | MÉDIO (até 30 dias) | pequeno | Frontend / configuração | Abrir o site num iframe de teste local → bloqueado. Conferir os cabeçalhos com curl -I no localhost. |
| 10 | AUD-012 — Chave de acesso usa o endereço informado pelo cabeçalho Host quando SITE_URL está vazia (configuração atual do PC) | MÉDIO (até 30 dias) | pequeno | Backend / autenticação | Teste: com NODE_ENV=production e SITE_URL vazia, iniciar o cadastro de chave → erro claro. |
| 11 | AUD-013 — Código de 6 dígitos pode ser reutilizado dentro da janela de validade | ESTRATÉGICO (até 90 dias) | pequeno | Backend / autenticação | Teste: o mesmo código duas vezes → a segunda é recusada. |
| 12 | AUD-010 — Imagens por link https externo revelam o IP de quem abre a ficha ou a mesa | ESTRATÉGICO (até 90 dias) | pequeno | Frontend / produto | Teste de esquema: um https:// externo deve ser recusado, ou a interface deve mostrar o aviso. |
| 13 | AUD-011 — Histórico de rolagens aceita resultados de dados enviados pelo navegador | ESTRATÉGICO (até 90 dias) | médio | Backend / rolagens | Teste: chamar a ação com um resultado pronto → recusado. |

## Correções rápidas (fazer hoje, sem código)
- O dono cria senha própria e ativa a verificação em duas etapas (só depois de corrigir AUD-001).
- Cada amigo cria a sua senha própria no primeiro acesso.
- Copiar `site/.dados-dev/banco.json` para outro lugar antes de cada sessão de jogo.

## Estruturais
- Versão de sessão + reautenticação (AUD-004/005).
- Regras da definição do sistema aplicadas no servidor (AUD-006/011).
- Endereço fixo (túnel com nome ou Vercel) + SITE_URL obrigatória (AUD-008/012).
- Log de eventos de segurança (login, falha, 2FA, chaves, ações do dono).
