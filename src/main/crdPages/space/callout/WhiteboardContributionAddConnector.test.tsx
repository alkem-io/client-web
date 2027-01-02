import { ApolloError } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { documentResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import { WhiteboardContributionAddConnector } from './WhiteboardContributionAddConnector';

const state = vi.hoisted(() => ({
  client: {},
  createResponse: vi.fn(),
  reloadSpaceTree: vi.fn(),
  handleApolloError: vi.fn(),
  whiteboardViewProps: undefined as Record<string, unknown> | undefined,
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ ...state.client, refetchQueries: state.reloadSpaceTree }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutCreateResponseMutation: () => [state.createResponse],
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => state.handleApolloError,
}));
vi.mock('@/main/crdPages/whiteboard/CrdWhiteboardView', () => ({
  default: (props: Record<string, unknown>) => {
    state.whiteboardViewProps = props;
    return <div data-testid="created-whiteboard-editor" />;
  },
}));

const createVariables = {
  variables: {
    input: {
      parent: 'callout-1',
      blueprint: documentResponseBlueprint('callout.defaultWhiteboardName', DocType.Excalidraw),
    },
  },
};

describe('WhiteboardContributionAddConnector', () => {
  beforeEach(() => {
    state.createResponse.mockReset();
    state.reloadSpaceTree.mockReset();
    state.handleApolloError.mockReset();
    state.whiteboardViewProps = undefined;
  });

  it('creates an empty excalidraw response, opens its editor, and completes when the tree reload fails', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    state.createResponse.mockResolvedValue({
      data: {
        createPost: {
          node: {
            id: 'response-1',
            content: { document: { id: 'board-1', url: '/board-1', preview: null, can: { edit: true, share: false } } },
          },
        },
      },
    });
    state.reloadSpaceTree.mockRejectedValue(new Error('tree reload failed'));

    render(
      <WhiteboardContributionAddConnector
        calloutId="callout-1"
        spaceId="space-1"
        open={true}
        onOpenChange={vi.fn()}
        onCreated={onCreated}
      />
    );

    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    expect(await screen.findByTestId('created-whiteboard-editor')).toBeInTheDocument();
    expect(state.createResponse).toHaveBeenCalledWith(createVariables);
    expect(state.createResponse.mock.calls[0]?.[0].variables.input.blueprint.nodes[1].data).toEqual({
      doc_type: 'excalidraw',
      engine: 'yjs',
      role: 'content',
      has_content: false,
    });
    expect(state.reloadSpaceTree).toHaveBeenCalledWith({
      include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'],
    });
    expect(onCreated).toHaveBeenCalledOnce();
    expect(state.handleApolloError).not.toHaveBeenCalled();
    expect(state.whiteboardViewProps).toEqual(
      expect.objectContaining({ whiteboardId: 'board-1', whiteboardShareUrl: '/board-1' })
    );
  });

  it('surfaces a rejected creation through the Apollo handler while keeping the dialog open', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onCreated = vi.fn();
    const error = new ApolloError({
      errorMessage: 'Whiteboard source-copy references a document outside the authorized source bucket',
    });
    state.createResponse.mockRejectedValue(error);

    render(
      <WhiteboardContributionAddConnector
        calloutId="callout-1"
        spaceId="space-1"
        open={true}
        onOpenChange={onOpenChange}
        onCreated={onCreated}
      />
    );

    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(state.handleApolloError).toHaveBeenCalledWith(error));
    expect(state.createResponse).toHaveBeenCalledOnce();
    expect(state.createResponse).toHaveBeenCalledWith(createVariables);
    expect(state.reloadSpaceTree).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
