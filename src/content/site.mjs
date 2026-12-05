// Conteúdo institucional do site, em português (pt) e inglês (en).
// Regra editorial: somente fatos verificáveis no repositório, nos repositórios
// públicos de @lucassadvjr ou já publicados pelo próprio Lucas. Ver docs/agency/DECISIONS.md.

export const SITE_URL = 'https://lucassadvjr.github.io';

export const person = {
  name: 'Lucas Souza',
  fullName: 'Lucas Souza de Andrade',
  city: 'Uberlândia, MG',
  email: 'lucassa211196@gmail.com',
  links: {
    github: 'https://github.com/lucassadvjr',
    linkedin: 'https://www.linkedin.com/in/lucasouzandrade/',
    whatsapp: 'https://wa.me/5564993323728',
  },
  whatsappLabel: '+55 64 99332-3728',
};

export const ui = {
  pt: {
    lang: 'pt-BR',
    ogLocale: 'pt_BR',
    skip: 'Pular para o conteúdo',
    nav: [
      ['#casos', 'Projetos'],
      ['#metodo', 'Como trabalho'],
      ['#trajetoria', 'Trajetória'],
      ['#contato', 'Contato'],
    ],
    otherLang: { label: 'English', short: 'EN' },
    menu: 'Menu',
    closeMenu: 'Fechar menu',
    homeLabel: 'Lucas Souza, página inicial',
    footer: 'Site estático feito à mão, sem rastreadores. Código no GitHub.',
    sourceLink: 'Ver o código deste site',
    backHome: 'Voltar para a página inicial',
    caseCta: 'Ler o estudo de caso',
    repo: 'Repositório',
    live: 'Ver publicado',
    nextCase: 'Próximo estudo de caso',
    notFoundTitle: 'Esta página não existe',
    notFoundBody: 'O endereço pode ter mudado na reformulação do portfólio. Os projetos continuam na página inicial.',
  },
  en: {
    lang: 'en',
    ogLocale: 'en_US',
    skip: 'Skip to content',
    nav: [
      ['#casos', 'Work'],
      ['#metodo', 'How I work'],
      ['#trajetoria', 'Background'],
      ['#contato', 'Contact'],
    ],
    otherLang: { label: 'Português', short: 'PT' },
    menu: 'Menu',
    closeMenu: 'Close menu',
    homeLabel: 'Lucas Souza, home',
    footer: 'Hand-built static site, no trackers. Source on GitHub.',
    sourceLink: 'See this site’s source',
    backHome: 'Back to the home page',
    caseCta: 'Read the case study',
    repo: 'Repository',
    live: 'See it live',
    nextCase: 'Next case study',
    notFoundTitle: 'This page does not exist',
    notFoundBody: 'The address may have changed when the portfolio was rebuilt. All projects are on the home page.',
  },
};

