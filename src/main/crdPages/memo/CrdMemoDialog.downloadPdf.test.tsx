import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationPrivilege, type LicenseEntitlementType } from '@/core/apollo/generated/graphql-schema';
import type { MemoSigningDialogProps } from '@/crd/components/memo/MemoSigningDialog';
import type { MemoDocumentModel } from '@/domain/collaboration/memo/MemoManager/useMemoManager';
import { CrdMemoDialog } from './CrdMemoDialog';

const mocks = vi.hoisted(() => ({
  assign: vi.fn(),
  authenticated: true,
  authenticationMethodsOptions: vi.fn(),
  authenticationMethodsResult: {
    data: { viewer: { actor: { oidcProviders: [] as string[] } } },
    error: undefined,
    loading: false,
  } as Record<string, unknown>,
  continueMutation: vi.fn(),
  currentUserLoading: false,
  currentUserModel: { id: 'user-1' } as { id: string } | undefined,
  download: vi.fn(),
  downloadHookArgs: vi.fn(),
  downloading: false,
  lastHistoryDialogProps: undefined as
    | { open: boolean; memoId: string; onOpenChange: (open: boolean) => void }
    | undefined,
  lastSigningDialogProps: undefined as MemoSigningDialogProps | undefined,
  memo: undefined as MemoDocumentModel | undefined,
  displayName: undefined as
    | {
        displayName: string;
        readOnly: boolean;
        onEdit: () => void;
        onChange: (value: string) => void;
        onSave: () => void;
      }
    | undefined,
  renameMutation: vi.fn(),
  footerOwner: undefined as { name: string; url?: string } | undefined,
  prepareMutation: vi.fn(),
  provider: undefined as Record<string, unknown> | undefined,
  refreshMemo: vi.fn(),
  smallScreen: false,
  spaceEntitlements: [] as LicenseEntitlementType[],
  verificationQuery: vi.fn(),
  verificationQueryOptions: vi.fn(),
  verificationResult: { data: undefined, error: undefined, loading: false, variables: undefined } as Record<
    string,
    unknown
  >,
}));

