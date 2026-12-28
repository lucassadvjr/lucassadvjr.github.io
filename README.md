# Portfólio — Lucas Souza

Site pessoal de Lucas Souza, desenvolvedor back-end. Endereço: <https://lucassadvjr.github.io>.

Identidade v3 "Líquido": página branca, LUCAS gigante em preto e um líquido que revela as letras como balões infláveis. Detalhes em [`docs/agency/`](docs/agency/).

## Como funciona

O conteúdo fica em `src/content/` (português e inglês). Um gerador sem dependências (`scripts/build.mjs`) transforma o conteúdo em HTML estático, versionado na raiz para o GitHub Pages servir como está.

```bash
npm run build          # gera index.html, en/, projetos/, 404.html, sitemap.xml e robots.txt
npm test               # verificações estáticas (estrutura, SEO, links, contraste, balões)
npm run test:browser   # Playwright: console, transbordamento, teclado, líquido, CLS
npm run serve          # http://localhost:8000
```

Requer Node 20 ou superior. O teste de navegador usa o Edge no Windows ou o Chrome no Linux (`CHROME_PATH` indica outro) e o pacote `playwright`, instalado fora do repositório. Sem o pacote, é ignorado.

```powershell
$env:PLAYWRIGHT_PATH = "C:\ferramentas\node_modules\playwright"; npm run test:browser
```

Para refazer balões, ícones e imagens Open Graph, `BALLOON_TOOLS` indica a pasta que contém `node_modules` com `sharp`, `fontkit` e `playwright`:

```powershell
$env:BALLOON_TOOLS = "C:\ferramentas"; node tools/build_balloons.mjs; node tools/build_icons.mjs
```

## Editar conteúdo

1. Altere `src/content/site.mjs` ou `src/content/projects.mjs`. Toda afirmação deve ter fonte verificável (veja `docs/agency/CONTENT-STRATEGY.md`).
2. Rode `npm run build` e `npm test`. O teste falha se os HTML estiverem desatualizados em relação a `src/`.

Para adicionar um estudo de caso, crie um item com `caseStudy: true` e os campos de `pt` e `en` seguindo o Revisor de NF-e como modelo.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `src/` | Conteúdo, templates e geometria da palavra (`wordmark.mjs`) |
| `scripts/build.mjs` | Gerador estático |
| `assets/css/site.css` | Tokens e componentes |
| `assets/js/` | `liquid.js` (líquido do hero) e `site.js` (melhorias progressivas) |
| `assets/fonts/` | Archivo variável em WOFF2, com licença OFL |
| `assets/img/balloon/` | Balões gerados por `tools/build_balloons.mjs` |
| `assets/img/work/` | Imagens WebP geradas por `tools/build_images.mjs` |
| `tools/` | Geração de balões, imagens, ícones e imagens Open Graph |
| `tests/` | Testes com `node:test` e servidor local |
| `docs/agency/` | Auditoria, estratégia, direção criativa, design system, decisões e qualidade |

## Licenças

Código sob a licença em `LICENSE`. Fonte Archivo sob SIL Open Font License (arquivo em `assets/fonts/`).
