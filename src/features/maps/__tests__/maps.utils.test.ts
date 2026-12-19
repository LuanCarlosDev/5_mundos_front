import { describe, expect, it } from 'vitest';
import { buildAngularMarkerHtml, latLngToPercent, percentToLatLng } from '../maps.utils';

describe('Mapas e Marcadores — Fase 6', () => {
  it('converte coordenadas percentuais (0..100) <-> Leaflet CRS.Simple com precisão', () => {
    const [lat, lng] = percentToLatLng(25, 40, 2000, 1000);
    expect(lng).toBe(500);
    expect(lat).toBe(600);

    const back = latLngToPercent(lat, lng, 2000, 1000);
    expect(back).toEqual({ x: 25, y: 40 });
  });

  it('gera marcadores estritamente angulares (sem círculos) para square, diamond e shield', () => {
    const sq = buildAngularMarkerHtml({ shape: 'square', color: '#C9A227', selected: false, label: 'Forte' });
    const dm = buildAngularMarkerHtml({ shape: 'diamond', color: '#8B1E2D', selected: true, label: 'Ruína' });
    const sh = buildAngularMarkerHtml({ shape: 'shield', color: '#2F5D3A', selected: false, label: 'Capital' });

    expect(sq).toContain('<rect');
    expect(dm).toContain('<polygon');
    expect(sh).toContain('<polygon');
    expect(sq).not.toContain('<circle');
    expect(dm).not.toContain('<circle');
    expect(sh).not.toContain('<circle');
  });
});
