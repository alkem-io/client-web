import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import type { MemoSigningRestoreIntent } from '@/main/ui/layout/MemoSigningReturnContext';
import { mapPostToCallout } from '../dataMappers/calloutDataMapper';
import { nativePost } from '../dataMappers/nativePostFixtures.test-utils';
import { CalloutDetailDialogConnector } from './CalloutDetailDialogConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));
vi.mock('./CalloutSettingsConnector', () => ({ CalloutSettingsConnector: () => null }));
vi.mock('./CalloutShareDialog', () => ({ CalloutShareDialog: () => null }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

// Each editor is replaced by a capture of its props: the test plays the editor reporting its mounted content.
const { editors, capture } = vi.hoisted(() => {
  const editors: Record<string, Record<string, unknown>> = {};
  const capture = (name: string) => (props: Record<string, unknown>) => {
    editors[name] = props;
    return null;
  };
  return { editors, capture };
});
vi.mock('./WhiteboardContributionConnector', () => ({
  WhiteboardContributionConnector: capture('response whiteboard'),
}));
vi.mock('./DocumentContributionConnector', () => ({ DocumentContributionConnector: capture('response document') }));
vi.mock('./WhiteboardFramingConnector', () => ({ WhiteboardFramingConnector: capture('framing whiteboard') }));
vi.mock('./CollaboraFramingEditorOverlay', () => ({ CollaboraFramingEditorOverlay: capture('framing document') }));

const client = () =>
  new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(() => new Observable(observer => observer.complete())),
  });

const document = (id: string, docType: string) =>
  ({
    __typename: 'DocumentContent',
    document: {
      __typename: 'Document',
      id,
      docType,
      url: `/doc/${id}`,
      about: { __typename: 'About', displayName: 'Doc' },
      preview: null,
      can: { __typename: 'DocumentCan', read: true, edit: true, share: false, rename: false, sign: true },
      attestations: [],
    },
  }) as unknown as PostCardFragment['content'];

const responsesOf = (docType: string) =>
  nativePost('callout', {
    responseKind: 'document',
    responsePolicy: { allowed_document_types: [docType] },
    responseCount: 1,
  });
const framedBy = (docType: string) =>
  nativePost('callout', { contentKind: 'document', content: document('framing-doc', docType) });

const intent = (overrides: Partial<MemoSigningRestoreIntent>): MemoSigningRestoreIntent => ({
  attemptId: 'attempt',
  calloutId: 'callout',
  documentId: 'response-doc',
  documentKind: 'whiteboard',
  kind: 'contribution',
  contributionId: 'response',
  refreshMemo: true,
  ...overrides,
});

const view = (
  post: PostCardFragment,
  restore: MemoSigningRestoreIntent | undefined,
  onConsumed: () => void,
  contribution?: string,
  open = true,
  apollo = client()
) => (
  <ApolloProvider client={apollo}>
    <CalloutDetailDialogConnector
      open={open}
      onOpenChange={vi.fn()}
      callout={mapPostToCallout(post, [], 'space')}
      initialContributionId={contribution}
      memoSigningRestore={restore}
      onMemoSigningRestoreConsumed={onConsumed}
    />
  </ApolloProvider>
);

afterEach(() => {
  for (const name of Object.keys(editors)) delete editors[name];
});

