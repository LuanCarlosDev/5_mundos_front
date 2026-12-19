import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { GeometryPoint, MapMarker, MarkerKind, WorldMap } from '@/shared/api/types';
import { buildAngularMarkerHtml, latLngToPercent, percentToLatLng } from './maps.utils';

interface LeafletMapViewerProps {
  map: WorldMap;
  markers: MapMarker[];
  visibleLayerIds: Set<string>;
  selectedMarkerId: string | null;
  canEdit: boolean;
  drawMode: MarkerKind | null;
  draftPoints: GeometryPoint[];
  onMapClick: (point: { x: number; y: number }) => void;
  onSelectMarker: (marker: MapMarker) => void;
  onDragMarkerEnd: (marker: MapMarker, next: { x: number; y: number }) => void;
}

export function LeafletMapViewer({
  map,
  markers,
  visibleLayerIds,
  selectedMarkerId,
  canEdit,
  drawMode,
  draftPoints,
  onMapClick,
  onSelectMarker,
  onDragMarkerEnd,
}: LeafletMapViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const draftGroupRef = useRef<L.LayerGroup | null>(null);

  const callbacksRef = useRef({ onMapClick, onSelectMarker, onDragMarkerEnd });
  callbacksRef.current = { onMapClick, onSelectMarker, onDragMarkerEnd };

  const width = map.width || 1024;
  const height = map.height || 1024;

  // Inicializa o mapa Leaflet CRS.Simple com a imagem do mapa
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [height, width],
    ];

    const instance = L.map(el, {
      crs: L.CRS.Simple,
      minZoom: -3,
      maxZoom: 4,
      zoomSnap: 0.25,
      attributionControl: false,
    });

    L.imageOverlay(map.imageUrl, bounds).addTo(instance);
    instance.fitBounds(bounds);

    const markersGroup = L.layerGroup().addTo(instance);
    const draftGroup = L.layerGroup().addTo(instance);

    instance.on('click', (e: L.LeafletMouseEvent) => {
      const pct = latLngToPercent(e.latlng.lat, e.latlng.lng, width, height);
      callbacksRef.current.onMapClick(pct);
    });

    leafletMapRef.current = instance;
    markersGroupRef.current = markersGroup;
    draftGroupRef.current = draftGroup;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            instance.invalidateSize();
          })
        : null;
    resizeObserver?.observe(el);

    return () => {
      resizeObserver?.disconnect();
      instance.remove();
      leafletMapRef.current = null;
      markersGroupRef.current = null;
      draftGroupRef.current = null;
    };
  }, [map.id, map.imageUrl, width, height]);

  // Atualiza marcadores e formas (PIN, POLYGON, POLYLINE)
  useEffect(() => {
    const group = markersGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const mk of markers) {
      if (mk.layerId && !visibleLayerIds.has(mk.layerId)) {
        continue;
      }

      const isSelected = mk.id === selectedMarkerId;

      if (mk.kind === 'POLYGON' && mk.geometry && mk.geometry.length >= 3) {
        const latLngs = mk.geometry.map((pt) => percentToLatLng(pt.x, pt.y, width, height));
        const poly = L.polygon(latLngs, {
          color: mk.color || '#C9A227',
          weight: isSelected ? (mk.strokeWidth ?? 2) + 1.5 : (mk.strokeWidth ?? 2),
          fillOpacity: mk.fillOpacity ?? 0.3,
        });
        poly.bindTooltip(mk.label, { sticky: true });
        poly.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          callbacksRef.current.onSelectMarker(mk);
        });
        poly.addTo(group);
        continue;
      }

      if (mk.kind === 'POLYLINE' && mk.geometry && mk.geometry.length >= 2) {
        const latLngs = mk.geometry.map((pt) => percentToLatLng(pt.x, pt.y, width, height));
        const line = L.polyline(latLngs, {
          color: mk.color || '#C9A227',
          weight: isSelected ? (mk.strokeWidth ?? 3) + 1.5 : (mk.strokeWidth ?? 3),
        });
        line.bindTooltip(mk.label, { sticky: true });
        line.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          callbacksRef.current.onSelectMarker(mk);
        });
        line.addTo(group);
        continue;
      }

      // PIN com ícone estritamente angular (quadrado, losango ou escudo)
      const latLng = percentToLatLng(mk.x, mk.y, width, height);
      const icon = L.divIcon({
        className: 'five-worlds-angular-marker',
        html: buildAngularMarkerHtml({
          shape: mk.icon,
          color: mk.color || '#C9A227',
          selected: isSelected,
          label: mk.label,
        }),
        iconSize: [0, 0],
      });

      const pin = L.marker(latLng, {
        icon,
        draggable: canEdit,
      });

      pin.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        callbacksRef.current.onSelectMarker(mk);
      });

      if (canEdit) {
        pin.on('dragend', () => {
          const pos = pin.getLatLng();
          const next = latLngToPercent(pos.lat, pos.lng, width, height);
          callbacksRef.current.onDragMarkerEnd(mk, next);
        });
      }

      pin.addTo(group);
    }
  }, [markers, visibleLayerIds, selectedMarkerId, canEdit, width, height]);

  // Desenho de rascunho de vértices para POLYGON / POLYLINE
  useEffect(() => {
    const group = draftGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!drawMode || drawMode === 'PIN' || draftPoints.length === 0) return;

    const latLngs = draftPoints.map((pt) => percentToLatLng(pt.x, pt.y, width, height));
    if (drawMode === 'POLYGON' && latLngs.length >= 3) {
      L.polygon(latLngs, {
        color: '#C9A227',
        weight: 2,
        dashArray: '5 4',
        fillOpacity: 0.2,
      }).addTo(group);
    } else if (latLngs.length >= 2) {
      L.polyline(latLngs, {
        color: '#C9A227',
        weight: 2.5,
        dashArray: '5 4',
      }).addTo(group);
    }

    for (const ll of latLngs) {
      L.marker(ll, {
        interactive: false,
        icon: L.divIcon({
          className: '',
          html: '<div style="width:10px;height:10px;background:#C9A227;border:1px solid #14110F;transform:translate(-50%,-50%);"></div>',
          iconSize: [0, 0],
        }),
      }).addTo(group);
    }
  }, [drawMode, draftPoints, width, height]);

  return (
    <div
      className={`relative z-0 isolate w-full h-[560px] bg-canvas border-2 border-line overflow-hidden ${
        drawMode ? 'map-draw-mode' : ''
      }`}
      aria-label={`Visualizador cartográfico do mapa ${map.name}`}
    >
      {/* O div montado pelo Leaflet mantém className estática para o React não sobrescrever leaflet-container */}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
