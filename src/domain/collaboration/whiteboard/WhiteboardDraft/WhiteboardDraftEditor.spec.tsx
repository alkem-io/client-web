import { render, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';

const harness = vi.hoisted(() => ({
  query: vi.fn(),
  viewProps: undefined as Record<string, unknown> | undefined,
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useWhiteboardDraftDocumentQuery: (options: unknown) => harness.query(options),
}));
vi.mock('@/main/crdPages/whiteboard/CrdWhiteboardView', () => ({
  default: (props: Record<string, unknown>) => {
    harness.viewProps = props;
    return null;
  },
}));

import { useWhiteboardDraftPreviewUrl } from './useWhiteboardDraftPreviewUrl';
import { WhiteboardDraftEditor } from './WhiteboardDraftEditor';

const DRAFT = '7e6d5c4b-3a29-4180-9f7e-6d5c4b3a2918';
const draftDocument = (can: { edit: boolean; share: boolean; rename: boolean }) => ({
  data: {
    node: {
      __typename: 'Document',
      id: DRAFT,
      url: null,
      preview: { url: `/api/files/preview-${DRAFT}` },
      about: { displayName: 'Whiteboard draft' },
      can,
    },
  },
  loading: false,
});

describe('WhiteboardDraftEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    harness.viewProps = undefined;
  });

  it("opens the draft Document in the collaborative editor with the document's privileges", () => {
    harness.query.mockReturnValue(draftDocument({ edit: true, share: false, rename: true }));

    render(<WhiteboardDraftEditor whiteboardID={DRAFT} displayName="Form title" onClose={vi.fn()} />);

    expect(harness.query).toHaveBeenCalledWith({ variables: { id: DRAFT } });
    const whiteboard = harness.viewProps?.whiteboard as {
      id: string;
      nativeDocument: true;
      profile: { displayName: string; preview?: { uri: string } };
      authorization: { myPrivileges: AuthorizationPrivilege[] };
    };
    expect(whiteboard).toMatchObject({
      id: DRAFT,
      nativeDocument: true,
      profile: { displayName: 'Whiteboard draft', preview: { uri: `/api/files/preview-${DRAFT}` } },
    });
    expect(whiteboard.authorization.myPrivileges).toEqual([
      AuthorizationPrivilege.Read,
      AuthorizationPrivilege.UpdateContent,
      AuthorizationPrivilege.Update,
    ]);
    expect(harness.viewProps).toMatchObject({
      whiteboardId: DRAFT,
      authorization: whiteboard.authorization,
      displayName: 'Form title',
      readOnlyDisplayName: true,
      preventWhiteboardDeletion: true,
      requireDurableClose: true,
      loadingWhiteboards: false,
    });
  });

  it('grants no update without the rename verdict', () => {
    harness.query.mockReturnValue(draftDocument({ edit: false, share: false, rename: false }));

    render(<WhiteboardDraftEditor whiteboardID={DRAFT} displayName="Form title" onClose={vi.fn()} />);

    const whiteboard = harness.viewProps?.whiteboard as { authorization: { myPrivileges: AuthorizationPrivilege[] } };
    expect(whiteboard.authorization.myPrivileges).toEqual([AuthorizationPrivilege.Read]);
  });

  it('shows the loading editor until the draft is read', () => {
    harness.query.mockReturnValue({ data: undefined, loading: true });

    render(<WhiteboardDraftEditor whiteboardID={DRAFT} displayName="Form title" onClose={vi.fn()} />);

    expect(harness.viewProps).toMatchObject({
      whiteboard: undefined,
      authorization: undefined,
      loadingWhiteboards: true,
    });
  });
});

describe('useWhiteboardDraftPreviewUrl', () => {
  it("is the draft Document's stored preview url", () => {
    harness.query.mockReturnValue(draftDocument({ edit: true, share: false, rename: true }));

    const { result } = renderHook(() => useWhiteboardDraftPreviewUrl(DRAFT));

    expect(result.current).toBe(`/api/files/preview-${DRAFT}`);
  });

  it('is undefined while the draft has no preview', () => {
    harness.query.mockReturnValue({
      data: { node: { ...draftDocument({ edit: true, share: false, rename: true }).data.node, preview: null } },
    });

    const { result } = renderHook(() => useWhiteboardDraftPreviewUrl(DRAFT));

    expect(result.current).toBeUndefined();
  });
});
