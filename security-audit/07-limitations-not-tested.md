# Limitações e itens não testados

- **Nenhum teste dinâmico.** O site no túnel e o servidor local não foram acessados (modo STATIC_ONLY, sem alvo de teste informado). Os cabeçalhos reais, a checagem de Origin do Next.js e o comportamento da Cloudflare com X-Forwarded-For não foram observados.
- **Dependências (CVE) não escaneadas.** npm audit e OSV-Scanner consultam serviços externos e enviariam a lista de dependências, o que não foi autorizado. O lockfile existe (site/package-lock.json). Também não foram consultados CISA KEV e EPSS.
- **Supabase não avaliado em execução.** As migrações (RLS ligada e sem políticas, acesso só com a chave secreta no servidor) foram lidas, mas não testadas num projeto real.
- **Public Suffix List** (trycloudflare.com) não verificada: afeta a severidade de AUD-008.
- **CI/CD:** não existe pasta .github nem pipeline, então não se aplica. A branch protection do GitHub não foi verificada.
- **Logging:** o projeto não registra eventos de segurança (login, falhas, 2FA, ações do dono). Isso é um risco, mas não virou um achado formal por falta de requisito confirmado.
- **Não aplicável:** OAuth/OIDC, GraphQL, gRPC, WebSocket (o projeto consulta o servidor periodicamente), webhooks, SSRF no servidor, IA/RAG, app mobile nativo, WebRTC, containers/Kubernetes/IaC.
- **Backup externo** (por exemplo, OneDrive) não verificado no PC.
- **Confiança resultante:** média. Alta para os achados de código citados com linha; baixa para a exploração de AUD-003 e AUD-008 sem teste dinâmico.
