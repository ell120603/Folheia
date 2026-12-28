# Folheia — catálogos folheáveis para qualquer negócio

O **Folheia** é um criador e gerenciador de catálogos digitais que folheiam como
um livro de verdade: página virando em 3D, som de papel, capa com brilho,
sombra na dobra. Serve para **qualquer negócio que use catálogo** — beleza e
cosméticos, moda, comida e delivery, joias, casa e móveis, papelaria, pet,
serviços e o que mais tiver produto (ou serviço) para mostrar.

Cada catálogo tem **link público único** (`/c/meu-catalogo`), o painel mostra
**estatísticas de visualização** e cliques no WhatsApp, e tudo é
personalizável: tamanho da página, cores, fundo (cor, gradiente ou imagem
própria), fonte e efeitos.

> Origem: é a "versão boa" do catálogo simples em HTML/CSS/JS
> ([catalogo_black](https://github.com/ell120603/catalogo_black)), generalizado
> para qualquer pessoa criar e gerenciar os próprios catálogos. O catálogo
> **7bios Beauty — Black Friday** que aparece na primeira abertura é só um
> **exemplo de demonstração** (com visualizações fictícias dos últimos 7 dias
> para o gráfico nascer vivo) — pode editar ou excluir à vontade.

## Como rodar

Requisitos: **Node.js 20+** e npm.

```bash
npm install
npm run dev
```

Abra <http://localhost:3000>. Para gerar a versão de produção:

```bash
npm run build
npm run start
```

## O que tem em cada tela

- **`/` — Painel (dashboard):** resumo com total de catálogos, visualizações,
  cliques no WhatsApp e páginas; gráfico das visualizações dos últimos 7 dias;
  lista dos seus catálogos com copiar link, abrir, editar, duplicar, excluir e
  publicar/despublicar.
- **`/novo` — Criar catálogo:** escolha o **segmento do negócio** (Beleza &
  cosméticos, Moda & acessórios, Comida & delivery, Joias & relógios, Casa &
  móveis, Serviços, **Informativo / institucional** — sem preços, só
  história, serviços e condições — ou Genérico) e receba tema e páginas de exemplo coerentes —
  é só ponto de partida, tudo muda depois. Na seção **Personalizar** já dá
  para escolher som (com botão Ouvir), efeitos, velocidade/estilo de virada e
  layout padrão das páginas de item. Também escolhe título, subtítulo,
  **tamanho da página** (800×1000 4:5, 1080×1350, 1080×1080, 1080×1920,
  A4, horizontal ou personalizado) e tema de cores inicial.
- **`/editar/[id]` — Editor:** lista de páginas (capa, item, texto/contracapa)
  com adicionar, remover e reordenar; formulário da página (título, descrição,
  foto, preço de/por **opcional**, etiqueta/badge, botão de WhatsApp);
  **foto encaixada** sobre o fundo do tema ou **foto na página toda**
  (quando a foto já vem com o fundo dela); **capa editável** com 4 layouts
  (clássica, oferta com texto grande no topo, foto total e minimalista), cor e
  tamanho do título; **upload ajustado ao tamanho da página** (a foto nasce
  exatamente em 800×1000 etc., cortando o excesso ou completando as bordas com
  cor), com zoom e posição que **reenquadram a foto já enviada ao vivo**, sem
  reenviar, e dimensões da foto × página sempre visíveis; painel de
  tema (fundo em cor sólida, gradiente ou imagem própria, cores, fonte);
  painéis de **sons** e **efeitos** (abaixo); tamanho, slug do link,
  WhatsApp e validade da promoção; **prévia ao vivo** do livro ao lado;
  salvamento automático. Páginas podem ser **duplicadas** com um clique.
- **`/c/[slug]` — Catálogo público:** o livro folheável que o cliente vê.
  Vira clicando, com botões, setas do teclado ou deslizando o dedo no celular
  (no celular vira página única). Tem **índice clicável** das páginas e botão
  flutuante de WhatsApp opcional. Registra 1 visualização por sessão e conta
  os cliques no botão de WhatsApp.

### Sons de virar página

Sete opções sintetizadas no navegador (WebAudio, sem arquivo): **papel**,
**papel suave**, **cartolina**, **vento**, **clique**, **sino** (toque
cristalino) e **nenhum** — com volume 0–100, botão **Ouvir** para testar na
criação e no editor, e duração que acompanha a velocidade da virada.

### Efeitos especiais

Brilho na capa (lento/normal/rápido), **partículas douradas** subindo na capa
e contracapa, **vinheta**, **textura de papel**, **moldura** nas páginas,
animação do título da capa (subir/aparecer/zoom), velocidade da virada
(lenta/normal/rápida), estilo de virada (**livro 3D**, **deslizar** ou
**fade** — estes dois mostram uma página por vez), brilho atrás do livro no
link público, **confete** discreto ao abrir (desligado por padrão), sombra do
livro (suave/normal/forte), sombra na dobra e zoom na foto. Tudo ligável por
catálogo; quem prefere menos movimento no sistema
(`prefers-reduced-motion`) não vê partículas nem confete.

### Edição no máximo

Layouts de página de item (**padrão**, **foto total**, **dividido**,
**centralizado**, **informativo**), alinhamento do texto por página, cor do preço e da
etiqueta, mostrar/ocultar número da página, índice e WhatsApp flutuante no
público, 7 fontes do sistema (serifada clássica/moderna, sem serifa
limpa/forte, display, manuscrita, mono), duplicar página e campo de
**validade da promoção** no rodapé dos itens.

### Texto livre e catálogo informativo

Catálogo não precisa vender nada: pode ser **só informativo, com muito
texto**. O modelo **Informativo / institucional** já nasce assim (capa,
“Sobre nós”, como trabalhamos, serviços e condições, contato — sem preços).
Em qualquer página dá para:

- escolher a **posição do bloco de texto** (topo, centro ou embaixo);
- adicionar um **texto extra livre** sobre a página — selo, faixa de ponta a
  ponta ou texto simples, num canto ou no centro, com cor própria
  (“NOVO”, “Entrega grátis”, “Consulte condições”);
- escrever **texto longo com parágrafos** (quebra de linha vira parágrafo) na
  página de texto (layouts centralizado, a partir do topo ou foto no topo) ou
  no item **informativo** (foto menor no topo, texto embaixo, preço e botão
  continuam opcionais);
- ajustar **tamanho do texto** (P/M/G) e **colunas** (duas colunas em página
  larga; no celular vira uma). Se o texto passar do espaço da página, ele
  **rola por dentro** com barra discreta — nada é cortado. No editor, um
  contador de caracteres avisa quando vale diminuir a fonte, usar duas
  colunas ou dividir em duas páginas (aviso, nunca bloqueio).

Temas prontos: Preto & Ouro, Branco clean, Rosa beauty, Verde natural, Azul
confiança, Vermelho apetite e Grafite urbano — e qualquer cor pode ser
ajustada na mão.

**Regra da foto no modelo pronto:** se o fundo do tema aparece atrás do
produto, só vale **imagem sem fundo** (PNG transparente). Foto com fundo
branco resolve com a opção **“Remover fundo branco”** no envio (vira PNG
transparente, inclusive junto do ajuste ao tamanho); foto que já vem com
fundo próprio é para o modo **“foto na página toda”**. Nada é bloqueado —
é orientação com ferramenta junto.

## Limitação honesta da v1

Esta versão **não tem backend**: catálogos, imagens e estatísticas ficam no
**localStorage do navegador** (`folheia:catalogs` e `folheia:events`). Ou seja:

- funciona 100% para testar, montar catálogos e ver o painel;
- mas o link público só abre **no mesmo navegador** onde o catálogo foi criado,
  e limpar os dados do navegador apaga tudo;
- imagens são redimensionadas (máx. 1200px) e guardadas como dataURL — muitos
  catálogos com muitas fotos podem encher o limite do localStorage (~5 MB).

A fase 2 resolve isso com **Supabase** (login + banco Postgres + armazenamento
de imagens), mantendo as telas: toda a persistência está isolada em
`lib/store.ts`. O desenho completo está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md)
e as opções de deploy (free/quase free) em [docs/DEPLOY.md](docs/DEPLOY.md).

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- CSS puro em `app/globals.css` (sem Tailwind, sem biblioteca de UI)
- Som de página gerado com WebAudio (nenhum arquivo de áudio)
- Persistência v1: localStorage · fase 2: Supabase

## Estrutura

```
app/
  page.tsx            painel / dashboard
  novo/page.tsx       criar catálogo (segmentos, tamanhos, temas)
  editar/[id]/        editor com prévia ao vivo
  c/[slug]/           catálogo público
  globals.css         todo o visual
components/Book.tsx   livro folheável (prévia + público)
lib/
  types.ts            modelo de dados, tamanhos e temas preset
  templates.ts        modelos iniciais por segmento
  store.ts            persistência (localStorage hoje, Supabase amanhã)
  sound.ts            sons de virar página (WebAudio sintetizado)
  image.ts            upload: ajuste ao tamanho, remover fundo branco, medir
docs/
  ARQUITETURA.md      fase 2: schema do banco e o que muda no código
  DEPLOY.md           opções free/quase free, passo a passo
  TESTE.md            roteiro de teste manual no PC
```

## Roadmap

1. **v1 (esta):** criar, editar, publicar localmente, estatísticas locais.
2. **Fase 2 — Supabase + Vercel:** login de verdade, catálogos e imagens na
   nuvem, link público funcionando para qualquer pessoa, estatísticas reais de
   quem abriu. Ver `docs/ARQUITETURA.md`.
3. **Fase 3 — extras:** QR code do catálogo, domínio próprio por loja,
   estatísticas por página (até onde o cliente folheou), importar produtos de
   planilha, botão "pedir este item" com mensagem pronta no WhatsApp.
