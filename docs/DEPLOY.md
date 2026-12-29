# Deploy do Folheia — opções free ou quase free

> **Para colocar em produção de verdade** (banco Postgres + link público
> funcional), siga **[PRODUCAO.md](PRODUCAO.md)** — este
> arquivo é o panorama de hospedagens. Sem `DATABASE_URL`, qualquer deploy
> sobe em modo local (catálogos no navegador de quem cria).

> Preços e limites de planos mudam com frequência. Os valores abaixo são a
> ordem de grandeza conhecida — **confira no site de cada serviço** antes de
> decidir ou pagar qualquer coisa.

## Resumo rápido

| Opção | Custo | Para quê | Observação |
| --- | --- | --- | --- |
| **Vercel Hobby** | Grátis | Publicar o site (recomendado) | Feita para Next.js; deploy automático a cada push no GitHub |
| **Cloudflare Pages** | Grátis | Alternativa ao Vercel | Precisa de adaptador para Next.js (`@cloudflare/next-on-pages` ou OpenNext) |
| **Netlify** | Grátis (plano starter) | Alternativa simples | Suporte a Next.js via runtime próprio |
| **Supabase Free** | Grátis | Fase 2: login, banco e imagens | Projeto free pode pausar após inatividade — conferir regras atuais |
| Domínio próprio | ~R$ 40–60/ano | `seudominio.com.br` | Opcional; registrar no Registro.br ou similar |

**Recomendação:** Vercel Hobby agora (v1) e, na fase 2, Vercel + Supabase
Free. Custo total para começar: **R$ 0**.

---

## Opção 1 — Vercel Hobby (recomendada)

Pré-requisito: o código estar num repositório do GitHub.

1. Crie conta em <https://vercel.com> entrando com o GitHub.
2. Clique em **Add New → Project** e importe o repositório `folheia`.
3. A Vercel detecta Next.js sozinha — não precisa mudar build command
   (`npm run build`) nem output.
4. Clique em **Deploy**. Em ~1 minuto o site está no ar em
   `https://folheia-....vercel.app`.
5. Daí em diante, **todo push na branch `main` republica automaticamente**.

Na v1 o site publicado funciona, mas os catálogos ficam no navegador de quem
cria (localStorage) — o link público ainda não abre para clientes de verdade.
Isso se resolve na fase 2 (Supabase), sem trocar de hospedagem.

## Opção 2 — Cloudflare Pages

1. Conta em <https://dash.cloudflare.com> → **Workers & Pages → Create → Pages
   → Connect to Git** e escolha o repositório.
2. Next.js no Cloudflare precisa de adaptador: instale
   `@cloudflare/next-on-pages` (ou o OpenNext) e siga o guia oficial deles
   para Next.js — build command e diretório de saída mudam conforme o
   adaptador. Confira a documentação atual antes de configurar.
3. Deploy automático a cada push, igual ao Vercel.

Vale se você já usa Cloudflare para domínio/DNS; para começar do zero, o
Vercel é mais direto com Next.js.

## Opção 3 — Netlify

1. Conta em <https://netlify.com> → **Add new site → Import an existing
   project** → GitHub → repositório `folheia`.
2. Build command `npm run build`; o runtime de Next.js do Netlify cuida do
   resto (ele é instalado automaticamente na maioria dos casos).
3. Deploy e republicação automática a cada push.

## Fase 2 — Supabase Free + Vercel

Quando for ligar login/banco/imagens (ver `ARQUITETURA.md`):

1. Crie conta em <https://supabase.com> e um **New project** (plano Free).
   Guarde a senha do banco que você definir.
2. No **SQL Editor**, rode o schema de `docs/ARQUITETURA.md` e ative as
   políticas de Row Level Security descritas lá.
3. Em **Storage**, crie o bucket público `catalog-images`.
4. Em **Authentication**, ative login por e-mail (e Google, se quiser).
5. Em **Settings → API**, copie a **Project URL** e a **anon public key**.
6. No Vercel: **Project → Settings → Environment Variables**, adicione:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public key
7. Localmente, crie `.env.local` com as mesmas variáveis (nunca commite esse
   arquivo — o `.gitignore` já ignora `.env*`).
8. Faça um novo deploy (push qualquer) para as variáveis entrarem.

Atenção ao plano free do Supabase: projetos gratuitos podem **pausar após um
período sem uso** e têm limites de banco/armazenamento/banda — confira as
regras e limites atuais no site. Se o Folheia crescer, o plano pago de entrada
costuma ficar na casa de dezenas de dólares/mês (conferir).

## Domínio próprio (opcional)

1. Registre o domínio (ex.: `folheia.com.br`) no Registro.br ou em outro
   registrador — ordem de grandeza de **R$ 40–60/ano** para `.com.br`
   (conferir preço atual).
2. No Vercel: **Project → Settings → Domains → Add**, digite o domínio e
   siga as instruções de DNS que ele mostrar (registro A ou CNAME no painel
   do registrador).
3. O certificado HTTPS é emitido automaticamente.

Com domínio próprio, o link de cada catálogo vira
`seudominio.com.br/c/nome-da-loja` — bem mais bonito para mandar no WhatsApp.

## Checklist antes de divulgar

- [ ] Build passando (`npm run build`)
- [ ] Variáveis de ambiente configuradas (fase 2)
- [ ] Testar o link público num celular que nunca abriu o site
- [ ] Conferir limites atuais dos planos gratuitos nos sites oficiais
