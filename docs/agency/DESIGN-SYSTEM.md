# Design system

> **v2 em vigor ("Livro-razão ao vivo")**: tokens em `assets/css/site.css`. Cores: `--void #05070d`, `--void-2 #0c111d`, `--paper #edece6`, `--mute #a3a8b4` (8,4:1), `--signal #6e84ff` (5,9:1), `--signal-fill #3550f0` (texto branco 5,6:1), `--warn #ff7a5c`. Tipos: Anton (títulos, caixa-alta), Inter 400/500/600 (texto), Anonymous Pro (dados). O formulário contínuo mantém os tokens claros descritos abaixo. A seção a seguir documenta a v1, que continua valendo para o componente de papel.

# Design system — "Memória de cálculo"

Fonte da verdade: variáveis em `assets/css/site.css` (`:root`).

## Cor

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--paper` | `#f6f8f2` | Fundo da página | — |
| `--sheet` | `#fdfefb` | Folha do formulário, campos, molduras | — |
| `--band` | `#e1ecdb` | Faixa do formulário contínuo | — |
| `--ink` | `#14231c` | Texto principal, filetes, bloco de contato | 15,25:1 sobre papel |
| `--ink-2` | `#46554d` | Texto secundário, rótulos | 7,36:1 sobre papel; 6,46:1 sobre faixa |
| `--stamp` | `#2337a6` | Ações, links, carimbo, conferido | 9,05:1 sobre papel; branco sobre ele 9,68:1 |
| `--alert` | `#a3261c` | Pendências (sempre com texto e símbolo) | 6,04:1 sobre faixa |
| `--on-ink` | `#eef3ea` | Texto sobre `--ink` | 14,49:1 |

Todos os pares de texto passam AA; a maioria passa AAA. O teste `pares de cor de texto atingem contraste AA` verifica os tokens automaticamente.

## Tipografia

| Papel | Família | Pesos | Observação |
|---|---|---|---|
| Títulos e marca | Bitter (variável, OFL) | 700–800 | `letter-spacing` negativo só nos tamanhos grandes |
| Texto e interface | Fira Sans (OFL) | 400, 500, 600 | 17 px base, entrelinha 1,6 |
| Impressão e datas | Anonymous Pro (OFL) | 400, 700 | Só no formulário contínuo, datas e números do fluxo |

Fontes auto-hospedadas em WOFF com subconjunto latino (`tools/build_fonts.py`); duas pré-carregadas. Sem requisições a terceiros.

Escala (`--step--1` a `--step-4`): 14 → 17 → 20 → 22–28 → 32–52 → 42–86 px, com `clamp()`.

## Espaço e grid

Base 8: `--s1` 8 px … `--s7` 112 px. Largura máxima 75 rem; medida de texto 38 rem. Seções usam duas colunas assimétricas (`1fr / 1.1fr`) a partir de 56 rem.

## Componentes

- **Formulário contínuo** (`.printout`): folha com furos, faixas em pares de linhas, tabela semântica, carimbo.
- **Campos DANFE** (`.fields`): `dl` em grade com bordas compartilhadas; rótulo pequeno, valor abaixo.
- **Registro de projeto** (`.record`): tipo, nome, resumo, campos, stack, ações.
- **Livro-razão** (`.ledger`): tabela de competências; vira lista empilhada abaixo de 40 rem.
- **Linha do tempo** (`.timeline`): sequência real com marcador quadrado; o atual em azul.
- **Fluxo** (`.flow`): pipeline numerado do estudo de caso.
- **Chamadas** (`.cta`, `.cta-solid`): 48 px de altura mínima.
- **Carimbo** (`.stamp`): também usado no 404 ("não confere").

## Estados

Hover: links engrossam o sublinhado; botões invertem; títulos de projeto ganham traço azul. Foco: contorno azul de 3 px com afastamento de 3 px em todos os elementos interativos.

## Movimento

Uma sequência na home: linhas impressas em passos (`steps()`), depois o carimbo. Desativada com `prefers-reduced-motion` e inexistente sem JavaScript (o conteúdo aparece completo). Navegação entre páginas com View Transitions quando o navegador suporta.

## Marca fora do site

- Monograma (`favicon.svg`): quadrado com "L" cujo pé sobe como um sinal de conferido.
- Imagens Open Graph em PT e EN (`assets/img/og-*.png`) servem de capa para LinkedIn.
- Para currículo e apresentações: Bitter + Fira Sans, tinta `#14231c`, azul `#2337a6`, e o campo DANFE como caixa de destaque.
