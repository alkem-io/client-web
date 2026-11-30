/**
 * @vitest-environment jsdom
 *
 * workspace#014-officedocs-replace-file — tests for the Collabora framing
 * document replace flow (US2/US3). Covers client-side validation gating
 * (unsupported / oversized / different-type block the mutation), the
 * incoming-vs-current title review, cancel vs confirm, the `displayName` seam,
 * and server-side rejection surfacing.
 */
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import i18next from 'i18next';
import type { ReactElement } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { CollaboraDocumentType } from '@/core/apollo/generated/graphql-schema';
import { RequestOfficeReplacementDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import enJson from '@/crd/i18n/space/space.en.json';
import { CollaboraFramingReplaceConnector } from './CollaboraFramingReplaceConnector';

const DOC_ID = 'doc-123';
const uploadToken = { __typename: 'UploadToken', token: 'signed-office', url: '/api/storage/doc-bucket/files' };
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const CURRENT_TITLE = 'Quarterly plan';

const i18n = i18next.createInstance();

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    ns: ['crd-space'],
    defaultNS: 'crd-space',
    resources: { en: { 'crd-space': enJson } },
    interpolation: { escapeValue: false },
  });
});

const makeFile = (name: string, sizeBytes = 1024): File => {
  const file = new File([new Uint8Array(1)], name, { type: 'application/octet-stream' });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
};

const renderConnector = (ui: ReactElement, mocks: MockedResponse[] = []) =>
  render(
    <GlobalStateProvider>
      <I18nextProvider i18n={i18n}>
        <MockedProvider mocks={mocks}>{ui}</MockedProvider>
      </I18nextProvider>
    </GlobalStateProvider>
  );

const fileInput = (): HTMLInputElement => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement | null;
  if (!input) throw new Error('file input not found');
  return input;
};

const stage = (file: File) => {
  fireEvent.change(fileInput(), { target: { files: [file] } });
};

