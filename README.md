# Portfólio — Lucas Souza

Site pessoal de Lucas Souza, desenvolvedor back-end. Publicado pelo GitHub Pages em <https://lucassadvjr.github.io>.

Identidade "Memória de cálculo": formulário contínuo, campos no estilo DANFE e carimbo de conferência, a partir do trabalho com documentos fiscais e do Revisor de NF-e. Detalhes em [`docs/agency/`](docs/agency/).

## Como funciona

O conteúdo fica em `src/content/` (português e inglês). Um gerador sem dependências (`scripts/build.mjs`) transforma o conteúdo em HTML estático, versionado na raiz para o GitHub Pages servir como está.

```bash
npm run build          # gera index.html, en/, projetos/, 404.html, sitemap.xml e robots.txt
npm test               # verificações estáticas (estrutura, SEO, links, contraste)
npm run test:browser   # Playwright: console, transbordamento, teclado, movimento reduzido, CLS
npm run serve          # http://localhost:8000
```

Requer Node 20 ou superior. O teste de navegador usa o pacote `playwright` e um Chromium; sem eles, é ignorado.

## Editar conteúdo

1. Altere `src/content/site.mjs` ou `src/content/projects.mjs`. Toda afirmação deve ter fonte verificável (veja `docs/agency/CONTENT-STRATEGY.md`).
2. Rode `npm run build` e `npm test`. O teste falha se os HTML estiverem desatualizados em relação a `src/`.

Para adicionar um estudo de caso, crie um item com `caseStudy: true` e os campos de `pt` e `en` seguindo o Revisor de NF-e como modelo.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `src/` | Conteúdo e templates |
| `scripts/build.mjs` | Gerador estático |
| `assets/css/site.css` | Tokens e componentes |
| `assets/js/site.js` | Melhorias progressivas (impressão animada, copiar e-mail) |
| `assets/fonts/` | Bitter, Fira Sans e Anonymous Pro em WOFF, com licenças OFL |
| `assets/img/work/` | Imagens WebP geradas por `tools/build_images.mjs` |
| `tools/` | Geração de fontes, imagens, ícones e imagens Open Graph |
| `tests/` | Testes com `node:test` |
| `docs/agency/` | Auditoria, estratégia, direção criativa, design system, decisões e qualidade |

## Licenças

Código sob a licença em `LICENSE`. Fontes sob SIL Open Font License (arquivos em `assets/fonts/`).
