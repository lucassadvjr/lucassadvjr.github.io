# Direção criativa

Três conceitos foram desenvolvidos e comparados. O escolhido foi **A. Memória de cálculo**.

## A. Memória de cálculo (escolhido)

- **Fundamentação**: o melhor trabalho de Lucas é um sistema que mostra a conta de cada conferência fiscal, e a trajetória dele começa no faturamento. A identidade usa o vocabulário material desse mundo.
- **Personalidade**: rigorosa, honesta, com um toque de humor de escritório.
- **Paleta**: papel levemente esverdeado `#f6f8f2`, folha `#fdfefb`, faixa de formulário contínuo `#e1ecdb`, tinta verde-escura `#14231c`, tinta de carimbo `#2337a6`, pendência `#a3261c`.
- **Tipografia**: Bitter (serifa egípcia/slab, a família tipográfica das máquinas de escrever e impressos) para títulos; Fira Sans para texto; Anonymous Pro só para o conteúdo "impresso".
- **Linguagem gráfica**: formulário contínuo com furos de tracionamento e faixas verdes; caixas de campo no estilo DANFE (rótulo pequeno no canto, conteúdo abaixo, bordas compartilhadas); carimbo azul com textura de tinta; monograma "L" cujo pé vira um sinal de conferido.
- **Composição**: alinhamento à esquerda, títulos de seção com filete de 2 px, colunas assimétricas (título curto à esquerda, explicação à direita).
- **Movimento**: um único momento orquestrado — a memória de cálculo é "impressa" linha a linha e recebe o carimbo. O resto é estático, com respostas a interação.
- **Home**: título-assinatura à esquerda; à direita, uma memória de cálculo fictícia no formato do Revisor, terminando com o carimbo "2 pendências para conferir".
- **Vantagens**: impossível de confundir com template; nasce do domínio real; leve (CSS puro); conecta biografia e projeto.
- **Limitações**: depende de o visitante perceber a referência ao formulário contínuo (o conteúdo da tabela torna isso explícito); paleta clara exige cuidado com contraste dos verdes.

## B. Planta de sistemas (Digital Architect)

- Fundo azul de cianotipia, grade técnica, diagramas de arquitetura como ilustração principal, tipografia técnica condensada.
- **Vantagens**: comunica arquitetura e precisão.
- **Limitações**: a "blueprint" é um clichê de sites de engenharia; fria; não conecta com a história de operação fiscal; o diagrama genérico não prova nada sobre Lucas.

## C. Bancada experimental (Experimental Studio)

- Evolução do site anterior: escuro, WebGL, partículas reativas, cursor customizado, objeto 3D.
- **Vantagens**: impacto imediato, aproveita código existente.
- **Limitações**: é o visual mais comum entre portfólios de desenvolvedor; custo alto de performance (GLB 4,7 MB + Three.js); comunica "efeitos", não "resolução de problemas"; reforça a imagem de iniciante em Java.

## Comparação

| Critério (0–5) | A | B | C |
|---|---:|---:|---:|
| Originalidade | 5 | 2 | 1 |
| Aderência ao posicionamento | 5 | 3 | 1 |
| Credibilidade para recrutadores | 4 | 4 | 2 |
| Performance | 5 | 4 | 1 |
| Acessibilidade | 5 | 4 | 3 |
| Aplicação fora do site (GitHub, LinkedIn, currículo) | 5 | 3 | 2 |
| **Total** | **29** | **20** | **10** |

## Refinamento do conceito escolhido

Ajustes feitos depois da primeira passada, para evitar clichês de páginas geradas:

- O fundo creme com serifa de alto contraste e acento terracota foi descartado: o papel é frio/esverdeado, a serifa é slab (Bitter) e o acento é azul de carimbo.
- Sem rótulos em caixa-alta acima de cada título, sem numeração decorativa (só a trajetória e o fluxo de arquitetura, que são sequências reais, são numerados), sem palavra destacada em cor no título.
- Monoespaçada restrita à "impressão" e às datas; rótulos de campo usam a fonte de texto.
- O carimbo é o único elemento rotacionado e o único com textura.

---

## v2 — "Livro-razão ao vivo" (05/12/2026, após retorno do Lucas)

**Retorno**: a v1 ficou contida e com cara de site genérico; o pedido foi um visual impactante, moderno e único, no nível dos premiados da Awwwards.

**O que mudou de lugar e o que ficou**: o conceito narrativo (software que mostra a conta) e todo o conteúdo verificado ficaram. A expressão mudou do papel estático para um sistema vivo.

- **Assinatura**: um campo de dígitos em WebGL (shader próprio, sem bibliotecas) cobre o hero como um livro-razão em fluxo. Onde o cursor passa, os números viram ✓ azuis e um contador mostra quantos itens o visitante conferiu. Uma varredura periódica "confere" faixas da tela sozinha.
- **Tipografia**: Anton (condensada, caixa-alta) em escala de cartaz, até 16 rem; Inter para texto; Anonymous Pro para dados.
- **Cor**: fundo `#05070d`, papel `#edece6`, azul de conferência `#6e84ff`. O formulário contínuo claro do Revisor aparece como um objeto físico dentro do site escuro.
- **Coreografia**: pré-carregador curto com contador (só na primeira visita da sessão), títulos revelados por máscara, manifesto com palavras que acendem com a rolagem, faixa de stack cuja velocidade segue a rolagem, galeria horizontal fixada de projetos, cursor com rótulo, e-mail magnético, transições entre páginas e linhas do fluxo de arquitetura que se desenham.
- **Regras mantidas**: tudo desliga com `prefers-reduced-motion`; sem JavaScript o conteúdo aparece completo; a galeria só fixa quando todos os painéis cabem na tela.

Referências de linguagem (inspiração, não cópia): tipografia de cartaz e galerias horizontais recorrentes nos Sites of the Day da Awwwards em 2026; o campo de glifos é uma interpretação própria, ligada ao domínio fiscal do Lucas.
