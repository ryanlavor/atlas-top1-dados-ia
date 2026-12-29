// Radar de Vagas (2025–2026), Matriz de Cobertura (roadmap.sh + OSSU + TYCS)
// e Transparência Metodológica ("O que foi consultado")

export const MARKET_ROLES = [
  {
    id: 'Data Engineer',
    title: 'Data Engineer (Engenheiro de Dados)',
    demand: 'Alta estabilidade · Forte no BR e Remoto USD',
    coreStack: ['Python', 'SQL Avançado', 'PySpark / Spark', 'dbt', 'Airflow / Dagster', 'Kafka', 'Apache Iceberg', 'AWS / GCP / Azure', 'Terraform'],
    keyPhases: ['F01', 'F02', 'F03', 'F04', 'F06', 'F07'],
    differentiator:
      'Passar por Java/JVM + DDIA + PostgreSQL interno faz você diagnosticar jobs Spark, Kafka e bancos de dados onde 90% só sabe rodar script.',
    antiPattern: 'Saber apenas ferramentas drag-and-drop ou notebooks sem testes, modelagem dimensional nem controle de custo na nuvem.',
  },
  {
    id: 'ML Engineer',
    title: 'Machine Learning Engineer (MLE)',
    demand: 'Alta seletividade · Excelente remuneração',
    coreStack: ['Python', 'SQL', 'PyTorch', 'scikit-learn', 'XGBoost / LightGBM', 'MLflow', 'Docker / K8s', 'Feature Stores', 'Estatística & Otimização'],
    keyPhases: ['F01', 'F02', 'F06', 'F07', 'F08', 'F09', 'F10'],
    differentiator:
      'Unir base matemática rigorosa (calibração, zero leakage, PyTorch) com engenharia de software de produção (testes, CI/CD, MLOps).',
    antiPattern: 'Entregar modelos só em Jupyter Notebook sem validação temporal, sem monitoramento de drift nem pipeline reproduzível.',
  },
  {
    id: 'AI Engineer',
    title: 'AI Engineer (Engenheiro de IA Aplicada)',
    demand: 'Explosão de vagas · Barra subiu para produção real',
    coreStack: ['Python Async', 'FastAPI', 'LLMs & Context Eng', 'RAG Híbrido', 'pgvector / Qdrant', 'LangGraph / MCP', 'Evals Automatizadas', 'OpenTelemetry'],
    keyPhases: ['F01', 'F02', 'F03', 'F06', 'F09', 'F10'],
    differentiator:
      'Tratar o LLM como componente probabilístico contido por engenharia determinística (80% sistemas + dados, 20% contexto/evals) e saber integrar com legados Java/.NET.',
    antiPattern: 'Construir demos frágeis de chatbot (“vibe coding”) sem suíte de evals, sem controle de custo/latência e sem permissões ACL.',
  },
  {
    id: 'Full-Stack AI',
    title: 'Full-Stack AI / Product Engineer',
    demand: 'Altíssima procura em startups globais e produtos B2B',
    coreStack: ['TypeScript / React / Next.js', 'Python / FastAPI', 'PostgreSQL', 'Streaming SSE', 'Auth / RBAC', 'Java ou .NET Enterprise', 'RAG & Agentes'],
    keyPhases: ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F10'],
    differentiator:
      'Levar uma solução ponta a ponta — da arquitetura corporativa e banco de dados até a interface com streaming em tempo real e Human-in-the-Loop.',
    antiPattern: 'Focar só em UI bonita sem dominar bancos, segurança web, arquitetura de backend ou avaliação real dos resultados de IA.',
  },
];

