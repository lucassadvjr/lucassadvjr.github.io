# Checkpoint — reformulação do portfólio

Atualizado em 28/12/2026. Direção v3 "Líquido", publicada no `main` com autorização do Lucas.

## Versões

| Versão | Branch | Situação |
|---|---|---|
| v1 "Memória de cálculo" | só no histórico do Git | Substituída |
| v2 "Livro-razão ao vivo" | commit `532a25e` | Substituída pela v3 |
| v3 "Líquido" | `rebrand-v3-liquido` | Publicada em 28/12/2026 |

A v3 nasceu de um pedido do Lucas com duas imagens de referência. Direção em `docs/agency/CREATIVE-DIRECTION.md`, decisões D19 a D28 em `docs/agency/DECISIONS.md`. `docs/agency/QUALITY-REPORT.md` e as capturas em `docs/agency/screenshots/` são das versões anteriores.

## Para continuar

```bash
git checkout rebrand-v3-liquido
npm run build && npm test
npm run test:browser   # requer PLAYWRIGHT_PATH; ver README
npm run serve          # http://localhost:8000
```

## Pendências que dependem do Lucas

1. Ver a v3 no computador e no celular e dar retorno.
2. Revisar os textos (trajetória, "Fui faturista", estudo de caso do Revisor) e confirmar o e-mail público.
3. Autorizar a publicação: mesclar em `main` e enviar ao GitHub.

## Pendências técnicas

- Relatório de qualidade e capturas da v3.
- PageSpeed Insights depois de publicar.
