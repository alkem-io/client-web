import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { MemoSignedCopiesDialogConnector } from './MemoSignedCopiesDialogConnector';

const copy = (id: string, file: string) => ({
  id,
  status: 'valid',
  issuedAt: '2026-09-10T09:00:00.000Z',
  issuer: { id: 'user-alice', url: '/user/alice', about: { displayName: 'Alice Example' } },
  payloadFile: { id: file, url: `/api/files/${file}?owner=memo-1&slot=payload` },
});

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  historyOptions: vi.fn(),
  lastDialogProps: undefined as
    | {
        mode: string;
        signatures: Array<{
          id: string;
          document?: { id: string; url: string; displayName?: string } | null;
          actor?: { profile?: { displayName: string; url: string } | null } | null;
          updatedDate: string;
          verification?: string;
        }>;
        downloadingDocumentIds?: ReadonlySet<string>;
        verifyDisabled?: boolean;
      }
    | undefined,
  historyResult: {} as Record<string, unknown>,
  notify: vi.fn(),
  verify: vi.fn(),
  verificationResult: {} as Record<string, unknown>,
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useMemoSignedCopiesQuery: (options: unknown) => {
    mocks.historyOptions(options);
    return mocks.historyResult;
  },
  useVerifyMemoSignatureMutation: () => [mocks.verify, mocks.verificationResult],
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => mocks.notify,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('./downloadPdf', () => ({
  downloadPdf: mocks.download,
}));

