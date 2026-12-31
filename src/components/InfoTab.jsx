import React, { useEffect } from 'react';
import {
  Info,
  RefreshCw,
  Database,
  Globe,
  ExternalLink,
  ArrowRight,
  Clock,
  CalendarDays,
  Trophy,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  InventoryTabIcon,
  BuildSimTabIcon,
  TeamTrialsTabIcon,
  CompareMetaTabIcon,
  ScenarioGuideTabIcon,
} from './GameVisuals';
import { Panel, Button } from './ui';

const METADATA_SOURCES = [
  {
    name: 'uma.moe',
    tag: 'Versão Global & Parents',
    url: 'https://uma.moe',
    secondaryUrl: 'https://uma.moe/tools/lineage-planner',
    secondaryLabel: 'Lineage Planner',
    description:
      'Fornece a versão ativa do servidor Global, busca de Trainer IDs para empréstimo de Parents, Sparks e cálculos de afinidade de linhagem.',
  },
  {
    name: 'UmaTools (daftuyda.moe)',
    tag: 'Catálogo & Atributos de Cartas',
    url: 'https://daftuyda.moe',
    secondaryUrl: 'https://github.com/daftuyda/UmaTools',
    secondaryLabel: 'Repositório GitHub',
    description:
      'Base estruturada de Umas, bônus por Limit Break, hints das cartas de suporte e ferramentas auxiliares como planejadores de cenário.',
  },
  {
    name: 'GameTora',
    tag: 'Enciclopédia, Eventos & Artes',
    url: 'https://gametora.com/umamusume',
    secondaryUrl: 'https://gametora.com/umamusume/supports',
    secondaryLabel: 'Lista de Suportes',
    description:
      'Referência detalhada de mecânicas dos cenários, tabelas comparativas de cartas, eventos de treino, evolução de skills e capturas do jogo usadas nos guias.',
  },
  {
    name: 'Game8 (Global)',
    tag: 'Guias de Cenário & Meta Decks',
    url: 'https://game8.co/games/Umamusume-Pretty-Derby',
    secondaryUrl: 'https://game8.co/games/Umamusume-Pretty-Derby/archives/536299',
    secondaryLabel: 'Tier List & Guias',
    description:
      'Guias práticos para a versão Global, recomendações de Race Bonus %, proporções de decks por distância e dicas de preparação para Champions Meeting.',
  },
  {
    name: 'UmamusumeDB',
    tag: 'Títulos, Skills & Sprites HD',
    url: 'https://github.com/shiyuzi-ship-it/umamusumedb',
    description:
      'Fonte de títulos completos das cartas de suporte, nomes de habilidades das corredoras e retratos em alta resolução usados no aplicativo.',
  },
  {
    name: 'Umalator Global',
    tag: 'Simulador de Corridas',
    url: 'https://alpha123.github.io/uma-tools/umalator-global/',
    secondaryUrl: 'https://github.com/alpha123/uma-tools/tree/b6d960efaf4119f968c3bd0ebd987bb5654f6c3c/icons/skill',
    secondaryLabel: 'Ícones de skills',
    description:
      'Simulador de pista e comparação de skills para testar acelerações, consumo de stamina e ganho de distância em Champions Meeting. Fonte dos mapas e dos ícones de skills usados no simulador, no comparador e nos guias.',
  },
  {
    name: "Uma Musume Hub",
    tag: "Cenários, Ícones e Capas",
    url: "https://mihonostudios.com/pt-br/scenarios",
    description: "Guia e imagens de mecânicas, deusas, fragmentos e corridas. Fornece também os ícones da Pro Shop de Trackblazer e as capas de Lessons de Grand Concert.",
    secondaryUrl: "https://mihonostudios.com/database/items/trackblazer",
    secondaryLabel: "Pro Shop",
  },
  {
    name: "uma.guide",
    tag: "Guias e Capturas Global",
    url: "https://uma.guide/guides/unity-cup-career-guide",
    description: "Capturas da versão Global de Unity Cup e Grand Concert.",
  },
  {
    name: "Umamusume Wiki",
    tag: "Ícones e Carimbos",
    url: "https://umamusu.wiki/",
    description: "Ícones de atributos e carimbos originais do jogo.",
  },
  {
    name: "GameDaily",
    tag: "Apresentações de Cenário",
    url: "https://gamedaily.com/games/umamusume-pretty-derby-unveils-the-unity-cup-a-better-scenario-to-succeed-ura-finale",
    description: "Quadros de vídeos oficiais da Cygames sobre Unity Cup e Trackblazer.",
  },
  {
    name: "LDPlayer",
    tag: "Captura Global",
    url: "https://www.ldplayer.net/blog/umamusume-pretty-derby-trackblazer-scenario-guide.html",
    description: "Captura da tela da Pro Shop de Trackblazer.",
  },
  {
    name: "ResetEra",
    tag: "Captura Global",
    url: "https://www.resetera.com/threads/umamusume-pretty-derby-ot-horse-girls-neighing-their-way-around-the-world.1227732/page-85",
    description: "Captura do Spark URA Finale.",
  },
  {
    name: "r/UmamusumeGame",
    tag: "Captura Global",
    url: "https://www.reddit.com/r/UmamusumeGame/comments/1ur7dz2/arguably_my_best_parent_uma/",
    description: "Captura do Spark Unity Cup.",
  },
];

