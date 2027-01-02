import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { documentResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import { useMemoSigningFlow } from '@/main/crdPages/memo/useMemoSigningFlow';
import { MemoContributionAddConnector } from './MemoContributionAddConnector';

const state = vi.hoisted(() => ({
  client: {},
  createResponse: vi.fn(),
  reloadSpaceTree: vi.fn(),
  memoDialogProps: undefined as Record<string, unknown> | undefined,
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ ...state.client, refetchQueries: state.reloadSpaceTree }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutCreateResponseMutation: () => [state.createResponse],
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/main/crdPages/memo/CrdMemoDialog', () => ({
  CrdMemoDialog: (props: Record<string, unknown>) => {
    state.memoDialogProps = props;
    return <div data-testid="created-memo-editor" />;
  },
}));

beforeEach(() => {
  state.memoDialogProps = undefined;
  state.createResponse.mockReset();
  state.createResponse.mockResolvedValue({
    data: { createPost: { node: { id: 'contribution-1', content: { document: { id: 'memo-1' } } } } },
  });
  state.reloadSpaceTree.mockReset();
  state.reloadSpaceTree.mockResolvedValue(undefined);
});

describe('MemoContributionAddConnector signing origin', () => {
  it('carries the created contribution origin through continuation, one allowlisted store, and navigation', async () => {
    const user = userEvent.setup();
    render(<MemoContributionAddConnector calloutId="callout-1" spaceId="space-1" open={true} onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    expect(await screen.findByTestId('created-memo-editor')).toBeInTheDocument();
    // An empty richtext document response under the callout, named as typed; then the space's tree is reloaded.
    expect(state.createResponse).toHaveBeenCalledWith({
      variables: {
        input: {
          parent: 'callout-1',
          blueprint: documentResponseBlueprint('callout.defaultMemoName', DocType.Richtext),
        },
      },
    });
    expect(state.createResponse.mock.calls[0]?.[0].variables.input.blueprint.nodes[1].data).toEqual({
      doc_type: 'richtext',
      engine: 'yjs',
      role: 'content',
      has_content: false,
    });
    expect(state.reloadSpaceTree).toHaveBeenCalledWith({
      include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'],
    });
    await waitFor(() =>
      expect(state.memoDialogProps).toEqual(
        expect.objectContaining({
          memoId: 'memo-1',
          // The response's name as typed titles the editor: the document serves none of its own.
          fallbackTitle: 'callout.defaultMemoName',
          signingOrigin: {
            kind: 'contribution',
            calloutId: 'callout-1',
            contributionId: 'contribution-1',
          },
        })
      )
    );

    const continuationOrder: string[] = [];
    const navigate = vi.fn(() => continuationOrder.push('navigate'));
    const storagePrototype = Object.getPrototypeOf(window.sessionStorage) as Storage;
    const originalSetItem = storagePrototype.setItem;
    const setItem = vi.spyOn(storagePrototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      continuationOrder.push('store');
      return originalSetItem.call(this, key, value);
    });
    const origin = state.memoDialogProps?.signingOrigin as {
      kind: 'contribution';
      calloutId: string;
      contributionId: string;
    };
    const { result } = renderHook(() =>
      useMemoSigningFlow({
        documentId: state.memoDialogProps?.memoId as string,
        requestSignature: () =>
          Promise.resolve({
            attemptId: 'attempt-1',
            previewUrl: '/api/files/preview-1',
            redirectUrl: 'https://cleverbase.example/authorize',
          }),
        navigate,
        returnContext: {
          userId: 'user-1',
          documentId: state.memoDialogProps?.memoId as string,
          documentKind: 'memo',
          ...origin,
        },
      })
    );

    await act(() => result.current.prepare());
    act(() => result.current.continueSigning());

    expect(setItem).toHaveBeenCalledOnce();
    expect(JSON.parse(setItem.mock.calls[0]?.[1] ?? '{}')).toEqual({
      version: 1,
      expiresAt: expect.any(Number),
      attemptId: 'attempt-1',
      userId: 'user-1',
      documentId: 'memo-1',
      documentKind: 'memo',
      kind: 'contribution',
      calloutId: 'callout-1',
      contributionId: 'contribution-1',
    });
    expect(continuationOrder).toEqual(['store', 'navigate']);
    setItem.mockRestore();
  });
});
