import { useState } from 'react';
import {
  BookOpen,
  Compass,
  Feather,
  Globe,
  Info,
  Layers,
  MapPin,
  ScrollText,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { notify, useUiStore } from '@/shared/stores/ui.store';
import {
  Avatar,
  Badge,
  BrandSeal,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  Tabs,
  Textarea,
  ThemeToggle,
  Tooltip,
  VisibilityBadge,
  type TableColumn,
  type VisibilityLevel,
} from './index';

interface SampleDocumentRow {
  id: string;
  title: string;
  world: string;
  worldVar: string;
  category: string;
  visibility: VisibilityLevel;
  updatedAt: string;
}

const SAMPLE_ROWS: SampleDocumentRow[] = [
  {
    id: '1',
    title: 'Tratado da Convergência',
    world: 'Universo',
    worldVar: 'var(--world-0)',
    category: 'História',
    visibility: 'REVEALED',
    updatedAt: 'Ano 1042 D.C.',
  },
  {
    id: '2',
    title: 'Crônica da Cidadela de Val-Karoth',
    world: 'Aethelgard',
    worldVar: 'var(--world-1)',
    category: 'Lore',
    visibility: 'TEAM',
    updatedAt: 'Ano -412 A.C.',
  },
  {
    id: '3',
    title: 'Notas Secretas do Mestre sobre o Eclipse',
    world: 'Umbrael',
    worldVar: 'var(--world-5)',
    category: 'Nota do Mestre',
    visibility: 'PRIVATE',
    updatedAt: 'Rascunho',
  },
];

const WORLD_TOKENS = [
  { index: 0, name: 'Universo (Global)', cssVar: '--world-0', role: 'Faixas cósmicas e selos globais' },
  { index: 1, name: 'Planeta I — Carmesim', cssVar: '--world-1', role: 'Reinos imperiais e guerras' },
  { index: 2, name: 'Planeta II — Floresta', cssVar: '--world-2', role: 'Terras silvestres e feéricas' },
  { index: 3, name: 'Planeta III — Aço', cssVar: '--world-3', role: 'Arquipélagos e mares' },
  { index: 4, name: 'Planeta IV — Cobre', cssVar: '--world-4', role: 'Forjas, desertos e montanhas' },
  { index: 5, name: 'Planeta V — Arcano', cssVar: '--world-5', role: 'Sombras, ruínas e mistérios' },
];

const SURFACE_TOKENS = [
  { label: 'Canvas (--bg-canvas)', cssVar: '--bg-canvas' },
  { label: 'Superfície (--bg-surface)', cssVar: '--bg-surface' },
  { label: 'Elevado (--bg-elevated)', cssVar: '--bg-elevated' },
  { label: 'Primária (--accent-primary)', cssVar: '--accent-primary' },
  { label: 'Secundária (--accent-secondary)', cssVar: '--accent-secondary' },
  { label: 'Borda (--border-default)', cssVar: '--border-default' },
];

export function ComponentsShowcasePage() {
  const theme = useUiStore((s) => s.theme);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedWorld, setSelectedWorld] = useState('world-0');
  const [searchValue, setSearchValue] = useState('');

  const columns: TableColumn<SampleDocumentRow>[] = [
    {
      key: 'title',
      header: 'Documento',
      render: (row) => <span className="font-semibold text-ink-primary">{row.title}</span>,
    },
    {
      key: 'world',
      header: 'Mundo',
      render: (row) => (
        <span className="inline-flex items-center gap-2 text-sm">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0"
            style={{ backgroundColor: row.worldVar }}
            aria-hidden="true"
          />
          {row.world}
        </span>
      ),
    },
    {
      key: 'category',
      header: 'Categoria',
      render: (row) => <Badge variant="neutral">{row.category}</Badge>,
    },
    {
      key: 'visibility',
      header: 'Visibilidade',
      render: (row) => <VisibilityBadge visibility={row.visibility} />,
    },
    {
      key: 'updatedAt',
      header: 'Referência',
      align: 'right',
      render: (row) => <span className="text-ink-secondary">{row.updatedAt}</span>,
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="sticky top-0 z-30 border-b-2 border-line bg-surface">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandSeal size={36} className="text-ink-primary" />
            <div>
              <h1 className="text-xl leading-tight">{ptBR.showcase.title}</h1>
              <p className="text-xs uppercase tracking-[0.08em] text-ink-secondary font-semibold">
                Tema ativo: {theme === 'dark' ? ptBR.theme.dark : ptBR.theme.light} — Bordas
                estritamente quadradas (0px)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="primary" icon={<Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />}>
              Fase 1 — Design System
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 flex flex-col gap-10">
        {/* Introdução */}
        <section className="panel-ornate p-6">
          <p className="section-label text-xs mb-2">Identidade Visual</p>
          <h2 className="text-2xl mb-2">Estética Cartográfica de Fantasia Medieval</h2>
          <p className="text-base text-ink-secondary max-w-3xl">
            {ptBR.showcase.subtitle} Todos os elementos obedecem a{' '}
            <code className="px-1.5 py-0.5 bg-surface border border-line-subtle text-accent-primary text-sm">
              border-radius: 0
            </code>
            , contraste WCAG AA e uso exclusivo de ícones vetoriais em traço fino.
          </p>
          <blockquote className="lore-quote mt-4 text-base italic">
            "Cinco mundos orbitam a memória do primeiro eclipse; aquilo que não está inscrito nos
            arquivos de bronze se perde na névoa das eras."
          </blockquote>
        </section>

        <div className="divider-double" />

        {/* Paleta e Tokens */}
        <section className="flex flex-col gap-4">
          <h3 className="text-sm">{ptBR.showcase.sections.palette}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {SURFACE_TOKENS.map((item) => (
              <div key={item.cssVar} className="border border-line bg-elevated">
                <div
                  className="h-16 border-b border-line"
                  style={{ backgroundColor: `var(${item.cssVar})` }}
                />
                <div className="p-2.5">
                  <p className="text-xs font-semibold text-ink-primary">{item.label}</p>
                </div>
              </div>
            ))}
          </div>

          <h3 className="text-sm mt-4">{ptBR.showcase.sections.worlds}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {WORLD_TOKENS.map((w) => (
              <Card key={w.index} accentColor={`var(${w.cssVar})`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-base text-ink-primary">
                    {w.name}
                  </span>
                  <span
                    className="h-4 w-4 border border-line shrink-0"
                    style={{ backgroundColor: `var(${w.cssVar})` }}
                  />
                </div>
                <p className="text-xs text-ink-secondary mt-1">{w.role}</p>
              </Card>
            ))}
          </div>
        </section>

        <div className="divider-double" />

        {/* Tipografia */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card header={<h3 className="text-xs">{ptBR.showcase.sections.typography}</h3>}>
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl">H1 — Crônicas dos Cinco Mundos (Merriweather)</h1>
              <h2 className="text-2xl">H2 — Capítulo da Primeira Era (Merriweather)</h2>
              <h3 className="text-sm">H3 — Rótulo de Seção em Caixa Alta (Open Sans Semibold)</h3>
              <h4 className="text-xs">H4 — Subseção de Metadados (Open Sans Semibold)</h4>
              <p className="text-base text-ink-primary">
                Corpo principal em Open Sans (15px mínimo) para leitura prolongada de fichas,
                artigos de lore, tabelas e formulários complexos.
              </p>
              <p className="text-sm text-ink-secondary">
                Texto secundário para datas do calendário customizado, autores e legendas.
              </p>
            </div>
          </Card>

          {/* Botões */}
          <Card header={<h3 className="text-xs">{ptBR.showcase.sections.buttons}</h3>}>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  leftIcon={<Feather className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Novo Documento
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<Compass className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Explorar Atlas
                </Button>
                <Button variant="outline">Ação Padrão</Button>
                <Button variant="ghost">Discreto</Button>
                <Button
                  variant="danger"
                  leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Mover para Lixeira
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm">
                  Pequeno
                </Button>
                <Button variant="primary" size="md">
                  Médio
                </Button>
                <Button variant="primary" size="lg">
                  Grande
                </Button>
                <Button variant="outline" loading>
                  Salvando
                </Button>
                <Button variant="outline" disabled>
                  Desabilitado
                </Button>
              </div>
            </div>
          </Card>
        </section>

        {/* Formulários e Selos */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card header={<h3 className="text-xs">{ptBR.showcase.sections.forms}</h3>}>
            <div className="flex flex-col gap-4">
              <Input
                label="Busca no Acervo"
                placeholder="Pesquisar personagens, tratados ou mapas..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                leftAddon={<Search className="h-4 w-4" strokeWidth={1.75} />}
                helperText="Respeita as regras de visibilidade do papel atual."
              />
              <Select
                label="Mundo de Destino"
                value={selectedWorld}
                onValueChange={setSelectedWorld}
                options={WORLD_TOKENS.map((w) => ({
                  value: `world-${w.index}`,
                  label: w.name,
                }))}
              />
              <Input
                label="Campo com Erro de Validação"
                defaultValue="x"
                error="O título deve conter pelo menos 2 caracteres."
              />
              <Textarea
                label="Resumo do Evento"
                placeholder="Descreva os acontecimentos históricos deste marco..."
                rows={3}
              />
            </div>
          </Card>

          <Card header={<h3 className="text-xs">{ptBR.showcase.sections.badges}</h3>}>
            <div className="flex flex-col gap-5">
              <div>
                <p className="section-label text-xs mb-2">Visibilidade (ícone + texto)</p>
                <div className="flex flex-wrap gap-2">
                  <VisibilityBadge visibility="PRIVATE" />
                  <VisibilityBadge visibility="TEAM" />
                  <VisibilityBadge visibility="REVEALED" />
                </div>
              </div>

              <div>
                <p className="section-label text-xs mb-2">Selos Semânticos</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">Rascunho</Badge>
                  <Badge variant="primary">Ouro Antigo</Badge>
                  <Badge variant="secondary">Casa Nobre</Badge>
                  <Badge variant="success">Finalizado</Badge>
                  <Badge variant="warning">Em Revisão</Badge>
                  <Badge variant="danger">Conflito 409</Badge>
                  <Badge variant="info">Processando Tiles</Badge>
                </div>
              </div>

              <div>
                <p className="section-label text-xs mb-2">Avatares Quadrados (Presença Online)</p>
                <div className="flex items-center gap-3">
                  <Avatar name="Elara Cronista" color="#C9A227" size="sm" />
                  <Avatar name="Tharion Mestre" color="#8B1E2D" size="md" />
                  <Avatar name="Kael Cartógrafo" color="#3D8550" size="lg" />
                  <Avatar name="Lyra Jogadora" color="#4F7EA8" size="md" />
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Overlays e feedback */}
        <section>
          <Card
            ornate
            header={<h3 className="text-xs">{ptBR.showcase.sections.overlays}</h3>}
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                Abrir Modal
              </Button>
              <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                Abrir Painel Lateral (Drawer)
              </Button>
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Abrir Confirmação Destrutiva
              </Button>
              <Tooltip content="Ferramenta de dica rápida com bordas quadradas e foco acessível.">
                <Button
                  variant="ghost"
                  leftIcon={<Info className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Passe o cursor (Tooltip)
                </Button>
              </Tooltip>
              <Button
                variant="outline"
                onClick={() =>
                  notify({
                    variant: 'success',
                    title: 'Crônica salva com sucesso',
                    description: 'Versão v4 registrada no histórico do documento.',
                  })
                }
              >
                Toast Sucesso
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  notify({
                    variant: 'warning',
                    title: 'Conflito de edição detectado',
                    description: 'Outro cronista atualizou este registro.',
                  })
                }
              >
                Toast Alerta
              </Button>
            </div>
          </Card>
        </section>

        {/* Tabela, Abas, EmptyState e Skeleton */}
        <section className="flex flex-col gap-6">
          <h3 className="text-sm">{ptBR.showcase.sections.data}</h3>
          <Tabs
            items={[
              {
                value: 'table',
                label: 'Tabela de Acervo',
                icon: <ScrollText className="h-4 w-4" strokeWidth={1.75} />,
                content: (
                  <Table
                    columns={columns}
                    data={SAMPLE_ROWS}
                    rowKey={(r) => r.id}
                    onRowClick={(r) =>
                      notify({
                        variant: 'info',
                        title: r.title,
                        description: `Mundo: ${r.world} — Visibilidade: ${ptBR.visibility[r.visibility]}`,
                      })
                    }
                  />
                ),
              },
              {
                value: 'empty',
                label: 'Estado Vazio',
                icon: <MapPin className="h-4 w-4" strokeWidth={1.75} />,
                content: (
                  <EmptyState
                    icon={<Globe className="h-6 w-6" strokeWidth={1.75} />}
                    title="Nenhum mapa cadastrado neste mundo"
                    description="Envie uma imagem cartográfica em PNG, JPEG ou WebP para começar a posicionar marcadores, camadas e submapas hierárquicos."
                    action={
                      <Button
                        variant="primary"
                        leftIcon={<Layers className="h-4 w-4" strokeWidth={1.75} />}
                      >
                        Enviar Primeiro Mapa
                      </Button>
                    }
                  />
                ),
              },
              {
                value: 'skeleton',
                label: 'Carregamento (Skeleton)',
                icon: <BookOpen className="h-4 w-4" strokeWidth={1.75} />,
                content: (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                      <Skeleton className="h-6 w-1/2 mb-4" />
                      <Skeleton lines={4} />
                    </Card>
                    <Card>
                      <Skeleton className="h-6 w-2/3 mb-4" />
                      <Skeleton lines={4} />
                    </Card>
                  </div>
                ),
              },
              {
                value: 'denied',
                label: 'Sem Permissão',
                icon: <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />,
                content: (
                  <EmptyState
                    icon={<ShieldAlert className="h-6 w-6" strokeWidth={1.75} />}
                    title="Acesso restrito"
                    description={ptBR.common.noPermission}
                  />
                ),
              },
            ]}
          />
        </section>
      </main>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Criar Nova Era na Timeline"
        description="As datas respeitam o calendário customizado configurado no mundo ativo."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                notify({ variant: 'success', title: 'Exemplo de ação confirmada' });
              }}
            >
              {ptBR.common.save}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Nome da Era" placeholder="Ex.: Era dos Dragões Antigos" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ano Inicial" type="number" defaultValue={-2500} />
            <Input label="Ano Final" type="number" defaultValue={-1000} />
          </div>
        </div>
      </Modal>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Detalhes do Marcador"
        description="Painel lateral utilizado na timeline, mapas e histórico de versões."
        footer={
          <Button variant="outline" onClick={() => setDrawerOpen(false)}>
            {ptBR.common.close}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <VisibilityBadge visibility="TEAM" />
            <Badge variant="primary">Cidadela</Badge>
          </div>
          <p className="text-sm text-ink-secondary">
            Os painéis laterais permitem inspecionar vínculos polimórficos, backlinks e comentários
            sem perder o contexto visual do mapa ou da linha do tempo.
          </p>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Mover item para a lixeira?"
        description="O item ficará disponível na lixeira do mundo durante o prazo de retenção configurado antes da remoção definitiva."
        confirmLabel="Mover para lixeira"
        onConfirm={() => {
          setConfirmOpen(false);
          notify({ variant: 'danger', title: 'Ação destrutiva demonstrada' });
        }}
      />
    </div>
  );
}
