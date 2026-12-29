import { ApolloError } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { DocDraftPurpose, DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { documentResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import { DocumentContributionAddConnector } from './DocumentContributionAddConnector';

// ---- Mocks ----

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const createResponseMock = vi.fn();
const requestUploadMock = vi.fn();
const createDraftMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useCalloutCreateResponseMutation: () => [createResponseMock, { loading: false }],
  // An import: the file is an attachment of the space, then a draft of the space the response adopts.
  useRequestVisualUploadMutation: () => [requestUploadMock],
  useCalloutCopyDocumentDraftMutation: () => [createDraftMock],
}));

vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ refetchQueries: reloadSpaceTreeMock }),
}));

const reloadSpaceTreeMock = vi.fn();

const handleApolloErrorMock = vi.fn();
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({
  useApolloErrorHandler: () => handleApolloErrorMock,
  useServerErrorMessage: () => (_err: unknown, fallback: string) => fallback,
}));

const notifyMock = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notifyMock,
}));

const logErrorMock = vi.fn();
vi.mock('@/core/logging/sentry/log', () => ({
  error: (...args: unknown[]) => logErrorMock(...args),
}));

// The just-created editor pulls a contribution via Apollo — stub it out so the
// connector's own behaviour is what's under test, not the overlay's data layer.
vi.mock('./DocumentContributionConnector', () => ({
  DocumentContributionConnector: ({ contributionId }: { contributionId: string }) => (
    <div data-testid="document-editor">{contributionId}</div>
  ),
}));

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const docx = (name: string, size = 1) => new File(['x'.repeat(size)], name, { type: DOCX_MIME });

const createdResponse = (postId: string, documentId = `${postId}-doc`) => ({
  data: { createPost: { node: { id: postId, content: { document: { id: documentId } } } } },
});

const stageOneFile = async (user: ReturnType<typeof userEvent.setup>, file: File) => {
  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
  await user.upload(fileInput, file);
};

const baseProps = {
  calloutId: 'callout-1',
  spaceId: 'space-1',
  open: true,
  onOpenChange: vi.fn(),
} as const;

const fetchMock = vi.fn();

/** The PUT's answer: the published file, named here after the uploaded file (server cmd/file/upload.go). */
const published = (init: { body: File }) => ({
  ok: true,
  status: 201,
  json: async () => ({ id: `file-${init.body.name}` }),
});

// Every created response gets its own post and document id; every grant names its file; every draft its file.
let createdCount = 0;
beforeEach(() => {
  createdCount = 0;
  createResponseMock.mockImplementation(async () => {
    createdCount += 1;
    return createdResponse(`post-${createdCount}`, `doc-${createdCount}`);
  });
  requestUploadMock.mockImplementation(async ({ variables }: { variables: { displayName: string } }) => ({
    data: { requestUpload: { token: `token-${variables.displayName}`, url: 'https://files.test/space-1' } },
  }));
  createDraftMock.mockImplementation(async ({ variables }: { variables: { input: { file: string } } }) => ({
    data: { createDocument: { node: { id: `draft-${variables.input.file}` } } },
  }));
  fetchMock.mockImplementation(async (_url: string, init: { body: File }) => published(init));
  vi.stubGlobal('fetch', fetchMock);
  reloadSpaceTreeMock.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
  createResponseMock.mockReset();
  requestUploadMock.mockReset();
  createDraftMock.mockReset();
  fetchMock.mockReset();
  reloadSpaceTreeMock.mockReset();
  vi.unstubAllGlobals();
});

const createInput = (displayName: string, document: DocType | { adopt: string }) => ({
  variables: { input: { parent: 'callout-1', blueprint: documentResponseBlueprint(displayName, document) } },
});
/** The response that adopts the draft made from the named file. */
const importInput = (displayName: string, fileName: string) =>
  createInput(displayName, { adopt: `draft-file-${fileName}` });

