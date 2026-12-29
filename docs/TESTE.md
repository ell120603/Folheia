# Roteiro de teste manual — Folheia no PC

Checklist curto para testar a v1 na ordem. Em cada passo, o esperado em uma linha.
Se algo sair diferente, anote o passo e o que aconteceu.

## Como rodar

Requisito: **Node 20 ou mais novo** (`node -v` para conferir).

Primeira vez:

```bash
git clone https://github.com/ell120603/Folheia.git
cd Folheia
npm install
npm run dev
```

Já tem a pasta (pegar a versão nova):

```bash
cd Folheia
git pull
npm install
npm run dev
```

Abrir **http://localhost:3000** no navegador. Para parar: `Ctrl+C` no terminal.

### Ou com Docker (mais fácil)

Requisito: Docker com Compose.

```bash
docker compose up --build
```

Abrir **http://localhost:3000**. Para parar: `Ctrl+C` e depois
`docker compose down`.

## Checklist

### 1. Início (dashboard) e menu
- [ ] Abrir `localhost:3000` → interface **clara** (branco/off-white, texto grafite), barra fina no topo (logo · **Início** · botão **+ Novo catálogo** à direita), estatísticas, gráfico de 7 dias e o catálogo demo **7bios Beauty — Black Friday** na lista.
- [ ] Clicar em **copiar link** do demo → link `/c/7bios-black-friday` copiado.
- [ ] Estreitar a janela até largura de celular → barra do topo continua utilizável (logo, Início e **+ Novo**), sem rolagem lateral da página.

### 2. Criar catálogo por segmento
- [ ] **Novo catálogo** → tela dividida em **1 · Modelo**, **2 · Dados**, **3 · Tamanho e aparência**; escolher um segmento (ex.: Comida & delivery) → tema e páginas de exemplo já vêm coerentes com o segmento.
- [ ] Nos **Dados**, o **WhatsApp nasce desligado** e sem campo de número → ligar o toggle → campo aparece; desligar de novo → some. Criar sem WhatsApp funciona normalmente.
- [ ] Trocar tamanho da página (ex.: 1080 × 1920) e tema de cores → seleção marcada.
- [ ] Abrir **Personalizar sons, efeitos e páginas** → escolher som, efeitos e layout de item → **Criar e abrir o editor** → cai na subtela **Páginas** do editor (`/editar/…/paginas`) com capa + itens + contracapa.

### 3. Editor: miniaturas, canvas e subtelas
- [ ] Editor estilo PowerPoint/Canva: **miniaturas visuais compactas** das páginas à esquerda (várias visíveis, número + título + tipo), **canvas** com o livro no centro sobre mesa clara, **propriedades** da página selecionada à direita — nada cortado na borda do painel, também em janela de notebook (~1024px).
- [ ] Clicar numa miniatura → responde na hora, propriedades trocam e o canvas mostra aquela página; miniatura selecionada fica destacada. Digitar título/descrição não trava.
- [ ] **Arrastar** uma miniatura para outra posição → linha dourada mostra onde ela cai, ao soltar a ordem muda e a página continua selecionada (no celular: segurar a miniatura um instante e arrastar; deslizar sem segurar rola a faixa). Clique simples só seleciona; botões ↑↓, duplicar (⧉) e excluir (✕) funcionam no primeiro clique; Ctrl+Z desfaz a reordenação.
- [ ] Navegação em camadas, sem mistura: barra do app no topo; **barra do documento** (voltar, título editável, Rascunho/Publicado, salvo, desfazer/refazer, Estatísticas, Ver catálogo, Compartilhar, **Publicar**); **abas segmentadas** das seções (**Páginas · Catálogo · Aparência · Compartilhar**) com a ativa bem marcada. Tudo clicável em toda a área; **+ Capa/+ Item/+ Texto/+ Seção** criam a página já selecionada.
- [ ] No canvas, mexer no **zoom** (− / + / Ajustar) → prévia única muda de tamanho sem quebrar o layout; estreitando a janela, o livro aberto vira página única sozinho.
- [ ] Trocar de subtela pelas abas (**Páginas · Catálogo · Aparência · Compartilhar**) → a URL muda de verdade; **voltar/avançar do navegador** funciona; colar a URL de uma subtela direto também abre nela.
- [ ] Editar algo e trocar de subtela na hora → edição não se perde (salvo); **Ctrl+Z** continua desfazendo mesmo depois de trocar de subtela.
- [ ] No celular (janela estreita): seções viram **barra inferior fixa** (Páginas · Catálogo · Aparência · Compartilhar · Prévia), miniaturas em **faixa horizontal**, canvas acima, propriedades abaixo, **Prévia** mostra só a prévia; ações da barra do documento rolam na horizontal dentro dela, sem rolagem lateral da página.

