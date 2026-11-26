# Achados

Cada achado tem duas camadas: uma explicação para quem não é da área e os detalhes técnicos.

## AUD-001 — Cookie da etapa intermediária do login vira sessão completa (pula a verificação em duas etapas)

| Campo | Valor |
|---|---|
| Severidade | **ALTA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | URGENTE (24–48h) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/lib/auth/sessao.ts:21-29 (lerToken); site/src/lib/auth/temporarios.ts:184-197 (gravarTemporario); site/src/app/login/actions.ts:57-61` |
| CWE | CWE-287 (Improper Authentication); relacionado a CWE-345 |
| OWASP Top 10:2025 | A07 Authentication Failures |
| OWASP API 2023 | API2 Broken Authentication |
| ASVS 5.0 | V6 Authentication / V9 Self-contained Tokens (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:H/VI:H/VA:N/SC:N/SI:N/SA:N (vetor proposto; score não calculado em calculadora oficial)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** Quem passa pela primeira etapa do login (nome + senha) de uma conta com verificação em duas etapas recebe um cookie temporário que o servidor também aceita como sessão completa.
2. **Onde está:** `site/src/lib/auth/sessao.ts:21-29 (lerToken); site/src/lib/auth/temporarios.ts:184-197 (gravarTemporario); site/src/app/login/actions.ts:57-61`
3. **Como deveria funcionar:** Depois da senha, o servidor deveria entregar algo que só serve para a tela do código de 6 dígitos. A sessão de verdade só deveria existir depois do código correto.
4. **O que está acontecendo:** O cookie temporário 'pre_sessao' e o cookie de sessão 'sessao' são tokens JWT (um bilhete assinado pelo servidor) assinados com o mesmo segredo, o mesmo algoritmo, e ambos levam o campo 'uid'. A função lerToken confere só a assinatura e se 'uid' é texto; ela não confere o campo 'proposito'. Por isso, o valor do cookie 'pre_sessao' copiado para o cookie 'sessao' é aceito como login completo.
5. **Por que isso é uma brecha:** A verificação em duas etapas existe justamente para proteger a conta quando a senha vaza. Aqui ela pode ser pulada por quem já sabe a senha. Neste projeto isso é mais grave do que o normal: contas sem senha própria entram com a senha do grupo, que todos os amigos conhecem (ver AUD-002). Para essas contas, a segunda etapa era a única barreira contra outro membro do grupo.
   - Sequência causal: Senha do grupo (conhecida) → servidor grava cookie pre_sessao {uid, proposito} → usuário copia o valor para o cookie 'sessao' no DevTools → lerToken valida assinatura e uid, ignora 'proposito' → usuarioAtual() devolve a vítima → acesso completo à conta.
6. **Como alguém poderia abusar:** Um membro do grupo digita o nome de um colega que ativou a verificação em duas etapas, usa a senha do grupo, abre o DevTools na tela do código, copia o cookie pre_sessao para um cookie chamado 'sessao' e recarrega a página: entra como o colega sem o código. Se a vítima for o dono, ganha a tela Usuários.
7. **O que pode acontecer:** demonstrado — Demonstrado em teste local com segredo sintético: um token gerado exatamente como gravarTemporario('pre_sessao', {uid}) passa na mesma verificação de lerToken (resultado: aceito, uid=usuario-canario). Não foi testado contra o site em execução. Potencial — Tomada de qualquer conta que dependa da segunda etapa, inclusive a do dono: ver e editar fichas, mesas e usuários, redefinir a segurança de outros.
8. **Por que recebeu este nível:** ALTA, e não CRÍTICA, porque o atacante precisa saber a senha da vítima (a do grupo ou a própria). Também não é MÉDIA: dentro do grupo essa senha é conhecida por todos, a exploração não exige interação da vítima e anula por completo um controle de segurança. Sobe para CRÍTICA se a conta do dono continuar usando a senha do grupo. Cai para MÉDIA se todos tiverem senha própria forte e única.
9. **Como corrigir:** Em lerToken, exigir um claim de tipo exclusivo da sessão, por exemplo typ='sessao' ou aud='sessao', e rejeitar tokens que tenham 'proposito'. Melhor ainda: derivar chaves diferentes por finalidade a partir de SESSION_SECRET (HKDF com rótulos 'sessao' e 'temporario'). Isso invalida sessões antigas, então avise o grupo que todos precisarão entrar de novo.
10. **Como confirmar a correção:** Teste unitário: o token de gravarTemporario('pre_sessao') deve dar null em lerToken; o de desafio_chave também; o de criarSessao deve funcionar. Teste manual: copiar pre_sessao para 'sessao' deve levar ao /login.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** sessao.ts:24-25 → `jwtVerify(token, chave(), { algorithms: ["HS256"] }); return typeof payload.uid === "string" ? { uid: payload.uid } : null;` · temporarios.ts:185 → `new SignJWT({ ...dados, proposito })` com a mesma chave() derivada de SESSION_SECRET · actions.ts:59 → `gravarTemporario("pre_sessao", { uid: usuario.id })`.
- **Causa-raiz:** Tokens de finalidades diferentes compartilham chave e formato, sem separação de tipo ou audiência (token confusion).
- **Exemplo de correção:**

```ts
// sessao.ts
const { payload } = await jwtVerify(token, chaveSessao(), { algorithms: ["HS256"], audience: "sessao" });
// criarSessao: new SignJWT({ uid }).setAudience("sessao")...
// temporarios.ts: .setAudience(proposito) e jwtVerify(..., { audience: proposito })
```

- **Risco residual:** Baixo depois da correção. As sessões emitidas antes dela deixam de valer, o que é o comportamento desejado.

---

## AUD-002 — Senha do grupo autentica como qualquer usuário sem senha própria, inclusive o dono

| Campo | Valor |
|---|---|
| Severidade | **ALTA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | CURTO (até 7 dias) |
| Responsável sugerido | Dono do site / produto |
| Onde | `site/src/lib/auth/senha.ts:130-133 (senhaDoUsuarioConfere); site/src/app/login/actions.ts:42-55` |
| CWE | CWE-287 (Improper Authentication); CWE-1391 (Use of Weak Credentials), aplicável por analogia |
| OWASP Top 10:2025 | A07 Authentication Failures; A06 Insecure Design |
| OWASP API 2023 | API2 Broken Authentication |
| ASVS 5.0 | V6 Authentication (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:L/SC:N/SI:N/SA:N (vetor proposto; 'PR:L' representa saber a senha do grupo)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O login é nome cadastrado + senha do grupo. Quem conhece a senha do grupo entra na conta de qualquer pessoa que ainda não criou uma senha própria, inclusive na conta 'dono'.
2. **Onde está:** `site/src/lib/auth/senha.ts:130-133 (senhaDoUsuarioConfere); site/src/app/login/actions.ts:42-55`
3. **Como deveria funcionar:** Cada pessoa deveria provar que é ela mesma com algo só dela. A senha compartilhada poderia, no máximo, servir para o primeiro acesso, e logo em seguida o site exigiria uma senha própria.
4. **O que está acontecendo:** senhaDoUsuarioConfere usa a senha própria se existir; senão, compara com SENHA_GRUPO. Os nomes de usuário não são segredo: aparecem nas mesas, no Escudo e nos tokens do mapa. O site não obriga ninguém a criar senha própria, nem o dono.
5. **Por que isso é uma brecha:** A identidade de cada amigo, e com ela a regra de que só o mestre vê a ficha do seu jogador, depende de ninguém do grupo se passar por outro. Com a mesma senha para todos, essa regra protege contra estranhos, mas não contra membros do grupo. A conta 'dono' tem funções extras (cadastrar e remover usuários, redefinir a segurança deles).
   - Sequência causal: Nome visível na mesa + senha do grupo → senhaDoGrupoConfere = verdadeiro → criarSessao(uid da vítima) → acesso total à conta da vítima.
6. **Como alguém poderia abusar:** Um amigo curioso entra como o mestre de outra mesa para ler as fichas privadas dos jogadores, ou entra como 'dono' e remove ou recadastra usuários.
7. **O que pode acontecer:** demonstrado — Comportamento confirmado pela leitura do código. Não foi executado contra o site. Potencial — Quebra da privacidade das fichas, perda de dados (personagens e mesas apagados pela conta da vítima) e controle administrativo do site.
8. **Por que recebeu este nível:** ALTA porque alcança a conta administrativa sem interação da vítima. Não é CRÍTICA porque exige ser do grupo (saber a senha) e porque o modelo foi uma decisão consciente para um grupo pequeno de amigos. Sobe se a senha do grupo vazar para fora (por exemplo, um print no Discord). Cai para BAIXA quando todos, e no mínimo o dono, tiverem senha própria.
9. **Como corrigir:** (1) Imediato: o dono cria a senha própria em Conta → Segurança e ativa a verificação em duas etapas, depois de corrigir AUD-001. (2) No código: na produção, recusar a senha do grupo para o papel 'dono'. Para os demais, depois do login com a senha do grupo, levar a uma tela obrigatória de criação de senha própria antes de liberar o site (um campo 'precisaTrocarSenha' em seguranca).
10. **Como confirmar a correção:** Teste: o dono com senhaHash nulo não consegue entrar com SENHA_GRUPO em NODE_ENV=production. Um usuário sem senha própria que entra com a senha do grupo é redirecionado para /conta e não consegue chamar outras ações até criar a sua.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** senha.ts:131-132 → `return senhaHash ? conferirHashSenha(tentativa, senhaHash) : senhaDoGrupoConfere(tentativa);` · actions.ts:46-49: o dono é criado automaticamente pelo nome em DONO_USUARIO.
- **Causa-raiz:** Credencial compartilhada usada como fator único de identidade individual.
- **Exemplo de correção:**

```ts
if (!senhaHash && usuario.papel === "dono" && process.env.NODE_ENV === "production") return false;
```

- **Risco residual:** Médio enquanto houver contas usando a senha do grupo.

---

## AUD-003 — Limite de tentativas de login usa o IP informado pelo próprio cliente

| Campo | Valor |
|---|---|
| Severidade | **MÉDIA** |
| Status | PROVÁVEL |
| Confiança | média |
| Prazo | CURTO (até 7 dias) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/app/login/actions.ts:26-28 (ipDaRequisicao); site/src/lib/auth/senha.ts:150-165` |
| CWE | CWE-307 (Improper Restriction of Excessive Authentication Attempts); CWE-348 (Use of Less Trusted Source) |
| OWASP Top 10:2025 | A07 Authentication Failures |
| OWASP API 2023 | API4 Unrestricted Resource Consumption; API2 |
| ASVS 5.0 | V6 Authentication (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:N/VC:L/VI:L/VA:L/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O bloqueio de 8 erros por minuto é contado pelo primeiro valor do cabeçalho X-Forwarded-For, que quem faz a requisição pode escrever como quiser.
2. **Onde está:** `site/src/app/login/actions.ts:26-28 (ipDaRequisicao); site/src/lib/auth/senha.ts:150-165`
3. **Como deveria funcionar:** O contador deveria usar um IP em que o servidor confia, o que o túnel ou proxy realmente viu, e contar também por conta, para que trocar de IP não zere o limite.
4. **O que está acontecendo:** ipDaRequisicao() pega `x-forwarded-for.split(',')[0]`. Pela documentação pública da Cloudflare, quando o cliente já manda um X-Forwarded-For, ela acrescenta o IP verdadeiro no fim, então o primeiro valor continua sendo o inventado. Não há limite por conta, e o mapa de erros em memória cresce sem limpeza das chaves.
5. **Por que isso é uma brecha:** Com um valor novo de X-Forwarded-For a cada tentativa, o limite nunca é atingido. Isso permite testar muitas senhas próprias (mínimo de 8 caracteres) e muitos códigos de 6 dígitos (a chave do limite do código também usa o IP). Cada IP inventado deixa uma entrada no mapa, o que pode encher a memória do servidor no seu PC.
   - Sequência causal: Cabeçalho controlado pelo cliente → usado como chave do limite → contador sempre zerado → tentativas sem limite de senha e de código.
6. **Como alguém poderia abusar:** Um script de fora do grupo, com o endereço do túnel, tenta senhas comuns para os nomes que aparecem no site, mudando o X-Forwarded-For a cada pedido.
7. **O que pode acontecer:** demonstrado — Não demonstrado. O código foi confirmado; o comportamento da Cloudflare com um X-Forwarded-For já presente não foi testado (vem da documentação, não de teste). Potencial — Adivinhar senhas próprias fracas, gastar CPU com o scrypt de cada tentativa e aumentar o uso de memória.
8. **Por que recebeu este nível:** MÉDIA: a senha do grupo de produção tem 27 caracteres aleatórios, então adivinhá-la é inviável, e por isso não é ALTA. Senhas próprias de 8 caracteres e o custo de CPU e memória tornam o problema real, por isso não é BAIXA. Sobe se alguém usar uma senha própria fraca. Cai se o limite passar a usar cf-connecting-ip e a contar também por conta.
9. **Como corrigir:** Atrás do túnel da Cloudflare, ler `cf-connecting-ip`; sem túnel, usar o IP do socket. Somar um limite por nome normalizado (por exemplo, 10 erros por 15 minutos, com espera crescente) e limpar periodicamente as chaves vencidas do mapa.
10. **Como confirmar a correção:** Teste: 9 tentativas erradas com X-Forwarded-For diferentes e o mesmo cf-connecting-ip → a 9ª deve ser bloqueada. 11 erros para o mesmo nome vindos de IPs diferentes → bloqueado.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** actions.ts:27 → `(await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local"`; senha.ts:152 `const erros = new Map<string, number[]>()` sem remoção de chaves.
- **Causa-raiz:** Confiança em um cabeçalho de proxy sem saber qual proxy é confiável; limite só por origem.
- **Exemplo de correção:**

```ts
const h = await headers();
const ip = h.get("cf-connecting-ip") ?? "local";
const chaves = [ip, `nome:${normalizarNome(nome)}`];
```

- **Risco residual:** Baixo com o limite por conta e a senha do grupo forte.

---

## AUD-004 — Sessões de 30 dias não podem ser revogadas (sair, trocar a senha ou redefinir não derruba outros aparelhos)

| Campo | Valor |
|---|---|
| Severidade | **MÉDIA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | MÉDIO (até 30 dias) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/lib/auth/sessao.ts:11,31-50; site/src/app/(app)/conta/actions.ts:50-63; site/src/app/(app)/usuarios/actions.ts:48` |
| CWE | CWE-613 (Insufficient Session Expiration) |
| OWASP Top 10:2025 | A07 Authentication Failures |
| OWASP API 2023 | API2 Broken Authentication |
| ASVS 5.0 | V7 Session Management (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:P/PR:L/UI:N/VC:L/VI:L/VA:N/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O login cria um bilhete assinado que vale por 30 dias e não fica registrado no servidor. 'Sair' só apaga o cookie daquele navegador.
2. **Onde está:** `site/src/lib/auth/sessao.ts:11,31-50; site/src/app/(app)/conta/actions.ts:50-63; site/src/app/(app)/usuarios/actions.ts:48`
3. **Como deveria funcionar:** Trocar a senha, ativar a verificação em duas etapas ou o dono usar 'redefinir segurança' deveria encerrar as sessões abertas em outros aparelhos. O usuário também deveria poder sair de todos.
4. **O que está acontecendo:** criarSessao assina {uid} com validade de 30 dias. lerToken não consulta nenhuma versão ou lista de sessões. A única revogação existente é apagar o usuário, porque a camada de acesso o busca no banco a cada pedido.
5. **Por que isso é uma brecha:** Se alguém entrou na sua conta (por exemplo, pela AUD-001 ou pela AUD-002), trocar a senha não o expulsa: ele continua dentro por até 30 dias.
   - Sequência causal: Sessão obtida indevidamente → vítima troca a senha → token antigo continua válido (sem versão) → o invasor segue com acesso.
6. **Como alguém poderia abusar:** Um amigo entrou como você num computador compartilhado. Você cria uma senha própria, mas a sessão dele continua aberta.
7. **O que pode acontecer:** demonstrado — Confirmado pela leitura: não existe nenhum campo de versão de sessão, nem lista de sessões. Potencial — Acesso continuado à conta por até 30 dias depois do incidente.
8. **Por que recebeu este nível:** MÉDIA: precisa de uma sessão roubada antes, por isso não é ALTA, mas anula a resposta normal a um incidente, por isso não é BAIXA. Sobe junto com AUD-001 e AUD-002 sem correção. Cai com uma versão de sessão e validade menor.
9. **Como corrigir:** Adicionar `versaoSessao` (um número) em seguranca. Colocá-la no token e conferir em usuarioAtual(). Incrementá-la em trocarSenha, voltarParaSenhaDoGrupo, confirmarDuasEtapas, desativarDuasEtapas, removerChave, redefinirSeguranca e num botão 'Sair de todos os aparelhos'. Reduzir a validade para 7 a 14 dias, com renovação durante o uso.
10. **Como confirmar a correção:** Teste: sessão A criada → trocarSenha → token A rejeitado; token novo aceito.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** sessao.ts:11 `DURACAO_MS = 30 * 24 * 60 * 60 * 1000`; sessao.ts:48-50: encerrarSessao só faz `cookies().delete`.
- **Causa-raiz:** Sessão sem estado no servidor e sem mecanismo de invalidação.
- **Exemplo de correção:**

```ts
new SignJWT({ uid, v: seguranca.versaoSessao })
// usuarioAtual: if (token.v !== seguranca.versaoSessao) return null;
```

- **Risco residual:** Baixo.

---

## AUD-005 — Ativar 2FA, cadastrar chave de acesso e mudar e-mail não pedem a senha de novo

| Campo | Valor |
|---|---|
| Severidade | **MÉDIA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | CURTO (até 7 dias) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/app/(app)/conta/actions.ts:76-140 (salvarEmail, iniciarDuasEtapas, confirmarDuasEtapas, iniciarCadastroDeChave, finalizarCadastroDeChave, removerChave)` |
| CWE | CWE-287 (Improper Authentication) — falta de reautenticação para função sensível |
| OWASP Top 10:2025 | A07 Authentication Failures; A01 Broken Access Control |
| OWASP API 2023 | API2 Broken Authentication |
| ASVS 5.0 | V6 Authentication (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:P/PR:L/UI:N/VC:L/VI:H/VA:L/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** Com qualquer sessão aberta, dá para cadastrar uma chave de acesso nova ou ligar a verificação em duas etapas na conta sem digitar a senha atual.
2. **Onde está:** `site/src/app/(app)/conta/actions.ts:76-140 (salvarEmail, iniciarDuasEtapas, confirmarDuasEtapas, iniciarCadastroDeChave, finalizarCadastroDeChave, removerChave)`
3. **Como deveria funcionar:** Ações que mudam como a conta é acessada deveriam pedir a senha atual (ou um login recente, de menos de 10 minutos) e avisar o dono da conta.
4. **O que está acontecendo:** trocarSenha e voltarParaSenhaDoGrupo conferem a senha atual, o que está correto. Já confirmarDuasEtapas, finalizarCadastroDeChave, removerChave e salvarEmail só exigem a sessão. O login com chave de acesso não pede o código de 6 dígitos.
5. **Por que isso é uma brecha:** Quem entrou uma vez na conta, mesmo que por pouco tempo, pode deixar uma chave de acesso própria como porta dos fundos. Essa chave continua funcionando depois que a vítima cria uma senha própria. Também pode ativar a verificação em duas etapas com o autenticador dele, e aí a vítima fica trancada para fora até o dono redefinir.
   - Sequência causal: Sessão da vítima (AUD-002) → finalizarCadastroDeChave sem pedir a senha → nova chave de acesso → login com a chave sem código → acesso que sobrevive à troca de senha.
6. **Como alguém poderia abusar:** Um amigo entra como você com a senha do grupo e cadastra o celular dele como chave de acesso. Semanas depois você cria uma senha própria, mas ele continua entrando com a digital dele.
7. **O que pode acontecer:** demonstrado — Confirmado pela leitura do código; não executado. Potencial — Acesso que sobrevive à troca de senha e à verificação em duas etapas, ou bloqueio da conta da vítima.
8. **Por que recebeu este nível:** MÉDIA: exige uma sessão já obtida. Não é BAIXA porque cria persistência e desvia de controles futuros. Sobe junto com AUD-002 sem correção. Cai quando houver reautenticação e a lista de chaves de acesso ficar visível para o dono da conta.
9. **Como corrigir:** Pedir a senha atual (ou guardar um 'reautenticadoEm' de menos de 10 minutos) em confirmarDuasEtapas, finalizarCadastroDeChave, removerChave, desativarDuasEtapas e salvarEmail. Depois de cadastrar uma chave, incrementar a versão da sessão (AUD-004) e registrar o evento.
10. **Como confirmar a correção:** Teste: finalizarCadastroDeChave sem senha recente → erro; com a senha confirmada há 2 minutos → sucesso.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** conta/actions.ts:97-104 (confirmarDuasEtapas) e 124-133 (finalizarCadastroDeChave): apenas `exigirUsuario()`; login/actions.ts:97: 'Chave de acesso já vale como duas etapas'.
- **Causa-raiz:** Ausência de reautenticação para mudanças de credencial.
- **Exemplo de correção:**

```ts
if (!(await senhaDoUsuarioConfere(usuario.id, String(formData.get("atual") ?? "")))) return { erro: "Confirme a sua senha." };
```

- **Risco residual:** Baixo.

---

## AUD-006 — Bônus 'só o mestre' e limites da ficha são aplicados só na tela

| Campo | Valor |
|---|---|
| Severidade | **MÉDIA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | MÉDIO (até 30 dias) |
| Responsável sugerido | Backend / fichas |
| Onde | `site/src/components/ficha/FichaVisual.tsx:610,719 (bonusTravado na interface) × site/src/app/(app)/personagens/actions.ts:52-69 (salvarPersonagem) e site/src/lib/personagens/validacao.ts (esquemaValores)` |
| CWE | CWE-602 (Client-Side Enforcement of Server-Side Security) |
| OWASP Top 10:2025 | A01 Broken Access Control; A06 Insecure Design |
| OWASP API 2023 | API3 Broken Object Property Level Authorization |
| ASVS 5.0 | V2 Validation and Business Logic / V8 Authorization (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:N/PR:L/UI:N/VC:N/VI:L/VA:N/SC:N/SI:L/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O jogador não vê o campo de bônus travado como editável, mas o servidor aceita qualquer valor para `<atributo>__bonus` vindo do dono da ficha.
2. **Onde está:** `site/src/components/ficha/FichaVisual.tsx:610,719 (bonusTravado na interface) × site/src/app/(app)/personagens/actions.ts:52-69 (salvarPersonagem) e site/src/lib/personagens/validacao.ts (esquemaValores)`
3. **Como deveria funcionar:** O servidor deveria saber quem é o mestre e recusar, para o jogador, as chaves de bônus dos blocos marcados com 'bonusSoMestre'. Também deveria limitar os valores ao mínimo e máximo do sistema.
4. **O que está acontecendo:** A trava existe só em FichaVisual (`bonusTravado={travado || (bloco.bonusSoMestre && !mestre)}`). salvarPersonagem valida apenas o formato dos valores (texto ou número, chaves válidas) e mescla tudo, sem consultar a definição do sistema nem o papel.
5. **Por que isso é uma brecha:** Tudo que está no navegador pode ser mudado pelo usuário: basta chamar a ação do servidor pelo DevTools com outro valor. Como o combate calcula os totais no servidor a partir desses valores, um bônus forjado entra nas rolagens oficiais da mesa.
   - Sequência causal: Valor `forca__bonus: 50` enviado pelo jogador → salvarPersonagem só confere o formato → valor gravado → calcularFicha soma o bônus → rolagens do combate com +50.
6. **Como alguém poderia abusar:** Um jogador aumenta o próprio bônus de atributo pelo console do navegador antes de uma luta.
7. **O que pode acontecer:** demonstrado — Confirmado pela leitura: não existe referência a bonusSoMestre no servidor (grep só encontra a interface e a definição). Potencial — Integridade do jogo: atributos e bônus trapaceados, sem efeito em contas ou dados de outras pessoas.
8. **Por que recebeu este nível:** MÉDIA pelo impacto direto na regra central do site (o mestre controla os bônus) e por ser trivial de explorar. Não é ALTA porque não expõe dados nem contas. Cai para BAIXA se o grupo considerar trapaça aceitável. Sobe se algum valor da ficha passar a controlar permissões.
9. **Como corrigir:** Em salvarPersonagem: carregar o sistema, calcular o papel (já existe em personagemEditavel) e, se o usuário não for mestre, remover ou recusar as chaves `${chave}__bonus` dos blocos com bonusSoMestre. Prender números em min/max dos blocos. Escrever essa lógica numa função pura (por exemplo, em lib/personagens/) com testes.
10. **Como confirmar a correção:** Teste: o dono-jogador envia forca__bonus → recusado ou ignorado; o mestre da mesa envia → aceito; um atributo acima do max → preso no limite.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** grep 'bonusSoMestre' → somente definicao.ts, EditoresRegras.tsx e FichaVisual.tsx; actions.ts:60 `valores: { ...personagem.valores, ...lida.data.valores }`.
- **Causa-raiz:** Regra de negócio implementada só no cliente.
- **Exemplo de correção:**

```ts
const valores = filtrarValoresPorPapel(sistema.definicao, lida.data.valores, { mestre });
```

- **Risco residual:** Baixo.

---

## AUD-007 — Sem backup do banco local; segredos de 2FA guardados em texto puro no disco

| Campo | Valor |
|---|---|
| Severidade | **MÉDIA** |
| Status | CONFIRMADO |
| Confiança | média |
| Prazo | CURTO (até 7 dias) |
| Responsável sugerido | Dono do site / operação |
| Onde | `site/src/lib/db/index.ts (BANCO_LOCAL=1); site/.dados-dev/banco.json; ferramentas/hospedar.ps1:31` |
| CWE | CWE-312 (Cleartext Storage of Sensitive Information) para os segredos TOTP; ausência de backup (operacional) |
| OWASP Top 10:2025 | A02 Security Misconfiguration; A04 Cryptographic Failures |
| OWASP API 2023 | — |
| ASVS 5.0 | V14 Data Protection / V11 Cryptography (requisito exato não verificado) |
| CVSS v4.0 | `N/A (risco operacional e de disponibilidade)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** Com o site hospedado no PC, todas as fichas, mesas, mapas e contas ficam num único arquivo banco.json, sem cópia automática. Ali também ficam os segredos dos apps autenticadores, em texto puro.
2. **Onde está:** `site/src/lib/db/index.ts (BANCO_LOCAL=1); site/.dados-dev/banco.json; ferramentas/hospedar.ps1:31`
3. **Como deveria funcionar:** Deveria haver cópias periódicas, de preferência diárias e guardadas fora do disco principal, com um teste de restauração. Os segredos de 2FA deveriam ser cifrados com uma chave guardada fora do banco.
4. **O que está acontecendo:** Não foi encontrado no repositório nenhum mecanismo de backup. O script de hospedagem só liga o servidor. totpSegredo é gravado como foi gerado. A senha própria usa scrypt, o que está correto.
5. **Por que isso é uma brecha:** Um arquivo corrompido (por exemplo, o PC desligado no meio de uma gravação), um disco com defeito ou um engano apagam a campanha inteira. Quem copiar o arquivo leva junto o segundo fator de todos.
   - Sequência causal: Arquivo único → falha ou exclusão → nenhuma cópia → perda total. Ou: cópia do arquivo → segredos TOTP legíveis → segunda etapa de todos anulada.
6. **Como alguém poderia abusar:** Não é preciso um atacante: uma queda de energia durante a gravação já basta. Num PC compartilhado, outra pessoa pode copiar o arquivo.
7. **O que pode acontecer:** demonstrado — Ausência de backup confirmada no repositório. Não foi verificado se existe backup externo no PC (por exemplo, OneDrive). Potencial — Perda de todos os dados do grupo e exposição dos segundos fatores.
8. **Por que recebeu este nível:** MÉDIA: o impacto é alto (perda total), mas depende de falha ou de acesso físico, e o arquivo não é exposto pela rede. Cai para BAIXA com backup diário testado. Sobe se o PC for compartilhado.
9. **Como corrigir:** Ao iniciar o hospedar.ps1, copiar banco.json para backups\banco-AAAA-MM-DD.json e manter os últimos 14. Opcionalmente, agendar uma cópia para outro disco. Cifrar totpSegredo com AES-256-GCM usando uma chave derivada de um segredo próprio do ambiente (não o banco). Ligar o servidor só em 127.0.0.1 (`next start -H 127.0.0.1`), porque o túnel já acessa o site localmente.
10. **Como confirmar a correção:** Restaurar uma cópia num diretório de teste e entrar no site. Ler banco.json e confirmar que totpSegredo não aparece legível.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** hospedar.ps1:31 inicia `next start -p 3000` sem -H (escuta em todas as interfaces) e sem passo de cópia; tipos/segurança guardam totpSegredo como texto.
- **Causa-raiz:** Hospedagem local sem plano de continuidade nem cifragem de segredos.
- **Exemplo de correção:**

```ts
Copy-Item .dados-dev\banco.json ("backups\banco-" + (Get-Date -Format yyyy-MM-dd) + ".json")
```

- **Risco residual:** Baixo.

---

## AUD-008 — Origens aceitas pelas ações do servidor incluem qualquer túnel *.trycloudflare.com

| Campo | Valor |
|---|---|
| Severidade | **BAIXA** |
| Status | PROVÁVEL |
| Confiança | baixa |
| Prazo | MÉDIO (até 30 dias) |
| Responsável sugerido | Backend / configuração |
| Onde | `site/next.config.ts:11 (experimental.serverActions.allowedOrigins)` |
| CWE | CWE-352 (Cross-Site Request Forgery) |
| OWASP Top 10:2025 | A02 Security Misconfiguration; A01 |
| OWASP API 2023 | API8 Security Misconfiguration |
| ASVS 5.0 | V3 Web Frontend Security / V4 API and Web Service (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:H/AT:P/PR:N/UI:A/VC:N/VI:L/VA:N/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** A lista de origens confiáveis para as ações do servidor aceita qualquer subdomínio de trycloudflare.com, e qualquer pessoa consegue criar um desses de graça.
2. **Onde está:** `site/next.config.ts:11 (experimental.serverActions.allowedOrigins)`
3. **Como deveria funcionar:** Só o endereço do próprio site deveria ser aceito como origem.
4. **O que está acontecendo:** O Next.js confere o cabeçalho Origin das ações do servidor como proteção contra CSRF (Cross-Site Request Forgery: outro site faz o seu navegador agir no site em que você está logado). O curinga amplia essa lista para túneis de terceiros.
5. **Por que isso é uma brecha:** Se trycloudflare.com não estiver na Public Suffix List, dois túneis contam como o 'mesmo site' para o navegador. Nesse caso o cookie SameSite=Lax é enviado e a origem é aceita, e uma página de outro túnel poderia disparar ações na conta do visitante. Se estiver na lista, o cookie Lax não vai em POST entre sites e o ataque falha.
   - Sequência causal: Página em outro túnel → POST de ação do servidor com Origin aceito pelo curinga → cookie de sessão enviado (só se for 'mesmo site') → ação executada como a vítima.
6. **Como alguém poderia abusar:** Um link enviado no grupo abre uma página num túnel de terceiro que tenta mover tokens ou apagar um personagem do visitante.
7. **O que pode acontecer:** demonstrado — Não demonstrado. A configuração foi confirmada; a situação de trycloudflare.com na Public Suffix List não foi verificada (sem acesso à rede autorizado). Potencial — Ações indesejadas na conta de quem abriu o link.
8. **Por que recebeu este nível:** BAIXA: depende de uma condição não verificada, de a vítima abrir um link e de o atacante conhecer os ids de ações e objetos. Sobe para MÉDIA se a lista não contiver trycloudflare.com. Some com um host fixo.
9. **Como corrigir:** Trocar o curinga pelo host exato: usar um túnel com nome (domínio próprio, endereço fixo) ou ler o host de uma variável de ambiente no next.config.ts, por exemplo `allowedOrigins: process.env.SITE_HOST ? [process.env.SITE_HOST] : []`, e preencher a variável no hospedar.ps1. Confirmar com teste que a configuração é lida no `next start`.
10. **Como confirmar a correção:** Teste dinâmico local: um POST de ação do servidor com Origin https://outro.trycloudflare.com deve ser rejeitado.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** next.config.ts:11 → `allowedOrigins: ["*.trycloudflare.com"]`; sessao.ts:42 `sameSite: "lax"`.
- **Causa-raiz:** Allowlist de origem com curinga sobre um domínio compartilhado.
- **Exemplo de correção:**

```ts
allowedOrigins: process.env.SITE_HOST ? [process.env.SITE_HOST] : [],
```

- **Risco residual:** Baixo.

---

## AUD-009 — Sem cabeçalhos de segurança (CSP, proteção contra iframe, nosniff, Referrer-Policy)

| Campo | Valor |
|---|---|
| Severidade | **BAIXA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | MÉDIO (até 30 dias) |
| Responsável sugerido | Frontend / configuração |
| Onde | `site/next.config.ts (sem headers()); nenhum cabeçalho definido em site/src/proxy.ts` |
| CWE | CWE-1021 (Improper Restriction of Rendered UI Layers); CWE-693 (Protection Mechanism Failure) |
| OWASP Top 10:2025 | A02 Security Misconfiguration |
| OWASP API 2023 | API8 Security Misconfiguration |
| ASVS 5.0 | V3 Web Frontend Security (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:P/PR:N/UI:A/VC:N/VI:L/VA:N/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O site não manda os cabeçalhos que dizem ao navegador 'não me coloque dentro de outro site', 'só rode os meus scripts' e 'não adivinhe o tipo de arquivo'.
2. **Onde está:** `site/next.config.ts (sem headers()); nenhum cabeçalho definido em site/src/proxy.ts`
3. **Como deveria funcionar:** As respostas deveriam incluir Content-Security-Policy com frame-ancestors 'none', X-Content-Type-Options: nosniff, Referrer-Policy: same-origin, Permissions-Policy, e desligar o X-Powered-By.
4. **O que está acontecendo:** O next.config.ts não define headers() e o proxy.ts só redireciona para o login.
5. **Por que isso é uma brecha:** Sem frame-ancestors, outro site pode carregar o seu mapa num iframe invisível e induzir cliques (clickjacking). Sem CSP, um XSS futuro (hoje não encontrado) teria efeito total.
   - Sequência causal: Página externa → iframe do site logado → clique induzido → ação do mapa ou do combate executada.
6. **Como alguém poderia abusar:** Uma página com um botão 'clique para ganhar' por cima do botão de apagar desenho do mapa.
7. **O que pode acontecer:** demonstrado — Ausência dos cabeçalhos confirmada no código; as respostas reais não foram observadas. Potencial — Cliques induzidos e menos defesa em profundidade contra XSS.
8. **Por que recebeu este nível:** BAIXA: é defesa em profundidade. Não foi encontrado XSS e o clickjacking exige interação e preparo. Sobe se um XSS for encontrado.
9. **Como corrigir:** Adicionar `poweredByHeader: false` e `async headers()` no next.config.ts com frame-ancestors 'none', nosniff, Referrer-Policy e uma CSP. Com Cache Components ligado, começar em Report-Only. Imagens precisam de `img-src 'self' data: https:`.
10. **Como confirmar a correção:** Abrir o site num iframe de teste local → bloqueado. Conferir os cabeçalhos com curl -I no localhost.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** next.config.ts:3-23 não possui `headers` nem `poweredByHeader`.
- **Causa-raiz:** Configuração padrão do framework.
- **Exemplo de correção:**

```ts
poweredByHeader: false,
async headers() { return [{ source: "/:path*", headers: [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" } ] }]; }
```

- **Risco residual:** Baixo.

---

## AUD-010 — Imagens por link https externo revelam o IP de quem abre a ficha ou a mesa

| Campo | Valor |
|---|---|
| Severidade | **BAIXA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | ESTRATÉGICO (até 90 dias) |
| Responsável sugerido | Frontend / produto |
| Onde | `site/src/lib/personagens/validacao.ts:106-112 (esquemaRetrato); site/src/app/(app)/conta/actions.ts:27-35 (avatarUrl); site/src/lib/mesas/mapa.ts:24-27,98` |
| CWE | CWE-359 (Exposure of Private Personal Information to an Unauthorized Actor) |
| OWASP Top 10:2025 | A06 Insecure Design |
| OWASP API 2023 | API10 Unsafe Consumption of APIs (parcial) |
| ASVS 5.0 | V14 Data Protection (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:N/PR:L/UI:P/VC:L/VI:N/VA:N/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** Avatares, retratos, banners e imagens de token aceitam qualquer link https, e o navegador de quem vê a página busca a imagem direto nesse servidor externo.
2. **Onde está:** `site/src/lib/personagens/validacao.ts:106-112 (esquemaRetrato); site/src/app/(app)/conta/actions.ts:27-35 (avatarUrl); site/src/lib/mesas/mapa.ts:24-27,98`
3. **Como deveria funcionar:** Imagens de terceiros deveriam ser enviadas como arquivo (o site já reduz e guarda como data:) ou passar por um servidor intermediário do próprio site.
4. **O que está acontecendo:** Os esquemas aceitam `^https://\S+$` ou data:image/(webp|png|jpeg). SVG e javascript: são recusados, o que está correto.
5. **Por que isso é uma brecha:** O dono do servidor externo vê o IP, o horário e o navegador de cada amigo que abre a mesa, o que dá para descobrir a localização aproximada de cada um.
   - Sequência causal: Link de imagem controlado → gravado → mostrado aos outros → navegadores buscam no servidor externo → registro dos IPs.
6. **Como alguém poderia abusar:** Um participante põe no token um link de imagem do próprio servidor e descobre a cidade de cada jogador.
7. **O que pode acontecer:** demonstrado — Validação confirmada pela leitura. Potencial — Exposição de IP e de hábitos de acesso dentro do grupo.
8. **Por que recebeu este nível:** BAIXA: o atacante precisa ser do grupo e o dado exposto é limitado. Sobe se a mesa tiver visitantes de fora do grupo.
9. **Como corrigir:** Aceitar só data: (upload) ou adicionar `referrerPolicy="no-referrer"` nas <img>/<image> e avisar na interface que links externos revelam o IP. A longo prazo, um proxy de imagens.
10. **Como confirmar a correção:** Teste de esquema: um https:// externo deve ser recusado, ou a interface deve mostrar o aviso.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** validacao.ts:110 → `/^https:\/\/\S+$/.test(v) || /^data:image\/(webp|png|jpeg);base64,.../`.
- **Causa-raiz:** Conteúdo de terceiros carregado diretamente pelo navegador dos outros usuários.
- **Exemplo de correção:**

```ts
<img src={url} referrerPolicy="no-referrer" />
```

- **Risco residual:** Baixo.

---

## AUD-011 — Histórico de rolagens aceita resultados de dados enviados pelo navegador

| Campo | Valor |
|---|---|
| Severidade | **BAIXA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | ESTRATÉGICO (até 90 dias) |
| Responsável sugerido | Backend / rolagens |
| Onde | `site/src/app/(app)/rolagens/actions.ts:20-40 (registrarRolagem)` |
| CWE | CWE-602 (Client-Side Enforcement of Server-Side Security) |
| OWASP Top 10:2025 | A08 Software or Data Integrity Failures |
| OWASP API 2023 | API6 Unrestricted Access to Sensitive Business Flows |
| ASVS 5.0 | V2 Validation and Business Logic (requisito exato não verificado) |
| CVSS v4.0 | `CVSS:4.0/AV:N/AC:L/AT:N/PR:L/UI:N/VC:N/VI:L/VA:N/SC:N/SI:N/SA:N (vetor proposto)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** As rolagens feitas na ficha fora do mapa são sorteadas no navegador, e o servidor só grava o resultado que recebe.
2. **Onde está:** `site/src/app/(app)/rolagens/actions.ts:20-40 (registrarRolagem)`
3. **Como deveria funcionar:** O servidor deveria sortear os dados (como já faz no combate) e gravar o resultado que ele mesmo calculou.
4. **O que está acontecendo:** registrarRolagem confere apenas a coerência (cada dado entre 1 e o número de lados, o escolhido presente na lista), mas não a origem.
5. **Por que isso é uma brecha:** Pelo console, um jogador pode registrar só 20 naturais. As estatísticas e o histórico passam a mostrar sorte falsa.
   - Sequência causal: Resultado inventado → passa na validação de coerência → gravado em nome do usuário → estatísticas falsas.
6. **Como alguém poderia abusar:** Registrar uma sequência de críticos para 'provar' sorte ao grupo.
7. **O que pode acontecer:** demonstrado — Confirmado pela leitura. Potencial — Integridade do histórico e das estatísticas; o combate não é afetado, porque é sorteado no servidor.
8. **Por que recebeu este nível:** BAIXA: afeta só o histórico, não contas nem o combate oficial. Sobe se o histórico passar a ser usado para decidir algo no jogo.
9. **Como corrigir:** Mover o sorteio para a ação do servidor, que recebe a expressão e não o resultado, reutilizando o resolvedor de lib/dados.
10. **Como confirmar a correção:** Teste: chamar a ação com um resultado pronto → recusado.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** rolagens/actions.ts:24 `.refine((r) => r.dados.every((d) => d >= 1 && d <= r.lados) ...)` seguido de `db.registrarRolagem({...r, usuarioId})`.
- **Causa-raiz:** Fonte da verdade no cliente.
- **Exemplo de correção:**

```ts
const r = rolarNoServidor(expressaoValidada);
```

- **Risco residual:** Baixo.

---

## AUD-012 — Chave de acesso usa o endereço informado pelo cabeçalho Host quando SITE_URL está vazia (configuração atual do PC)

| Campo | Valor |
|---|---|
| Severidade | **BAIXA** |
| Status | CONFIRMADO |
| Confiança | média |
| Prazo | MÉDIO (até 30 dias) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/lib/auth/webauthn.ts:150-159 (origemEsperada); site/.env.production.local (SITE_URL vazio — só o tamanho foi verificado)` |
| CWE | CWE-346 (Origin Validation Error) |
| OWASP Top 10:2025 | A02 Security Misconfiguration; A07 |
| OWASP API 2023 | API8 Security Misconfiguration |
| ASVS 5.0 | V6 Authentication (requisito exato não verificado) |
| CVSS v4.0 | `N/A (defesa em profundidade)` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** Sem SITE_URL, o site deduz o próprio domínio a partir dos cabeçalhos X-Forwarded-Host/Host do pedido para conferir as chaves de acesso.
2. **Onde está:** `site/src/lib/auth/webauthn.ts:150-159 (origemEsperada); site/.env.production.local (SITE_URL vazio — só o tamanho foi verificado)`
3. **Como deveria funcionar:** O domínio esperado deveria ser fixo e configurado, nunca vindo do pedido.
4. **O que está acontecendo:** Na hospedagem local, SITE_URL está vazia (tamanho 0). O endereço do túnel gratuito muda toda vez que o site é ligado, então as chaves de acesso cadastradas param de funcionar na próxima vez.
5. **Por que isso é uma brecha:** Um valor que deveria ser fixo passa a depender de dado controlável pelo pedido. Hoje o abuso é limitado, porque a chave privada fica presa ao domínio em que foi cadastrada, mas a proteção contra phishing das chaves fica mais fraca de forma desnecessária. Também há um efeito prático: todas as chaves de acesso ficam inutilizáveis a cada novo endereço.
   - Sequência causal: Cabeçalho do pedido → rpID e origem esperados → validação da assinatura feita contra um valor controlável.
6. **Como alguém poderia abusar:** Não foi identificado um abuso direto que aproveite isso; o risco é de defesa em profundidade.
7. **O que pode acontecer:** demonstrado — Código e configuração confirmados. Potencial — Phishing de chaves de acesso mais fácil se surgir outro erro; chaves quebradas a cada reinício.
8. **Por que recebeu este nível:** BAIXA: nenhum caminho direto de exploração foi encontrado. Sobe se o servidor ficar atrás de um proxy que repasse X-Forwarded-Host do cliente sem filtrar.
9. **Como corrigir:** Usar um endereço fixo (túnel com nome ou Vercel), preencher SITE_URL e tornar SITE_URL obrigatória quando NODE_ENV=production. Enquanto o endereço mudar, esconder o cadastro de chaves de acesso.
10. **Como confirmar a correção:** Teste: com NODE_ENV=production e SITE_URL vazia, iniciar o cadastro de chave → erro claro.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** webauthn.ts:156 `const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";`
- **Causa-raiz:** Origem derivada de dado do pedido.
- **Exemplo de correção:**

```ts
if (!process.env.SITE_URL && process.env.NODE_ENV === "production") throw new Error("Defina SITE_URL.");
```

- **Risco residual:** Baixo.

---

## AUD-013 — Código de 6 dígitos pode ser reutilizado dentro da janela de validade

| Campo | Valor |
|---|---|
| Severidade | **INFORMATIVA** |
| Status | CONFIRMADO |
| Confiança | alta |
| Prazo | ESTRATÉGICO (até 90 dias) |
| Responsável sugerido | Backend / autenticação |
| Onde | `site/src/lib/auth/totp.ts:35 (window: 1, sem registro do último código usado)` |
| CWE | CWE-294 (Authentication Bypass by Capture-replay) |
| OWASP Top 10:2025 | A07 Authentication Failures |
| OWASP API 2023 | API2 |
| ASVS 5.0 | V6 Authentication (requisito exato não verificado) |
| CVSS v4.0 | `N/A` |

### Camada 1 — Entenda a brecha
1. **O que encontramos:** O mesmo código do autenticador vale por até cerca de 90 segundos e pode ser usado mais de uma vez.
2. **Onde está:** `site/src/lib/auth/totp.ts:35 (window: 1, sem registro do último código usado)`
3. **Como deveria funcionar:** Cada código deveria valer uma única vez: o servidor guarda o último intervalo de tempo aceito e recusa repetições.
4. **O que está acontecendo:** codigoTotpConfere valida com janela ±1 intervalo e não guarda nada.
5. **Por que isso é uma brecha:** Quem vê o código por cima do seu ombro e já tem a sua senha consegue entrar em seguida. Na prática isso é menos relevante que AUD-001, que pula o código inteiro.
   - Sequência causal: Código observado → reutilizado na janela → segunda etapa aceita.
6. **Como alguém poderia abusar:** Alguém olhando a tela durante a sessão de jogo presencial.
7. **O que pode acontecer:** demonstrado — Confirmado pela leitura. Potencial — Login indevido em uma janela curta.
8. **Por que recebeu este nível:** INFORMATIVA: exige a senha, ver o código e agir em segundos. Passa a BAIXA depois que AUD-001 for corrigida, por virar o elo restante.
9. **Como corrigir:** Guardar `totpUltimoPasso` em seguranca e recusar passos menores ou iguais a ele.
10. **Como confirmar a correção:** Teste: o mesmo código duas vezes → a segunda é recusada.

### Camada 2 — Detalhes técnicos
- **Evidência (redigida):** totp.ts:35 `validate({ token: limpo, window: 1 }) !== null`.
- **Causa-raiz:** Ausência de controle de reutilização.
- **Exemplo de correção:**

```ts
if (passo <= seguranca.totpUltimoPasso) return false;
```

- **Risco residual:** Muito baixo.