describe('DocumentContributionAddConnector — create empty document (regression for #10135)', () => {
  test('renders the blank-create affordances (title + type cards) alongside the upload zone', () => {
    render(<DocumentContributionAddConnector {...baseProps} />);

    // Title field for the new document.
    expect(screen.getByLabelText('callout.documentNameLabel')).toBeInTheDocument();

    // Three blank-create document-type cards; a PDF is import-only, so it has none.
    expect(screen.getByRole('radio', { name: 'callout.documentText' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'callout.documentSpreadsheet' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'callout.documentPresentation' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);

    // The upload path is still offered (as an alternative), not the only option.
    expect(screen.getByText('callout.documentImportHint')).toBeInTheDocument();
  });

  test('creating with no file staged creates a response blank with the chosen title + type', async () => {
    const user = userEvent.setup();
    createResponseMock.mockResolvedValue(createdResponse('post-9'));

    render(<DocumentContributionAddConnector {...baseProps} />);

    const titleInput = screen.getByLabelText('callout.documentNameLabel');
    await user.clear(titleInput);
    await user.type(titleInput, 'Meeting notes');

    // Choose "Presentation" so the type actually differs from the default.
    await user.click(screen.getByRole('radio', { name: 'callout.documentPresentation' }));

    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(1));
    expect(createResponseMock).toHaveBeenCalledWith(createInput('Meeting notes', DocType.OfficeSlides));
    // The upload path must NOT run on the blank-create path.
    expect(requestUploadMock).not.toHaveBeenCalled();
    expect(createDraftMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByTestId('document-editor')).toHaveTextContent('post-9');
    expect(reloadSpaceTreeMock).toHaveBeenCalledWith({
      include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'],
    });
  });

  test('defaults to a Text document with the fallback title when nothing is changed', async () => {
    const user = userEvent.setup();

    render(<DocumentContributionAddConnector {...baseProps} />);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(1));
    expect(createResponseMock).toHaveBeenCalledWith(createInput('callout.defaultDocumentName', DocType.OfficeText));
  });

  test('a spreadsheet card creates an OFFICE_SHEET blank', async () => {
    const user = userEvent.setup();

    render(<DocumentContributionAddConnector {...baseProps} />);
    await user.click(screen.getByRole('radio', { name: 'callout.documentSpreadsheet' }));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(1));
    expect(createResponseMock).toHaveBeenCalledWith(createInput('callout.defaultDocumentName', DocType.OfficeSheet));
  });

  test('a refused blank create goes to the Apollo error handler and keeps the dialog open', async () => {
    const user = userEvent.setup();
    const refusal = new ApolloError({ graphQLErrors: [new GraphQLError('forbidden')] });
    createResponseMock.mockRejectedValue(refusal);

    render(<DocumentContributionAddConnector {...baseProps} />);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(handleApolloErrorMock).toHaveBeenCalledWith(refusal));
    expect(baseProps.onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();
  });

  test('staging a file routes to the import (a draft of the space made from the file) instead of blank-create', async () => {
    const user = userEvent.setup();
    const file = docx('report.docx');

    render(<DocumentContributionAddConnector {...baseProps} />);
    // The dialog (and its file input) render into a Radix portal on document.body,
    // not the render container.
    await stageOneFile(user, file);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(1));
    expect(requestUploadMock).toHaveBeenCalledWith({
      variables: {
        owner: 'space-1',
        destination: 'attachment',
        mime: DOCX_MIME,
        size: file.size,
        displayName: 'report.docx',
      },
    });
    expect(fetchMock).toHaveBeenCalledWith('https://files.test/space-1', {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer token-report.docx',
        'Content-Type': DOCX_MIME,
        'Content-Disposition': "attachment; filename*=UTF-8''report.docx",
      },
      body: expect.objectContaining({ name: 'report.docx', size: file.size }),
    });
    expect(createDraftMock).toHaveBeenCalledWith({
      variables: {
        input: {
          parent: 'space-1',
          docType: DocType.OfficeText,
          draft: true,
          draftPurpose: DocDraftPurpose.CalloutDraft,
          file: 'file-report.docx',
          displayName: 'report',
        },
      },
    });
    expect(createResponseMock).toHaveBeenCalledWith(importInput('report', 'report.docx'));
  });

  test('a typed title names the imported document', async () => {
    const user = userEvent.setup();

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, docx('report.docx'));
    const titleInput = screen.getByLabelText('callout.documentNameLabel');
    await user.clear(titleInput);
    await user.type(titleInput, 'Quarterly');
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledWith(importInput('Quarterly', 'report.docx')));
    expect(createDraftMock.mock.calls[0][0].variables.input.displayName).toBe('Quarterly');
  });

  test('a staged file with an empty title still imports, named after the file', async () => {
    const user = userEvent.setup();

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, docx('report.docx'));

    // The user clears the default title after staging a file — the Create button
    // must stay enabled, and the document is named after the uploaded file.
    await user.clear(screen.getByLabelText('callout.documentNameLabel'));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(1));
    expect(createResponseMock).toHaveBeenCalledWith(importInput('report', 'report.docx'));
  });
});

