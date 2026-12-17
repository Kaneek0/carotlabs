# Créditos e Fontes de Dados

O **CarotLabs** utiliza dados compilados pela comunidade de *Umamusume: Pretty Derby*. Agradecemos aos mantenedores dos projetos abaixo:

## Projetos e Repositórios

### 1. UmaTools (`daftuyda/UmaTools`)
- **Uso no CarotLabs**: catálogo de personagens (Umas), cartas de suporte, efeitos de suporte, metadados de skills e suporte à sincronização de dados.
- **Repositório**: `https://github.com/daftuyda/UmaTools`
- **Licença verificada**: **GNU General Public License v3.0 (GPL-3.0)**.
- **Compatibilidade**: O CarotLabs adota a licença GPL-3.0 para manter compatibilidade com obras derivadas/dados do UmaTools.

### 2. umamusumedb (`shiyuzi-ship-it/umamusumedb`)
- **Uso no CarotLabs**: dados complementares de eventos de suporte, skills evoluídas e referências da base de dados da versão Global.
- **Repositório**: `https://github.com/shiyuzi-ship-it/umamusumedb`
- **Licença verificada**: **MIT License** (para o código-fonte do repositório; ativos e dados originais do jogo pertencem aos respectivos detentores de direitos).

### 3. uma.moe
- **Uso no CarotLabs**: tabela de afinidade de Parents (`umamoe_affinity.json`) e integração de busca de Parents/Legacies compatíveis.
- **Site**: `https://uma.moe`
- **Licença**: Projeto comunitário não oficial (com raízes no ecossistema open-source como `hakuraku`, sob MIT).
- **TODO**: Confirmar diretamente com os mantenedores do `uma.moe` a licença formal aplicável aos endpoints públicos da API e aos arquivos JSON de afinidade/parents, pois não foi encontrado um arquivo `LICENSE` dedicado publicado no site para os dados da API.

### 4. Umamusume Wiki (`umamusu.wiki`)
- **Uso no CarotLabs**: ícones oficiais de atributos e tipos de cartas de suporte (`Speed`, `Stamina`, `Power`, `Guts`, `Wit`, `Pal`/`Friend` e `Group`, armazenados em `src/assets/images/stats/`).
- **Site**: `https://umamusu.wiki`
- **Licença**: Conteúdo editorial da wiki sob **CC BY-SA 4.0**; os ícones originais do jogo pertencem à **Cygames, Inc.**

- **Sticker do guia Como Jogar**: carimbo in-game Global de Sakura Bakushin O (“BAKU SHIIIN!!!”), © Cygames, Inc., via [Umamusume Wiki](https://umamusu.wiki/File:100025GL.png). Cópia do PNG original em `public/assets/stickers/guide-how-to-play.png`.

- **Sticker de Skills & Comparar Skills**: carimbo in-game de T.M. Opera O, © Cygames, Inc., via [Umamusume Wiki](https://umamusu.wiki/File:100013.png). PNG original em `public/assets/stickers/tm-opera-o.png`.

- **Calendário de Champions Meeting**: [aviso Global da Cygames para Pisces Cup](https://umamusume.com/news/1183/); histórico das pistas e referência das projeções japonesas consultados no [Uma Musume Hub](https://mihonostudios.com/pt-br/champions-meeting). O diagrama linear de Nakayama usa os trechos documentados na [ficha da edição](https://mihonostudios.com/pt-br/champions-meeting/23).

- **Motor de corrida do Champions Meeting**: [Umalator Global](https://alpha123.github.io/uma-tools/umalator-global/), de alpha123 e colaboradores. Worker original GPL-3.0-or-later; licença e código correspondente da versão distribuída em `public/vendor/umalator/`.

- **Sticker de Simulador de Corridas**: carimbo in-game Global de Twin Turbo, © Cygames, Inc., via [Umamusume Wiki](https://umamusu.wiki/File:100035GL.png).

- **Ícones de skills no Simulador de Corridas**: imagens originais de Umamusume, © Cygames, Inc., via [arquivos do Umalator Global](https://github.com/alpha123/uma-tools/tree/b6d960efaf4119f968c3bd0ebd987bb5654f6c3c/icons/skill).

## Propriedade Intelectual do Jogo

*Umamusume: Pretty Derby*, seus personagens, nomes, ilustrações, ícones e parâmetros originais de jogo são marcas registradas e propriedade intelectual da **Cygames, Inc.** O CarotLabs é uma ferramenta independente criada por fãs, sem afiliação ou endosso oficial.

### Capturas das decisões ilustradas de Cenários

As imagens de Umamusume: Pretty Derby são © Cygames. Cada figura informa a versão ou o tipo da imagem e aponta para sua fonte: GameTora (Grandmasters, Grand Concert e URA Finale), uma.guide (Grand Concert e Unity Cup), LDPlayer (Pro Shop de Trackblazer), e os quadros das apresentações oficiais de Trackblazer e Unity Cup. Os links e as legendas estão em src/data/scenarioIllustratedDecisions.js.

- **Ícones dos fragmentos de Grandmasters**: 18 imagens do jogo © Cygames, Inc., via [Uma Musume Hub](https://mihonostudios.com/pt-br/scenarios/grandmasters#fragments). WebP em `public/assets/guide/grandmasters-fragments/`.

- **Retratos e ícones das três deusas de Grandmasters**: imagens do jogo © Cygames, Inc., via [Uma Musume Hub](https://mihonostudios.com/pt-br/scenarios/grandmasters). WebP em `public/assets/guide/grandmasters-goddesses/`.

- **Mecânicas em destaque dos cinco cenários**: cinco capturas do jogo japonês © Cygames, via [Uma Musume Hub](https://mihonostudios.com/pt-br/scenarios/grandmasters). Cada captura credita o guia de origem correspondente. WebP em `public/assets/guide/scenario-mechanics/`.

- **Provas especiais dos guias**: logos e capturas do jogo japonês © Cygames, Inc., via [Uma Musume Hub](https://mihonostudios.com/pt-br/scenarios). WebP em `public/assets/guide/scenario-races/`; cada figura liga à página de origem.

- **Imagens dos Sparks de cenário**: © Cygames, Inc. Recortes do Global: URA Finale via [ResetEra](https://www.resetera.com/threads/umamusume-pretty-derby-ot-horse-girls-neighing-their-way-around-the-world.1227732/page-85) e Unity Cup via [r/UmamusumeGame](https://www.reddit.com/r/UmamusumeGame/comments/1ur7dz2/arguably_my_best_parent_uma/). Capturas Global de TS Climax Scenario, Our Grand Concert e Grandmasters fornecidas para o guia. Nomes e atributos Global conferidos na [lista de Sparks do GameTora](https://gametora.com/umamusume/g1-race-factor-list). Arquivos em `public/assets/guide/scenario-sparks/`.

- **Capítulos ilustrados dos cenários**: capturas de duelos, Spirit Burst, Extreme Spirit Burst e Lessons via [GameTora](https://gametora.com/umamusume/scenarios); símbolo da URA Finale e capa de GIRLS’ LEGEND U via [Uma Musume Hub](https://mihonostudios.com/pt-br/scenarios). Arte original © Cygames, Inc.

- **Catálogos de Trackblazer e Grand Concert**: ícones e capas do jogo © Cygames, Inc., via Uma Musume Hub: [Pro Shop](https://mihonostudios.com/database/items/trackblazer) e [músicas de Lessons](https://mihonostudios.com/pt-br/scenarios/grand-concert).
