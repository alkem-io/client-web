import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationPrivilege, LicenseEntitlementType } from '@/core/apollo/generated/graphql-schema';
import type { MemoSigningDialogProps } from '@/crd/components/memo/MemoSigningDialog';
import type { MemoDocumentModel } from '@/domain/collaboration/memo/MemoManager/useMemoManager';
import { CrdMemoDialog } from './CrdMemoDialog';

const mocks = vi.hoisted(() => ({
  assign: vi.fn(),
  authenticated: true,
  authenticationMethodsOptions: vi.fn(),
  authenticationMethodsResult: {
    data: { viewer: { actor: { oidcProviders: ['cleverbase'] } } },
    error: undefined,
    loading: false,
  } as Record<string, unknown>,
  documentSigning: { data: undefined, loading: false } as Record<string, unknown>,
  documentSigningOptions: vi.fn(),
  currentUserLoading: false,
  currentUserModel: { id: 'user-1' } as { id: string } | undefined,
  lastHistoryDialogProps: undefined as
    | { open: boolean; memoId: string; onOpenChange: (open: boolean) => void }
    | undefined,
  lastSigningDialogProps: undefined as MemoSigningDialogProps | undefined,
  memo: undefined as MemoDocumentModel | undefined,
  requestSignature: vi.fn(),
  provider: undefined as Record<string, unknown> | undefined,
  replaceState: vi.fn(),
  refreshSigning: vi.fn(),
  requestDurability: vi.fn(),
  spaceEntitlements: [] as LicenseEntitlementType[],
}));

