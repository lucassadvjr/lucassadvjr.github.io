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
| GSAP / Motion / Three.js / WebGL | Não | Há uma única animação; CSS resolve com acessibilidade e zero KB extras |
| TypeScript | Não por ora | O gerador tem ~350 linhas; os testes cobrem a saída. Pode entrar junto com Astro |
| **Gerador próprio em Node, sem dependências** | **Sim** | Componentização e i18n sem nada para instalar; a saída é HTML puro versionado |

## Estrutura

```
src/content/site.mjs       textos institucionais (pt, en)
src/content/projects.mjs   projetos, estudos de caso, bancada (pt, en)
src/render.mjs             templates puros + escape de HTML
scripts/build.mjs          escreve as páginas, sitemap.xml e robots.txt
assets/css/site.css        tokens e componentes
assets/js/site.js          melhorias progressivas (impressão, copiar e-mail, ano)
assets/fonts/              WOFF em subconjunto + licenças OFL
assets/img/work/           WebP responsivos (800/1600 px)
tools/                     scripts de geração de fontes, imagens e ícones
tests/                     node:test estático e Playwright
```

Os HTML gerados ficam na raiz e são versionados, porque o GitHub Pages serve o branch como está. O teste "arquivos gerados estão atualizados" falha se alguém editar `src/` e esquecer `npm run build`.

## Segurança

- Interpolações passam por `esc()`; só HTML de template usa `raw()`. Testado.
- Nenhum script de terceiros, nenhuma requisição externa (testado no navegador).
- Links externos com `rel="noopener"` (testado); JSON-LD com `<` escapado.
- Sem formulários nem coleta de dados. O PHP do template foi removido (não roda no GitHub Pages).

## Performance

- Home: cerca de 254 KB em 13 requisições, sendo ~180 KB de fontes. Antes: GLB de 4,7 MB, Three.js e Google Fonts por CDN.
- Imagens com `width`/`height`, `srcset`, `loading="lazy"` fora da primeira dobra.
- CSS único (≈25 KB sem compressão), JS de 1,5 KB com `defer`.

## Publicação

Nenhuma mudança: GitHub Pages servindo o branch principal pela raiz. Para publicar, basta mesclar o branch `rebrand-memoria-de-calculo` em `main`.
