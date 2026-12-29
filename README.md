# Atlas Top 1%

Plano de estudos diário para vagas de dados e IA. Python e SQL primeiro; depois engenharia de dados, arquitetura, full stack, Java, .NET, engenharia de IA, machine learning e fundamentos.

No ar: https://ryanlavor.github.io/atlas-top1-dados-ia/

## O que tem

- **Hoje:** as tarefas do dia, com tempo estimado. O que atrasa volta para o dia seguinte, sem acumular.
- **Visão geral:** vaga desejada, horas por dia, data de início e previsão de cada etapa.
- **Trilha:** 41 módulos e 270 tópicos, cada um do nível júnior ao top 1%, com estudo, prática, entregas e projetos.
- **Biblioteca:** 1.135 itens, entre livros, cursos gratuitos e pagos, vídeos, seminários, podcasts e papers.
- **Vagas:** o que 683 anúncios de dados e IA pedem, comparado com o que já foi estudado.
- **Sincronizar:** GitHub Gist automático, link ou arquivo. Sempre junta os dois lados.

O plano completo soma 8.610 horas. As horas por tarefa são estimativas, distribuídas pelo tamanho de cada tarefa dentro do módulo.

## Como funciona

Site estático, sem build. Funciona sem internet depois da primeira visita.

| Arquivo | Papel |
| --- | --- |
| `agenda.js` | divide o currículo em tarefas e distribui nos dias |
| `estado.js` | progresso, junção entre máquinas, link e Gist |
| `app.js` | telas |
| `data/` | currículo, recursos, vagas e cobertura |

Os ids em `data/trilha.js` e `data/recursos.js` ligam o progresso salvo ao conteúdo: não mude os que existem. Ao publicar arquivos novos, inclua-os em `sw.js`.

```bash
npm test     # confere os dados e testa a agenda
npm start    # abre em http://localhost:8123
```
