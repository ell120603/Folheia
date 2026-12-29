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

### Com Docker (mais fácil para testar)

Requisito: Docker com Compose. Na pasta do projeto:

```bash
docker compose up --build
```

Abra <http://localhost:3000>. Para parar: `Ctrl+C` e depois
`docker compose down`. A imagem usa Node 20 e o build `standalone` do
Next.js; rodar sem Docker continua igual.

## O que tem em cada tela

A **interface do site é clara e clean** (branco/off-white, texto grafite,
acento dourado escurecido só em destaques) com **navegação em camadas**:
barra fina do app no topo (logo, Início e **+ Novo catálogo** à direita) e,
dentro de um catálogo, uma **barra do documento** própria (voltar, título
editável, estado/salvo e as ações daquele catálogo). Os **temas dos catálogos** e o palco do link público não
mudam — Preto & Ouro continua preto e ouro para o cliente.

Mapa de rotas:

| Rota | Tela |
| --- | --- |
| `/` | Início (dashboard) |
| `/novo` | Criar catálogo |
| `/editar/[id]` | Entrada do editor (cai em Páginas) |
| `/editar/[id]/paginas` | Editor: miniaturas, canvas e propriedades da página |
| `/editar/[id]/catalogo` | Editor: dados, WhatsApp, tamanho, importar, preço em massa |
| `/editar/[id]/aparencia` | Editor: tema, fundo, sons e efeitos |
| `/editar/[id]/compartilhar` | Editor: link, QR Code e publicação |
| `/editar/[id]/previa` | Prévia em tela cheia (subtela no celular) |
| `/stats/[id]` | Estatísticas do catálogo |
| `/c/[slug]` | Catálogo público |

- **`/` — Início (dashboard):** resumo com total de catálogos, visualizações,
  cliques no WhatsApp e páginas; gráfico das visualizações dos últimos 7 dias;
  lista dos seus catálogos com copiar link, **QR Code/compartilhar** (baixar
  PNG do QR, compartilhar no WhatsApp com texto pronto), **estatísticas**,
  abrir, editar, duplicar, excluir e publicar/despublicar.
- **`/novo` — Criar catálogo:** escolha o **segmento do negócio** (Beleza &
  cosméticos, Moda & acessórios, Comida & delivery, Joias & relógios, Casa &
  móveis, Serviços, **Informativo / institucional** — sem preços, só
  história, serviços e condições — ou Genérico) e receba tema e páginas de exemplo coerentes —
  é só ponto de partida, tudo muda depois. Na seção **Personalizar** já dá
  para escolher som (com botão Ouvir), efeitos, velocidade/estilo de virada e
  layout padrão das páginas de item e **fonte dos textos** (30 fontes do
  sistema, nome mostrado na própria fonte). A tela é dividida em três seções —
  **1 · Modelo**, **2 · Dados**, **3 · Tamanho e aparência**. Nos Dados, o
  **WhatsApp é ligável/desligável** (desligado por padrão): ligado, pede o
  número da loja (55 + DDD + número, para onde os botões de pedido abrem);
  desligado, o catálogo nasce só informativo, sem botões — e número nunca
  é obrigatório para criar ou publicar. Também escolhe título, subtítulo,
  **tamanho da página** (800×1000 4:5, 1080×1350, 1080×1080, 1080×1920,
  A4, horizontal ou personalizado) e tema de cores inicial.
