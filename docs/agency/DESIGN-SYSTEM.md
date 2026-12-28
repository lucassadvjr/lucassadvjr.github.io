# Design system — v3 "Líquido"

Fonte da verdade: variáveis em `assets/css/site.css` (`:root`). Os sistemas da v1 e da v2 estão no histórico do Git.

## Cor

| Token | Hex | Uso |
|---|---|---|
| `--paper` | `#ffffff` | Fundo da página; texto sobre fundo escuro |
| `--ink` | `#0a0a0a` | Texto principal e a palavra LUCAS |
| `--mute` | `#5f5f66` | Texto secundário e continuação dos títulos |
| `--line` | `#e6e6e8` | Linhas de 1 px entre blocos (nunca texto) |
| `--foil` | `#3d22e0` | Único acento |
| `--alert` | `#b3261e` | Pendências, sempre com texto |
| `--night` | `#000000` | Fundo do contato |
| `--night-mute` | `#a5a5ad` | Texto secundário sobre `--night` |
| `--foil-light` | `#9d8cff` | Acento sobre `--night` |

O teste `pares de cor de texto atingem contraste AA` confere os pares de texto.

## Tipografia

Archivo variável (`assets/fonts/archivo-var.woff2`, peso 100–900, largura 62–125), licença OFL. Títulos de seção de 32 a 56 px, peso médio; texto de estudo de caso em 17–18 px com entrelinha 1,65, em coluna de cerca de 660 px. Algarismos tabulares onde os números alinham. A fonte não tem setas para a direita ou diagonais nem ✓: esses sinais são SVG.

## Palavra e balões

- Geometria: `src/wordmark.mjs`, em `wide` (3732 × 832) e `tall` (2289 × 1610, LU/CAS), com folga de 60 unidades para o balão.
- Imagens: `assets/img/balloon/{wide|tall}-{vinyl|foil}-{l|s}.webp`, fundo transparente e mesmo quadro do SVG. Teto de 300 KB nas grandes e 110 KB nas pequenas.
- O SVG mostra uma das duas composições; retrato e telas estreitas usam `tall`.

## Composição

Projetos em 12 colunas: cerca de 4 para o texto e 8 para a evidência, separados por linha de 1 px. Sem cartões, sombras ou cantos arredondados.

## Movimento e estados

O líquido é o único movimento contínuo. Pausa por botão, fora da tela e em aba oculta. Com movimento reduzido, sem JavaScript ou sem WebGL, aparece a composição parada. Hover e foco em 150 ms; foco sempre visível.

## Marca fora do site

- `favicon.svg`: mancha preta com o monograma "L" em foil. Dele saem `favicon.ico` e `apple-touch-icon.png`.
- `assets/img/og-pt.png` e `og-en.png`: 1200 × 630, a palavra com a mancha e os balões, mais uma linha com a função.
