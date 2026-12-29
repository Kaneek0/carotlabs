# Parents de Team Trials — uso observado no Top 100 Global

**Data: [umas.gg](https://umas.gg/team-trials?view=meta).** Fonte pública: [documentação da API](https://umas.gg/api-docs), endpoint `/api/v1/tt/builds`. Snapshot da semana iniciada em **21/12/2026**, capturado em 28/12/2026. A amostra contém 100 equipes, 1.500 builds, todas com os dois pais diretos identificados. Não é uma amostra de Champions Meeting, nem de parents cedidos em geral.

## Método

- A divisão é a divisão real na equipe (Sprint, Mile, Medium, Long, Dirt) e a estratégia vem do campo de estilo da build.
- Os dois pais diretos vêm dos registros de herança em posições 10 e 20. Avós (11, 12, 21, 22) não contam. O denominador é a quantidade de builds do recorte com os dois pais conhecidos; conta-se presença do outfit exato, uma vez por build, independentemente do slot.
- A aquisição da Unique herdada é verificada separadamente pela presença do ID da versão herdada no conjunto de habilidades da build. O mapeamento usa `skill_meta.json`; ele diferencia o nome inicial da Unique de versões 3★ (por exemplo, Victoria por plancha ☆ de El Condor Pasa). Não mede ativação, pontos realizados ou taxa de vitória.
- Priorizamos a amostra da mesma versão da Uma + divisão + estilo quando há pelo menos 20 builds com pais conhecidos; em seguida a mesma divisão + estilo; por último a divisão inteira, explicitando a abrangência. Se não houver recorte suficiente, a referência é apenas editorial.
- O pai direto mais usado é preferido, com desempates por número de compras da Unique e afinidade. A escolha da segunda vaga prioriza uma versão/linhagem própria se a primeira exigir empréstimo. Sem opção própria entre os candidatos, são apresentadas referências e o aviso de que apenas um Parent pode ser emprestado. A lista alternativa continua visível.
- Uniques herdadas não são declaradas obrigatórias só por popularidade do Parent. A evidência de compra é distinta; a recomendação editorial de Gold Ship [RUN! RUIN! LAUNCHER!] (564 Escapades) vem do [guia de Team Trials do uma.guide](https://uma.guide/guides/team-trials), consistente com a frequência observada. Números de compra não comprovam eficiência causal. A afinidade, Sparks e inventário continuam disponíveis para selecionar linhagens concretas.
- O modo Career mantém o catálogo e ranking anteriores. O snapshot agrega apenas IDs de personagens e contagens, sem nomes, IDs de treinadores, decks ou dados pessoais de builds individuais.

## Exemplo reproduzível (Sprint / Pace Chaser)

126 builds com ambos os pais: Gold Ship Summer 90/126 (71,4%, 88 com compra da Unique herdada); El Condor Pasa [El☆Número 1] 33/126 (26,2%, 11 com compra); Oguri Cap [Starlight Beat] 24/126 (19,0%, 2 com compra). Se o pai Summer precisar ser emprestado e apenas Oguri estiver no inventário, a dupla sugerida respeita a limitação de empréstimo e El Condor permanece como alternativa observada.

## Atualização

Na raiz do projeto, rode `node scripts/import-umas-gg-parent-usage.mjs YYYYMMDD` com a segunda-feira da última semana completa. O importador faz três requisições públicas de 500 builds, valida o total, as equipes, a unicidade de vagas e cobertura da herança; se a coleta falhar, o arquivo anterior permanece. O arquivo `src/data/team_trials_parent_usage.json` é estático, para evitar chamadas da página e restrições CORS. Não confundir com a snapshot das Umas titulares do Team Trials. Crédito e data acompanham o recorte na interface.
