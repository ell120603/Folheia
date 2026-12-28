# Arquitetura do Folheia

## v1 (atual): tudo no navegador

- Next.js 15 (App Router) + React 19 + TypeScript, CSS puro.
- Sem backend: catálogos e eventos em `localStorage`
  (`folheia:catalogs`, `folheia:events`), imagens como dataURL redimensionadas.
- Toda a persistência passa por `lib/store.ts` — as telas não conhecem
  localStorage. É essa fronteira que torna a fase 2 barata.

Limites conhecidos: link público só funciona no navegador do dono, dados somem
ao limpar o navegador, teto de ~5 MB do localStorage.

## Fase 2: Supabase (auth + Postgres + Storage) + Vercel

Objetivo: cada pessoa tem conta, os catálogos dela ficam na nuvem, o link
`/c/[slug]` abre para qualquer cliente e as estatísticas contam visitas reais.

### Schema (Postgres)

```sql
-- perfil do dono da loja (1:1 com auth.users do Supabase)
create table profiles (
  id uuid primary key references auth.users (id),
  display_name text,
  whatsapp text,
  created_at timestamptz not null default now()
);

create table catalogs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  status text not null default 'rascunho'
    check (status in ('rascunho', 'publicado')),
  size jsonb not null,          -- { label, w, h }
  theme jsonb not null,         -- cores, fundo, fonte (mesmo formato da v1)
  effects jsonb not null,       -- { sound, shine, shadow, zoom }
  whatsapp text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pages (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null references catalogs (id) on delete cascade,
  position int not null,
  type text not null check (type in ('capa', 'produto', 'texto')),
  title text not null default '',
  description text not null default '',
  image_url text,               -- URL pública no Supabase Storage
  image_mode text not null default 'contain'
    check (image_mode in ('contain', 'cover')),
  price_from text,
  price text,
  badge text,
  cta_label text,
  unique (catalog_id, position)
);

create table view_events (
  id bigint generated always as identity primary key,
  catalog_id uuid not null references catalogs (id) on delete cascade,
  type text not null check (type in ('view', 'whatsapp')),
  at timestamptz not null default now()
);
create index view_events_catalog_at on view_events (catalog_id, at);
```

`size`, `theme` e `effects` ficam em `jsonb` de propósito: são exatamente os
objetos que a v1 já usa (`lib/types.ts`), então o editor não muda.

### Segurança (Row Level Security)

- `catalogs` / `pages`: dono (`owner_id = auth.uid()`) pode tudo nos seus;
  leitura pública (`select`) só de catálogos com `status = 'publicado'`
  (e das páginas deles).
- `view_events`: qualquer visitante pode **inserir** evento de catálogo
  publicado; só o dono pode **ler** os eventos dos próprios catálogos.
- Storage: bucket público `catalog-images`, escrita só do dono na pasta
  `<owner_id>/...`.

### O que muda no código

| Arquivo | v1 | Fase 2 |
| --- | --- | --- |
| `lib/store.ts` | localStorage | chamadas ao Supabase (mesmas funções, viram `async`) |
| `lib/image.ts` | dataURL | upload para o Storage, devolve URL pública |
| `app/c/[slug]` | lê do localStorage | busca catálogo publicado no banco (pode virar Server Component com SEO/OG) |
| `app/page.tsx` | stats locais | stats dos `view_events` reais |
| Novo | — | telas de login/cadastro (`/login`), proteção do painel e do editor |
| Novo | — | `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` |

As telas (`/novo`, `/editar/[id]`) e o componente `Book` praticamente não
mudam — só passam a esperar `await` nas funções do store.

### Estatísticas

- `view`: 1 por sessão do navegador (mesma regra da v1, via sessionStorage).
- `whatsapp`: clique no botão de pedido/orçamento.
- Evolução natural: evento `page` com o número da página, para saber até onde
  o cliente folheou (a coluna entra como `page int` em `view_events`).

## Fase 3 (ideias)

QR code do link, domínio próprio por loja, importar produtos de planilha,
"pedir este item" com mensagem pré-preenchida no WhatsApp, planos pagos
(limite de catálogos/páginas) se virar produto.
