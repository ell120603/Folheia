# Folheia em produção — passo a passo

Objetivo: site no ar com **catálogos salvos em banco de dados Postgres** e
**link público funcional** (`/c/meu-catalogo`) que qualquer pessoa abre no
celular, sem conta e sem senha. **Não há login nesta versão** — ver o
aviso honesto logo abaixo.

Caminho recomendado e gratuito: **Vercel** (hospeda o site) + **Postgres
grátis** (Neon pela integração do próprio Vercel, ou Supabase). Custo para
começar: **R$ 0**. Limites e regras dos planos grátis mudam — confira nos
sites antes de confiar em números antigos.

## Como funciona (resumo)

- Com a variável `DATABASE_URL` definida no deploy, os catálogos e as
  estatísticas vivem no Postgres. O link público abre para qualquer pessoa.
- Sem `DATABASE_URL` (rodando local ou no Docker sem variáveis), o Folheia
  continua no **modo local**: catálogos no navegador de quem cria
  (localStorage), link público só abre naquele navegador. É o modo de
  testar no seu PC.
- **Sem login (decisão atual):** dashboard, editor, criação e estatísticas
  abrem direto, sem usuário nem senha. Isso significa que **qualquer pessoa
  que tiver o endereço do site pode criar, editar e excluir catálogos** —
  compartilhe só os links `/c/...` dos catálogos, não o endereço da área de
  edição. Login é o próximo passo quando você quiser proteger.

## Passo a passo (Vercel + Neon, gratuito)

Pré-requisito: o código no GitHub (repositório `Folheia`).

### 1. Importar o projeto no Vercel

1. Entre em <https://vercel.com> com sua conta do GitHub.
2. Clique em **Add New → Project**.
3. Encontre o repositório **Folheia** na lista e clique em **Import**.
4. Não mude nada nas configurações de build: o Vercel detecta Next.js
   sozinho. **Ainda não clique em Deploy** — primeiro o banco e as
   variáveis, senão o primeiro deploy sobe em modo local (funciona, mas sem
   banco; dá para corrigir depois com um novo deploy, sem prejuízo).

### 2. Criar o banco Postgres grátis

Opção A — **Neon pela integração do Vercel** (mais direta):

1. No projeto recém-importado (ou depois do primeiro deploy), abra a aba
   **Storage** do projeto no Vercel.
2. Clique em **Create Database** e escolha **Neon** (Postgres serverless).
3. Aceite o plano gratuito, dê um nome (ex.: `folheia`) e confirme.
4. A integração cria a variável `DATABASE_URL` automaticamente no projeto.
   Confira em **Settings → Environment Variables** se ela apareceu.

Opção B — **Supabase**:

1. Crie conta em <https://supabase.com> e um **New project** no plano Free.
   Guarde a senha do banco que você definir.
2. No projeto, clique em **Connect** (topo) e copie a **connection string**
   do Postgres (URI). Se a string tiver `[YOUR-PASSWORD]`, troque pela
   senha do banco. Prefira a string do **pooler** (modo *Transaction*),
   que é a indicada para serverless.
3. No Vercel, em **Settings → Environment Variables**, crie a variável
   `DATABASE_URL` colando essa string.

> Atenção aos planos grátis: banco gratuito pode pausar após inatividade
> (Supabase) ou ter limites de armazenamento/computação (Neon). Para um
> catálogo pessoal de teste, sobra. Confira as regras atuais nos sites.

### 3. Variáveis de ambiente

Em **Settings → Environment Variables** do projeto no Vercel, confira/adicione:

| Variável | Obrigatória? | Valor |
| --- | --- | --- |
| `DATABASE_URL` | Sim, para produção | Connection string do Postgres (passo 2) |

É só essa variável. Não há variável de usuário/senha nesta versão.

Marque as variáveis para o ambiente **Production** (e Preview, se quiser
testar em links de prévia). Não coloque essas variáveis no código nem no
GitHub — só no painel da hospedagem.

### 4. Deploy

1. Clique em **Deploy** (ou, se já tinha deployado, **Deployments → ⋯ →
   Redeploy** para as variáveis novas entrarem).
2. Ao terminar, o Vercel mostra o endereço, algo como
   `https://folheia-....vercel.app`. Esse é o seu site.
3. Daí em diante, **todo push na branch `main` republica automaticamente**.

### 5. Conferir se ligou (health)

Abra no navegador:

```
https://SEU-SITE.vercel.app/api/health
```

Resposta esperada em produção:

```json
{
  "ok": true,
  "mode": "banco",
  "databaseConfigured": true,
  "databaseConnected": true
}
```

- `databaseConfigured: false` → a `DATABASE_URL` não entrou: confira a
  variável e faça **Redeploy**.
- `databaseConnected: false` → a string está errada ou o banco está
  pausado: confira a connection string (senha trocada no lugar certo?) e
  se o projeto do banco está ativo.

### 6. Criar e testar um catálogo de verdade

1. Abra `https://SEU-SITE.vercel.app` — abre direto no dashboard, sem
   login. Na primeira abertura com o banco vazio, o
   catálogo de demonstração **7bios Beauty — Black Friday** já vem criado e
   publicado, para você ver o link funcionando (pode excluir depois).
2. Clique em **+ Novo catálogo**, monte do seu jeito e clique em
   **Publicar** no editor.
3. Na subtela **Compartilhar**, copie o link ou baixe o **QR Code**.
4. **Teste como cliente**: abra o link `/c/...` numa **janela anônima** do
   navegador ou no celular. Tem que abrir o catálogo folheável direto. Toque nos botões de WhatsApp e no
   "Saiba mais" para gerar estatísticas.
5. Volte ao dashboard e abra **Estatísticas** do catálogo: as
   visualizações e cliques do teste têm que estar lá.

## Avisos honestos

- **Imagens ainda vão dentro do catálogo no banco** (data URL no JSON).
  Funciona e simplifica o começo, mas catálogo com muitas fotos grandes
  pesa: cada catálogo tem limite de **4 MB** ao salvar (erro claro na tela
  se passar). As fotos enviadas já são reduzidas pelo editor; mesmo assim,
  prefira o ajuste ao tamanho da página ligado. Mover as imagens para um
  storage de arquivos é o próximo passo natural.
- **Vercel Hobby é para uso pessoal/não comercial.** Para testar e usar
  você mesmo, ok. Se virar produto vendido para clientes, precisa migrar
  para um plano comercial (Vercel Pro ou outra hospedagem) — confira os
  termos atuais.
- **Sem login, sem fechadura.** Qualquer pessoa com o endereço do site
  edita e exclui catálogos. Compartilhe só os links `/c/...`. Login é o
  próximo passo quando você quiser proteger a área de edição.
- **Backup**: os catálogos vivem no Postgres do provedor. Exportar/importar
  backup pelo próprio Folheia ainda não existe; os provedores têm as
  ferramentas deles de backup/exportação nos painéis.

## Rodar local / Docker

Sem variáveis, continua igual a antes (modo local, localStorage):

```bash
npm install
npm run dev
# ou
docker compose up --build
```

Para testar local **com banco**, crie um arquivo `.env.local` (nunca
commite; o `.gitignore` já ignora) a partir do `.env.example`:

```bash
DATABASE_URL=postgres://usuario:senha@localhost:5432/folheia
```

No Docker, passe a variável no ambiente antes de subir — o
`docker-compose.yml` já repassa `DATABASE_URL` se estiver definida:

```bash
DATABASE_URL=postgres://... docker compose up --build
```

As tabelas (`catalogs` e `events`) são criadas automaticamente na primeira
carga — não precisa rodar SQL nenhum.