const APP_MODULES = [
  {
    tabId: 'inventory',
    title: 'Meu Inventário',
    icon: InventoryTabIcon,
    description:
      'Gerencie suas Umas (estrelas e Potential), Cartas de Suporte (Limit Break e nível) e Parentes salvos, com importação/exportação em JSON.',
  },
  {
    tabId: 'build',
    title: 'Simulador de Build',
    icon: BuildSimTabIcon,
    description:
      'Calcula o melhor deck com suas cartas + alternativas de empréstimo, alvos de atributos por cenário, skills prioritárias e linhagem de Parents.',
  },
  {
    tabId: 'arena',
    title: 'Team Trials',
    icon: TeamTrialsTabIcon,
    description:
      'Otimiza a escalação completa das 5 distâncias (Sprint, Mile, Medium, Long e Dirt) maximizando pontuação de skills, aptidões e bônus de deck.',
  },
  {
    tabId: 'compare',
    title: 'Cartas, Meta & Upgrades',
    icon: CompareMetaTabIcon,
    description:
      'Compare cartas lado a lado por LB, pesquise skills de meta, compare duas skills e veja o plano de prioridade de Limit Break e Potential.',
  },
  { tabId:'calendar',title:'Calendário Global',icon:CalendarDays,
    description:'Linha do tempo de banners, eventos e Champions Meeting, separando confirmações e estimativas.' },
  { tabId:'champions',title:'Champions Meeting',icon:Trophy,
    description:'Edições, pistas, guias e simulação própria do modo competitivo.' },
  {
    tabId: 'scenarios',
    title: 'Guia de Cenários',
    icon: ScenarioGuideTabIcon,
    description:
      'Guias completos dos 5 cenários do servidor Global com mecânicas, tetos de atributos, cartas ligadas a cada cenário, decks e metas por ano.',
  },
];

