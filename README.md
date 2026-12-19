# 5 Mundos — Frontend

Plataforma colaborativa de worldbuilding para RPG de fantasia medieval (5 planetas + 1 mundo Universo), construída em React + TypeScript strict sobre o contrato real do backend `5_mundos`.

## Requisitos

- Node.js 20+
- Backend `5_mundos` em execução (padrão `http://localhost:3000/api/v1`)

## Configuração

1. Copie `.env.example` para `.env`:
   ```bash
   cp .env.example .env
   ```
   Variáveis obrigatórias (validadas por Zod em `src/shared/api/env.ts`):
   - `VITE_API_URL=http://localhost:3000/api/v1`
   - `VITE_WS_URL=http://localhost:3000`
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## Scripts Disponíveis

- `npm run dev` — servidor Vite em `http://localhost:5173`
- `npm run typecheck` — verificação TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- `npm run build` — compila TypeScript e gera bundle de produção com lazy loading por rota
- `npm run preview` — pré-visualiza o bundle de produção
- `npm run test` — executa toda a suíte unitária e de auditoria visual (Vitest + Testing Library)
- `npm run test:watch` — Vitest em modo watch
- `npm run test:e2e` — executa testes ponta a ponta com Playwright (`e2e/critical-flows.spec.ts`)
- `npm run test:e2e:ui` — abre a interface interativa do Playwright

## Funcionalidades Implementadas

- **Identidade Visual e Design System (`/design-system`)**: temas escuro (**Masmorra**) e claro (**Pergaminho**) sem flash no carregamento, fontes locais (`@fontsource/merriweather` e `@fontsource/open-sans`), `border-radius: 0` global (inclusive avatares e marcadores), zero emojis e componentes acessíveis Radix UI.
- **Autenticação e Perfil**: login, cadastro, verificação de e-mail, recuperação e redefinição de senha, troca de senha, encerramento de todas as sessões, refresh automático de token com fila única (single-flight), rotas protegidas e tratamento de sessão expirada.
- **Projetos, Membros, Convites e 6 Mundos**: listagem e criação de projetos com 1 Universo + 5 Planetas, aceite de convites por link/token (`/invites/accept`), gestão de membros e papéis (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`, `PLAYER`), convites por e-mail/link e editor de calendário customizado por mundo.
- **Visão Geral, Personagens e Entidades Genéricas**: contagens e atalhos por mundo, templates de atributos customizados por `EntityType` (`ADMIN+`), fichas completas, relacionamentos, grafo interativo e árvore genealógica SVG, "onde aparece nos mapas" e backlinks.
- **Timeline**: visualização horizontal com zoom e pan, faixas de eras, trilhas paralelas, anos negativos, calendário customizado, filtros completos, sobreposição e vínculo com eventos do mundo Universo e painel lateral de detalhes.
- **Mapas e Marcadores**: lista e upload de `MAP_IMAGE` com acompanhamento de `tilesStatus`, visualizador Leaflet `CRS.Simple`, hierarquia de submapas, camadas ativáveis, marcadores angulares (quadrado, losango, escudo) arrastáveis, `POLYGON`/`POLYLINE`, vínculos polimórficos com busca e sincronização em tempo real via Socket.IO.
- **Documentos Colaborativos**: árvore de pastas, editor TipTap com colaboração CRDT Yjs (`/yjs/:documentId?token=...`) e cursores nomeados, `[[wiki-links]]` com busca, backlinks, histórico de versões com comparação e restauração, e anexos.
- **Busca, Comentários, Atividades, Lixeira e Import/Export**: busca full-text global e por mundo, threads de comentários com `@menções` e tempo real, notificações, log de atividades + relatório `.txt`, lixeira com restauração e import/export JSON `1.0` / Markdown.

## Acessibilidade e Atalhos

- Navegação completa por teclado (`Tab`, `Shift+Tab`, `Enter`, `Escape` em modais/drawers/menus).
- Foco visível de alto contraste (`outline: 2px solid var(--accent-primary)`) e contraste WCAG AA nos dois temas.
- Selos de visibilidade (`Privado`, `Equipe`, `Revelado`) sempre combinam ícone vetorial + texto.
- Na Timeline: arraste horizontal para pan; `Ctrl + Scroll` para zoom.

## Justificativa das Dependências

- `react`, `react-dom`, `vite`, `typescript`: base da aplicação.
- `react-router-dom`: roteamento SPA, lazy loading e rotas protegidas.
- `@tanstack/react-query`: cache, invalidação reativa e paginação por cursor (`useInfiniteQuery`).
- `zustand`: estado enxuto de interface (tema, toasts, presença) e sessão.
- `react-hook-form`, `@hookform/resolvers`, `zod`: validação de formulários e variáveis de ambiente alinhadas aos DTOs do backend.
- `tailwindcss`, `postcss`, `autoprefixer`: estilização via design tokens CSS com `borderRadius: 0`.
- `@radix-ui/react-*`: primitivos acessíveis para Dialog, Dropdown, Select, Tabs e Tooltip.
- `lucide-react`, `@fontsource/merriweather`, `@fontsource/open-sans`: ícones vetoriais e tipografia local.
- `socket.io-client`: presença online, notificações e eventos em tempo real (`/realtime`).
- `@tiptap/*`, `yjs`, `y-websocket`: editor rico colaborativo CRDT compatível com `/yjs/:documentId`.
- `leaflet`, `@types/leaflet`: visualizador cartográfico `CRS.Simple` com marcadores angulares e formas.
- `vitest`, `@testing-library/*`, `jsdom`, `@playwright/test`: testes unitários, auditoria visual e E2E.