vi.mock('@apollo/client', () => ({
  useApolloClient: () => ({ cache: { identify: vi.fn(), modify: vi.fn() } }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  // The document's served signing verdict: no Sign here, no copies.
  useDocumentSigningQuery: () => ({ data: undefined, loading: false, refetch: vi.fn() }),
  useRenameMemoDocumentMutation: () => [mocks.renameMutation, { loading: false }],
  useRequestMemoSignatureMutation: () => [mocks.prepareMutation],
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
vi.mock('@/crd/hooks/useMediaQuery', () => ({ useMediaQuery: () => mocks.smallScreen }));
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
  default: () => ({ memo: mocks.memo, loading: false, refreshMemo: mocks.refreshMemo }),
}));
vi.mock('./useCrdMemoProvider', () => ({ useCrdMemoProvider: () => mocks.provider }));
vi.mock('./memoFooterMapper', () => ({
  mapMemoFooterProps: () => ({ connectionStatus: 'connected', saveStatus: 'saved' }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/crd/components/memo/MemoEditorShell', () => ({
  MemoEditorShell: ({
    children,
    footer,
    headerActions,
    title,
  }: {
    children: ReactNode;
    footer: ReactNode;
    headerActions: ReactNode;
    title: ReactNode;
  }) => (
    <div>
      {title}
      {footer}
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
  ShareButton: ({ children }: { children?: ReactNode }) => <div data-testid="share-button">{children}</div>,
}));
vi.mock('@/crd/components/dialogs/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));
vi.mock('@/crd/components/memo/MemoCollabFooter', () => ({
  MemoCollabFooter: (props: { owner?: { name: string; url?: string } }) => {
    mocks.footerOwner = props.owner;
    return null;
  },
}));
vi.mock('@/crd/components/memo/MemoDisplayName', () => ({
  MemoDisplayName: (props: NonNullable<typeof mocks.displayName>) => {
    mocks.displayName = props;
    return null;
  },
}));
vi.mock('@/crd/forms/markdown/CollaborativeMarkdownEditor', () => ({ CollaborativeMarkdownEditor: () => null }));
vi.mock('@/main/crdPages/whiteboard/CrdCollaborationSettings', () => ({ CrdCollaborationSettings: () => null }));

vi.mock('./useMemoPdfDownload', () => ({
  useMemoPdfDownload: (...args: unknown[]) => {
    mocks.downloadHookArgs(...args);
    return { download: mocks.download, downloading: mocks.downloading };
  },
}));

const readerMemo = (): MemoDocumentModel => ({
  id: 'memo-1',
  displayName: 'Board decision',
  url: '/memo-1',
  myPrivileges: [AuthorizationPrivilege.Read],
  canSign: false,
});

const renderDialog = () => render(<CrdMemoDialog open={true} memoId="memo-1" onClose={vi.fn()} />);
const downloadButton = () => screen.queryByRole('button', { name: 'memo.downloadPdf.button' });

describe('CrdMemoDialog Download PDF action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticated = true;
    mocks.downloading = false;
    mocks.smallScreen = false;
    mocks.spaceEntitlements = [];
    mocks.memo = readerMemo();
    mocks.provider = {
      connectedUsers: [],
      connectionStatus: 'connected',
      isReadOnly: true,
      lastSaveError: undefined,
      lifecycle: { kind: 'active', access: 'read', save: 'saved' },
      memberCount: 1,
      provider: { hasLocalEdits: false, hasUnsavedChanges: false, requestDurability: vi.fn() },
      synced: true,
      user: { name: 'Alice', color: '#123456' },
      ydoc: {},
    };
  });

  it('shows the action to an authenticated reader, before Share, without any signing entitlement', () => {
    renderDialog();

    const button = downloadButton();
    expect(button).toBeInTheDocument();
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('aria-busy', 'false');
    expect(screen.queryByRole('button', { name: 'memo.signing.title' })).not.toBeInTheDocument();
    const share = screen.getByTestId('share-button');
    expect(button?.compareDocumentPosition(share) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('hides the action from an anonymous viewer', () => {
    mocks.authenticated = false;

    renderDialog();

    expect(downloadButton()).not.toBeInTheDocument();
  });

  it('hides the action until the memo is loaded', () => {
    mocks.memo = undefined;

    renderDialog();

    expect(downloadButton()).not.toBeInTheDocument();
  });

  it('is disabled and busy while a download is in flight', () => {
    mocks.downloading = true;

    renderDialog();

    expect(downloadButton()).toBeDisabled();
    expect(downloadButton()).toHaveAttribute('aria-busy', 'true');
  });

  it('starts one download per click', async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(downloadButton() as HTMLElement);

    expect(mocks.download).toHaveBeenCalledOnce();
  });

  it('flushes the memo provider before downloading', async () => {
    renderDialog();

    const requestDurability = mocks.downloadHookArgs.mock.lastCall?.[1] as (() => Promise<void>) | undefined;
    await requestDurability?.();

    expect(requestDurability).toBeDefined();
    const provider = mocks.provider?.provider as { requestDurability: () => void } | undefined;
    assert(provider, 'Expected the memo provider to be present');
    expect(provider.requestDurability).toHaveBeenCalledOnce();
  });

  it('is present on small screens', () => {
    mocks.smallScreen = true;

    renderDialog();

    expect(downloadButton()).toBeInTheDocument();
  });

  it('renames a contribution memo through the native document write when the server allows rename', async () => {
    mocks.memo = { ...readerMemo(), myPrivileges: [AuthorizationPrivilege.Update] };
    render(<CrdMemoDialog open={true} memoId="memo-1" isContribution={true} onClose={vi.fn()} />);
    expect(mocks.displayName?.readOnly).toBe(false);

    act(() => mocks.displayName?.onEdit());
    act(() => mocks.displayName?.onChange('Final decision'));
    await act(async () => mocks.displayName?.onSave());

    expect(mocks.renameMutation).toHaveBeenCalledWith({ variables: { id: 'memo-1', displayName: 'Final decision' } });
  });

  it('keeps the name read-only when the server refuses rename', () => {
    mocks.memo = readerMemo();
    render(<CrdMemoDialog open={true} memoId="memo-1" isContribution={true} onClose={vi.fn()} />);
    expect(mocks.displayName?.readOnly).toBe(true);
  });

  it("names the memo's owner as not available yet in the footer, with no link, while the server serves no creator", () => {
    mocks.memo = readerMemo();
    renderDialog();
    expect(mocks.footerOwner).toEqual({ name: 'memo.footer.ownerNotAvailable' });
  });

  it('titles the dialog with the served document name', () => {
    mocks.memo = readerMemo();
    render(<CrdMemoDialog open={true} memoId="memo-1" fallbackTitle="Holding post" onClose={vi.fn()} />);
    expect(mocks.displayName?.displayName).toBe('Board decision');
  });

  it('titles a memo that serves no name of its own with the post or response that holds it', () => {
    mocks.memo = { ...readerMemo(), displayName: '' };
    render(<CrdMemoDialog open={true} memoId="memo-1" fallbackTitle="Holding post" onClose={vi.fn()} />);
    expect(mocks.displayName?.displayName).toBe('Holding post');
  });

  it('never leaves the title empty when neither the document nor the caller names the memo', () => {
    mocks.memo = { ...readerMemo(), displayName: '' };
    renderDialog();
    expect(mocks.displayName?.displayName).toBe('framing.memo');
  });
});