- **`/editar/[id]/…` — Editor em subtelas (rotas de verdade):** cada subtela
  é uma URL própria — link direto e voltar/avançar do navegador funcionam, e
  trocar de subtela não perde edição (salvamento automático + salvar ao sair)
  nem o desfazer/refazer da sessão. O layout segue os grandes editores
  (PowerPoint/Canva): **trilho compacto de miniaturas** das páginas à
  esquerda (miniatura visual pequena de capa/item/texto/seção com número e
  título, várias visíveis de uma vez; clicar troca a página e o canvas
  acompanha, arrastar a miniatura reordena, ↑↓/duplicar/excluir em ícones
  pequenos, botões + Capa/+ Item/+ Texto/+ Seção embaixo). Miniaturas são
  leves (sem partículas/brilho/animações) e memoizadas, o livro só mantém
  vivas as folhas perto da atual e o salvamento automático tem debounce —
  digitar e clicar não re-renderiza o editor inteiro,
  **canvas central** com **prévia única** do livro sobre mesa neutra clara
  (livro aberto quando cabe, página única em largura menor, zoom com
  Ajustar) e **painel de
  propriedades à direita**, contextual à página selecionada. No celular as
  miniaturas viram faixa horizontal rolável, o canvas fica acima, as
  propriedades abaixo e a prévia ganha a subtela **Prévia**. Subtelas:
  **Páginas** (miniaturas + propriedades da página), **Catálogo** (dados,
  slug, **toggle de WhatsApp** — desligado some com todos os botões de
  WhatsApp do catálogo sem apagar o número salvo —, tamanho, importar e
  preço em massa), **Aparência** (tema, fundo, sons e efeitos, com a prévia
  no centro) e **Compartilhar** (link, QR Code, publicar). Acima do editor,
  a **barra do documento** (fixa ao rolar) traz voltar, título editável,
  selo Rascunho/Publicado + link, salvo, desfazer/refazer, Estatísticas,
  Ver catálogo, Compartilhar e **Publicar** como ação primária; logo abaixo,
  as seções em **abas segmentadas** com ícone + rótulo (no celular viram a
  barra inferior fixa, incluindo Prévia). Nas propriedades da página: formulário (título, descrição,
  foto, preço de/por **opcional**, etiqueta/badge, botão de WhatsApp);
  **foto encaixada** sobre o fundo do tema ou **foto na página toda**
  (quando a foto já vem com o fundo dela); **capa editável** com 4 layouts
  (clássica, oferta com texto grande no topo, foto total e minimalista), cor e
  tamanho do título e **logo livre da capa** (upload de PNG com
  transparência, tamanho por slider e posição arrastando o logo direto na
  prévia — ou pelos sliders X/Y —, salva em % da página e igual no link
  público); **fonte e tamanho por texto** em cada página (bloco “Texto:
  fonte e tamanho” para título e descrição, mantidas as opções de
  alinhamento/posição, mais controles próprios para oferta da capa, texto
  extra, preço, etiqueta, botão de WhatsApp, categoria, variantes e
  pop-up; 30 fontes do sistema com amostra “Aa”, tamanhos P/M/G/GG ou
  slider fino de 70% a 170%, sempre com “padrão do tema”); **upload
  ajustado ao tamanho da página** (a foto nasce
  exatamente em 800×1000 etc., cortando o excesso ou completando as bordas com
  cor), com zoom e posição que **reenquadram a foto já enviada ao vivo**, sem
  reenviar, e dimensões da foto × página sempre visíveis; painel de
  tema (fundo em cor sólida, gradiente ou imagem própria, cores, fonte);
  painéis de **sons** e **efeitos** (abaixo); validade da promoção;
  salvamento automático e **desfazer/refazer** (botões ou
  Ctrl+Z / Ctrl+Shift+Z). Também no editor: **importar itens em massa**
  (colar lista ou subir .csv: nome; preço de; preço por; descrição),
  **preço em massa** (desconto Black Friday movendo o preço atual para o
  “de”, percentual nos dois ou remover preços, com confirmação e desfazer),
  **variantes** por item (nome + preço, o cliente escolhe e a mensagem do
  WhatsApp acompanha), **esgotado** (selo sobre a foto, preço riscado, botão
  “Avise-me quando voltar”), **categoria** do item e página de **seção**
  divisória.
- **`/c/[slug]` — Catálogo público:** o livro folheável que o cliente vê.
  Vira clicando, com botões, setas do teclado ou deslizando o dedo no celular
  (no celular vira página única). Tem **índice clicável**, **busca dentro do
  catálogo** (produto, descrição ou categoria, pula direto para a página) e
  botão flutuante de WhatsApp opcional (só aparece com o WhatsApp do
  catálogo ligado e com número). Registra 1 visualização por sessão e
  conta cliques de WhatsApp e aberturas de “Saiba mais”, com a página de origem.
- **`/stats/[id]` — Estatísticas do catálogo:** visualizações dos últimos
  14 dias, total de visualizações, cliques no WhatsApp, aberturas de
  “Saiba mais”, taxa de clique e páginas/itens mais clicados (cliques novos
  guardam a página; antigos não tinham essa informação).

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
público, 30 fontes do sistema (Georgia, Palatino, Segoe UI, Arial,
Verdana, Century Gothic, Times, Garamond, Didot/Bodoni, Impact, Brush
Script, Courier e mais — sem baixar fonte da web, com fallback automático
se o aparelho não tiver a fonte), fonte/tamanho por texto em cada página,
duplicar página e campo de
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

### Pop-up “Saiba mais”

Qualquer página pode ter um botão **“Saiba mais”** que abre uma janela com
texto informativo (ingredientes, modo de uso, condições, garantia), com
parágrafos e rolagem interna se o texto for longo. Fecha no **X**, clicando
fora ou com **Esc**. Tudo personalizável por página, em dois grupos no editor:

- **Botão:** texto, posição (baixo-centro, baixo-direita, baixo-esquerda ou
  topo-direita), estilo (pílula, selo ou só texto), tamanho P/M/G, ícone
  (ⓘ, + ou ?), cor de fundo e do texto (ou padrão do tema), pulso suave
  opcional para chamar atenção e **fonte/tamanho próprios**.