### 4. Capa (layouts e oferta)
- [ ] Na subtela **Páginas**, selecionar a miniatura da capa → painel **Capa** nas propriedades, com 4 layouts: clássica, oferta, foto total, minimalista.
- [ ] Layout **oferta** → campo de texto de oferta aparece; escrever "BLACK FRIDAY" → texto grande no topo da prévia.
- [ ] Trocar cor e tamanho do título → prévia muda na hora; **Voltar ao padrão** desfaz a cor.
- [ ] **Logo da capa**: **Enviar logo** (PNG transparente) → logo aparece na capa; **arrastar o logo na prévia** para outro canto → fica onde soltou; sliders de tamanho/X/Y também movem; **Remover logo** some com ele. No link público o logo está no mesmo lugar e folhear continua funcionando.

### 5. Upload ajustado + remover fundo branco
- [ ] Selecionar um item → painel **Envio de foto** → **Enviar foto** abre o seletor no primeiro clique → enviar uma foto qualquer → dimensões mostram **Foto: 800×1000 · Página: 800×1000** (ou o tamanho escolhido).
- [ ] Alternar **Cortar / Completar** e enviar de novo → cortar preenche a página; completar mostra a foto inteira com bordas na cor escolhida.
- [ ] Enviar foto de produto em **fundo branco** com **Remover fundo branco** ligado → fundo some e o fundo do tema aparece atrás do produto.
- [ ] Com a foto já enviada e a opção desligada, **marcar** Remover fundo branco → aplica na foto atual na hora; **desmarcar** restaura o original. Idem para o logo da capa.
- [ ] Mexer nos sliders de **zoom e posição** → foto reenquadra ao vivo na prévia, sem reenviar.
- [ ] Trocar **foto encaixada ↔ foto na página toda** → encaixada mostra o fundo do tema; página toda cobre tudo.

### 6. Sons (ouvir cada um)
- [ ] Subtela **Aparência**, painel **Sons** → clicar **▶ Ouvir** em cada um: papel, papel suave, cartolina, vento, clique, sino → cada um soa diferente; **nenhum** não tem botão.
- [ ] Mover o **volume** e ouvir de novo → volume muda.
- [ ] Folhear na prévia → som toca ao virar, acompanhando a velocidade da virada.

### 7. Efeitos
- [ ] Subtela **Aparência**, painel **Efeitos** → ligar **partículas douradas** → pontinhos de luz sobem na capa da prévia.
- [ ] Ligar **vinheta**, **textura de papel** e **moldura nas páginas** → páginas ganham cantos escuros, grão e moldura fina.
- [ ] **Animação do título da capa** (subir/aparecer/zoom) → recarregar a prévia folheando até a capa mostra a animação.
- [ ] **Velocidade da virada** lenta/rápida → folha vira mais devagar/mais rápido, e o som acompanha.
- [ ] **Estilo da virada** deslizar e fade → vira uma página por vez deslizando/aparecendo; voltar para **livro 3D** restaura as duas páginas.
- [ ] **Brilho na capa** lento/rápido e **sombra do livro** suave/forte → diferença visível na prévia.