describe('CollaboraFramingReplaceConnector', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the current title and pre-fills the editable title from the staged filename', async () => {
    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />
    );

    // Current title is always visible.
    expect(screen.getByText(CURRENT_TITLE)).toBeInTheDocument();

    stage(makeFile('Revised-plan.docx'));

    expect(await screen.findByText('Revised-plan.docx')).toBeInTheDocument();
    expect(screen.getByText(CURRENT_TITLE)).toBeInTheDocument();
    expect(screen.getByLabelText(enJson.callout.documentReplaceTitleFieldLabel)).toHaveValue('Revised-plan');
  });

  it('names the current document type and narrows the picker + hint to that type only (FR-006)', () => {
    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Presentation}
        currentTitle={CURRENT_TITLE}
      />
    );

    // Says what the current document is.
    expect(screen.getByText(enJson.callout.documentPresentation)).toBeInTheDocument();
    // File picker only accepts the current type's extension.
    expect(fileInput().getAttribute('accept')).toBe('.pptx');
    // Hint lists only that extension, not all three.
    const hint = enJson.callout.documentReplaceAccepts.replace('{{ext}}', '.pptx').replace('{{cap}}', '15');
    expect(screen.getByText(hint)).toBeInTheDocument();
  });

  // Current document is a Wordprocessing doc, so any non-matching pick (an
  // unsupported format OR a wrong-but-allowed OfficeDocs type) must name the
  // expected type: "Text Document (.docx)".
  const sameTypeExpected = enJson.callout.documentReplaceErrorSameType
    .replace('{{type}}', enJson.callout.documentText)
    .replace('{{ext}}', '.docx');

  it.each([
    ['unsupported extension', 'notes.pdf', 1024, sameTypeExpected],
    [
      'oversized file',
      'big.docx',
      16 * 1024 * 1024,
      enJson.callout.documentImportErrorTooLarge.replace('{{cap}}', '15'),
    ],
    ['different document type', 'budget.xlsx', 1024, sameTypeExpected],
  ])('blocks a %s with its message and does not call the mutation', async (_label, name, size, expectedMessage) => {
    const variableMatcher = vi.fn().mockReturnValue(true);
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher,
        result: { data: { requestUpload: uploadToken } },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile(name, size));

    expect(await screen.findByRole('alert')).toHaveTextContent(expectedMessage);

    // Confirm is disabled (no valid file staged) — and the mutation was never fired.
    const confirmButton = screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm });
    expect(confirmButton).toBeDisabled();
    fireEvent.click(confirmButton);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(variableMatcher).not.toHaveBeenCalled();
  });

  it('cancel closes the dialog without calling the mutation', async () => {
    const onOpenChange = vi.fn();
    const variableMatcher = vi.fn().mockReturnValue(true);
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher,
        result: { data: { requestUpload: uploadToken } },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={onOpenChange}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile('Revised-plan.docx'));
    await screen.findByText('Revised-plan.docx');

    fireEvent.click(screen.getByRole('button', { name: enJson.dialogs.cancel }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(variableMatcher).not.toHaveBeenCalled();
  });

  it('requests one stable-ID replacement grant with the edited title and PUTs the raw file', async () => {
    let captured: Record<string, unknown> | undefined;
    const onOpenChange = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher: variables => {
          captured = variables;
          return true;
        },
        result: { data: { requestUpload: uploadToken } },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={onOpenChange}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    const file = makeFile('Revised-plan.docx');
    stage(file);
    const title = await screen.findByLabelText(enJson.callout.documentReplaceTitleFieldLabel);
    fireEvent.change(title, { target: { value: 'New Office title' } });
    fireEvent.click(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm }));

    await waitFor(() => expect(captured).toBeDefined());
    expect(captured).toEqual({ owner: DOC_ID, mime: DOCX, size: 1024, displayName: 'New Office title' });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(uploadToken.url, {
      method: 'PUT',
      body: file,
      headers: {
        Authorization: 'Bearer signed-office',
        'Content-Type': DOCX,
        'Content-Disposition': "attachment; filename*=UTF-8''Revised-plan.docx",
      },
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('surfaces a server-side rejection message (e.g. the active-edit block)', async () => {
    const lockMessage = 'This document is currently being edited. Please try again once no one is editing.';
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher: () => true,
        result: { errors: [new GraphQLError(lockMessage, { extensions: { code: 'BAD_USER_INPUT' } })] },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile('Revised-plan.docx'));
    await screen.findByText('Revised-plan.docx');
    fireEvent.click(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm }));

    // The server's reason is carried in the message, after its translated code.
    expect(await screen.findByText(lockMessage, { exact: false })).toBeInTheDocument();
  });

  it('shows the active-edit message if the Office lock appears after the grant', async () => {
    const onOpenChange = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'document_locked' }), { status: 409 }))
    );
    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={onOpenChange}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      [
        {
          request: { query: RequestOfficeReplacementDocument },
          variableMatcher: () => true,
          result: { data: { requestUpload: uploadToken } },
        },
      ]
    );

    stage(makeFile('Revised-plan.docx'));
    fireEvent.click(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm }));
    expect(await screen.findByRole('alert')).toHaveTextContent(enJson.callout.documentReplaceLocked);
    expect(screen.getByText('Revised-plan.docx')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('names PDF as the current document type and narrows the picker + hint to .pdf only', () => {
    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Pdf}
        currentTitle={CURRENT_TITLE}
      />
    );

    expect(screen.getByText(enJson.callout.documentPdf)).toBeInTheDocument();
    expect(fileInput().getAttribute('accept')).toBe('.pdf');
    const hint = enJson.callout.documentReplaceAccepts.replace('{{ext}}', '.pdf').replace('{{cap}}', '15');
    expect(screen.getByText(hint)).toBeInTheDocument();
  });

  it('replacing an existing PDF document with another PDF succeeds', async () => {
    let captured: Record<string, unknown> | undefined;
    const onOpenChange = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher: variables => {
          captured = variables;
          return true;
        },
        result: { data: { requestUpload: uploadToken } },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={onOpenChange}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Pdf}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile('revised-report.pdf'));
    fireEvent.click(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm }));

    await waitFor(() => expect(captured).toBeDefined());
    expect(captured).toEqual({ owner: DOC_ID, mime: 'application/pdf', size: 1024, displayName: 'revised-report' });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('rejects replacing a PDF document with a non-PDF file, client-side, without calling the mutation', async () => {
    const variableMatcher = vi.fn().mockReturnValue(true);
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher,
        result: { data: { requestUpload: uploadToken } },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Pdf}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile('revised-report.docx'));

    const expected = enJson.callout.documentReplaceErrorSameType
      .replace('{{type}}', enJson.callout.documentPdf)
      .replace('{{ext}}', '.pdf');
    expect(await screen.findByRole('alert')).toHaveTextContent(expected);

    const confirmButton = screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm });
    expect(confirmButton).toBeDisabled();
    fireEvent.click(confirmButton);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(variableMatcher).not.toHaveBeenCalled();
  });

  it('surfaces a coded server rejection (FORMAT_NOT_SUPPORTED) while a file is staged, without dead-ending', async () => {
    const mocks: MockedResponse[] = [
      {
        request: { query: RequestOfficeReplacementDocument },
        variableMatcher: () => true,
        result: {
          errors: [
            new GraphQLError('unsupported', {
              extensions: { code: 'FORMAT_NOT_SUPPORTED' },
            }),
          ],
        },
      },
    ];

    renderConnector(
      <CollaboraFramingReplaceConnector
        open={true}
        onOpenChange={() => {}}
        collaboraDocumentId={DOC_ID}
        currentDocumentType={CollaboraDocumentType.Wordprocessing}
        currentTitle={CURRENT_TITLE}
      />,
      mocks
    );

    stage(makeFile('Revised-plan.docx'));
    await screen.findByText('Revised-plan.docx');
    fireEvent.click(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm }));

    // The mapped message renders in the dialog's always-visible alert — it must
    // NOT be routed to the import-zone surface (invisible while a file is staged),
    // which previously produced a silent dead-end with a greyed-out Confirm.
    const expected = enJson.callout.documentImportErrorUnsupported.replace('{{formats}}', '.docx, .xlsx, .pptx, .pdf');
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: enJson.callout.documentReplaceConfirm })).not.toBeDisabled();
  });
});
