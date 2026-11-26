# Sumário executivo — Auditoria de segurança do Project Evolution

**Data:** 2026-11-26 · **Commit:** `bb7725a` + alterações não commitadas · **Modo:** STATIC_ONLY (só arquivos) · **Confiança geral:** média

## Veredicto
Para um site privado de um grupo de amigos, a base está bem feita. A autorização das fichas e mesas é aplicada no servidor e coberta por testes. Senhas e segredos são bem guardados e não há XSS nem SSRF aparentes. Mas a **identidade** dos usuários é fraca, e uma falha comprovada anula a verificação em duas etapas (AUD-001). **Recomendação: corrigir AUD-001 e garantir senha própria para o dono antes de mandar o link aos amigos.**

## Números (sem misturar hipóteses)
| Severidade | Quantidade |
|---|---|
| Crítica | 0 |
| Alta | 2 |
| Média | 5 |
| Baixa | 5 |
| Informativa | 1 |

Status: 11 confirmados, 2 prováveis, 0 hipóteses.

## Cinco riscos principais (em linguagem de negócio)
1. **AUD-001 (ALTA)** — Cookie da etapa intermediária do login vira sessão completa (pula a verificação em duas etapas).
2. **AUD-002 (ALTA)** — Senha do grupo autentica como qualquer usuário sem senha própria, inclusive o dono.
3. **AUD-003 (MÉDIA)** — Limite de tentativas de login usa o IP informado pelo próprio cliente.
4. **AUD-004 (MÉDIA)** — Sessões de 30 dias não podem ser revogadas (sair, trocar a senha ou redefinir não derruba outros aparelhos).
5. **AUD-005 (MÉDIA)** — Ativar 2FA, cadastrar chave de acesso e mudar e-mail não pedem a senha de novo.

## Caminho de ataque composto mais perigoso
Um amigo sabe a senha do grupo (AUD-002) → entra como outra pessoa, mesmo que ela tenha 2FA (AUD-001) → cadastra uma chave de acesso própria sem precisar da senha (AUD-005) → a vítima troca a senha, mas a sessão e a chave continuam valendo (AUD-004). Se a vítima for o dono, ele controla os usuários do site.

## Controles fortes comprovados
- Fichas privadas: só o dono e o mestre da mesa (servidor + testes).
- Ações de mesa, mapa e combate exigem papel; o combate é sorteado no servidor.
- scrypt + tempo constante; JWT com algoritmo fixo; cookies HttpOnly/Secure.
- Segredos fora do git; segredos de produção diferentes dos de desenvolvimento.

## Cobertura e limitações críticas
32/34 controles aplicáveis avaliados por revisão estática (2 não testados); 0 controles com teste dinâmico. Não houve teste no site em execução, nem varredura de dependências (CVE), nem análise do Supabase implantado.

## Plano
- **24–48h:** corrigir AUD-001; o dono cria senha própria + 2FA.
- **7 dias:** AUD-002 (senha própria obrigatória), AUD-003 (cf-connecting-ip + limite por conta), AUD-005 (pedir senha), AUD-007 (backup + escutar só em 127.0.0.1).
- **30 dias:** AUD-004 (versão de sessão), AUD-006 (bônus no servidor), AUD-008, AUD-009, AUD-012.
- **90 dias:** AUD-010, AUD-011, AUD-013, logs de segurança, varredura de dependências.

## Atualização
AUD-001 corrigido e AUD-002 mitigado em 26/11/2026 (ainda não commitados). Ver `08-correcoes-aplicadas.md`.