export const home = {
  pt: {
    title: 'Lucas Souza — desenvolvedor back-end | Software que mostra a própria conta',
    description: 'Lucas Souza, desenvolvedor back-end em Uberlândia (Java, Spring Boot, Python). Transforma regras de negócio e fiscais em sistemas que mostram a conta.',
    hero: {
      title: 'Software que mostra a própria conta.',
      lead: 'Sou Lucas Souza, estudante de Engenharia de Software e desenvolvedor back-end em Uberlândia. Passei quase dois anos emitindo e conferindo notas fiscais antes de escrever sistemas que fazem essa conferência. Hoje construo back-ends que transformam regras de negócio complicadas em resultados que qualquer pessoa consegue verificar.',
      status: 'Procurando estágio ou vaga júnior em desenvolvimento back-end.',
      primary: 'Ler o estudo de caso do Revisor de NF-e',
      secondary: 'Enviar um e-mail',
    },
    printout: {
      label: 'Memória de cálculo de uma NF-e fictícia, no formato do Revisor de NF-e',
      head: 'MEMÓRIA DE CÁLCULO   NF-e mod. 55   exemplo fictício',
      cols: ['item', 'conta', 'valor', 'resultado'],
      rows: [
        ['01', 'base integral', 'vProd + vFrete − vDesc', '1.000,00', 'confere'],
        ['01', 'base reduzida', '1.000,00 × (1 − 61,11%)', '388,90', 'confere'],
        ['01', 'ICMS próprio', '388,90 × 18%', '70,00', 'confere'],
        ['01', 'carga efetiva', '70,00 ÷ 1.000,00', '7,00%', 'confere'],
        ['02', 'cBenef', 'ausente no XML', '—', 'pendente'],
        ['02', 'CEST', 'Conv. ICMS 142/18', '—', 'pendente'],
      ],
      verdicts: { confere: 'confere', pendente: 'pendente' },
      foot: 'Cada linha guarda o valor do XML, o calculado, a diferença e a fonte.',
      stamp: ['2 pendências', 'para conferir'],
      replay: 'Imprimir de novo',
    },
    work: {
      title: 'Projetos',
      intro: 'Poucos projetos, contados com o problema, as decisões e os limites. O primeiro é o mais recente e o mais completo.',
      more: 'Também construí',
    },
    method: {
      title: 'Como trabalho',
      intro: 'Princípios que saíram de projetos reais, cada um com a evidência ao lado.',
      items: [
        ['Toda conta tem fonte.', 'No Revisor de NF-e, cada linha da memória de cálculo traz o valor do XML, o valor calculado, a diferença e a norma consultada. Quem confere não precisa confiar em mim.'],
        ['O que é regra, o código decide. O que é interpretação, vai para revisão.', 'Somas, bases e alíquotas são verificadas de forma determinística. A IA só recebe os pontos interpretativos e só pode citar referências que o sistema recuperou.'],
        ['Confiança vem de teste, não de demonstração.', 'Testes de regressão com gabarito, XMLs sintéticos para todos os CST e CSOSN e integração contínua em Linux e Windows.'],
        ['Primeiro entendo quem vai usar.', 'No suporte técnico, reproduzo o problema antes de propor solução. Levo o mesmo hábito para o código: o fluxo começa na pessoa que confere a nota, não na tabela do banco.'],
      ],
    },
    skills: {
      title: 'Onde consigo ajudar',
      intro: 'Agrupado pelo tipo de problema, com o projeto onde isso aparece.',
      evidenceLabel: 'Onde aparece',
      areas: [
        ['APIs e back-end em Java', 'Java 17, Spring Boot, Spring Data JPA, Hibernate, REST, Maven', 'ecommerce-api, API de usuários, ERP LSDEV'],
        ['Regras fiscais e automação', 'Python, leitura de XML de NF-e, SQLite, PostgreSQL, catálogos versionados', 'Revisor de NF-e, rotina de suporte na Wit Gestão'],
        ['IA aplicada com limites', 'Google Gemini, Ollama local, embeddings para recuperar casos parecidos', 'Revisor de NF-e'],
        ['Qualidade e operação', 'pytest, JUnit 5, Mockito, GitHub Actions, Playwright, diagnóstico de bugs', 'Revisor de NF-e, ecommerce-api, suporte técnico'],
        ['Interfaces', 'HTML, CSS, JavaScript, Django, JavaFX', 'Este site, LookFashion, Pomodoro, ERP LSDEV'],
      ],
    },
    path: {
      title: 'Trajetória',
      intro: 'Comecei pela operação. Isso explica por que gosto de sistemas que conferem o próprio trabalho.',
      items: [
        ['dez 2023 – ago 2025', 'Faturista', 'Transcol Transportes e Logística, Rio Verde (GO)', 'Emissão e conferência de documentos fiscais eletrônicos, integração com sistemas TMS e ERP e apoio aos processos operacionais e financeiros.'],
        ['2024 – 2027', 'Engenharia de Software', 'Bacharelado em andamento', 'Desenvolvimento distribuído, redes, virtualização e sistemas escaláveis, aplicados em projetos pessoais.'],
        ['set 2025 – hoje', 'Assistente de suporte', 'Wit Gestão, Uberlândia (MG)', 'Diagnóstico de problemas, reprodução de bugs para o time de produto e documentação de soluções. Uso Python em automações e PostgreSQL para analisar dados.'],
      ],
      photoAlt: 'Lucas Souza, de terno azul-marinho, sorrindo ao ar livre',
    },
    lab: {
      title: 'Bancada',
      intro: 'Estudos e experimentos menores. Servem para testar uma ideia, uma linguagem ou um tipo de interação.',
    },
    contact: {
      title: 'Vamos conversar sobre um problema real.',
      body: 'Estou aberto a estágio e vagas júnior em back-end, e a conversas sobre automação de processos fiscais e operacionais. E-mail é o caminho mais rápido.',
      emailLabel: 'E-mail',
      others: 'Outros canais',
      copy: 'Copiar e-mail',
      copied: 'E-mail copiado',
    },
  },
  en: {
    title: 'Lucas Souza — back-end developer | Software that shows its work',
    description: 'Lucas Souza, Software Engineering student in Uberlândia, Brazil. Back-end developer (Java, Spring Boot, Python) who turns business and tax rules into verifiable systems.',
    hero: {
      title: 'Software that shows its work.',
      lead: 'I’m Lucas Souza, a Software Engineering student and back-end developer in Uberlândia, Brazil. I spent almost two years issuing and checking tax invoices before writing systems that do that checking. Today I build back ends that turn messy business rules into results anyone can verify.',
      status: 'Looking for a back-end internship or junior role.',
      primary: 'Read the NF-e Reviewer case study',
      secondary: 'Send an email',
    },
    printout: {
      label: 'Calculation log for a fictional Brazilian invoice (NF-e), in the NF-e Reviewer format',
      head: 'CALCULATION LOG   NF-e model 55   fictional sample',
      cols: ['item', 'check', 'value', 'result'],
      rows: [
        ['01', 'full base', 'goods + freight − discount', '1,000.00', 'ok'],
        ['01', 'reduced base', '1,000.00 × (1 − 61.11%)', '388.90', 'ok'],
        ['01', 'ICMS tax', '388.90 × 18%', '70.00', 'ok'],
        ['01', 'effective rate', '70.00 ÷ 1,000.00', '7.00%', 'ok'],
        ['02', 'cBenef code', 'missing in XML', '—', 'open'],
        ['02', 'CEST code', 'ICMS Agreement 142/18', '—', 'open'],
      ],
      verdicts: { ok: 'ok', open: 'open' },
      foot: 'Every line keeps the XML value, the computed value, the difference and the source.',
      stamp: ['2 items', 'to review'],
      replay: 'Print again',
    },
    work: {
      title: 'Work',
      intro: 'A few projects, told with the problem, the decisions and the limits. The first one is the most recent and the most complete.',
      more: 'I also built',
    },
    method: {
      title: 'How I work',
      intro: 'Principles that came out of real projects, each with its evidence.',
      items: [
        ['Every number has a source.', 'In the NF-e Reviewer, every line of the calculation log shows the XML value, the computed value, the difference and the rule it came from. Whoever checks it doesn’t have to trust me.'],
        ['Rules are decided by code. Interpretation goes to review.', 'Sums, tax bases and rates are checked deterministically. The AI only receives the interpretive points and may only cite references the system retrieved.'],
        ['Confidence comes from tests, not demos.', 'Golden regression tests, synthetic XML files for every tax situation code, and continuous integration on Linux and Windows.'],
        ['First I understand who will use it.', 'In technical support I reproduce the problem before proposing a fix. I bring the same habit to code: the flow starts with the person checking the invoice, not with the database table.'],
      ],
    },
    skills: {
      title: 'Where I can help',
      intro: 'Grouped by kind of problem, with the project where it shows up.',
      evidenceLabel: 'Where it shows',
      areas: [
        ['Java back ends and APIs', 'Java 17, Spring Boot, Spring Data JPA, Hibernate, REST, Maven', 'ecommerce-api, users API, ERP LSDEV'],
        ['Tax rules and automation', 'Python, NF-e XML parsing, SQLite, PostgreSQL, versioned catalogs', 'NF-e Reviewer, support work at Wit Gestão'],
        ['AI with guardrails', 'Google Gemini, local Ollama, embeddings to retrieve similar cases', 'NF-e Reviewer'],
        ['Quality and operations', 'pytest, JUnit 5, Mockito, GitHub Actions, Playwright, bug triage', 'NF-e Reviewer, ecommerce-api, technical support'],
        ['Interfaces', 'HTML, CSS, JavaScript, Django, JavaFX', 'This site, LookFashion, Pomodoro, ERP LSDEV'],
      ],
    },
    path: {
      title: 'Background',
      intro: 'I started in operations. That is why I like systems that check their own work.',
      items: [
        ['Dec 2023 – Aug 2025', 'Billing clerk', 'Transcol Transportes e Logística, Rio Verde, Brazil', 'Issued and checked electronic tax documents, worked with TMS and ERP integrations and supported operational and financial processes.'],
        ['2024 – 2027', 'Software Engineering', 'Bachelor’s degree, in progress', 'Distributed development, networks, virtualization and scalable systems, applied in personal projects.'],
        ['Sep 2025 – now', 'Support assistant', 'Wit Gestão, Uberlândia, Brazil', 'Troubleshooting, reproducing bugs for the product team and documenting fixes. I use Python for automations and PostgreSQL to analyze data.'],
      ],
      photoAlt: 'Lucas Souza in a navy suit, smiling outdoors',
    },
    lab: {
      title: 'Workbench',
      intro: 'Smaller studies and experiments, used to try an idea, a language or a kind of interaction.',
    },
    contact: {
      title: 'Let’s talk about a real problem.',
      body: 'I’m open to back-end internships and junior roles, and to conversations about automating tax and operational processes. Email is the fastest way to reach me.',
      emailLabel: 'Email',
      others: 'Other channels',
      copy: 'Copy email',
      copied: 'Email copied',
    },
  },
};