- **Janela:** título, texto, estilo (cartão central ou folha subindo de
  baixo), tamanho P/M/G, cores de fundo/texto (ou padrão do tema),
  **imagem dentro do pop-up** (faixa no topo ou fundo da janela com véu
  para leitura), **animação de abertura** (subir, fade ou zoom; sem
  animação se o aparelho pede movimento reduzido) e **fundo atrás da
  janela** (escuro, desfoque, claro ou nenhum — mesmo sem fundo, clicar
  fora continua fechando) e **fonte/tamanho do título e do texto**.
- **Botão de ação dentro do pop-up:** texto livre no rodapé da janela,
  levando ao **WhatsApp da loja** (mensagem pronta citando o item) ou a um
  **link externo** (http/https, abre em nova aba), com fonte/tamanho
  próprios. Sem texto, sem botão; a cor acompanha a do botão “Saiba mais”
  e o clique no WhatsApp entra nas estatísticas com a página de origem.

Temas prontos: Preto & Ouro, Branco clean, Rosa beauty, Verde natural, Azul
confiança, Vermelho apetite e Grafite urbano — e qualquer cor pode ser
ajustada na mão.

**Regra da foto no modelo pronto:** se o fundo do tema aparece atrás do
produto, só vale **imagem sem fundo** (PNG transparente). Foto com fundo
branco resolve com a opção **“Remover fundo branco”** no envio (vira PNG
transparente, inclusive junto do ajuste ao tamanho); foto que já vem com
fundo próprio é para o modo **“foto na página toda”**. Nada é bloqueado —
é orientação com ferramenta junto.

## Produção e modo local

Com a variável `DATABASE_URL` definida no deploy, os catálogos e as
estatísticas vivem num **Postgres** (Neon, Vercel Postgres, Supabase ou
qualquer Postgres) e o **link público abre para qualquer pessoa**. Sem a
variável (dev local/Docker), continua o **modo local**: tudo no
localStorage do navegador, link público só naquele navegador — ótimo para
testar no PC.

**Não há login nesta versão**: dashboard/editor abrem direto, e qualquer
pessoa com o endereço do site pode editar/excluir catálogos — compartilhe
só os links `/c/...`. Login é o próximo passo quando quiser proteger.

Passo a passo completo de deploy gratuito (Vercel + Postgres):
**[docs/PRODUCAO.md](docs/PRODUCAO.md)**. Diagnóstico rápido do deploy:
`GET /api/health`.

Limitação atual: as imagens ainda vão dentro do catálogo no banco
(data URL), com limite de 4 MB por catálogo ao salvar. Storage de imagens
é o próximo passo.

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- CSS puro em `app/globals.css` (sem Tailwind, sem biblioteca de UI)
- Som de página gerado com WebAudio (nenhum arquivo de áudio)
- Persistência: Postgres via `DATABASE_URL` (produção) ou localStorage (modo local)

## Estrutura

```
app/
  page.tsx            início / dashboard
  novo/page.tsx       criar catálogo (modelo, dados, tamanho e aparência)
  editar/[id]/        subtelas do editor (paginas, catalogo, aparencia,
                      compartilhar, previa) — rotas reais
  stats/[id]/         estatísticas por catálogo
  c/[slug]/           catálogo público
  api/                health, catalogs, public, events
  globals.css         todo o visual (interface clara + livro)
components/
  AppNav.tsx          barra fina do app (camada 1 da navegação)
  icons.tsx           ícones SVG da navegação
  Editor.tsx          editor compartilhado pelas subtelas
  Book.tsx            livro folheável (canvas do editor + público)
  ShareQr.tsx         QR Code / compartilhar
lib/
  types.ts            modelo de dados, tamanhos e temas preset
  templates.ts        modelos iniciais por segmento
  client.ts           camada de dados da UI (API/banco ou localStorage)
  store.ts            modo local (localStorage) + seed demo
  server/             banco Postgres e validação (só servidor)
  sound.ts            sons de virar página (WebAudio sintetizado)
  image.ts            upload: ajuste ao tamanho, remover fundo branco, medir
  bulk.ts             importar itens e preço em massa
docs/
  PRODUCAO.md         deploy em produção: Vercel + Postgres, passo a passo
  DEPLOY.md           opções de hospedagem free/quase free
  ARQUITETURA.md      desenho antigo da fase 2 (referência histórica)
  TESTE.md            roteiro de teste manual no PC
```

## Roadmap

1. **v1:** criar, editar, publicar localmente, estatísticas locais.
2. **Produção (esta):** Postgres via `DATABASE_URL`, link público para
   qualquer pessoa, estatísticas reais. Sem login por enquanto.
   Ver `docs/PRODUCAO.md`.
3. **Extras:** storage de imagens, domínio próprio por loja, sacola de pedido pelo
   WhatsApp, exportar PDF/imagens, agendar publicação. (QR code, estatísticas
   por página, importar de planilha e mensagem pronta já entraram.)
