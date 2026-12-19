import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TimelineEra, TimelineEvent } from '@/shared/api/types';
import { TimelineCanvas } from '../TimelineCanvas';

const sampleEra: TimelineEra = {
  id: 'era-1',
  worldId: 'w-1',
  name: 'Era dos Dragões',
  description: null,
  startYear: -1200,
  endYear: -200,
  color: '#C9A227',
  sortOrder: 0,
  visibility: 'TEAM',
  createdById: 'u-1',
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const sampleEvent: TimelineEvent = {
  id: 'ev-1',
  worldId: 'w-1',
  eraId: 'era-1',
  title: 'A Queda de Val-Karoth',
  summary: 'Cataclismo na capital.',
  description: null,
  plainText: '',
  eventType: 'CATACLYSM',
  importance: 5,
  startYear: -412,
  startMonth: null,
  startDay: null,
  endYear: -410,
  endMonth: null,
  endDay: null,
  track: 'guerra-norte',
  tags: ['dragões'],
  visibility: 'REVEALED',
  createdById: 'u-1',
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const universeEvent: TimelineEvent = {
  ...sampleEvent,
  id: 'ev-univ',
  worldId: 'w-0',
  title: 'Eclipse Cósmico',
  startYear: -412,
  endYear: null,
  track: 'main',
};

describe('TimelineCanvas — Fase 5', () => {
  it('renderiza eras, trilhas paralelas, faixa do Universo e seleciona evento ao clicar', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <TimelineCanvas
        eras={[sampleEra]}
        events={[sampleEvent]}
        universeEvents={[universeEvent]}
        selectedEventId={null}
        onSelectEvent={onSelect}
      />,
    );

    expect(screen.getByText('Era dos Dragões')).toBeInTheDocument();
    expect(screen.getByText('Universo (Global)')).toBeInTheDocument();
    expect(screen.getByText('Eclipse Cósmico')).toBeInTheDocument();
    expect(screen.getByText('Trilha: guerra-norte')).toBeInTheDocument();

    await user.click(screen.getByText('A Queda de Val-Karoth'));
    expect(onSelect).toHaveBeenCalledWith(sampleEvent);
  });
});
