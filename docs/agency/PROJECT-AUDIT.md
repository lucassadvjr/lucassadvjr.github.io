# Auditoria inicial — 05/12/2026

Ponto de partida: commit `e071181` (branch `main`). Capturas em `screenshots/antes-*.webp`.

## O que existia

- Página única estática (`index.html`, 102 linhas) servida pelo GitHub Pages, sem build.
- `assets/css/main.css` (274 linhas) com tokens escuros, verde-lima e ciano.
- `assets/js/main.js`: menu, revelação no scroll e cena Three.js com o modelo `java_logo.glb` (4,7 MB) carregado da CDN jsDelivr via import map.
- `assets/js/motion-effects.js`: cursor customizado e campo de partículas em Canvas 2D, com testes (`tests/motion-effects.test.cjs`).
- Sobras do template iPortfolio (BootstrapMade): `assets/vendor` (11 MB: Bootstrap, AOS, Swiper, Isotope, GLightbox, Typed.js, PureCounter, validate.js), `forms/*.php`, fotos de depoimentos, imagens "books/branding", `Readme.txt`, `assets/scss`.
- Conteúdo: Sobre, Stack, Trajetória (Wit Gestão, Engenharia de Software, Transcol), quatro projetos (ERP LSDEV, Pomodoro, LookFashion, controle de abastecimento) e contato por WhatsApp.

## Pontos fortes

- Já havia cuidado com acessibilidade: link de pular, `prefers-reduced-motion`, cursor nativo no teclado, conteúdo visível sem JavaScript.
- Trajetória real e bem descrita; capturas reais do ERP e da LookFashion.
- README e `docs/motion-review.md` documentavam decisões técnicas.

## Problemas, por gravidade

| Gravidade | Problema | Evidência |
|---|---|---|
| Alta | Posicionamento fraco: "Tecnologia em movimento" não diz o que Lucas resolve; o projeto mais forte (Revisor de NF-e, publicado no GitHub) não aparecia. | Hero e seção de projetos |
| Alta | Identidade genérica de portfólio dev: fundo quase preto, verde-lima, grid, partículas, objeto 3D de xícara Java. É o padrão mais comum do gênero e associa a marca a "aprendiz de Java". | `main.css`, hero |
| Alta | Peso: GLB de 4,7 MB + Three.js por CDN + três famílias do Google Fonts; o objeto não carrega sem a CDN (nas capturas, ficou o "CSS FALLBACK"). | Rede, captura `antes-desktop` |
| Média | Projetos sem problema, decisão ou verificação; cards com imagem, nome e tags. | Seção 04 |
| Média | 11 MB de bibliotecas do template não usadas versionadas no repositório; PHP inútil no GitHub Pages. | `assets/vendor`, `forms/` |
| Média | SEO mínimo: sem canonical, Open Graph, sitemap, robots, dados estruturados; sem versão em inglês. | `<head>` |
| Média | Links "Visitar projeto" do Pomodoro apontavam para a própria página inicial do portfólio. | `index.html` |
| Baixa | Textos de apoio em 9–11 px com cinza escuro sobre preto (legibilidade e contraste no limite). | `.eyebrow`, `.hero-meta` |
| Baixa | Rótulos decorativos sem informação ("LIVE RENDER", "X 00.00 / Y 00.00", "FIG. 001"). | Hero |

## Decisão de engenharia

Reconstrução completa da camada visual e de conteúdo, mantendo a plataforma (site estático no GitHub Pages, sem framework). Justificativa em `TECHNICAL-ARCHITECTURE.md`.