describe('DocumentContributionAddConnector — one-file import outcomes', () => {
  test('a successful import opens the editor of the returned response post and reloads the tree', async () => {
    const user = userEvent.setup();
    createResponseMock.mockResolvedValue(createdResponse('post-42', 'doc-42'));

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, docx('report.docx'));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    expect(await screen.findByTestId('document-editor')).toHaveTextContent('post-42');
    expect(createResponseMock).toHaveBeenCalledWith(importInput('report', 'report.docx'));
    expect(reloadSpaceTreeMock).toHaveBeenCalledWith({
      include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'],
    });
    expect(baseProps.onOpenChange).toHaveBeenCalledWith(false);
  });

  test('a 415 upload refusal is notified as unsupported, opens no editor and keeps the file staged', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue({ ok: false, status: 415 });

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, docx('report.docx'));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'dialogs.create' })).toBeEnabled());
    expect(notifyMock).toHaveBeenCalledWith('callout.documentImportErrorUnsupported', 'error');
    expect(createDraftMock).not.toHaveBeenCalled();
    expect(createResponseMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();
    expect(baseProps.onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByText('report.docx')).toBeInTheDocument();
  });

  test('another upload failure notifies the generic import failure and keeps the dialog open', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, docx('report.docx'));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(notifyMock).toHaveBeenCalledWith('callout.documentImportFailed', 'error'));
    expect(logErrorMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();
    expect(baseProps.onOpenChange).not.toHaveBeenCalledWith(false);
  });

  test('a PDF is imported as an office file is: a draft of the space made from it, adopted by the response', async () => {
    const user = userEvent.setup();

    render(<DocumentContributionAddConnector {...baseProps} />);
    await stageOneFile(user, new File(['x'], 'scan.pdf', { type: 'application/pdf' }));
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledWith(importInput('scan', 'scan.pdf')));
    expect(requestUploadMock.mock.calls[0][0].variables).toMatchObject({ owner: 'space-1', mime: 'application/pdf' });
    expect(createDraftMock.mock.calls[0][0].variables.input).toMatchObject({ parent: 'space-1', docType: DocType.Pdf });
    expect(baseProps.onOpenChange).toHaveBeenCalledWith(false);
  });
});

type Deferred = { file: File; resolve: () => void; reject: (error: unknown) => void; fail: (status: number) => void };

/** Makes each content upload wait until the test settles it, and tracks how many run at once. */
const controlImports = () => {
  const calls: Deferred[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  fetchMock.mockImplementation(
    (_url: string, init: { body: File }) =>
      new Promise((resolve, reject) => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        const settle = () => {
          inFlight -= 1;
        };
        calls.push({
          file: init.body,
          resolve: () => {
            settle();
            resolve(published(init));
          },
          fail: status => {
            settle();
            resolve({ ok: false, status });
          },
          reject: error => {
            settle();
            reject(error);
          },
        });
      })
  );
  return { calls, maxInFlight: () => maxInFlight };
};

const pickFiles = (files: File[]) => {
  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(fileInput, { target: { files } });
};

const settleAll = async (calls: Deferred[], count: number, outcome: (index: number) => 'ok' | number | Error) => {
  for (let i = 0; i < count; i += 1) {
    await waitFor(() => expect(calls.length).toBeGreaterThan(i));
    const result = outcome(i);
    await act(async () => {
      if (result === 'ok') calls[i].resolve();
      else if (typeof result === 'number') calls[i].fail(result);
      else calls[i].reject(result);
    });
  }
};

const oversizedDocx = (name: string) => {
  const file = docx(name);
  Object.defineProperty(file, 'size', { value: 1024 * 1024 * 1024 });
  return file;
};

