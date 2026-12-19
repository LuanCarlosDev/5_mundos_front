import type { MarkerKind, MarkerTargetType, TilesStatus } from '@/shared/api/types';

export const TILES_STATUS_LABELS: Record<TilesStatus, string> = {
  PENDING: 'Na fila de processamento',
  PROCESSING: 'Processando tiles...',
  READY: 'Processado',
  FAILED: 'Falha nos tiles (usando imagem original)',
};

export const MARKER_KIND_LABELS: Record<MarkerKind, string> = {
  PIN: 'Marcador (Pin)',
  POLYGON: 'Polígono (Região)',
  POLYLINE: 'Linha (Rota / Fronteira)',
};

export const MARKER_TARGET_LABELS: Record<MarkerTargetType, string> = {
  DOCUMENT: 'Documento',
  ENTITY: 'Entidade / Personagem',
  TIMELINE_EVENT: 'Evento da Timeline',
  MAP: 'Outro Mapa (Submapa)',
  FREE_TEXT: 'Texto Livre',
};

export const MARKER_SHAPE_OPTIONS = [
  { value: 'square', label: 'Quadrado' },
  { value: 'diamond', label: 'Losango' },
  { value: 'shield', label: 'Escudo' },
] as const;

export function percentToLatLng(
  xPercent: number,
  yPercent: number,
  width: number,
  height: number,
): [number, number] {
  const lat = height * (1 - yPercent / 100);
  const lng = width * (xPercent / 100);
  return [lat, lng];
}

export function latLngToPercent(
  lat: number,
  lng: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const x = Math.max(0, Math.min(100, (lng / width) * 100));
  const y = Math.max(0, Math.min(100, (1 - lat / height) * 100));
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

/**
 * Gera HTML estritamente angular (quadrado, losango ou escudo SVG — nunca circular) para L.divIcon.
 */
export function buildAngularMarkerHtml(params: {
  shape: string | null | undefined;
  color: string;
  selected: boolean;
  label: string;
}): string {
  const border = params.selected ? '#E8DCC2' : '#14110F';
  const strokeW = params.selected ? 2.5 : 1.75;
  const escapedLabel = params.label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  let svg = '';
  if (params.shape === 'diamond') {
    svg = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 22,12 12,22 2,12" fill="${params.color}" stroke="${border}" stroke-width="${strokeW}"/></svg>`;
  } else if (params.shape === 'shield') {
    svg = `<svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true"><polygon points="3,2 21,2 21,15 12,24 3,15" fill="${params.color}" stroke="${border}" stroke-width="${strokeW}"/></svg>`;
  } else {
    svg = `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="2" y="2" width="18" height="18" fill="${params.color}" stroke="${border}" stroke-width="${strokeW}"/><rect x="7" y="7" width="8" height="8" fill="${border}" opacity="0.35"/></svg>`;
  }

  return `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);pointer-events:auto;">
    ${svg}
    <span style="margin-top:2px;padding:1px 5px;background:var(--bg-canvas);color:var(--text-primary);border:1px solid ${params.color};font-size:11px;font-weight:600;white-space:nowrap;font-family:var(--font-sans);">${escapedLabel}</span>
  </div>`;
}