vi.mock('@apollo/client', () => ({
  useApolloClient: () => ({ cache: { identify: vi.fn(), modify: vi.fn() } }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useDocumentSigningQuery: (options: unknown) => {
    mocks.documentSigningOptions(options);
    return { ...mocks.documentSigning, refetch: mocks.refreshSigning };
  },
  useRenameMemoDocumentMutation: () => [vi.fn(), { loading: false }],
  useRequestMemoSignatureMutation: () => [mocks.requestSignature],
  useUserSecurityAuthenticationMethodsQuery: (options: unknown) => {
    mocks.authenticationMethodsOptions(options);
    return mocks.authenticationMethodsResult;
  },
}));

vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ isAuthenticated: mocks.authenticated }),
}));
vi.mock('@/core/ui/fullscreen/FullscreenEditorContext', () => ({ useRegisterFullscreenEditor: () => {} }));
vi.mock('@/core/ui/fullscreen/useFullscreen', () => ({ useFullscreen: () => ({ fullscreen: false }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ loading: mocks.currentUserLoading, userModel: mocks.currentUserModel }),
}));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({
    entitlements: mocks.spaceEntitlements,
    space: { about: { membership: {} } },
  }),
}));
vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({ subspace: { about: { membership: {} } } }),
}));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({ spaceLevel: 'L0' }) }));
vi.mock('@/main/crdPages/markdown/useNativeMarkdownUpload', () => ({
  useNativeMarkdownUpload: () => ({ iframeAllowedUrls: [], onError: vi.fn(), uploadImage: vi.fn() }),
}));
vi.mock('@/domain/collaboration/realTimeCollaboration/CollaborationSettings/useDocumentCollaborationMetadata', () => ({
  useDocumentCollaborationMetadata: () => undefined,
}));
vi.mock('@/domain/collaboration/memo/MemoManager/useMemoManager', () => ({
  default: () => ({ memo: mocks.memo, loading: false }),
}));
vi.mock('./useCrdMemoProvider', () => ({ useCrdMemoProvider: () => mocks.provider }));
vi.mock('./memoFooterMapper', () => ({
  mapMemoFooterProps: () => ({ connectionStatus: 'connected', saveStatus: 'saved' }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/crd/components/memo/MemoEditorShell', () => ({
  MemoEditorShell: ({ children, headerActions }: { children: ReactNode; headerActions: ReactNode }) => (
    <div>
      {headerActions}
      {children}
    </div>
  ),
}));
vi.mock('@/crd/components/memo/MemoSigningDialog', async importOriginal => ({
  ...(await importOriginal<typeof import('@/crd/components/memo/MemoSigningDialog')>()),
  MemoSigningDialog: (props: Extract<MemoSigningDialogProps, { mode: 'signing' }>) => {
    mocks.lastSigningDialogProps = props;
    return props.open ? (
      <div data-testid="signing-dialog" data-stage={props.stage}>
        <button type="button" onClick={props.onContinue}>
          continue signing
        </button>
        <button type="button" onClick={props.onClose}>
          close signing
        </button>
        <button type="button" onClick={() => props.onOpenChange(false)}>
          dismiss signing
        </button>
      </div>
    ) : null;
  },
}));
vi.mock('./MemoSignedCopiesDialogConnector', () => ({
  MemoSignedCopiesDialogConnector: (props: {
    open: boolean;
    memoId: string;
    onOpenChange: (open: boolean) => void;
  }) => {
    mocks.lastHistoryDialogProps = props;
    return props.open ? (
      <div data-testid="history-dialog" data-memo-id={props.memoId}>
        <button type="button" onClick={() => props.onOpenChange(false)}>
          close history
        </button>
      </div>
    ) : null;
  },
}));
vi.mock('@/crd/components/common/CrdFullscreenButton', () => ({ CrdFullscreenButton: () => null }));
vi.mock('@/crd/components/common/Loading', () => ({ Loading: ({ text }: { text: string }) => <div>{text}</div> }));
vi.mock('@/crd/components/common/ShareButton', () => ({
  ShareButton: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));
vi.mock('@/crd/components/memo/MemoCollabFooter', () => ({ MemoCollabFooter: () => null }));
vi.mock('@/crd/components/memo/MemoDisplayName', () => ({ MemoDisplayName: () => null }));
vi.mock('@/crd/forms/markdown/CollaborativeMarkdownEditor', () => ({ CollaborativeMarkdownEditor: () => null }));
vi.mock('@/main/crdPages/whiteboard/CrdCollaborationSettings', () => ({ CrdCollaborationSettings: () => null }));

const memoWith = (privileges: AuthorizationPrivilege[]): MemoDocumentModel => ({
  id: 'memo-1',
  displayName: 'Signing memo',
  url: '/memo-1',
  myPrivileges: privileges,
  canSign: true,
});
const servedSigning = (sign: boolean, attestations: Array<{ id: string; status: string }> = []) => ({
  data: { node: { id: 'memo-1', can: { sign }, attestations } },
  loading: false,
});
const session = {
  data: {
    requestSignature: {
      attestation: { id: 'attempt-1', status: 'pending' },
      preview: { id: 'preview-1', url: '/api/files/preview-1' },
      redirectUrl: 'https://cleverbase.example/authorize',
      expiresAt: '2026-09-10T09:15:00.000Z',
    },
  },
};

const renderDialog = () => render(<CrdMemoDialog open={true} memoId="memo-1" onClose={vi.fn()} />);
const RefreshCapableCrdMemoDialog = CrdMemoDialog as unknown as ComponentType<{
  open: boolean;
  memoId: string;
  onClose: () => void;
  refreshAfterSigningAttemptId?: string;
  signingOrigin?: { kind: 'framing'; calloutId: string };
}>;

describe('CrdMemoDialog signing connector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { assign: mocks.assign, hash: '', pathname: '/memo-1', search: '' });
    mocks.replaceState.mockImplementation((_state, _title, url: string) => {
      (globalThis.location as unknown as { search: string }).search = new URL(url, 'https://alkem.io').search;
    });
    vi.stubGlobal('history', { replaceState: mocks.replaceState, state: null });
    mocks.memo = memoWith([AuthorizationPrivilege.Contribute]);
    mocks.authenticated = true;
    mocks.currentUserLoading = false;
    mocks.currentUserModel = { id: 'user-1' };
    mocks.authenticationMethodsResult = {
      data: { viewer: { actor: { oidcProviders: ['cleverbase'] } } },
      error: undefined,
      loading: false,
    };
    mocks.spaceEntitlements = [LicenseEntitlementType.SpaceFlagMemoSigning];
    const collaborationProvider = {
      hasLocalEdits: false,
      hasUnsavedChanges: false,
      requestDurability: mocks.requestDurability,
    };
    mocks.requestDurability.mockResolvedValue(undefined);
    mocks.requestSignature.mockResolvedValue(session);
    mocks.documentSigning = servedSigning(true);
    mocks.lastHistoryDialogProps = undefined;
    mocks.provider = {
      connectedUsers: [],
      connectionStatus: 'connected',
      isReadOnly: false,
      lastSaveError: undefined,
      lifecycle: { kind: 'active', access: 'write', save: 'saved' },
      memberCount: 1,
      provider: collaborationProvider,
      synced: true,
      user: { name: 'Alice', color: '#123456' },
      ydoc: {},
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('persists the memo, requests one signature of that exact copy, then performs a full Cleverbase navigation', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'memo.signing.title' }));

    await waitFor(() => expect(screen.getByTestId('signing-dialog')).toHaveAttribute('data-stage', 'preview'));
    expect(mocks.requestDurability).toHaveBeenCalledOnce();
    expect(mocks.requestSignature).toHaveBeenCalledOnce();
    expect(mocks.requestSignature).toHaveBeenCalledWith(expect.objectContaining({ variables: { subject: 'memo-1' } }));
    expect(mocks.lastSigningDialogProps).toMatchObject({ previewUrl: '/api/files/preview-1' });

    await user.click(screen.getByRole('button', { name: 'continue signing' }));

    expect(mocks.assign).toHaveBeenCalledWith('https://cleverbase.example/authorize');
    expect(mocks.requestSignature).toHaveBeenCalledOnce();
  });

  it('cannot initiate an editor-origin signing until the current user identity settles', async () => {
    const user = userEvent.setup();
    window.sessionStorage.clear();
    const storagePrototype = Object.getPrototypeOf(window.sessionStorage) as Storage;
    const setItem = vi.spyOn(storagePrototype, 'setItem');
    mocks.currentUserLoading = true;
    mocks.currentUserModel = undefined;
    const view = render(
      <RefreshCapableCrdMemoDialog
        open={true}
        memoId="memo-1"
        onClose={vi.fn()}
        signingOrigin={{ kind: 'framing', calloutId: 'callout-1' }}
      />
    );

    const unresolvedSign = screen.getByRole('button', { name: 'memo.signing.title' });
    expect(unresolvedSign).toBeDisabled();
    await user.click(unresolvedSign);
    expect(mocks.requestDurability).not.toHaveBeenCalled();
    expect(mocks.requestSignature).not.toHaveBeenCalled();

    mocks.currentUserLoading = false;
    mocks.currentUserModel = { id: 'user-1' };
    view.rerender(
      <RefreshCapableCrdMemoDialog
        open={true}
        memoId="memo-1"
        onClose={vi.fn()}
        signingOrigin={{ kind: 'framing', calloutId: 'callout-1' }}
      />
    );

    const resolvedSign = screen.getByRole('button', { name: 'memo.signing.title' });
    expect(resolvedSign).toBeEnabled();
    await user.click(resolvedSign);
    await waitFor(() => expect(mocks.requestSignature).toHaveBeenCalledOnce());

    await user.click(screen.getByRole('button', { name: 'continue signing' }));
    await waitFor(() => expect(mocks.assign).toHaveBeenCalledWith('https://cleverbase.example/authorize'));

    expect(setItem).toHaveBeenCalledOnce();
    expect(setItem.mock.calls[0]?.[0]).toBe('alkemio.memo-signing-return.v1:attempt-1');
    const record = JSON.parse(setItem.mock.calls[0]?.[1] ?? '{}');
    expect(record).toEqual({
      version: 1,
      expiresAt: expect.any(Number),
      attemptId: 'attempt-1',
      userId: 'user-1',
      documentId: 'memo-1',
      documentKind: 'memo',
      kind: 'framing',
      calloutId: 'callout-1',
    });
    setItem.mockRestore();
  });

  it('disables duplicate preparation while durability is unresolved', async () => {
    const user = userEvent.setup();
    let releaseDurability!: () => void;
    mocks.requestDurability.mockImplementation(() => new Promise<void>(resolve => (releaseDurability = resolve)));
    renderDialog();

    const sign = screen.getByRole('button', { name: 'memo.signing.title' });
    await user.click(sign);

    expect(sign).toBeDisabled();
    await user.click(sign);
    expect(mocks.requestDurability).toHaveBeenCalledOnce();
    expect(mocks.requestSignature).not.toHaveBeenCalled();

    releaseDurability();
    await waitFor(() => expect(mocks.requestSignature).toHaveBeenCalledOnce());
    expect(screen.getByTestId('signing-dialog')).toHaveAttribute('data-stage', 'preview');
  });

  it('fails preparation when GraphQL returns no signature session', async () => {
    const user = userEvent.setup();
    mocks.requestSignature.mockResolvedValue({ data: undefined });

    renderDialog();
    await user.click(screen.getByRole('button', { name: 'memo.signing.title' }));

    await waitFor(() => expect(screen.getByTestId('signing-dialog')).toHaveAttribute('data-stage', 'prepare-error'));
  });

  it('fails continuation when the session carries no consent URL', async () => {
    const user = userEvent.setup();
    mocks.requestSignature.mockResolvedValue({
      data: { requestSignature: { ...session.data.requestSignature, redirectUrl: null } },
    });

    renderDialog();
    await user.click(screen.getByRole('button', { name: 'memo.signing.title' }));
    await waitFor(() => expect(screen.getByTestId('signing-dialog')).toHaveAttribute('data-stage', 'preview'));
    await user.click(screen.getByRole('button', { name: 'continue signing' }));

    await waitFor(() => expect(screen.getByTestId('signing-dialog')).toHaveAttribute('data-stage', 'continue-error'));
  });

  it('disables preparation until the collaboration provider exists', () => {
    mocks.provider = { ...mocks.provider, provider: undefined };

    renderDialog();

    expect(screen.getByRole('button', { name: 'memo.signing.title' })).toBeDisabled();
  });

  it("counts the document's valid signed copies and opens their dialog again; the reader's own attempts and none show no count", async () => {
    const user = userEvent.setup();
    mocks.memo = memoWith([AuthorizationPrivilege.Read]);
    mocks.spaceEntitlements = [];
    mocks.documentSigning = servedSigning(false, [
      { id: 'attempt-1', status: 'valid' },
      { id: 'own-attempt', status: 'pending' },
      { id: 'attempt-2', status: 'valid' },
    ]);

    const view = renderDialog();

    expect(mocks.documentSigningOptions).toHaveBeenLastCalledWith({
      variables: { id: 'memo-1' },
      skip: false,
      fetchPolicy: 'cache-and-network',
    });
    await user.click(screen.getByRole('button', { name: 'memo.signing.signedCopiesCount' }));
    expect(screen.getByTestId('history-dialog')).toHaveAttribute('data-memo-id', 'memo-1');
    expect(mocks.requestSignature).not.toHaveBeenCalled();

    for (const served of [
      [
        { id: 'own-attempt', status: 'pending' },
        { id: 'own-failure', status: 'failed' },
      ],
      [],
    ]) {
      mocks.documentSigning = servedSigning(false, served);
      view.rerender(<CrdMemoDialog open={true} memoId="memo-1" onClose={vi.fn()} />);
      expect(screen.queryByRole('button', { name: 'memo.signing.signedCopiesCount' })).not.toBeInTheDocument();
    }
  });

  it.each([
    { name: 'the served sign verdict', canSign: false },
    { name: 'the space entitlement', entitlements: [] },
    { name: 'loaded authentication methods', loading: true },
    { name: 'available authentication methods', error: new Error('offline') },
  ])('hides Sign without $name', gate => {
    mocks.documentSigning = servedSigning(gate.canSign ?? true);
    mocks.spaceEntitlements = gate.entitlements ?? [LicenseEntitlementType.SpaceFlagMemoSigning];
    mocks.authenticationMethodsResult = {
      data: { viewer: { actor: { oidcProviders: ['cleverbase'] } } },
      error: gate.error,
      loading: gate.loading ?? false,
    };

    renderDialog();

    expect(screen.queryByRole('button', { name: 'memo.signing.title' })).not.toBeInTheDocument();
  });

  it('shows focusable connected-accounts guidance without invocation for an otherwise eligible unlinked contributor', async () => {
    const user = userEvent.setup();
    mocks.authenticationMethodsResult = {
      data: { viewer: { actor: { oidcProviders: [] } } },
      error: undefined,
      loading: false,
    };

    renderDialog();

    const sign = screen.getByRole('button', { name: 'memo.signing.title' });
    expect(sign).toBeDisabled();
    await user.tab();
    expect(screen.getByRole('link', { name: 'memo.signing.connectCleverbase' })).toHaveAttribute(
      'href',
      'https://alkem.io/documentation/en-US/how-to/connected-accounts'
    );
    expect(screen.getByText('memo.signing.cleverbaseRequired')).toBeInTheDocument();
    expect(mocks.requestDurability).not.toHaveBeenCalled();
    expect(mocks.requestSignature).not.toHaveBeenCalled();
  });

  it('skips authentication methods and hides Sign for an unauthenticated actor', () => {
    mocks.authenticated = false;

    renderDialog();

    expect(mocks.authenticationMethodsOptions).toHaveBeenCalledWith({
      skip: true,
    });
    expect(screen.queryByRole('button', { name: 'memo.signing.title' })).not.toBeInTheDocument();
  });

  it('disables Sign until the collaboration provider exists', () => {
    mocks.provider = { ...mocks.provider, provider: undefined };

    renderDialog();

    expect(screen.getByRole('button', { name: 'memo.signing.title' })).toBeDisabled();
  });

  it('does not own or query a signing return token from the memo editor', () => {
    vi.stubGlobal('location', {
      assign: mocks.assign,
      hash: '',
      pathname: '/memo-1',
      search: '?signingAttemptId=attempt-1',
    });

    renderDialog();

    expect(screen.queryByTestId('signing-dialog')).not.toBeInTheDocument();
  });

  it('reads the signed copies again once only when the restored editor receives the validated success signal', async () => {
    const view = render(
      <RefreshCapableCrdMemoDialog
        open={true}
        memoId="memo-1"
        onClose={vi.fn()}
        refreshAfterSigningAttemptId="attempt-1"
      />
    );

    await waitFor(() => expect(mocks.refreshSigning).toHaveBeenCalledOnce());

    view.rerender(
      <RefreshCapableCrdMemoDialog
        open={true}
        memoId="memo-1"
        onClose={vi.fn()}
        refreshAfterSigningAttemptId="attempt-1"
      />
    );
    expect(mocks.refreshSigning).toHaveBeenCalledOnce();
  });

  it('does not read the signed copies again for a context-free result without a restored success signal', () => {
    render(<RefreshCapableCrdMemoDialog open={true} memoId="memo-1" onClose={vi.fn()} />);

    expect(mocks.refreshSigning).not.toHaveBeenCalled();
  });
});
