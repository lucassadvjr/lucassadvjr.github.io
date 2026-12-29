# Arquitetura técnica

## Decisão: reconstruir, mantendo a plataforma

Refatorar o site anterior não resolveria os problemas centrais (conteúdo, identidade, peso), e quase nada do CSS ou do JavaScript servia ao novo conceito. A plataforma, porém, estava certa: GitHub Pages servindo arquivos estáticos, sem servidor e sem custo. Por isso:

- **Mantido**: site estático, publicado da raiz do branch, sem framework, sem CDN.
- **Reconstruído**: conteúdo, templates, CSS, JavaScript, imagens, fontes, SEO.

### Tecnologias avaliadas

| Opção | Decisão | Motivo |
|---|---|---|
| Next.js / React | Não | Seis páginas de conteúdo não precisam de hidratação nem de runtime de 80+ KB |
| Astro | Bom candidato, adiado | Exigiria npm e etapa de build no CI; o ambiente desta reformulação não tinha acesso ao registro npm. A estrutura de `src/` permite migrar depois sem reescrever o conteúdo |
| Tailwind | Não | Um design system pequeno com tokens em CSS nativo é mais legível e não depende de build |
| GSAP / Motion / Three.js | Não | O único efeito contínuo é o líquido do hero, um módulo WebGL próprio (`assets/js/liquid.js`) |
| TypeScript | Não por ora | O gerador tem ~350 linhas; os testes cobrem a saída. Pode entrar junto com Astro |
| **Gerador próprio em Node, sem dependências** | **Sim** | Componentização e i18n sem nada para instalar; a saída é HTML puro versionado |

## Estrutura

```
src/content/site.mjs       textos institucionais (pt, en)
src/content/projects.mjs   projetos, estudos de caso, bancada (pt, en)
src/wordmark.mjs           geometria da palavra LUCAS (fonte única)
src/render.mjs             templates puros + escape de HTML
scripts/build.mjs          escreve as páginas, sitemap.xml e robots.txt
assets/css/site.css        tokens e componentes
assets/js/site.js          melhorias progressivas
assets/js/liquid.js        líquido do hero em WebGL (módulo ES)
assets/fonts/              Archivo variável em WOFF2 + licença OFL
assets/img/balloon/        balões pré-renderizados (WebP com transparência)
assets/img/work/           WebP responsivos (800/1600 px)
tools/                     geração de balões, imagens, ícones e Open Graph
tests/                     node:test estático, Playwright e servidor local
```

Os HTML gerados ficam na raiz e são versionados, porque o GitHub Pages serve o branch como está. O teste "arquivos gerados estão atualizados" falha se alguém editar `src/` e esquecer `npm run build`.

## Segurança

- Interpolações passam por `esc()`; só HTML de template usa `raw()`. Testado.
- Nenhum script de terceiros, nenhuma requisição externa (testado no navegador).
- Links externos com `rel="noopener"` (testado); JSON-LD com `<` escapado.
- Sem formulários nem coleta de dados. O PHP do template foi removido (não roda no GitHub Pages).

## Hero líquido

1. O HTML já traz a palavra em SVG e a composição parada (`.word-still`). Isso basta para quem não tem JavaScript ou WebGL ou prefere menos movimento.
2. `mountLiquid(section)` lê a caixa do SVG visível, carrega o balão correspondente e desenha num canvas transparente fora da mancha.
3. Com o primeiro quadro pronto, a seção ganha a classe `liquid-on` e o CSS esconde a composição parada. Em falha ou perda de contexto, a classe sai e ela volta.
4. O canvas é decorativo (`aria-hidden`) e não recebe eventos (`pointer-events: none`), então o toque continua rolando a página.

## Performance

- Uma única fonte variável (cerca de 100 KB).
- Balões com teto de peso conferido em teste: 300 KB (grande) e 110 KB (pequeno).
- Imagens com `width`/`height`; CLS abaixo de 0,1 conferido no teste de navegador.

## Testes

- `npm test`: HTML gerado, SEO, links, contraste, palavra em SVG, balões e fontes.
- `npm run test:browser`: Playwright no Edge (Windows), no Chrome (Linux) ou no navegador de `CHROME_PATH`. O pacote é dependência só de desenvolvimento (`npm install`); sem ele, o teste falha em vez de ser ignorado.
- GitHub Actions (`.github/workflows/testes.yml`): roda as duas suítes a cada envio.

## Publicação

GitHub Pages serve o branch `main` pela raiz. A v3 foi publicada em 28/12/2026. Novas versões: mesclar em `main` e enviar, com autorização do Lucas.