### 8. Layouts de página e edição
- [ ] Selecionar um item → trocar **layout da página**: padrão, foto total, dividido, centralizado, informativo → prévia muda na hora.
- [ ] **Posição do bloco de texto** topo/centro/embaixo num item e na capa → bloco de texto muda de lugar; tocar de novo na mesma opção volta ao padrão do layout.
- [ ] **Texto extra livre**: escrever "NOVO" → selo aparece no topo direito; trocar para **faixa** e **simples**, mudar o canto e a cor → prévia acompanha; apagar o texto some com o bloco.
- [ ] **Alinhamento do texto** esquerda/centralizado → texto acompanha.
- [ ] **Duplicar página** (botão ⧉ na miniatura) → cópia entra logo abaixo, já selecionada.
- [ ] Subtela **Aparência**, painel **Tema e fundo**: trocar **fonte do tema** (30 opções, nome na própria fonte, amostra Aa ao lado), **cor do preço** e **cor da etiqueta** → itens refletem no canvas, sem estourar o painel lateral.
- [ ] Em qualquer página, bloco **Texto: fonte e tamanho** → trocar fonte do **título** e da **descrição** e tamanhos P/M/G/GG ou slider fino → prévia muda só naquela página; voltar para **Padrão do tema** restaura.
- [ ] Item → **Fonte e tamanho dos outros textos** → preço, etiqueta, botão, categoria e variantes mudam de fonte/tamanho; texto extra, oferta da capa e pop-up (botão, título, texto e botão de ação) também têm fonte/tamanho próprios.
- [ ] Subtela **Catálogo**: preencher **validade da promoção** → texto aparece no rodapé dos itens.
- [ ] Desligar **número da página** → números somem das páginas.

### 8b. Catálogo informativo (muito texto, sem preço)
- [ ] **Novo catálogo** → segmento **Informativo / institucional** → criar → nasce com capa, "Sobre nós", "Como trabalhamos", "Serviços e condições" e contato, sem nenhum preço.
- [ ] Selecionar **Sobre nós** → texto em parágrafos; trocar **layout da página de texto** (centralizado / a partir do topo / foto no topo — foto no topo pede enviar uma foto) → prévia muda.
- [ ] Colar um texto bem longo na descrição → contador de caracteres sobe, aviso amigável aparece, e na prévia o texto **rola por dentro** da página sem cortar nada.
- [ ] Trocar **tamanho do texto** P/M/G e **duas colunas** → em janela larga o texto divide em duas colunas; estreitando até celular, volta para uma coluna sem quebrar.
- [ ] Item **Como trabalhamos** (layout informativo) → foto menor ou sem foto, texto longo rolável, sem preço; preencher preço e botão de WhatsApp continua opcional.

### 9. Publicar e abrir o link público
- [ ] Clicar **Publicar** (barra do documento ou subtela Compartilhar) → botão vira "Despublicar", o selo vira **Publicado** e **Ver catálogo** libera (em rascunho ele fica desabilitado, explicando que precisa publicar).
- [ ] Abrir `/c/[slug]` do seu catálogo → livro folheável em tela cheia, com som, brilho e efeitos escolhidos.
- [ ] Folhear com clique, botões ‹ › e setas do teclado → páginas viram; botão de som liga/desliga.
- [ ] Botão **☰ índice** → lista de páginas; clicar num item pula direto para ele.
- [ ] Se ligou **confete ao abrir** e **brilho atrás do livro** → confete cai uma vez e há halo atrás do livro.
- [ ] Diminuir a janela do navegador até largura de celular → vira página única, sem rolagem lateral.

### 10. Conferir estatísticas
- [ ] Voltar ao dashboard (`localhost:3000`) → visualizações do catálogo aumentaram depois de abrir o link público.
- [ ] Clicar num botão de WhatsApp do catálogo público e voltar → cliques de WhatsApp também sobem.
- [ ] No dashboard, **Estatísticas** do catálogo → gráfico de 14 dias, totais, taxa de clique e páginas mais clicadas (cliques novos guardam a página).

### 11. Pop-up “Saiba mais” (botão + janela personalizáveis)
- [ ] No editor, selecionar um item → painel **Pop-up “Saiba mais”** → ligar → botão aparece na prévia, embaixo no centro.
- [ ] Grupo **Botão**: trocar texto, posição (4 cantos/centro), estilo (pílula/selo/só texto), tamanho P/M/G, ícone (ⓘ/+/ ?/nenhum), cores, **pulso** e **fonte/tamanho do botão** → prévia acompanha na hora.
- [ ] Grupo **Janela**: título e texto longo em parágrafos, estilo **cartão** e **folha**, tamanho P/M/G e cores → clicar no botão na prévia abre a janela.
- [ ] Fechar de três jeitos: **X**, clicando fora e **Esc** → fecha nos três; folhear continua funcionando fora do botão.
- [ ] No catálogo público, abrir o pop-up e voltar às **Estatísticas** → aberturas de “Saiba mais” sobem, com a página na lista de mais clicadas.
- [ ] Grupo **Janela**: enviar **imagem** → aparece como faixa no topo; trocar para **Fundo da janela** → imagem atrás do texto com véu, leitura continua boa; **Remover imagem** volta ao normal.
- [ ] **Animação de abertura** subir/fade/zoom e **fundo atrás** escuro/desfoque/claro/nenhum → abrir o pop-up na prévia a cada troca; em “nenhum” o catálogo fica visível atrás e clicar fora ainda fecha.
- [ ] **Botão de ação dentro do pop-up**: texto “Pedir pelo WhatsApp” → aparece no rodapé da janela e abre a conversa citando o item; trocar para **link externo** com endereço `https://…` → abre em nova aba; endereço sem `https://` mostra aviso no editor e o botão não aparece.
- [ ] Criar um catálogo novo ligando o **WhatsApp** na criação e preenchendo o número → já nasce ligado com o número (conferir na subtela Catálogo); criar com o toggle desligado também funciona, sem botões de WhatsApp.

