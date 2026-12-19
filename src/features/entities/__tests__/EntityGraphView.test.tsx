import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EntityGraphView } from '../EntityGraphView';

describe('EntityGraphView', () => {
  it('renderiza nós quadrados e aciona navegação ao clicar em um nó', async () => {
    const user = userEvent.setup();
    const onSelectNode = vi.fn();

    render(
      <EntityGraphView
        onSelectNode={onSelectNode}
        graph={{
          root: { id: 'e-1', name: 'Tharion', entityType: 'CHARACTER' },
          nodes: [
            { id: 'e-1', name: 'Tharion', entityType: 'CHARACTER' },
            { id: 'e-2', name: 'Casa Draken', entityType: 'HOUSE' },
          ],
          edges: [
            {
              id: 'r-1',
              sourceEntityId: 'e-1',
              targetEntityId: 'e-2',
              relationshipType: 'MEMBER_OF',
              customLabel: null,
              isBidirectional: false,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText('Tharion')).toBeInTheDocument();
    expect(screen.getByText('Casa Draken')).toBeInTheDocument();

    await user.click(screen.getByText('Casa Draken'));
    expect(onSelectNode).toHaveBeenCalledWith('e-2');
  });
});
