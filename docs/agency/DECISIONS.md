# Registro de decisões

| # | Data | Decisão | Motivo | Reversível? |
|---|---|---|---|---|
| D1 | 05/12/2026 | Trabalho em branch local `rebrand-memoria-de-calculo`, sem push | Publicação exige autorização do Lucas | Sim |
| D2 | 05/12/2026 | Conceito "Memória de cálculo" (A) em vez de Planta de sistemas (B) ou Bancada experimental (C) | Pontuação 29/20/10 em `CREATIVE-DIRECTION.md` | Sim |
| D3 | 05/12/2026 | Manter site estático no GitHub Pages; gerador próprio em Node sem dependências | Plataforma adequada; sem acesso ao npm no ambiente; menos manutenção | Sim; migração para Astro documentada |
| D4 | 05/12/2026 | Remover a cena 3D (Three.js + GLB de 4,7 MB), cursor e partículas | Não servem ao posicionamento; custo de performance; dependência de CDN | Sim, via `git show e071181:assets/java_logo.glb` |
| D5 | 05/12/2026 | Remover `assets/vendor`, `forms/` e imagens do template | Não usados; PHP não executa no GitHub Pages | Sim, pelo histórico |
| D6 | 05/12/2026 | Revisor de NF-e como projeto principal | Projeto mais recente, público, testado e alinhado à trajetória fiscal | — |
| D7 | 05/12/2026 | GeoSafra incluído como segundo estudo de caso, após o Lucas indicar o repositório | Fonte: github.com/Atomo87/Space-Apps-Hackathon; autoria do geo-service confirmada pelos commits de lucassadvjr; parceiro (Leandro, @Atomo87) creditado | — |
| D8 | 05/12/2026 | Instagram removido dos contatos; e-mail adicionado | E-mail já é público no README do perfil; Instagram é pessoal | Sim |
| D9 | 05/12/2026 | Fontes auto-hospedadas (Bitter, Fira Sans, Anonymous Pro) em WOFF | Sem requisições a terceiros; o ambiente não tinha compressor WOFF2 | Converter para WOFF2 reduz ~30% |
| D10 | 05/12/2026 | Versão em inglês completa (home e estudos de caso) | Recrutadores e líderes técnicos de fora do Brasil; custo baixo com o conteúdo em dados | Sim |
| D11 | 05/12/2026 | Memória de cálculo da home é fictícia e rotulada como tal | Não expor notas reais; os valores seguem as regras do motor (CST 20, redução de base, carga de 7%) | — |
| D12 | 05/12/2026 | Controle de abastecimento e todo-list retirados | Sem repositório ou evidência (abastecimento) e redundante com a API de usuários (todo-list), conforme o conselho | Sim |
| D13 | 05/12/2026 | Página antiga do Pomodoro deixou de ser apontada para a raiz | O link anterior levava ao próprio portfólio; agora aponta para `/pomodoro/` publicado | — |
| D14 | 05/12/2026 | Correções do conselho independente aplicadas (ver QUALITY-REPORT) | Afirmações sem prova sobre faturamento e piloto; JPA atribuído ao projeto errado | — |
| D15 | 05/12/2026 | Nova direção v2 "Livro-razão ao vivo" (branch `rebrand-v2-live-ledger`) | Retorno do Lucas: v1 sem impacto | v1 preservada em `rebrand-memoria-de-calculo` |
| D16 | 05/12/2026 | WebGL e animações escritos à mão, sem GSAP/Three.js/Lenis | Sem acesso ao npm; shader de ~40 linhas é mais leve que as bibliotecas | Sim |
| D17 | 05/12/2026 | Galeria horizontal fixada só quando os painéis cabem na altura da tela (a partir de 1200 px de largura) | Evitar conteúdo cortado em notebooks pequenos | Sim |
| D18 | 05/12/2026 | Pré-carregador de 0,65 s só na primeira visita da sessão | Impacto de entrada sem prejudicar o LCP em visitas seguintes | Sim |
| D19 | 28/12/2026 | Nova direção v3 "Líquido" (branch `rebrand-v3-liquido`) | Pedido do Lucas, a partir de duas imagens de referência: página branca, palavra gigante em preto e um líquido preto que revela as letras como balões | v2 preservada em `rebrand-v2-live-ledger` |
| D20 | 28/12/2026 | Usar da referência só a ideia, com nome, letras, textos e imagens próprios | O trabalho de origem é de um estúdio de Paris; copiar seria apropriação | — |
| D21 | 28/12/2026 | Balões pré-renderizados em WebP, em dois recortes (uma linha e LU/CAS), dois materiais e dois tamanhos | Aparência fotorrealista sem carregar motor 3D nem modelo na página | Sim; `tools/build_balloons.mjs` |
| D22 | 28/12/2026 | Geometria única da palavra em `src/wordmark.mjs`, usada pelo SVG, pelos balões, pelo canvas e pelas imagens Open Graph | Letra plana e balão precisam coincidir ao pixel | Sim |
| D23 | 28/12/2026 | As letras pretas são SVG no DOM; o canvas só desenha a mancha e é transparente fora dela | Sem JavaScript, sem WebGL ou com movimento reduzido, a composição parada continua completa | Sim |
| D24 | 28/12/2026 | Archivo variável em WOFF2 como única família; saem Anton, Inter e Anonymous Pro | Um arquivo cobre texto e título; as letras da palavra são da mesma família | Sim |
| D25 | 28/12/2026 | Saem pré-carregador, cursor customizado, faixa rolante, galeria horizontal, rótulos em caixa-alta e numeração decorativa | A pesquisa de referências mostrou sites fortes sem esses recursos; o hero concentra o movimento. Substitui D17 e D18 | Sim |
| D26 | 28/12/2026 | Projetos em blocos com evidência grande (memória de cálculo, fluxo de arquitetura ou captura real) | O trabalho deve ocupar mais espaço que a descrição dele | Sim |
| D27 | 28/12/2026 | Botões visíveis para pausar o líquido e trocar o material | Movimento contínuo precisa de controle (WCAG 2.2.2) | — |
| D28 | 28/12/2026 | Testes de navegador também no Windows, com o Edge instalado, e Playwright indicado por `PLAYWRIGHT_PATH` | O repositório segue sem dependências; o ambiente atual é Windows | Sim |
| D29 | 28/12/2026 | Playwright como dependência de desenvolvimento e testes no GitHub Actions a cada envio (substitui a parte do `PLAYWRIGHT_PATH` em D28) | Sem o pacote, os testes de navegador eram ignorados em silêncio; o site publicado e o build seguem sem dependências | Sim |