// spec 027 FR-045: the signing result opens above the reopened editor, so the restore settles only once the editor has
// mounted its content (a Radix modal mounted after the result would otherwise make the result inert).
describe('a signing return settles on the reopened editor', () => {
  test.each([
    ['response whiteboard', responsesOf('excalidraw'), intent({}), 'response'],
    ['response document', responsesOf('pdf'), intent({ documentKind: 'collabora' }), 'response'],
    [
      'framing whiteboard',
      framedBy('excalidraw'),
      intent({ kind: 'framing', documentId: 'framing-doc', contributionId: undefined }),
      undefined,
    ],
    [
      'framing document',
      framedBy('office_text'),
      intent({ kind: 'framing', documentKind: 'collabora', documentId: 'framing-doc', contributionId: undefined }),
      undefined,
    ],
  ] as const)('%s', (editor, post, restore, contribution) => {
    const onConsumed = vi.fn();
    render(view(post, restore, onConsumed, contribution));

    expect(onConsumed).not.toHaveBeenCalled();
    const report = (editors[editor].onSettled ?? editors[editor].onEditorMounted) as (target: HTMLElement) => void;
    const content = window.document.body.appendChild(window.document.createElement('div'));
    act(() => report(content));

    expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', content);
  });

  test.each([
    ['response whiteboard', responsesOf('excalidraw'), intent({})],
    ['response document', responsesOf('pdf'), intent({ documentKind: 'collabora' })],
  ] as const)('%s dismissed before its editor mounts settles without a focus target', (editor, post, restore) => {
    const onConsumed = vi.fn();
    render(view(post, restore, onConsumed, 'response'));

    act(() => (editors[editor].onClose as () => void)());

    expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', undefined);
  });

  test('a signing target on a later page of a mixed callout waits for its editor', async () => {
    const target = nativePost('response', {
      contentKind: 'document',
      content: document('response-doc', 'excalidraw'),
    });
    const post = nativePost('callout', { allowedResponseTypes: ['post', 'whiteboard'] });
    const onConsumed = vi.fn();
    let finishPage: (() => void) | undefined;
    const apollo = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        ({ variables }) =>
          new Observable(observer => {
            const send = (node: PostCardFragment, hasNextPage: boolean) => {
              const cursor = `cursor-${node.id}`;
              observer.next({
                data: {
                  post: {
                    __typename: 'Post',
                    id: post.id,
                    responses: {
                      __typename: 'PostConnection',
                      edges: [{ __typename: 'PostEdge', cursor, node }],
                      pageInfo: { __typename: 'PageInfo', endCursor: cursor, hasNextPage },
                      totalCount: 2,
                    },
                  },
                },
              });
              observer.complete();
            };
            if (variables.after === 'cursor-other') finishPage = () => send(target, false);
            else send(nativePost('other'), true);
          })
      ),
    });

    render(view(post, intent({}), onConsumed, target.id, true, apollo));
    await waitFor(() => expect(finishPage).toBeDefined());
    expect(onConsumed).not.toHaveBeenCalled();
    await act(async () => finishPage?.());
    await waitFor(() => expect(editors['response whiteboard']).toBeDefined());
    const report = editors['response whiteboard'].onSettled as (target: HTMLElement) => void;
    const content = window.document.body.appendChild(window.document.createElement('div'));
    act(() => report(content));
    expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', content);

    act(() => (editors['response whiteboard'].onClose as () => void)());
    delete editors['response whiteboard'];
    act(() => {
      apollo.cache.modify({
        id: apollo.cache.identify({ __typename: 'Post', id: target.id }),
        fields: {
          about: value => ({ ...value, displayName: 'Renamed whiteboard' }),
        },
      });
    });
    expect(editors['response whiteboard']).toBeUndefined();
  });

  // The result is known only once completeSignature answers, which an editor opened at page load can precede: the restore then settles on
  // the editor already mounted (the result opens once the restored document's editor is mounted, in either order).
  test.each([
    ['response whiteboard', responsesOf('excalidraw'), intent({}), 'response'],
    [
      'framing document',
      framedBy('office_text'),
      intent({ kind: 'framing', documentKind: 'collabora', documentId: 'framing-doc', contributionId: undefined }),
      undefined,
    ],
  ] as const)(
    '%s mounted before completeSignature answers settles once the restore arrives',
    (editor, post, restore, contribution) => {
      const onConsumed = vi.fn();
      const { rerender } = render(view(post, undefined, onConsumed, contribution));
      const report = (editors[editor].onSettled ?? editors[editor].onEditorMounted) as (target: HTMLElement) => void;
      const content = window.document.body.appendChild(window.document.createElement('div'));
      act(() => report(content));
      expect(onConsumed).not.toHaveBeenCalled();

      rerender(view(post, restore, onConsumed, contribution));

      expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', content);
    }
  );

  // A framing whiteboard closes on its own while the callout stays open; its report must not settle a later return (review of 72ec8dbf9).
  test('a framing whiteboard closed after reporting its mount settles on the reopened editor, not the closed one', () => {
    const onConsumed = vi.fn();
    const post = framedBy('excalidraw');
    const restore = intent({ kind: 'framing', documentId: 'framing-doc', contributionId: undefined });
    const { rerender } = render(view(post, undefined, onConsumed));
    const report = editors['framing whiteboard'].onEditorMounted as (target: HTMLElement) => void;
    const closed = window.document.body.appendChild(window.document.createElement('div'));
    act(() => report(closed));
    closed.remove(); // the user closes the board: its content leaves the page

    rerender(view(post, restore, onConsumed));
    expect(onConsumed).not.toHaveBeenCalled();

    const reopened = window.document.body.appendChild(window.document.createElement('div'));
    act(() => (editors['framing whiteboard'].onEditorMounted as (target: HTMLElement) => void)(reopened));
    expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', reopened);
  });

  test('closing the dialog before the editor mounts settles without a focus target', () => {
    const onConsumed = vi.fn();
    const post = framedBy('excalidraw');
    const restore = intent({ kind: 'framing', documentId: 'framing-doc', contributionId: undefined });
    const { rerender } = render(view(post, restore, onConsumed));

    rerender(view(post, restore, onConsumed, undefined, false));

    expect(onConsumed).toHaveBeenCalledExactlyOnceWith('attempt', undefined);
  });
});
