# Publicar o site para os amigos (Supabase + Vercel, grátis)

Tempo: uns 20 minutos. Você só precisa de um e-mail. Ninguém além de você vê as chaves.

Já está pronto no projeto:
- `site/supabase/tudo.sql` — cria todas as tabelas de uma vez;
- `site/.dados-dev/importar-supabase.sql` — leva os usuários, os sistemas (ICON, Metrish…), as fichas, as mesas e os mapas que você já tem (gerado por `node scripts/exportar-dados.mjs` dentro de `site/`; rode de novo se mudar algo antes de publicar);
- `site/.dados-dev/producao.env` — senha do grupo forte e segredo da sessão já gerados. **Não compartilhe este arquivo.**

## 1. Banco de dados (Supabase)
1. Entre em supabase.com → **New project**. Região: **South America (São Paulo)**. Guarde a senha do banco (não é usada pelo site).
2. Menu **SQL Editor** → **New query** → cole todo o `site/supabase/tudo.sql` → **Run**.
3. Nova query → cole o `site/.dados-dev/importar-supabase.sql` → **Run** (traz seus dados atuais).
4. **Project Settings → API Keys**: copie a **Project URL** e a chave **secret** (nunca a coloque no navegador nem em mensagens).

## 2. Código no GitHub
1. Crie um repositório **privado** em github.com (ex.: `project-evolution`), sem README.
2. No PowerShell, na pasta do projeto:

```powershell
git remote add origin https://github.com/SEU_USUARIO/project-evolution.git
```

```powershell
git push -u origin main
```

(Os dados locais, senhas e arquivos de terceiros não sobem: estão no `.gitignore`.)

## 3. Site no ar (Vercel)
1. Entre em vercel.com com a conta do GitHub → **Add New → Project** → escolha o repositório.
2. **Root Directory: `site`** (importante).
3. Em **Environment Variables**, cole os valores do `site/.dados-dev/producao.env`, preenchendo `SUPABASE_URL` e `SUPABASE_SECRET_KEY` com o que copiou do Supabase.
4. **Deploy**. Quando terminar, copie o endereço (ex.: `https://project-evolution.vercel.app`), coloque em `SITE_URL` (Settings → Environment Variables) e clique em **Redeploy**.

## 4. Mandar para os amigos
- Endereço do site + o nome cadastrado de cada um + a senha do grupo (a do `producao.env`).
- Cada um pode criar a própria senha, 2FA e chave de acesso na **Conta**.
- Novos amigos: você cadastra em **Usuários** (só o dono vê).

## Depois
- Cada `git push` na `main` publica sozinho na Vercel.
- Mudanças no banco (migrações novas em `site/supabase/migrations/`) são coladas no SQL Editor, na ordem.
- Plano grátis: o Supabase pausa projetos sem uso por 1 semana; é só entrar no painel e reativar.
