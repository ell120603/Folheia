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

## Limites conhecidos desta versão

- Catálogos e estatísticas ficam no **navegador** (localStorage): o link público só abre no mesmo navegador onde o catálogo foi criado. Nuvem e login são a fase 2 (Supabase).
- Remover fundo branco é por cor: produto branco sobre fundo branco pode perder partes claras.
