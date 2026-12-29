// Onde cada competência dos currículos de referência entra no plano.
export const COBERTURA = [
  { topico: 'Git, terminal e ambiente de trabalho', origem: 'MIT Missing Semester, roadmap.sh', mods: ['tools'], nivel: 'Dominar' },
  { topico: 'Python profundo: modelo de dados, tipos, testes, asyncio', origem: 'roadmap.sh Python, 77% das vagas BR', mods: ['py'], nivel: 'Dominar' },
  { topico: 'SQL, modelagem dimensional e análise', origem: 'roadmap.sh Data Engineer, 73% das vagas BR', mods: ['sql', 'analise'], nivel: 'Dominar' },
  { topico: 'Nuvem, contêineres e infraestrutura como código', origem: 'roadmap.sh DevOps, 64% das vagas BR', mods: ['cloud'], nivel: 'Dominar' },
  { topico: 'Pipelines, dbt, orquestração, Spark, lakehouse e streaming', origem: 'roadmap.sh Data Engineer', mods: ['pipelines', 'spark', 'fluxo'], nivel: 'Dominar' },
  { topico: 'Governança, qualidade e LGPD', origem: 'Vagas de engenharia de dados', mods: ['gov'], nivel: 'Aplicar' },
  { topico: 'Engenharia de software: design, testes, entrega contínua', origem: 'roadmap.sh Backend e Software Architect', mods: ['craft', 'agentcode'], nivel: 'Dominar' },
  { topico: 'Arquitetura de software: DDD, hexagonal, eventos, decisões', origem: 'roadmap.sh Software Architect', mods: ['arqsoft'], nivel: 'Dominar' },
  { topico: 'Back-end e full stack: APIs, segurança, TypeScript, React', origem: 'Full Stack Open, roadmap.sh', mods: ['backend', 'web'], nivel: 'Dominar' },
  { topico: 'Java, JVM e Spring', origem: 'Seu pedido; 31% das vagas de engenharia de dados no exterior', mods: ['java'], nivel: 'Aplicar' },
  { topico: '.NET, C# e ASP.NET Core', origem: 'Seu pedido; sistemas corporativos', mods: ['dotnet'], nivel: 'Aplicar' },
  { topico: 'LLMs, RAG, agentes, avaliação e segurança', origem: 'roadmap.sh AI Engineer, vagas de IA', mods: ['llmapi', 'rag', 'agents', 'evals', 'sec'], nivel: 'Dominar' },
  { topico: 'Álgebra linear, cálculo, probabilidade e estatística', origem: 'OSSU, 83% das vagas de ciência BR', mods: ['linalg', 'prob'], nivel: 'Dominar' },
  { topico: 'Machine learning, experimentos, causalidade e MLOps', origem: 'roadmap.sh AI and Data Scientist', mods: ['math', 'exper', 'mlops'], nivel: 'Dominar' },
  { topico: 'Matemática discreta e algoritmos', origem: 'OSSU, Teach Yourself CS, entrevistas', mods: ['dmath', 'algo'], nivel: 'Dominar' },
  { topico: 'Arquitetura de computadores, sistemas operacionais e redes', origem: 'Teach Yourself CS', mods: ['arq', 'os', 'redes'], nivel: 'Dominar' },
  { topico: 'Bancos por dentro, linguagens e sistemas distribuídos', origem: 'Teach Yourself CS, CMU 15-445, MIT 6.5840', mods: ['db', 'langs', 'sysdesign'], nivel: 'Dominar' },
  { topico: 'Deep learning, transformers, inferência e pós-treinamento', origem: 'Stanford CS224N e CS336', mods: ['dl', 'llmops'], nivel: 'Dominar' },
  { topico: 'Design de sistemas de IA, trabalho com cliente e influência', origem: 'Vagas staff e forward deployed', mods: ['genaisd', 'fde', 'staff'], nivel: 'Dominar' },
];

export const FONTES = [
  { t: '683 vagas de dados e IA: 502 no exterior e 181 no Brasil ou América Latina', n: 'Gupy, Greenhouse e Ashby, coletadas em 29/12/2026', u: 'https://portal.gupy.io/' },
  { t: 'State of Data Brazil 2025-2026', n: 'Bain e Data Hackers, 3.200 respostas entre outubro e dezembro de 2025', u: 'https://www.bain.com/pt-br/insights/state-of-data-2025/' },
  { t: 'roadmap.sh', n: 'Trilhas de AI Engineer, Data Engineer, Data Scientist, Backend e Software Architect', u: 'https://roadmap.sh/' },
  { t: 'OSSU Computer Science', n: 'Currículo aberto de ciência da computação', u: 'https://github.com/ossu/computer-science' },
  { t: 'Teach Yourself Computer Science', n: 'As nove áreas que sustentam o nível sênior', u: 'https://teachyourselfcs.com/' },
];

// State of Data Brazil 2025-2026: faixa mais comum de salário mensal por nível.
export const SALARIOS = [
  { nivel: 'Júnior', faixa: 'até R$ 4 mil', pct: '58,1%' },
  { nivel: 'Pleno', faixa: 'R$ 6 mil a R$ 12 mil', pct: '57,7%' },
  { nivel: 'Sênior', faixa: 'acima de R$ 12 mil', pct: '52,2%' },
  { nivel: 'Especialista', faixa: 'acima de R$ 16 mil', pct: '57,4%' },
  { nivel: 'Gestão', faixa: 'acima de R$ 16 mil', pct: '59,4%' },
];