export const COVERAGE_MATRIX = [
  { topic: 'Linux, Shell, Git Internals & Redes TCP/HTTP', source: 'OSSU + MIT Missing Semester + roadmap.sh Backend', phase: 'Fase 01', depth: 'Dominar', note: 'Base operacional obrigatória para qualquer vaga de engenharia.' },
  { topic: 'Estruturas de Dados, Grafos, DP & Complexidade', source: 'OSSU + Teach Yourself CS + Entrevistas Big Tech', phase: 'Fase 01', depth: 'Dominar', note: 'Filtro técnico central em processos seletivos globais.' },
  { topic: 'Arquitetura de Computadores & Sistemas Operacionais', source: 'Teach Yourself CS (CSAPP + OSTEP)', phase: 'Fase 01', depth: 'Fundamento', note: 'Sustenta debugging de memória, threads, JVM e GPUs.' },
  { topic: 'SOLID, Clean Architecture, Hexagonal, DDD & Trade-offs', source: 'roadmap.sh Software Architect', phase: 'Fase 02', depth: 'Dominar', note: 'Eleva a qualidade de sistemas de dados e backends de IA.' },
  { topic: 'TDD, Property-Based Testing, ADRs & CI/CD', source: 'roadmap.sh Backend + Software Architect', phase: 'Fase 02', depth: 'Dominar', note: 'Elimina a “dívida de compreensão” e código frágil.' },
  { topic: 'Frontend Moderno (TS/React/Next.js) + APIs + Segurança OWASP', source: 'Full Stack Open + roadmap.sh Backend', phase: 'Fase 03', depth: 'Aplicar', note: 'Voltado a entregar produtos reais de Dados e IA com streaming SSE.' },
  { topic: 'PostgreSQL Avançado, Índices & Internos de Banco (MVCC/WAL)', source: 'Teach Yourself CS + CMU 15-445 + roadmap.sh Data Engineer', phase: 'Fase 03', depth: 'Dominar', note: 'SQL de elite é requisito transversal #1 em todas as vagas.' },
  { topic: 'Java Moderno, JVM/GC, Concorrência, Spring Boot & Kafka', source: 'Pedido do usuário + Vagas Enterprise/Big Data', phase: 'Fase 04', depth: 'Aplicar / Dominar Kafka', note: 'A JVM é o motor de Spark, Kafka e Flink e do core financeiro.' },
  { topic: '.NET / C#, ASP.NET Core, EF Core/Dapper, Clean Arch & CQRS', source: 'Pedido do usuário + Vagas Corporativas BR/Global', phase: 'Fase 05', depth: 'Aplicar', note: 'Capacidade de ler, arquitetar e integrar sistemas corporativos enterprise.' },
  { topic: 'Python Profundo (Data Model, Typing, Asyncio, FastAPI, uv)', source: 'roadmap.sh Python + AI/Data/MLE', phase: 'Fase 06', depth: 'Dominar', note: 'Foco principal a partir do Ato III em nível Staff.' },
  { topic: 'Modelagem Kimball, Lakehouse (Iceberg/Spark/Polars/DuckDB), dbt & Dagster', source: 'roadmap.sh Data Engineer + State of Data BR', phase: 'Fase 07', depth: 'Dominar', note: 'Núcleo integral das vagas de Data Engineer e Analytics Engineer.' },
  { topic: 'Sistemas Distribuídos (Replicação, Sharding, Raft, Streaming)', source: 'Teach Yourself CS + MIT 6.5840 + DDIA', phase: 'Fase 07', depth: 'Dominar', note: 'Diferencial de topo para escalar dados e inferência.' },
  { topic: 'Álgebra Linear, Cálculo, Probabilidade, Testes A/B & Causalidade', source: 'OSSU + roadmap.sh AI & Data Scientist', phase: 'Fase 08', depth: 'Dominar', note: 'Base matemática que separa ciência aplicada de achismo.' },
  { topic: 'ML Clássico, Feature Engineering, XGBoost/LightGBM & SHAP', source: 'roadmap.sh AI & Data Scientist + Vagas MLE', phase: 'Fase 08', depth: 'Dominar', note: 'Resolve a maioria dos casos tabulares de alto ROI nas empresas.' },
  { topic: 'Deep Learning, PyTorch, Transformers do Zero, LoRA & Pós-Treinamento', source: 'Stanford CS224n/CS336 + Karpathy + Vagas MLE/AI', phase: 'Fase 09', depth: 'Dominar', note: 'Domínio mecânico profundo dos modelos de fundação.' },
  { topic: 'AI Engineering, Context Eng, RAG Híbrido, LangGraph/MCP, Evals & MLOps', source: 'roadmap.sh AI Engineer + Chip Huyen + Vagas 2025–2026', phase: 'Fase 10', depth: 'Dominar', note: 'Fronteira de produção das vagas mais disputadas de Dados e IA.' },
  { topic: 'Linguagens de nicho (Rust profundo / C++ CUDA kernels)', source: 'Opcional / Pós-Trilha', phase: 'Fora do Core', depth: 'Opcional', note: 'Mantido fora do núcleo para não diluir o foco em Python/Dados/IA; pode entrar após a Fase 10 se o alvo virar Research/GPU Infra.' },
];

export const EVIDENCE_SOURCES = [
  { id: 'S01', title: 'roadmap.sh (AI Engineer, AI & Data Scientist, Data Engineer, Backend, Software Architect)', url: 'https://roadmap.sh/', kind: 'Primária · Comunidade' },
  { id: 'S02', title: 'OSSU Computer Science Curriculum', url: 'https://ossu.dev/', kind: 'Primária · Currículo' },
  { id: 'S03', title: 'Teach Yourself Computer Science', url: 'https://teachyourselfcs.com/', kind: 'Primária · Currículo' },
  { id: 'S04', title: 'State of Data Brazil (Data Hackers) & Análises de Mercado DE/MLE/AIE 2025–2026', url: 'https://www.datahackers.com.br/', kind: 'Mercado · Síntese' },
  { id: 'S05', title: 'Designing Data-Intensive Applications — Martin Kleppmann', url: 'https://dataintensive.net/', kind: 'Primária · Livro' },
  { id: 'S06', title: 'AI Engineering & Designing Machine Learning Systems — Chip Huyen', url: 'https://huyenchip.com/', kind: 'Primária · Livro' },
  { id: 'S07', title: 'Cursos Universitários Abertos (MIT 18.06, MIT 6.5840, CMU 15-445, Stanford CS229/CS224n/CS336, Helsinki Full Stack Open)', url: 'https://15445.courses.cs.cmu.edu/', kind: 'Primária · Universidades' },
  { id: 'S08', title: 'Seminários, Podcasts & Papers Seminais (arXiv:1706.03762, 2005.11401, 2106.09685, 2210.03629, Raft)', url: 'https://arxiv.org/abs/1706.03762', kind: 'Primária · Papers/Áudio' },
];
