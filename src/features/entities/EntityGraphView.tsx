import { useMemo } from 'react';
import { GitFork } from 'lucide-react';
import { EmptyState } from '@/shared/ui';
import type { EntityGraphResponse } from './entities.api';
import { ENTITY_TYPE_LABELS, RELATIONSHIP_TYPE_LABELS } from './entities.constants';

interface EntityGraphViewProps {
  graph: EntityGraphResponse;
  onSelectNode: (entityId: string) => void;
}

/**
 * Renderização SVG de grafo de relações / árvore genealógica com nós estritamente quadrados/retangulares.
 */
export function EntityGraphView({ graph, onSelectNode }: EntityGraphViewProps) {
  const nodes = graph.nodes ?? [];
  const edges = graph.edges ?? [];
  const rootId = graph.rootId;
  const rootNode = nodes.find((n) => n.id === rootId) ?? nodes[0];

  const layout = useMemo(() => {
    const width = 820;
    const height = 460;
    const cx = width / 2;
    const cy = height / 2;

    const others = nodes.filter((n) => n.id !== rootId);
    const positions = new Map<string, { x: number; y: number }>();
    if (rootId) {
      positions.set(rootId, { x: cx, y: cy });
    }

    const radiusX = 285;
    const radiusY = 165;
    others.forEach((node, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(others.length, 1) - Math.PI / 2;
      positions.set(node.id, {
        x: cx + radiusX * Math.cos(angle),
        y: cy + radiusY * Math.sin(angle),
      });
    });

    return { width, height, positions };
  }, [nodes, rootId]);

  if (edges.length === 0) {
    return (
      <EmptyState
        icon={<GitFork className="h-6 w-6" strokeWidth={1.75} />}
        title="Sem relacionamentos mapeados"
        description="Adicione relacionamentos nesta ficha para visualizar a árvore genealógica ou o grafo de conexões."
      />
    );
  }

  return (
    <div className="w-full overflow-x-auto border border-line bg-surface">
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="w-full min-w-[680px] h-[440px]"
        role="img"
        aria-label={`Grafo de relações de ${rootNode?.name ?? 'Entidade'}`}
      >
        {/* Arestas */}
        {edges.map((edge) => {
          const from = layout.positions.get(edge.sourceEntityId);
          const to = layout.positions.get(edge.targetEntityId);
          if (!from || !to) return null;
          const midX = (from.x + to.x) / 2;
          const midY = (from.y + to.y) / 2;
          const label = edge.customLabel || RELATIONSHIP_TYPE_LABELS[edge.relationshipType];

          return (
            <g key={edge.id}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="var(--border-default)"
                strokeWidth="1.5"
                strokeDasharray={edge.isBidirectional ? undefined : '4 3'}
              />
              <rect
                x={midX - 58}
                y={midY - 10}
                width={116}
                height={20}
                fill="var(--bg-canvas)"
                stroke="var(--border-subtle)"
                strokeWidth="1"
              />
              <text
                x={midX}
                y={midY + 4}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="10"
                fontFamily="var(--font-sans)"
              >
                {label.slice(0, 18)}
              </text>
            </g>
          );
        })}

        {/* Nós quadrados/retangulares */}
        {nodes.map((node) => {
          const pos = layout.positions.get(node.id);
          if (!pos) return null;
          const isRoot = node.id === rootId;
          const boxW = 148;
          const boxH = 48;

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x - boxW / 2}, ${pos.y - boxH / 2})`}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode(node.id);
                }
              }}
            >
              <rect
                width={boxW}
                height={boxH}
                fill={isRoot ? 'var(--bg-elevated)' : 'var(--bg-canvas)'}
                stroke={isRoot ? 'var(--accent-primary)' : 'var(--border-default)'}
                strokeWidth={isRoot ? 2.5 : 1.5}
              />
              <text
                x={boxW / 2}
                y={20}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-display)"
              >
                {node.name.length > 18 ? `${node.name.slice(0, 17)}...` : node.name}
              </text>
              <text
                x={boxW / 2}
                y={36}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="10"
                fontFamily="var(--font-sans)"
              >
                {ENTITY_TYPE_LABELS[node.entityType].toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