function formatDatePtBr(isoValue) {
  if (!isoValue) return 'Base local integrada';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return String(isoValue);
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export default function InfoTab({
  dbMeta,
  allMasterUmas,
  allMasterCards,
  allScenarios,
  ownedUmas,
  ownedCards,
  ownedParents,
  isSyncing,
  syncStatus,
  handleSyncRemote,
  setActiveTab,
}) {
  const hasRemoteSync = Boolean(dbMeta?.syncedAt);
  const coverage = dbMeta?.syncCoverage;

  useEffect(() => {
    if (window.location.hash === '#fontes-metadados') {
      document.getElementById('fontes-metadados')?.scrollIntoView({ block: 'start' });
    }
  }, []);

  return (
    <div className="space-y-5" data-testid="info-tab">
      <Panel as="section" className="p-3 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 h-8 rounded-control border editorial-badge flex items-center justify-center">
                <Info className="w-4 h-4" />
              </span>
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-ink">
                Informações, Banco de Dados &amp; Fontes
              </h2>
            </div>
            <p className="text-xs text-ink-secondary max-w-3xl leading-relaxed">
              Central do assistente CarotLabs para o servidor Global: acompanhe os dados carregados, sincronize atualizações online do catálogo de Umas e cartas e acesse os sites de referência usados nos metadados.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 rounded-control border border-line bg-subsurface overflow-hidden divide-x divide-y divide-line">
          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Versão Global</div>
            <div className="text-base font-mono font-bold editorial-accent tabular-nums">
              {dbMeta?.appVersion ? `v${dbMeta.appVersion}` : 'Local'}
            </div>
            <div className="text-2xs text-ink-secondary break-words font-mono tabular-nums">
              {dbMeta?.resourceVersion ? `Res: ${dbMeta.resourceVersion}` : 'Catálogo integrado'}
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Umas no Banco</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allMasterUmas.length}
            </div>
            <div className="text-2xs text-ink-secondary tabular-nums">
              Suas Umas: <strong className="editorial-accent">{ownedUmas.length}</strong>
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Cartas no Banco</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allMasterCards.length}
            </div>
            <div className="text-2xs text-ink-secondary tabular-nums">
              Suas Cartas: <strong className="editorial-accent">{ownedCards.length}</strong>
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Cenários Globais</div>
            <div className="text-base font-mono font-bold text-ink tabular-nums">
              {allScenarios.length}
            </div>
            <div className="text-2xs text-ink-secondary">URA até Grandmasters</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Parentes Salvos</div>
            <div className="text-base font-mono font-bold editorial-accent tabular-nums">
              {ownedParents.length}
            </div>
            <div className="text-2xs text-ink-secondary">Legado &amp; Empréstimos</div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-2xs font-bold text-ink-muted">Última Atualização</div>
            <div className="text-xs font-mono font-bold text-ink leading-snug tabular-nums">
              {formatDatePtBr(dbMeta?.syncedAt || dbMeta?.updatedAt)}
            </div>
            <div className="text-2xs text-ink-secondary">
              {hasRemoteSync ? 'Cache online salvo' : 'Dados embutidos'}
            </div>
          </div>
        </div>
      </Panel>

      <Panel as="section" accent="theme" className="p-3 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 editorial-icon" />
              <h3 className="text-base font-display font-extrabold text-ink">
                Sincronização de Banco de Dados
              </h3>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              O CarotLabs verifica atualizações automaticamente ao abrir, em segundo plano. As alterações ficam disponíveis em todas as abas sem recarregar. Seu inventário pessoal e Parents permanecem intactos no navegador. Use o botão apenas se quiser forçar uma nova consulta. No Pages, o calendário e os snapshots de uso têm atualização agendada a cada seis horas, além das publicações.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={handleSyncRemote}
            disabled={isSyncing}
            className="shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Sincronizando Banco...' : 'Sincronizar Banco'}</span>
          </Button>
        </div>

        {syncStatus?.state && <Panel variant="subpanel" data-testid="auto-sync-status" className="p-3 text-xs text-ink-secondary space-y-1">
          <div className="font-extrabold text-ink">Verificação automática {syncStatus.state==='checking' ? 'em andamento' : syncStatus.state==='current' ? 'concluída' : syncStatus.state==='partial' ? 'parcial' : syncStatus.state==='offline' ? 'indisponível no momento' : 'habilitada'}</div>
          {syncStatus.checkedAt && <div>Última consulta: {formatDatePtBr(syncStatus.checkedAt)}</div>}
          {['partial','offline'].includes(syncStatus.state) && <div>Fontes indisponíveis mantêm os últimos dados válidos. Nenhum item pessoal é removido.</div>}
        </Panel>}
        {coverage && (
          <Panel variant="subpanel" className="p-3.5 space-y-1 text-xs" data-testid="sync-coverage">
            <div className="font-bold text-ink">Cobertura da última sincronização</div>
            <p className="text-2xs text-ink-secondary">
              Catálogo: {coverage.catalog === 'online' ? 'consultado online' : coverage.catalog === 'cached' ? 'verificado recentemente' : coverage.catalog === 'partial' ? 'verificação parcial' : 'última base válida mantida'}.
            </p>
            <p className="text-2xs text-ink-secondary">
              Skills: {coverage.skills === 'online' ? 'fonte online consultada' : coverage.skills === 'cached' ? 'verificadas recentemente' : 'última base válida mantida'} ({coverage.skillCount} registros).
            </p>
            <p className="text-2xs text-ink-secondary">
              Calendário Global, Champions Meeting, eventos, evoluções e snapshots: {coverage.published === 'published' ? 'versão publicada conferida' : coverage.published === 'partial' ? 'atualização parcial; dados anteriores preservados' : 'última versão disponível mantida'}.
              {' '}Estatísticas observadas seguem a data de coleta em cada referência; não são dados ao vivo.
            </p>
            {coverage.publishedRevision && (
              <p className="text-2xs text-ink-muted font-mono">Revisão dos dados: {coverage.publishedRevision.slice(0, 12)}</p>
            )}
            {coverage.failedDatasets?.length > 0 && (
              <p className="text-2xs text-ink-muted">{coverage.failedDatasets.length} pacote(s) indisponível(is) ou incompatível(is).</p>
            )}
          </Panel>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Panel variant="subpanel" className="p-3.5 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 editorial-icon mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-ink">O que é atualizado na sincronização</div>
              <p className="text-2xs text-ink-secondary leading-relaxed">
                Catálogo, atributos por Limit Break, hints, títulos e dados de skills são consultados online. Os calendários Global e Champions Meeting e snapshots de uso são conferidos na versão publicada; os demais pacotes incluem eventos, evoluções e referências editoriais disponíveis. Guias editoriais, regras e assets que não têm fonte estruturada exigem uma nova versão do aplicativo.
              </p>
            </div>
          </Panel>

          <Panel variant="subpanel" className="p-3.5 flex items-start gap-2.5">
            <Clock className="w-4 h-4 editorial-icon mt-0.5 shrink-0" />
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-ink">Armazenamento seguro no navegador</div>
              <p className="text-2xs text-ink-secondary leading-relaxed">
                Caso alguma fonte remota esteja indisponível momentaneamente, o CarotLabs mantém automaticamente a base local em funcionamento.
              </p>
            </div>
          </Panel>
        </div>
      </Panel>

      <Panel as="section" accent="theme" id="fontes-metadados" aria-labelledby="titulo-fontes-metadados" className="p-3 sm:p-5 space-y-4 scroll-mt-24">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 editorial-icon" />
            <h3 id="titulo-fontes-metadados" className="text-base font-display font-extrabold text-ink">
              Sites &amp; Fontes de Metadados
            </h3>
          </div>
          <p className="text-xs text-ink-secondary">
            Fontes de dados, guias e referências visuais do CarotLabs. As capturas, ilustrações e ícones originais do jogo são da Cygames, Inc.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {METADATA_SOURCES.map((source) => (
            <Panel
              key={source.name}
              variant="subpanel"
              className="p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="text-sm font-display font-extrabold text-ink min-w-0">{source.name}</h4>
                  <span
                    className="text-2xs font-bold px-2 py-0.5 rounded-chip border editorial-badge max-w-full break-words"
                  >
                    {source.tag}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">{source.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Acessar site ${source.name}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill border editorial-badge text-xs font-bold hover:underline"
                >
                  <span>Acessar site</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {source.secondaryUrl && (
                  <a
                    href={source.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-surface border border-line text-xs font-bold text-ink-secondary hover:text-ink hover:underline"
                  >
                    <span>{source.secondaryLabel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </Panel>
          ))}
        </div>
        <p className="text-xs text-ink-secondary">
          As capturas Global dos Sparks de Trackblazer, Our Grand Concert e Grandmasters foram fornecidas para o guia.{' '}
          <a href="https://github.com/Kaneek0/carotlabs/blob/main/CREDITS.md" target="_blank" rel="noreferrer"
            className="font-bold underline editorial-accent">Créditos completos do projeto</a>.
        </p>
      </Panel>

      <Panel as="section" accent="theme" className="p-3 sm:p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-display font-extrabold text-ink">
            Como Usar Cada Aba do Assistente
          </h3>
          <p className="text-xs text-ink-secondary">
            Navegue rapidamente pelos módulos disponíveis no CarotLabs.
          </p>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {APP_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Panel
                key={mod.tabId}
                variant="subpanel"
                className="p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-8 h-8 rounded-control border editorial-badge flex items-center justify-center shrink-0"
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <h4 className="text-sm font-display font-extrabold text-ink">{mod.title}</h4>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">{mod.description}</p>
                </div>

                {typeof setActiveTab === 'function' && (
                  <Button
                    variant="tertiary"
                    size="xs"
                    aria-label={`Abrir aba ${mod.title}`}
                    onClick={() => setActiveTab(mod.tabId)}
                    className="self-start"
                  >
                    <span>Abrir aba</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                )}
              </Panel>
            );
          })}
        </div>
      </Panel>

      <Panel as="section" accent="theme" className="p-3.5 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-control border editorial-badge flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </span>
          <h3 className="text-sm sm:text-base font-display font-extrabold text-ink">
            Disclaimer &amp; Direitos Autorais
          </h3>
        </div>
        <div className="text-xs text-ink-secondary leading-relaxed space-y-1.5">
          <p>
            <strong className="text-ink">Umamusume: Pretty Derby</strong>, todos os seus
            personagens, nomes, ilustrações, ícones, marcas registradas e demais conteúdos originais
            são propriedade exclusiva da <strong className="editorial-accent">Cygames, Inc.</strong>
          </p>
          <p>
            O <strong className="text-ink">CarotLabs</strong> é um{' '}
            <strong className="text-ink">projeto independente feito pela comunidade</strong>, sem
            fins lucrativos e sem qualquer vínculo oficial, afiliação, patrocínio ou endosso da
            Cygames. Todo o conteúdo de apoio e dados estruturados têm caráter exclusivamente
            informativo para jogadores.
          </p>
        </div>
      </Panel>
    </div>
  );
}
