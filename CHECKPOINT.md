# Checkpoint — reformulação do portfólio

Branch local: `rebrand-memoria-de-calculo` (a partir de `main` em `e071181`). **Nada foi enviado ao GitHub.**

## Fases

| Fase | Situação | Documento |
|---|---|---|
| 1 Discovery | Concluída | `docs/agency/PROJECT-AUDIT.md`, `MARKET-RESEARCH.md`, `AGENT-ROSTER.md` |
| 2 Strategy | Concluída | `BRAND-STRATEGY.md`, `CONTENT-STRATEGY.md` |
| 3 Creative Direction | Concluída (conceito A) | `CREATIVE-DIRECTION.md` |
| 4 Design System | Concluída | `DESIGN-SYSTEM.md` |
| 5 UX Architecture | Concluída | `CONTENT-STRATEGY.md` |
| 6 Engineering | Concluída | `TECHNICAL-ARCHITECTURE.md` |
| 7 QA | Concluída: 12/12 estáticos, 5/5 navegador | `QUALITY-REPORT.md` |
| 8 Creative Review | Concluída (subagente independente) | `QUALITY-REPORT.md` |
| 9 Refinement | Uma rodada concluída | `QUALITY-REPORT.md` |
| 10 Delivery | Commits locais prontos; aguardando autorização para publicar | — |

## Para continuar

```bash
git checkout rebrand-memoria-de-calculo
npm run build && npm test && npm run test:browser
npm run serve   # http://localhost:8000
```

## Pendências que dependem do Lucas

1. Revisar os textos (especialmente trajetória, "Fui faturista" e o estudo de caso do Revisor) e confirmar o uso do e-mail `lucassa211196@gmail.com`.
2. Autorizar a publicação: mesclar o branch em `main` e enviar ao GitHub.
3. Se existir material público do GeoSafra, enviar o link para virar estudo de caso.
4. Versionar capturas do painel do Revisor para ilustrar o estudo de caso.

## Pendências técnicas

- Fontes em WOFF2 (precisa do pacote `brotli`).
- PageSpeed Insights após publicar.
- Considerar migração para Astro + TypeScript se o site passar de ~10 páginas.
