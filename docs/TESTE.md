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

### 1. Dashboard
- [ ] Abrir `localhost:3000` → painel escuro com estatísticas, gráfico de 7 dias e o catálogo demo **7bios Beauty — Black Friday** na lista.
- [ ] Clicar em **copiar link** do demo → link `/c/7bios-black-friday` copiado.

### 2. Criar catálogo por segmento
- [ ] **Novo catálogo** → escolher um segmento (ex.: Comida & delivery) → tema e páginas de exemplo já vêm coerentes com o segmento.
- [ ] Trocar tamanho da página (ex.: 1080 × 1920) e tema de cores → seleção marcada.
- [ ] Abrir **Personalizar sons, efeitos e páginas** → escolher som, efeitos e layout de item → **Criar e abrir o editor** → cai direto no editor com capa + itens + contracapa.

### 3. Capa (layouts e oferta)
- [ ] No editor, selecionar a capa → painel **Capa** com 4 layouts: clássica, oferta, foto total, minimalista.
- [ ] Layout **oferta** → campo de texto de oferta aparece; escrever "BLACK FRIDAY" → texto grande no topo da prévia.
- [ ] Trocar cor e tamanho do título → prévia muda na hora; **Voltar ao padrão** desfaz a cor.

### 4. Upload ajustado + remover fundo branco
- [ ] Selecionar um item → painel **Envio de foto** → enviar uma foto qualquer → dimensões mostram **Foto: 800×1000 · Página: 800×1000** (ou o tamanho escolhido).
- [ ] Alternar **Cortar / Completar** e enviar de novo → cortar preenche a página; completar mostra a foto inteira com bordas na cor escolhida.
- [ ] Enviar foto de produto em **fundo branco** com **Remover fundo branco** ligado → fundo some e o fundo do tema aparece atrás do produto.
- [ ] Mexer nos sliders de **zoom e posição** → foto reenquadra ao vivo na prévia, sem reenviar.
- [ ] Trocar **foto encaixada ↔ foto na página toda** → encaixada mostra o fundo do tema; página toda cobre tudo.

### 5. Sons (ouvir cada um)
- [ ] Painel **Sons** → clicar **▶ Ouvir** em cada um: papel, papel suave, cartolina, vento, clique, sino → cada um soa diferente; **nenhum** não tem botão.
- [ ] Mover o **volume** e ouvir de novo → volume muda.
- [ ] Folhear na prévia → som toca ao virar, acompanhando a velocidade da virada.

### 6. Efeitos
- [ ] Painel **Efeitos** → ligar **partículas douradas** → pontinhos de luz sobem na capa da prévia.
- [ ] Ligar **vinheta**, **textura de papel** e **moldura nas páginas** → páginas ganham cantos escuros, grão e moldura fina.
- [ ] **Animação do título da capa** (subir/aparecer/zoom) → recarregar a prévia folheando até a capa mostra a animação.
- [ ] **Velocidade da virada** lenta/rápida → folha vira mais devagar/mais rápido, e o som acompanha.
- [ ] **Estilo da virada** deslizar e fade → vira uma página por vez deslizando/aparecendo; voltar para **livro 3D** restaura as duas páginas.
- [ ] **Brilho na capa** lento/rápido e **sombra do livro** suave/forte → diferença visível na prévia.

### 7. Layouts de página e edição
- [ ] Selecionar um item → trocar **layout da página**: padrão, foto total, dividido, centralizado, informativo → prévia muda na hora.
- [ ] **Posição do bloco de texto** topo/centro/embaixo num item e na capa → bloco de texto muda de lugar; tocar de novo na mesma opção volta ao padrão do layout.
- [ ] **Texto extra livre**: escrever "NOVO" → selo aparece no topo direito; trocar para **faixa** e **simples**, mudar o canto e a cor → prévia acompanha; apagar o texto some com o bloco.
- [ ] **Alinhamento do texto** esquerda/centralizado → texto acompanha.
- [ ] **Duplicar página** (botão ⧉ na lista) → cópia entra logo abaixo, já selecionada.
- [ ] Painel **Tema**: trocar **fonte**, **cor do preço** e **cor da etiqueta** → itens refletem na prévia.
- [ ] Painel **Catálogo**: preencher **validade da promoção** → texto aparece no rodapé dos itens.
- [ ] Desligar **número da página** → números somem das páginas.

### 7b. Catálogo informativo (muito texto, sem preço)
- [ ] **Novo catálogo** → segmento **Informativo / institucional** → criar → nasce com capa, "Sobre nós", "Como trabalhamos", "Serviços e condições" e contato, sem nenhum preço.
- [ ] Selecionar **Sobre nós** → texto em parágrafos; trocar **layout da página de texto** (centralizado / a partir do topo / foto no topo — foto no topo pede enviar uma foto) → prévia muda.
- [ ] Colar um texto bem longo na descrição → contador de caracteres sobe, aviso amigável aparece, e na prévia o texto **rola por dentro** da página sem cortar nada.
- [ ] Trocar **tamanho do texto** P/M/G e **duas colunas** → em janela larga o texto divide em duas colunas; estreitando até celular, volta para uma coluna sem quebrar.
- [ ] Item **Como trabalhamos** (layout informativo) → foto menor ou sem foto, texto longo rolável, sem preço; preencher preço e botão de WhatsApp continua opcional.