### 12. Importar itens + preço em massa (subtela Catálogo)
- [ ] Painel **Importar itens em massa** → colar 3 linhas `Nome; 310,00; 230,00; descrição` → prévia mostra quantos itens serão criados → **Importar** → páginas entram antes da contracapa.
- [ ] Subir um arquivo `.csv` com cabeçalho `nome;preco;descricao` → prévia conta certo, linha sem nome é ignorada e contada.
- [ ] Painel **Preço em massa** → modo **Desconto (Black Friday)**, percentual `-20` → confirmação mostra quantos itens serão afetados → aplicar → preço atual vira “de” riscado e o “por” cai 20%.
- [ ] **Ctrl+Z** desfaz o ajuste em massa; **Ctrl+Shift+Z** refaz. Testar também percentual nos dois e remover preços.

### 13. Variantes, esgotado, seção e busca
- [ ] Num item, adicionar **variantes** (ex.: 30ml R$ 150, 60ml R$ 198) → na prévia/público, tocar na variante troca o preço exibido.
- [ ] Ligar **Esgotado** num item → selo sobre a foto, preço riscado, botão vira “Avise-me quando voltar”.
- [ ] Adicionar página **+ Seção** e preencher **categoria** nos itens → seção aparece no índice do público.
- [ ] No catálogo público, botão de **busca** (lupa) → digitar parte do nome/categoria → tocar no resultado pula direto para a página.

### 14. QR Code e compartilhar
- [ ] No dashboard ou na subtela **Compartilhar** do editor, **QR Code / compartilhar** → QR aparece com o link público; **Baixar QR (PNG)** baixa a imagem.
- [ ] **Compartilhar no WhatsApp** → abre com texto pronto (título + link); **Copiar link** copia a URL completa. (Compartilhar o link funciona mesmo com o WhatsApp do catálogo desligado.)

### 15. Toggle de WhatsApp do catálogo
- [ ] Subtela **Catálogo** → **Usar WhatsApp neste catálogo** desligado → nenhum botão de WhatsApp na prévia nem no link público (item, flutuante, “Avise-me” do esgotado e botão do pop-up somem; botão de link externo do pop-up continua).
- [ ] Ligar e preencher o número → botões voltam e abrem a conversa; desligar de novo → número continua guardado ao religar.
- [ ] Catálogo antigo que já tinha número → nasce com o toggle ligado, sem mudar nada.
- [ ] Publicar sem número nenhum → publica normalmente, sem botão morto na página.

## Limites conhecidos desta versão

- Rodando local sem `DATABASE_URL`, catálogos e estatísticas ficam no **navegador** (localStorage) e o link público só abre no mesmo navegador. Em produção com banco, o link abre para qualquer pessoa — ver `docs/PRODUCAO.md`.
- Remover fundo branco é por flood fill das bordas: branco dentro do produto (rótulo claro) fica; produto claro encostado no fundo pode perder partes, e a sombra suave sai junto.


### 16. Produção (banco + link público)
- [ ] `GET /api/health` no site publicado → `mode: "banco"`, `databaseConnected: true`.
- [ ] Dashboard/editor abrem direto, sem login (nesta versão quem tiver o endereço edita — compartilhar só os links `/c/...`).
- [ ] Criar catálogo, publicar, abrir o link `/c/...` em janela anônima/celular → abre direto; rascunho no link → "não encontrado".
- [ ] Visualizar e clicar no WhatsApp/"Saiba mais" como cliente → estatísticas do catálogo registram.
- [ ] Banco vazio na primeira abertura → demo 7bios já vem publicado.
