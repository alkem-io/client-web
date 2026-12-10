import { ApolloError } from '@apollo/client';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
const dialogProps = vi.fn();
const notify = vi.fn();

// The replacement is the native upload grant (requestUpload) on the V2 client, which has no global error handler.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useRequestOfficeReplacementMutation: () => [replace, { loading: false }],
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));
vi.mock('@/crd/forms/callout/ReplaceCollaboraDocumentDialog', () => ({
  ReplaceCollaboraDocumentDialog: (props: unknown) => {
    dialogProps(props);
    return null;
  },
}));

import { CollaboraFramingReplaceConnector } from './CollaboraFramingReplaceConnector';

describe('CollaboraFramingReplaceConnector', () => {
  it('leaves a refused replace to its own inline server error', async () => {
    replace.mockRejectedValueOnce(
      new ApolloError({ graphQLErrors: [{ message: 'Refused', extensions: { code: 'BAD_USER_INPUT' } }] })
    );
    render(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId="doc-1"
        currentDocumentType="WORDPROCESSING"
        currentTitle="Doc"
      />
    );
    const latest = () => dialogProps.mock.calls[dialogProps.mock.calls.length - 1][0];

    await act(async () => {
      latest().onFileChange(new File(['x'], 'report.docx'));
    });
    await act(async () => {
      await latest().onConfirm();
    });

    expect(latest().serverErrorMessage).toBe('Refused');
    expect(notify).not.toHaveBeenCalled();
  });

  it("shows the server's reason inline for a refused replace", async () => {
    replace.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [{ message: 'The document is being edited', extensions: { code: 'BAD_USER_INPUT' } }],
      })
    );
    render(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId="doc-1"
        currentDocumentType="WORDPROCESSING"
        currentTitle="Doc"
      />
    );
    const latest = () => dialogProps.mock.calls[dialogProps.mock.calls.length - 1][0];

    await act(async () => {
      latest().onFileChange(new File(['x'], 'report.docx'));
    });
    await act(async () => {
      await latest().onConfirm();
    });

    expect(latest().serverErrorMessage).toContain('The document is being edited');
  });

  it('words a native upload refusal instead of showing its machine code', async () => {
    replace.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [{ message: 'FILE_TOO_LARGE', path: ['requestUpload'], extensions: { code: 'VALIDATION' } }],
      })
    );
    render(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId="doc-1"
        currentDocumentType="WORDPROCESSING"
        currentTitle="Doc"
      />
    );
    const latest = () => dialogProps.mock.calls[dialogProps.mock.calls.length - 1][0];

    await act(async () => {
      latest().onFileChange(new File(['x'], 'report.docx'));
    });
    await act(async () => {
      await latest().onConfirm();
    });

    expect(latest().serverErrorMessage).toBe('apollo.errors.userMessages.validation.fileTooLarge');
  });
});
