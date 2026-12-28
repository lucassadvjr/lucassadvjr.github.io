# Relatório de qualidade

> Relatório da v2. O `tools/build_fonts.py` citado abaixo foi removido na v3, que usa a Archivo variável em WOFF2.

## Testes automatizados (05/12/2026)

| Suíte | Resultado | O que cobre |
|---|---|---|
| `npm test` (node:test) | 12/12 | Escape de HTML; HTML gerado igual ao `src/`; um h1 e hierarquia sem saltos; título e descrição com tamanho adequado; canonical e hreflang; `alt`, `width` e `height` em imagens; ids únicos; todo link e recurso interno existe; âncoras existem; `rel="noopener"`; JSON-LD válido; sitemap e robots; PT e EN com a mesma estrutura; contraste AA de todos os pares de texto |
| `npm run test:browser` (Playwright + Chrome) | 5/5 | Sem erros de console e sem requisições externas em 6 páginas; sem transbordamento horizontal de 320 a 1440 px (incluindo a memória de cálculo); link de pular é o primeiro Tab e o foco é visível; movimento reduzido e ausência de JavaScript mostram o conteúdo completo; CLS |

## Medições locais

Servidor local, sem limitação de rede ou CPU, Chrome headless, 390 × 844:

- CLS: 0,0001 (meta ≤ 0,1)
- LCP: 64 ms (não representa rede móvel real)
- Home: ~254 KB em 13 requisições (fontes ~180 KB). Estudo de caso: ~252 KB.
- Site anterior: GLB de 4,7 MB + Three.js + Google Fonts por CDN.

**Não medido**: Lighthouse, INP e Core Web Vitals de campo. O Lighthouse e o axe-core não estavam disponíveis no ambiente (sem acesso ao npm). Recomendação após publicar: rodar o PageSpeed Insights em `https://lucassadvjr.github.io/` e `/projetos/revisor-nfe/` e registrar aqui. A expectativa, por ser HTML estático com 1,5 KB de JS, é ficar acima de 95 nas quatro categorias, mas isso é uma estimativa e não um resultado.

## Conselho de avaliação independente

Um subagente sem contexto do trabalho revisou capturas, código e fontes dos fatos e deu as notas abaixo à primeira versão. A coluna "Depois" é a reavaliação após as correções, feita pela direção com base nas evidências listadas — não é uma nova nota independente.

| Critério | Meta | Conselho (v1) | Correções aplicadas | Depois |
|---|---:|---:|---|---:|
| Originalidade visual | 9 | 7,5 | Faixas na tabela de competências, foto em campo DANFE, carimbo sobre a folha | 8,5 |
| Identidade de marca | 9 | 7 | Linguagem do formulário estendida a mais seções | 8 |
| Direção artística | 9 | 7 | Faixas de borda a borda na folha; retrato sem inclinação; carimbo sobrepondo o papel | 8,5 |
| Posicionamento profissional | 9 | 8,5 | Textos de faturista e de "piloto" corrigidos | 9 |
| Experiência do usuário | 9 | 7,5 | Idioma ao lado da marca no mobile; lead mais curto; desalinhamento corrigido | 8,5 |
| Qualidade da comunicação | 9 | 8 | Afirmações frágeis removidas; tabela de competências corrigida (JPA) | 9 |
| Responsividade | 9 | 7 | Fórmulas sem quebra acima de 416 px; teste de transbordamento da folha | 9 |
| Engenharia de software | 9 | 8 | Testes ampliados; `programmingLanguage` correto | 8,5 |
| Performance | 9 | 8 | Itálico não usado removido; WOFF2 pendente | 8,5 |
| Acessibilidade | 9 | 8 | h3 nos princípios, h4 nos projetos menores, rótulos em português, `aria-label` no idioma, símbolos ✓/✗ fora da leitura | 9 |
| SEO | 9 | 8 | Título de 48 caracteres; JSON-LD por idioma | 9 |
| Manutenibilidade | 9 | 8,5 | README e testes de sincronia | 9 |

### Abaixo da meta e por quê

- **Identidade (8)** e **originalidade (8,5)**: os cabeçalhos de seção ainda seguem o mesmo padrão. Próximo passo: uma variação por seção derivada do formulário (por exemplo, a trajetória como canhoto destacável). Depende de decisão de direção com o Lucas.
- **Performance (8,5)**: fontes em WOFF, não WOFF2 (o ambiente não tinha o compressor Brotli). Rodar `tools/build_fonts.py` com `opts.flavor = "woff2"` e o pacote `brotli` reduz cerca de 30%.
- **Engenharia (8,5)**: sem TypeScript nem lint; aceitável para ~350 linhas, revisar se o site crescer.
- **Estudo de caso do Revisor sem captura real**: as capturas do painel citadas no `CHECKPOINT-UI.md` não estão versionadas no repositório do Revisor. Assim que existirem, entram em `tools/source-images/`.

## Pontos rejeitados da revisão

- Numerar seções como "folha 02/06": as seções não são uma sequência; seria decoração.
- Cortar "Luz & Fé": mantido porque é um dos dois projetos publicados e a descrição explica a técnica.