### 8. Publicar e abrir o link público
- [ ] Clicar **Publicar catálogo** → botão vira "Despublicar" e aparece **Ver publicado**.
- [ ] Abrir `/c/[slug]` do seu catálogo → livro folheável em tela cheia, com som, brilho e efeitos escolhidos.
- [ ] Folhear com clique, botões ‹ › e setas do teclado → páginas viram; botão de som liga/desliga.
- [ ] Botão **☰ índice** → lista de páginas; clicar num item pula direto para ele.
- [ ] Se ligou **confete ao abrir** e **brilho atrás do livro** → confete cai uma vez e há halo atrás do livro.
- [ ] Diminuir a janela do navegador até largura de celular → vira página única, sem rolagem lateral.

### 9. Conferir estatísticas
- [ ] Voltar ao dashboard (`localhost:3000`) → visualizações do catálogo aumentaram depois de abrir o link público.
- [ ] Clicar num botão de WhatsApp do catálogo público e voltar → cliques de WhatsApp também sobem.
- [ ] No dashboard, **Estatísticas** do catálogo → gráfico de 14 dias, totais, taxa de clique e páginas mais clicadas (cliques novos guardam a página).

### 10. Pop-up “Saiba mais” (botão + janela personalizáveis)
- [ ] No editor, selecionar um item → painel **Pop-up “Saiba mais”** → ligar → botão aparece na prévia, embaixo no centro.
- [ ] Grupo **Botão**: trocar texto, posição (4 cantos/centro), estilo (pílula/selo/só texto), tamanho P/M/G, ícone (ⓘ/+/ ?/nenhum), cores e **pulso** → prévia acompanha na hora.
- [ ] Grupo **Janela**: título e texto longo em parágrafos, estilo **cartão** e **folha**, tamanho P/M/G e cores → clicar no botão na prévia abre a janela.
- [ ] Fechar de três jeitos: **X**, clicando fora e **Esc** → fecha nos três; folhear continua funcionando fora do botão.
- [ ] No catálogo público, abrir o pop-up e voltar às **Estatísticas** → aberturas de “Saiba mais” sobem, com a página na lista de mais clicadas.
- [ ] Grupo **Janela**: enviar **imagem** → aparece como faixa no topo; trocar para **Fundo da janela** → imagem atrás do texto com véu, leitura continua boa; **Remover imagem** volta ao normal.
- [ ] **Animação de abertura** subir/fade/zoom e **fundo atrás** escuro/desfoque/claro/nenhum → abrir o pop-up na prévia a cada troca; em “nenhum” o catálogo fica visível atrás e clicar fora ainda fecha.
- [ ] **Botão de ação dentro do pop-up**: texto “Pedir pelo WhatsApp” → aparece no rodapé da janela e abre a conversa citando o item; trocar para **link externo** com endereço `https://…` → abre em nova aba; endereço sem `https://` mostra aviso no editor e o botão não aparece.
- [ ] Criar um catálogo novo preenchendo **WhatsApp da loja (com DDD)** na criação → já nasce com o número (conferir no editor, painel Catálogo); deixar vazio também cria normalmente.

### 11. Importar itens + preço em massa
- [ ] Painel **Importar itens em massa** → colar 3 linhas `Nome; 310,00; 230,00; descrição` → prévia mostra quantos itens serão criados → **Importar** → páginas entram antes da contracapa.
- [ ] Subir um arquivo `.csv` com cabeçalho `nome;preco;descricao` → prévia conta certo, linha sem nome é ignorada e contada.
- [ ] Painel **Preço em massa** → modo **Desconto (Black Friday)**, percentual `-20` → confirmação mostra quantos itens serão afetados → aplicar → preço atual vira “de” riscado e o “por” cai 20%.
- [ ] **Ctrl+Z** desfaz o ajuste em massa; **Ctrl+Shift+Z** refaz. Testar também percentual nos dois e remover preços.

### 12. Reordenar, prévia celular, variantes, esgotado, seção e busca
- [ ] **Arrastar** uma página na lista para outra posição → ordem muda; botões ↑↓ continuam funcionando.
- [ ] Na **Prévia ao vivo**, alternar **Desktop ↔ Celular** → celular mostra página única em ~390px; voltar restaura o livro aberto.
- [ ] Num item, adicionar **variantes** (ex.: 30ml R$ 150, 60ml R$ 198) → na prévia/público, tocar na variante troca o preço exibido.
- [ ] Ligar **Esgotado** num item → selo sobre a foto, preço riscado, botão vira “Avise-me quando voltar”.
- [ ] Adicionar página **+ Seção** e preencher **categoria** nos itens → seção aparece no índice do público.
- [ ] No catálogo público, botão de **busca** (lupa) → digitar parte do nome/categoria → tocar no resultado pula direto para a página.

### 13. QR Code e compartilhar
- [ ] No dashboard, **QR Code / compartilhar** num catálogo → QR aparece com o link público; **Baixar QR (PNG)** baixa a imagem.
- [ ] **Compartilhar no WhatsApp** → abre com texto pronto (título + link); **Copiar link** copia a URL completa.

## Limites conhecidos desta versão

- Catálogos e estatísticas ficam no **navegador** (localStorage): o link público só abre no mesmo navegador onde o catálogo foi criado. Nuvem e login são a fase 2 (Supabase).
- Remover fundo branco é por cor: produto branco sobre fundo branco pode perder partes claras.
