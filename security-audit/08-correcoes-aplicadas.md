# Correções aplicadas depois da auditoria (26/11/2026)

| Achado | Situação | O que mudou | Como foi verificado |
|---|---|---|---|
| AUD-001 | **CORRIGIDO (não commitado)** | Novo `site/src/lib/auth/tokens.ts`: cada finalidade (sessao, pre_sessao, desafio_chave) tem chave própria derivada de SESSION_SECRET (HMAC-SHA256) e audiência própria. sessao.ts e temporarios.ts usam o módulo. Sessões no formato antigo deixam de valer (todos entram de novo uma vez). | `tokens.test.ts` (5 testes): pre_sessao e desafio_chave recusados como sessão; token antigo, vencido e adulterado recusados. Servidor local: a sessão antiga foi mandada para /login. |
| AUD-002 | **MITIGADO (não commitado)** | Em produção (ou com EXIGIR_SENHA_PROPRIA=1), `exigirUsuario` manda quem não tem senha própria para a nova tela `/criar-senha`; todas as páginas e ações ficam bloqueadas até criar a senha. "Voltar para a senha do grupo" fica escondido e recusado no servidor. | Servidor local com EXIGIR_SENHA_PROPRIA=1: login com a senha do grupo → /criar-senha; /personagens e /conta redirecionam para lá; confirmação diferente mostra erro. |

**Risco residual de AUD-002:** quem fizer o primeiro acesso de uma conta ainda sem senha pode criar a senha no lugar do dono dela. Para fechar isso: (1) você entra primeiro e cria a sua senha; (2) avise cada amigo para entrar logo; (3) se alguém não conseguir entrar, use Usuários → redefinir segurança e peça para a pessoa entrar de novo. Continuam abertos: AUD-003 a AUD-013.
