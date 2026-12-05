# Equipe e recursos usados

## O que foi encontrado no ambiente

As instruções pediam o Everything Claude Code (ECC). **O ECC não está instalado neste ambiente**: não há `~/.claude/agents`, nem comandos ou hooks do ECC. Os agentes citados (planner, architect, code-reviewer, security-reviewer, typescript-reviewer, tdd-guide, e2e-runner, build-error-resolver) não existem aqui e não foram simulados.

Recursos realmente disponíveis e usados:

| Recurso | Uso |
|---|---|
| Ferramenta de subagentes (tipos `general-purpose`, `Explore`, `Plan`) | Conselho de avaliação independente (um agente sem contexto do trabalho revisou capturas, código e fatos) |
| Skill `frontend-design` | Critérios de direção de arte e lista de clichês a evitar |
| Playwright 1.63 + Google Chrome | Capturas antes/depois, testes de navegador, medição local de CLS/LCP |
| `node:test` (Node 22) | Testes estáticos e de navegador, sem dependências |
| fontTools, sharp | Subconjunto de fontes OFL e conversão de imagens para WebP |
| Busca e leitura web | Pesquisa de referências e verificação dos projetos publicados |
| Clones públicos de `github.com/lucassadvjr/*` | Fonte de fatos para os estudos de caso |

Limitação do ambiente: sem acesso de rede para npm/pip e sem Lighthouse ou axe-core instalados. As medições de performance e acessibilidade foram feitas com os testes próprios descritos em `QUALITY-REPORT.md`.

## Papéis (departamentos) e quem executou

| Departamento | Execução |
|---|---|
| Direção (orquestração) | Sessão principal |
| Estratégia e branding | Sessão principal → `BRAND-STRATEGY.md` |
| Marketing e pesquisa | Sessão principal → `MARKET-RESEARCH.md` |
| Direção criativa | Sessão principal + skill `frontend-design` → `CREATIVE-DIRECTION.md` |
| UX/UI | Sessão principal → `CONTENT-STRATEGY.md`, `DESIGN-SYSTEM.md` |
| Engenharia | Sessão principal → `TECHNICAL-ARCHITECTURE.md`, código |
| Qualidade e conselho independente | Subagente `general-purpose` sem contexto prévio + testes automatizados → `QUALITY-REPORT.md` |

A delegação foi limitada de propósito: o site tem poucos arquivos e quase todos dependem do mesmo sistema de tokens, então dividir a implementação entre agentes geraria edições concorrentes nos mesmos arquivos. O ponto onde a independência importa — a revisão — foi delegado.
