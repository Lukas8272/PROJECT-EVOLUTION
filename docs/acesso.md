# Acesso ao site

## Como funciona
- Não existe "criar conta" aberto. **O dono do site cadastra os nomes de usuário** dos amigos (tela Usuários).
- No começo, todos entram com o **nome cadastrado + a senha do grupo** (`SENHA_GRUPO`, hoje `1234`).
- O dono (`DONO_USUARIO`) é criado automaticamente no primeiro acesso.
- Papéis: **dono** (cadastra usuários, redefine segurança) e **membro**. "Mestre" é por campanha.

## Segurança da conta (tela Conta → Segurança), desde 26/11/2026
Cada pessoa pode reforçar a própria conta. Tudo é opcional.

| Recurso | O que faz | Como é guardado |
|---|---|---|
| **Senha própria** | Substitui a senha do grupo *para aquela pessoa*: quem cria uma senha própria não entra mais com a do grupo | Hash **scrypt** com sal; a senha em si nunca é guardada |
| **E-mail** | Contato do dono e, no futuro, recuperação de senha | Texto; ainda **não verificado** (falta um serviço de envio de e-mail) |
| **Verificação em duas etapas** | Depois da senha, pede o código de 6 dígitos de um app autenticador | Segredo TOTP (padrão RFC 6238) |
| **Chaves de acesso (passkeys)** | Entrar com a digital, o rosto ou o PIN do computador/celular, sem senha | Só a **chave pública** (WebAuthn); a privada nunca sai do aparelho |

### Login, passo a passo
1. Nome + senha (a própria, se existir; senão a do grupo).
2. Se a pessoa ativou duas etapas → tela `/login/verificar` pede o código (um cookie assinado de 5 minutos guarda a etapa).
3. Ou: botão **Entrar com chave de acesso**, que dispensa nome, senha e código (o aparelho + digital/PIN já valem como duas etapas).

### Perdeu o acesso?
O dono usa **Redefinir segurança** na tela Usuários: apaga senha própria, duas etapas e chaves daquela pessoa, que volta a entrar com a senha do grupo e configura tudo de novo.

## Cuidados
- `SENHA_GRUPO` e `SESSION_SECRET` ficam em variáveis de ambiente, nunca no código.
- Limite de 8 tentativas erradas por minuto (login e código de duas etapas).
- Mudanças sensíveis pedem confirmação: senha atual para trocar a senha; código do app para desligar as duas etapas.
- Dados de segurança nunca vão para o navegador: as telas recebem só "sim/não" e nomes de aparelhos.
- Chaves de acesso dependem do endereço do site: em produção, defina `SITE_URL`. Uma chave criada em `localhost` não vale no site publicado (e vice-versa).
- Com a senha do grupo, quem souber o nome de alguém entra como essa pessoa. Por isso vale incentivar a senha própria ou as chaves.

## Pendências
- Verificar o e-mail e recuperar a senha por e-mail (precisa de serviço de envio, ex.: Resend).
- Códigos de recuperação para as duas etapas (hoje a recuperação é pelo dono).
- O segredo do 2FA é guardado em texto no banco (protegido pelo RLS sem acesso público); criptografar com uma chave do servidor é uma melhoria futura.
