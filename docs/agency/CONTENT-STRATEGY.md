# Estratégia de conteúdo e arquitetura da informação

## Mapa do site

```
/                              Home (pt-BR)
/projetos/revisor-nfe/         Estudo de caso principal
/projetos/ecommerce-api/       Estudo de caso de API Java
/en/                           Home (en)
/en/projects/revisor-nfe/
/en/projects/ecommerce-api/
/404.html                      Bilíngue, sem indexação
```

## Ordem da home e por quê

1. **Hero**: quem é, o que faz, de onde vem o diferencial, o que procura, duas ações (estudo de caso, e-mail). A memória de cálculo mostra o tipo de trabalho antes de qualquer explicação.
2. **Projetos**: o Revisor primeiro (mais recente e mais forte), depois a ecommerce-api (mostra Java/Spring, o foco das vagas), depois Sabiá, Balcão e Auditor Fiscal (repositórios privados, sem link para o código), ERP LSDEV e LookFashion com capturas reais.
3. **Como trabalho**: quatro princípios, cada um com evidência.
4. **Onde consigo ajudar**: competências por problema, com o projeto onde aparecem. Substitui listas de tecnologias.
5. **Trajetória**: sequência real (faturista → graduação → suporte) com foto.
6. **Bancada**: experimentos com link publicado ou repositório.
7. **Contato**: e-mail em destaque, botão de copiar, LinkedIn, GitHub, WhatsApp.

## Jornadas

- Recrutador: hero → status "procurando estágio ou júnior" → trajetória → contato.
- Líder técnico: hero → "Ler o estudo de caso" → decisões, testes, limites → repositório.
- Visitante em inglês: botão EN no cabeçalho em todas as páginas, com `hreflang`.

## Modelo do estudo de caso

Cabeçalho (tipo, título, introdução, papel/período/situação/stack, repositório) → problema → o que faz → arquitetura (fluxo numerado) → decisões com alternativa descartada → como é verificado → limites → o que aprendi → próximo estudo.

## Metadados

Títulos com 40–80 caracteres, descrições com 70–175 (verificados nos testes), Open Graph com imagem por idioma, `ProfilePage`/`Person` na home e `SoftwareSourceCode` nos estudos de caso.

## Fontes de cada afirmação

| Afirmação | Fonte |
|---|---|
| Trajetória e datas | Portfólio anterior (`index.html` em `e071181`) |
| Python e PostgreSQL na Wit Gestão | README do perfil `lucassadvjr/lucassadvjr` |
| Fatos do Revisor (315 códigos, 1.475 registros, CI, 244 testes, privacidade) | `revisorNFe/README.md`, `CHECKPOINT.md`, `.github/workflows/testes.yml` |
| Fatos da ecommerce-api | Código e README de `lucassadvjr/ecommerce-api` |
| Pomodoro e Luz & Fé publicados | Verificados em 05/12/2026 |
| E-mail | README público do perfil do GitHub |
| GeoSafra (papel, dados, testes, limites) | README e `docs/motor.md` de `Atomo87/Space-Apps-Hackathon`; autoria pelo `git log`; 98 funções de teste em `geo-service/tests` |
