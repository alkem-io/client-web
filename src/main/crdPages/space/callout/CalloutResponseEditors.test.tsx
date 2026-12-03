import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { render, screen } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { afterEach, expect, test, vi } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { CalloutResponseDocumentDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { type CalloutResponseDocumentQuery, DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { DocumentContributionConnector } from './DocumentContributionConnector';
import { WhiteboardContributionConnector } from './WhiteboardContributionConnector';

const { officeEditor, whiteboardEditor } = vi.hoisted(() => ({
  officeEditor: vi.fn((_props: unknown) => <div data-testid="office-editor" />),
  whiteboardEditor: vi.fn((_props: unknown) => <div data-testid="whiteboard-editor" />),
}));
vi.mock('./CollaboraContributionEditorOverlay', () => ({ CollaboraContributionEditorOverlay: officeEditor }));
vi.mock('@/main/crdPages/whiteboard/CrdWhiteboardView', () => ({ default: whiteboardEditor }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const calloutId = '227f3e63-68c6-40a2-a78f-ec666bfe6afe';
const contributionId = 'b7bf93c4-3c22-46c8-ae1d-7f56608c1798';
const documentId = '2a093b90-4516-40c7-8fa9-23c4c0dc79f7';
const signingOrigin = { kind: 'contribution', calloutId, contributionId };
const props = { open: true, contributionId, onClose: vi.fn(), refreshAfterSigningAttemptId: 'attempt' };
const request = { query: CalloutResponseDocumentDocument, variables: { id: contributionId } };

const response = (
  docType: DocType,
  canRename: boolean,
  parent = calloutId
): MockedResponse<CalloutResponseDocumentQuery> => ({
  request,
  result: {
    data: {
      post: {
        __typename: 'Post',
        id: contributionId,
        parentPost: { __typename: 'Post', id: parent },
        about: { __typename: 'About', displayName: 'Response title' },
        url: '/space/callout/response',
        can: { __typename: 'PostCan', delete: true },
        content: {
          __typename: 'DocumentContent',
          document: {
            __typename: 'Document',
            id: documentId,
            docType,
            url: docType === DocType.Excalidraw ? '/space/callout/response/board' : null,
            preview: { __typename: 'File', url: '/api/files/preview' },
            can: { __typename: 'DocumentCan', edit: true, rename: canRename, share: false },
          },
        },
      },
    },
  },
});

afterEach(() => vi.clearAllMocks());

test('opens the child whiteboard and retains the response signing return', async () => {
  render(
    <MockedProvider mocks={[response(DocType.Excalidraw, true)]} cache={createV2Cache()}>
      <WhiteboardContributionConnector {...props} calloutId={calloutId} />
    </MockedProvider>
  );
  await screen.findByTestId('whiteboard-editor');
  expect(whiteboardEditor.mock.lastCall?.[0]).toMatchObject({
    whiteboardId: documentId,
    whiteboard: { nativeDocument: true, profile: { displayName: 'Response title' } },
    authorization: {
      myPrivileges: [
        AuthorizationPrivilege.Read,
        AuthorizationPrivilege.UpdateContent,
        AuthorizationPrivilege.Update,
        AuthorizationPrivilege.Delete,
      ],
    },
    signingOrigin,
    refreshAfterSigningAttemptId: 'attempt',
  });
});

test.each([
  [DocType.OfficeSheet, 'spreadsheet', true],
  [DocType.Pdf, 'pdf', false],
] as const)('opens a %s response with the child subject and Core permissions', async (kind, previewType, rename) => {
  render(
    <MockedProvider mocks={[response(kind, rename)]} cache={createV2Cache()}>
      <DocumentContributionConnector {...props} calloutId={calloutId} />
    </MockedProvider>
  );
  await screen.findByTestId('office-editor');
  expect(officeEditor.mock.lastCall?.[0]).toMatchObject({
    collaboraDocumentId: documentId,
    title: 'Response title',
    documentType: previewType,
    canRename: rename,
    canDelete: true,
    signingOrigin,
    refreshAfterSigningAttemptId: 'attempt',
  });
});

test('the just-created Office editor opens without a signing origin', async () => {
  render(
    <MockedProvider mocks={[response(DocType.OfficeText, true)]} cache={createV2Cache()}>
      <DocumentContributionConnector {...props} />
    </MockedProvider>
  );
  await screen.findByTestId('office-editor');
  expect(officeEditor.mock.lastCall?.[0]).toMatchObject({ collaboraDocumentId: documentId, signingOrigin: undefined });
});

test('a missing response shows the existing localized unavailable message', async () => {
  render(
    <MockedProvider mocks={[{ request, result: { data: { post: null } } }]} cache={createV2Cache()}>
      <DocumentContributionConnector {...props} calloutId={calloutId} />
    </MockedProvider>
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('collabora.footer.disconnect.terminal.notFound');
  expect(officeEditor).not.toHaveBeenCalled();
});

test('a response from a different callout does not open its whiteboard', async () => {
  const otherCallout = '84aef5c0-bcd3-49fa-9f8a-a12ec9e81bc4';
  render(
    <MockedProvider mocks={[response(DocType.Excalidraw, true, otherCallout)]} cache={createV2Cache()}>
      <WhiteboardContributionConnector {...props} calloutId={calloutId} />
    </MockedProvider>
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('collabora.footer.disconnect.terminal.notFound');
  expect(whiteboardEditor).not.toHaveBeenCalled();
});

test('a refused document read shows the translated server error', async () => {
  const forbidden = new GraphQLError('forbidden', { extensions: { code: 'FORBIDDEN' } });
  render(
    <MockedProvider mocks={[{ request, result: { errors: [forbidden] } }]} cache={createV2Cache()}>
      <DocumentContributionConnector {...props} calloutId={calloutId} />
    </MockedProvider>
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'apollo.errors.userMessages.authorization.forbiddenPolicy'
  );
  expect(officeEditor).not.toHaveBeenCalled();
});

// spec 027 FR-045: a signing return settles on the reopened response, after its editor (or failure state) has mounted.
test.each([
  ['whiteboard', WhiteboardContributionConnector, DocType.Excalidraw, whiteboardEditor],
  ['document', DocumentContributionConnector, DocType.Pdf, officeEditor],
] as const)('the %s editor reports its own mount for a signing return', async (_kind, Connector, kind, editor) => {
  const onSettled = vi.fn();
  render(
    <MockedProvider mocks={[response(kind, false)]} cache={createV2Cache()}>
      <Connector {...props} calloutId={calloutId} onSettled={onSettled} />
    </MockedProvider>
  );
  await screen.findByTestId(kind === DocType.Excalidraw ? 'whiteboard-editor' : 'office-editor');
  expect(editor.mock.lastCall?.[0]).toMatchObject({ onEditorMounted: onSettled });
  expect(onSettled).not.toHaveBeenCalled();
});

test('a failed response read settles a signing return itself', async () => {
  const onSettled = vi.fn();
  render(
    <MockedProvider mocks={[{ request, result: { data: { post: null } } }]} cache={createV2Cache()}>
      <WhiteboardContributionConnector {...props} calloutId={calloutId} onSettled={onSettled} />
    </MockedProvider>
  );
  await screen.findByRole('alert');
  expect(onSettled).toHaveBeenCalledOnce();
});