describe('DocumentContributionAddConnector — multi-file import', () => {
  test('several files replace the title and type cards with the staged list', () => {
    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([docx('a.docx'), docx('b.docx'), docx('c.docx')]);

    expect(screen.getByText('a.docx')).toBeInTheDocument();
    expect(screen.getByText('b.docx')).toBeInTheDocument();
    expect(screen.getByText('c.docx')).toBeInTheDocument();
    expect(screen.queryByLabelText('callout.documentNameLabel')).not.toBeInTheDocument();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  test('a batch of five imports at most three at once, then refreshes once, closes and opens no editor', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    const { calls, maxInFlight } = controlImports();
    const files = ['1', '2', '3', '4', '5'].map(n => docx(`doc-${n}.docx`));

    render(<DocumentContributionAddConnector {...baseProps} onCreated={onCreated} />);
    pickFiles(files);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await settleAll(calls, 5, () => 'ok');

    await waitFor(() => expect(baseProps.onOpenChange).toHaveBeenCalledWith(false));
    expect(maxInFlight()).toBe(3);
    expect(createResponseMock).toHaveBeenCalledTimes(5);
    // Each response adopts the draft made from its own file.
    expect(createResponseMock.mock.calls.map(([options]) => options)).toEqual(
      expect.arrayContaining(files.map(file => importInput(file.name.replace('.docx', ''), file.name)))
    );
    expect(calls.map(call => call.file.name).sort()).toEqual(files.map(file => file.name));
    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(reloadSpaceTreeMock).toHaveBeenCalledTimes(1);
    expect(reloadSpaceTreeMock).toHaveBeenCalledWith({
      include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'],
    });
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();
  });

  test('a partial failure keeps the created documents, lists only the failed file and can retry it', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    const { calls } = controlImports();

    render(<DocumentContributionAddConnector {...baseProps} onCreated={onCreated} />);
    pickFiles([docx('a.docx'), docx('b.docx'), docx('c.docx')]);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await settleAll(calls, 3, i => (i === 1 ? new Error('server down') : 'ok'));

    await waitFor(() => expect(reloadSpaceTreeMock).toHaveBeenCalledTimes(1));
    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(baseProps.onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.queryByText('a.docx')).not.toBeInTheDocument();
    expect(screen.queryByText('c.docx')).not.toBeInTheDocument();
    expect(screen.getByText('b.docx')).toBeInTheDocument();
    expect(screen.getByText('callout.documentImportFailed')).toBeInTheDocument();
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole('button', { name: 'dialogs.create' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await waitFor(() => expect(calls).toHaveLength(4));
    expect(calls[3].file.name).toBe('b.docx');
    await act(async () => calls[3].reject(new Error('still down')));
    expect(createResponseMock).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.getByRole('button', { name: 'dialogs.create' })).toBeEnabled());
    expect(screen.queryByTestId('document-editor')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'callout.documentImportRemoveFile' }));
    expect(screen.getByLabelText('callout.documentNameLabel')).toBeInTheDocument();
  });

  test('a rejected tree reload is caught', async () => {
    const user = userEvent.setup();
    reloadSpaceTreeMock.mockRejectedValue(new Error('refresh failed'));
    const { calls } = controlImports();

    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([docx('a.docx'), docx('b.docx')]);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await settleAll(calls, 2, () => 'ok');

    await waitFor(() => expect(baseProps.onOpenChange).toHaveBeenCalledWith(false));
    expect(reloadSpaceTreeMock).toHaveBeenCalledTimes(1);
  });

  test('26 files stage the first 25 and the notice names the 26th', () => {
    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles(Array.from({ length: 26 }, (_, i) => docx(`doc-${i + 1}.docx`)));

    expect(screen.getAllByRole('button', { name: 'callout.documentImportRemoveFile' })).toHaveLength(25);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('doc-26.docx');
    expect(notice).toHaveTextContent('fileSelection.reason.limit');
  });

  test('an unaccepted type and an oversized file are named while the valid file is staged', () => {
    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([new File(['x'], 'notes.txt'), oversizedDocx('huge.docx'), docx('fine.docx')]);

    expect(screen.getAllByRole('button', { name: 'callout.documentImportRemoveFile' })).toHaveLength(1);
    expect(screen.getByText('fine.docx')).toBeInTheDocument();
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('notes.txt');
    expect(notice).toHaveTextContent('fileSelection.reason.type');
    expect(notice).toHaveTextContent('huge.docx');
    expect(notice).toHaveTextContent('fileSelection.reason.size');
  });

  test('re-picking an all-rejected pair after dismissing the notice names them again', async () => {
    const user = userEvent.setup();
    const files = [oversizedDocx('huge-1.docx'), oversizedDocx('huge-2.docx')];
    render(<DocumentContributionAddConnector {...baseProps} />);
    const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;

    await user.upload(fileInput(), files);
    expect(screen.getByRole('status')).toHaveTextContent('huge-1.docx');
    await user.click(screen.getByRole('button', { name: 'fileSelection.dismiss' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    await user.upload(fileInput(), files);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('huge-1.docx');
    expect(notice).toHaveTextContent('huge-2.docx');
  });

  test.each([
    [415, 'callout.documentImportErrorUnsupported', 0],
    [500, 'callout.documentImportFailed', 1],
  ])(
    'a batch file whose upload is refused with HTTP %s is listed with %s and raises no toast',
    async (status, message, reports) => {
      const user = userEvent.setup();
      const { calls } = controlImports();

      render(<DocumentContributionAddConnector {...baseProps} />);
      pickFiles([docx('a.docx'), docx('b.docx')]);
      await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
      await settleAll(calls, 2, i => (i === 0 ? status : 'ok'));

      await waitFor(() => expect(screen.getByText(message)).toBeInTheDocument());
      expect(screen.getByText('a.docx')).toBeInTheDocument();
      expect(screen.queryByText('b.docx')).not.toBeInTheDocument();
      expect(screen.queryByText('callout.documentImportErrorTooLarge')).not.toBeInTheDocument();
      expect(notifyMock).not.toHaveBeenCalled();
      expect(logErrorMock).toHaveBeenCalledTimes(reports);
    }
  );

  test('a batch PDF is imported beside the office files', async () => {
    const user = userEvent.setup();
    const { calls } = controlImports();

    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([new File(['x'], 'scan.pdf', { type: 'application/pdf' }), docx('b.docx')]);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await settleAll(calls, 2, () => 'ok');

    await waitFor(() => expect(baseProps.onOpenChange).toHaveBeenCalledWith(false));
    expect(createResponseMock.mock.calls.map(([options]) => options)).toEqual(
      expect.arrayContaining([importInput('scan', 'scan.pdf'), importInput('b', 'b.docx')])
    );
    expect(notifyMock).not.toHaveBeenCalled();
  });

  test('a staged batch makes the dialog dirty, and reopening clears the batch and the notice', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([docx('a.docx'), docx('b.docx'), new File(['x'], 'notes.txt')]);

    await user.click(screen.getByRole('button', { name: 'dialogs.cancel' }));
    expect(baseProps.onOpenChange).not.toHaveBeenCalledWith(false);

    rerender(<DocumentContributionAddConnector {...baseProps} open={false} />);
    rerender(<DocumentContributionAddConnector {...baseProps} open={true} />);

    expect(screen.queryByText('a.docx')).not.toBeInTheDocument();
    expect(screen.queryByText('notes.txt')).not.toBeInTheDocument();
    expect(screen.getByLabelText('callout.documentNameLabel')).toBeInTheDocument();
  });

  test('a batch staged after the title was cleared enables Create and names each document after its file', async () => {
    const user = userEvent.setup();
    const files = [docx('a.docx'), docx('b.docx')];

    render(<DocumentContributionAddConnector {...baseProps} />);
    await user.clear(screen.getByLabelText('callout.documentNameLabel'));
    pickFiles(files);

    const create = screen.getByRole('button', { name: 'dialogs.create' });
    expect(create).toBeEnabled();
    await user.click(create);

    await waitFor(() => expect(createResponseMock).toHaveBeenCalledTimes(2));
    expect(createResponseMock.mock.calls.map(([options]) => options)).toEqual(
      expect.arrayContaining([importInput('a', 'a.docx'), importInput('b', 'b.docx')])
    );
  });

  test('failed imports raise no toast, are each named once in the staged list, and no left-out notice', async () => {
    const user = userEvent.setup();
    const { calls } = controlImports();

    render(<DocumentContributionAddConnector {...baseProps} />);
    pickFiles([docx('a.docx'), docx('b.docx')]);
    await user.click(screen.getByRole('button', { name: 'dialogs.create' }));
    await settleAll(calls, 2, () => new Error('nope'));

    await waitFor(() => expect(screen.getAllByText('callout.documentImportFailed')).toHaveLength(2));
    expect(screen.getAllByText('a.docx')).toHaveLength(1);
    expect(screen.getAllByText('b.docx')).toHaveLength(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(notifyMock).not.toHaveBeenCalled();
    // A failed upload creates no response, so there is nothing to reload.
    expect(reloadSpaceTreeMock).not.toHaveBeenCalled();
  });
});
