# Escopo e metodologia

| Item | Valor | Origem |
|---|---|---|
| PROJECT_ROOT | E:\Projeto Pessoal\Projeto Site (app em site/) | OBSERVADO NO PROJETO |
| PROJECT_NAME | Project Evolution | OBSERVADO NO PROJETO (src/lib/config.ts) |
| ALLOWED_TARGETS | arquivos do workspace | INFERIDO (projeto do próprio usuário; git user local) |
| EXCLUDED_TARGETS | túnel público *.trycloudflare.com, Supabase, GitHub, produção, terceiros | PADRÃO SEGURO |
| ENVIRONMENT | código local; ambiente remoto não verificado | INFERIDO |
| AUTHORIZATION_MODE | STATIC_ONLY | PADRÃO SEGURO (nenhuma resposta às perguntas de escopo) |
| AUTHORIZATION_REFERENCE | o usuário pediu a auditoria colando o prompt nesta conversa | INFORMADO PELO USUÁRIO |
| TEST_ACCOUNTS | nenhuma usada | — |
| STACK_KNOWN | Next.js 16.4.6, React 19.3, TypeScript, zod 4, jose 6.2.18, @simplewebauthn 14, otpauth 9, Supabase JS 2 (opcional), banco JSON local | OBSERVADO (package.json, node_modules) |
| SENSITIVE_DATA | hashes de senha, segredos TOTP, chaves públicas de passkey, e-mail opcional, fichas privadas | INFERIDO dos tipos (db/tipos.ts) |
| APPLY_FIXES | false | PADRÃO |
| Data/hora | 2026-11-26 | OBSERVADO |
| Commit | bb7725a2e074ca24a99935bd732a09397b956639 (branch main; worktree com 2 arquivos modificados + ferramentas/ não rastreado) | OBSERVADO |
| Runtime | Node.js v26.13.1, Python 3.11.9 | OBSERVADO |

## Ferramentas usadas
- Leitura de arquivos, grep (ripgrep/GNU grep), git log (local).
- Vitest já instalado no projeto (`npx vitest run`: 14 arquivos, 113 testes passando).
- Script Node local com `jose` 6.2.18 do próprio projeto e segredo sintético, para reproduzir AUD-001 sem tocar no site.
- Microsoft Edge (já instalado) em modo headless para gerar o PDF a partir do HTML.
- Nada foi instalado ou baixado, e nenhum código ou dependência foi enviado a serviço externo. Trivy não foi usado (advisory GHSA-69fq-xp46-6x23 não se aplica).

## Normas de referência
OWASP ASVS 5.0 (por capítulo), OWASP Top 10:2025, OWASP API Security Top 10:2023, MITRE CWE, NIST SP 800-63B-4 (política de senha), RFC 8725 (boas práticas de JWT). Os números de requisitos ASVS exatos não foram verificados nesta sessão, por isso só os capítulos foram citados.

## Política de redação
Nenhum segredo foi lido em claro: os valores dos arquivos .env foram comparados apenas por tamanho e pelos 8 primeiros caracteres do SHA-256, e não foram copiados para este relatório. banco.json não foi aberto.

## Limites dinâmicos
Nenhum teste dinâmico foi feito (modo STATIC_ONLY).
