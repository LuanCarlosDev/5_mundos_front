import { useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { Link2, Maximize2, Orbit, ZoomIn, ZoomOut } from 'lucide-react';
import type { CalendarConfig, TimelineEra, TimelineEvent } from '@/shared/api/types';
import { formatWorldYear } from '@/shared/utils/calendar';
import { Button } from '@/shared/ui';
import { EVENT_TYPE_COLOR_VARS, EVENT_TYPE_LABELS } from './timeline.constants';

interface TimelineCanvasProps {
  eras: TimelineEra[];
  events: TimelineEvent[];
  universeEvents?: TimelineEvent[];
  calendar?: CalendarConfig;
  selectedEventId: string | null;
  onSelectEvent: (event: TimelineEvent) => void;
}

const PADDING_X = 80;
const TRACK_HEIGHT = 64;

export function TimelineCanvas({
  eras,
  events,
  universeEvents = [],
  calendar,
  selectedEventId,
  onSelectEvent,
}: TimelineCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pixelsPerYear, setPixelsPerYear] = useState<number>(1.2);
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef<{ x: number; scrollLeft: number }>({ x: 0, scrollLeft: 0 });

  const bounds = useMemo(() => {
    const years: number[] = [];
    for (const era of eras) {
      years.push(era.startYear);
      if (era.endYear !== null) years.push(era.endYear);
    }
    for (const ev of [...events, ...universeEvents]) {
      years.push(ev.startYear);
      if (ev.endYear !== null) years.push(ev.endYear);
    }
    if (years.length === 0) {
      return { minYear: -500, maxYear: 500 };
    }
    const min = Math.min(...years);
    const max = Math.max(...years);
    const span = Math.max(max - min, 100);
    const margin = Math.ceil(span * 0.1);
    return { minYear: min - margin, maxYear: max + margin };
  }, [eras, events, universeEvents]);

  const tracks = useMemo(() => {
    const names = new Set<string>(['main']);
    for (const ev of events) {
      names.add(ev.track || 'main');
    }
    return Array.from(names);
  }, [events]);

  const totalYears = Math.max(bounds.maxYear - bounds.minYear, 1);
  const contentWidth = Math.max(960, Math.round(totalYears * pixelsPerYear) + PADDING_X * 2);

  const yearToX = (year: number): number => {
    return PADDING_X + (year - bounds.minYear) * pixelsPerYear;
  };

  // Marcações da régua adaptadas ao nível de zoom
  const ticks = useMemo(() => {
    const targetStepPx = 140;
    const rawStep = targetStepPx / pixelsPerYear;
    const niceSteps = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000];
    const step = niceSteps.find((s) => s >= rawStep) ?? 10000;
    const first = Math.ceil(bounds.minYear / step) * step;
    const result: number[] = [];
    for (let y = first; y <= bounds.maxYear; y += step) {
      result.push(y);
    }
    return result;
  }, [bounds.minYear, bounds.maxYear, pixelsPerYear]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const el = containerRef.current;
    if (!el) return;
    setIsPanning(true);
    panOriginRef.current = { x: e.clientX, scrollLeft: el.scrollLeft };
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !containerRef.current) return;
    const dx = e.clientX - panOriginRef.current.x;
    containerRef.current.scrollLeft = panOriginRef.current.scrollLeft - dx;
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setIsPanning(false);
    containerRef.current?.releasePointerCapture(e.pointerId);
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    setPixelsPerYear((prev) => Math.max(0.05, Math.min(20, Number((prev * factor).toFixed(3)))));
  };

  const handleFitView = () => {
    const viewportWidth = containerRef.current?.clientWidth ?? 1000;
    const fitted = Math.max(0.05, Math.min(10, (viewportWidth - PADDING_X * 2) / totalYears));
    setPixelsPerYear(Number(fitted.toFixed(3)));
  };

  const showYearZero = bounds.minYear <= 0 && bounds.maxYear >= 0;

  return (
    <div className="border-2 border-line bg-elevated flex flex-col">
      {/* Controles de zoom e legenda */}
      <div className="px-4 py-2.5 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <span>
            Intervalo: <strong>{formatWorldYear(calendar, bounds.minYear)}</strong> até{' '}
            <strong>{formatWorldYear(calendar, bounds.maxYear)}</strong>
          </span>
          <span className="hidden sm:inline">— Arraste para mover; Ctrl + Scroll para zoom</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            aria-label="Diminuir zoom"
            onClick={() => setPixelsPerYear((p) => Math.max(0.05, Number((p * 0.7).toFixed(3))))}
            leftIcon={<ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Zoom -
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Ajustar janela"
            onClick={handleFitView}
            leftIcon={<Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Ajustar
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Aumentar zoom"
            onClick={() => setPixelsPerYear((p) => Math.min(20, Number((p * 1.4).toFixed(3))))}
            leftIcon={<ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Zoom +
          </Button>
        </div>
      </div>

      {/* Área rolável com Pan */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={`relative overflow-x-auto select-none ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <div className="relative" style={{ width: `${contentWidth}px` }}>
          {/* Linha vertical do Ano Zero */}
          {showYearZero && (
            <div
              className="absolute top-0 bottom-0 w-[2px] bg-accent-primary/70 pointer-events-none z-10"
              style={{ left: `${yearToX(0)}px` }}
              title={calendar?.yearZeroLabel ?? 'Ano Zero'}
            />
          )}

          {/* Régua de Anos */}
          <div className="relative h-9 border-b border-line bg-surface">
            {ticks.map((year) => (
              <div
                key={year}
                className="absolute top-0 bottom-0 border-l border-line-subtle pl-1.5 flex items-center text-[11px] font-semibold text-ink-secondary whitespace-nowrap"
                style={{ left: `${yearToX(year)}px` }}
              >
                {formatWorldYear(calendar, year)}
              </div>
            ))}
          </div>

          {/* Faixa de Eras */}
          {eras.length > 0 && (
            <div className="relative h-10 border-b border-line bg-canvas/70">
              {eras.map((era) => {
                const startX = yearToX(era.startYear);
                const endX = yearToX(era.endYear ?? bounds.maxYear);
                const width = Math.max(48, endX - startX);
                return (
                  <div
                    key={era.id}
                    className="absolute top-1 bottom-1 px-2 flex items-center text-xs font-semibold uppercase tracking-wider truncate border"
                    style={{
                      left: `${startX}px`,
                      width: `${width}px`,
                      borderColor: era.color,
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      borderLeftWidth: '4px',
                    }}
                    title={`${era.name} (${formatWorldYear(calendar, era.startYear)} — ${
                      era.endYear !== null ? formatWorldYear(calendar, era.endYear) : 'Atual'
                    })`}
                  >
                    {era.name}
                  </div>
                );
              })}
            </div>
          )}

          {/* Faixa de Eventos do Universo (quando incluídos em um planeta) */}
          {universeEvents.length > 0 && (
            <div className="relative border-b-2 border-accent-primary/60 bg-surface/60" style={{ height: `${TRACK_HEIGHT}px` }}>
              <div className="sticky left-0 z-20 inline-flex items-center gap-1.5 px-2 py-0.5 bg-surface border-r border-b border-line text-[10px] font-semibold uppercase tracking-wider text-accent-primary">
                <Orbit className="h-3 w-3" strokeWidth={1.75} />
                Universo (Global)
              </div>
              {universeEvents.map((ev) => {
                const startX = yearToX(ev.startYear);
                const isRange = ev.endYear !== null && ev.endYear > ev.startYear;
                const width = isRange ? Math.max(24, yearToX(ev.endYear!) - startX) : undefined;
                const selected = selectedEventId === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className={`absolute top-6 px-2 py-1 text-left text-xs border transition-colors ${
                      selected
                        ? 'bg-accent-primary text-accent-primary-fg border-ink-primary z-20 font-semibold'
                        : 'bg-elevated text-ink-primary border-accent-primary hover:bg-[var(--bg-hover)] z-10'
                    }`}
                    style={{
                      left: `${startX}px`,
                      width: width ? `${width}px` : undefined,
                      maxWidth: width ? undefined : '220px',
                    }}
                    title={`${ev.title} (${formatWorldYear(calendar, ev.startYear)})`}
                  >
                    <span className="truncate block">{ev.title}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Trilhas Paralelas do Mundo */}
          {tracks.map((trackName) => {
            const trackEvents = events.filter((e) => (e.track || 'main') === trackName);
            return (
              <div
                key={trackName}
                className="relative border-b last:border-b-0 border-line-subtle"
                style={{ height: `${TRACK_HEIGHT + 16}px` }}
              >
                <div className="sticky left-0 z-20 inline-block px-2 py-0.5 bg-surface border-r border-b border-line-subtle text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Trilha: {trackName}
                </div>

                {trackEvents.map((ev, idx) => {
                  const startX = yearToX(ev.startYear);
                  const isRange = ev.endYear !== null && ev.endYear > ev.startYear;
                  const width = isRange ? Math.max(28, yearToX(ev.endYear!) - startX) : undefined;
                  const color = EVENT_TYPE_COLOR_VARS[ev.eventType];
                  const selected = selectedEventId === ev.id;
                  const hasCosmicOrLinks =
                    (ev.outgoingLinks?.length ?? 0) + (ev.incomingLinks?.length ?? 0) > 0;
                  const topOffset = 24 + (idx % 2) * 26;

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      className={`absolute flex items-center gap-1.5 px-2 py-1 text-xs border transition-colors ${
                        selected
                          ? 'bg-accent-primary text-accent-primary-fg border-ink-primary z-30 font-semibold'
                          : 'bg-elevated text-ink-primary border-line hover:border-accent-primary z-10'
                      }`}
                      style={{
                        left: `${startX}px`,
                        top: `${topOffset}px`,
                        width: width ? `${width}px` : undefined,
                        maxWidth: width ? undefined : '230px',
                        borderLeftWidth: '4px',
                        borderLeftColor: selected ? 'var(--bg-canvas)' : color,
                      }}
                      title={`${ev.title} — ${EVENT_TYPE_LABELS[ev.eventType]} (${formatWorldYear(
                        calendar,
                        ev.startYear,
                      )})`}
                    >
                      {!isRange && (
                        <span
                          className="inline-block h-2 w-2 rotate-45 shrink-0"
                          style={{ backgroundColor: selected ? 'currentColor' : color }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{ev.title}</span>
                      {hasCosmicOrLinks && (
                        <Link2 className="h-3 w-3 shrink-0 opacity-80" strokeWidth={1.75} />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