vi.mock('@/crd/components/memo/MemoSigningDialog', () => ({
  MemoSigningDialog: (props: {
    open: boolean;
    mode: string;
    historyState: string;
    signatures: Array<{ id: string; document?: { id: string; url: string; displayName?: string } | null }>;
    onVerify: (attemptId: string) => void;
    onDownload: (document: { id: string; url: string; displayName?: string }) => void;
    onOpenChange: (open: boolean) => void;
    downloadingDocumentIds?: ReadonlySet<string>;
    verifyDisabled?: boolean;
  }) => {
    mocks.lastDialogProps = props as unknown as typeof mocks.lastDialogProps;
    return props.open ? (
      <div data-testid="signed-copies-dialog" data-history-state={props.historyState}>
        <output data-testid="history-count">{props.signatures.length}</output>
        {props.signatures.map(signature => (
          <div key={signature.id}>
            <button type="button" disabled={props.verifyDisabled} onClick={() => props.onVerify(signature.id)}>
              verify {signature.id}
            </button>
            {signature.document && (
              <button
                type="button"
                disabled={props.downloadingDocumentIds?.has(signature.document.id)}
                onClick={() => signature.document && props.onDownload(signature.document)}
              >
                download {signature.document.id}
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => props.onOpenChange(false)}>
          close
        </button>
      </div>
    ) : null;
  },
}));

describe('MemoSignedCopiesDialogConnector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.download.mockResolvedValue(undefined);
    mocks.verify.mockResolvedValue(undefined);
    mocks.lastDialogProps = undefined;
    mocks.verificationResult = { data: undefined, error: undefined, loading: false };
    mocks.historyResult = {
      data: {
        node: {
          id: 'memo-1',
          attestations: [{ ...copy('own-attempt', 'file-0'), status: 'pending' }, copy('attempt-1', 'file-1')],
        },
      },
      error: undefined,
      loading: false,
    };
  });

  it("skips history while closed and lists the document's valid copies, not the reader's own attempts, cache-and-network once opened", () => {
    const { rerender } = render(
      <MemoSignedCopiesDialogConnector open={false} memoId="memo-1" onOpenChange={vi.fn()} />
    );

    expect(mocks.historyOptions).toHaveBeenLastCalledWith({
      variables: { document: 'memo-1' },
      skip: true,
      fetchPolicy: 'cache-and-network',
    });

    rerender(<MemoSignedCopiesDialogConnector open={true} memoId="memo-2" onOpenChange={vi.fn()} />);

    expect(mocks.historyOptions).toHaveBeenLastCalledWith({
      variables: { document: 'memo-2' },
      skip: false,
      fetchPolicy: 'cache-and-network',
    });
    expect(screen.getByTestId('history-count')).toHaveTextContent('1');
  });

  it('shows each copy with its signer, signed date and PDF', () => {
    render(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);

    expect(mocks.lastDialogProps?.signatures[0]).toMatchObject({
      id: 'attempt-1',
      document: { id: 'file-1', url: '/api/files/file-1?owner=memo-1&slot=payload' },
      actor: { profile: { displayName: 'Alice Example', url: '/user/alice' } },
      updatedDate: '2026-09-10T09:00:00.000Z',
    });
  });

  it('verifies only on request, through verifyAttestation with its own error handling', async () => {
    const user = userEvent.setup();
    render(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);

    expect(mocks.verify).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'verify attempt-1' }));

    expect(mocks.verify).toHaveBeenCalledWith({ variables: { id: 'attempt-1' }, context: OWN_ERROR_HANDLING });
  });

  it.each([
    { result: { loading: true }, expected: 'checking' },
    {
      result: { data: { verifyAttestation: { id: 'attempt-1', verification: { status: 'VERIFIED' } } } },
      expected: 'verified',
    },
    {
      result: { data: { verifyAttestation: { id: 'attempt-1', verification: { status: 'INVALID' } } } },
      expected: 'invalid',
    },
    { result: { error: new Error('UNAVAILABLE') }, expected: 'unavailable' },
  ])('maps a requested verification to $expected', async ({ result, expected }) => {
    const user = userEvent.setup();
    const { rerender } = render(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);
    expect(mocks.lastDialogProps?.signatures[0].verification).toBeUndefined();

    await user.click(screen.getByRole('button', { name: 'verify attempt-1' }));
    mocks.verificationResult = { data: undefined, error: undefined, loading: false, ...result };
    rerender(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);

    expect(mocks.lastDialogProps?.mode).toBe('history');
    expect(mocks.lastDialogProps?.signatures[0].verification).toBe(expected);
    expect(mocks.lastDialogProps?.verifyDisabled).toBe(result.loading === true);
  });

  it('downloads the PDF under the name the server gives and localizes a visible failure notification', async () => {
    const user = userEvent.setup();
    mocks.download.mockRejectedValue(new Error('forbidden'));
    render(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'download file-1' }));

    expect(mocks.download).toHaveBeenCalledWith({ url: '/api/files/file-1?owner=memo-1&slot=payload' });
    await waitFor(() => expect(mocks.notify).toHaveBeenCalledWith('memo.signing.downloadFailed', 'error'));
  });

  it('tracks overlapping downloads independently until each exact document settles', async () => {
    let resolveFirst: (() => void) | undefined;
    let resolveSecond: (() => void) | undefined;
    const first = new Promise<void>(resolve => {
      resolveFirst = resolve;
    });
    const second = new Promise<void>(resolve => {
      resolveSecond = resolve;
    });
    mocks.historyResult = {
      data: { node: { id: 'memo-1', attestations: [copy('attempt-1', 'file-1'), copy('attempt-2', 'file-2')] } },
      error: undefined,
      loading: false,
    };
    mocks.download.mockImplementation(({ url }: { url: string }) => (url.includes('file-1') ? first : second));
    const user = userEvent.setup();
    render(<MemoSignedCopiesDialogConnector open={true} memoId="memo-1" onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'download file-1' }));
    await user.click(screen.getByRole('button', { name: 'download file-2' }));
    await waitFor(() => expect(mocks.lastDialogProps?.downloadingDocumentIds).toEqual(new Set(['file-1', 'file-2'])));

    resolveFirst?.();
    await waitFor(() => expect(mocks.lastDialogProps?.downloadingDocumentIds).toEqual(new Set(['file-2'])));

    resolveSecond?.();
    await waitFor(() => expect(mocks.lastDialogProps?.downloadingDocumentIds).toEqual(new Set()));
  });
});
