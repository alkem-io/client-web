import { ApolloClient, ApolloError, ApolloLink, InMemoryCache, Observable } from '@apollo/client';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  PostDetailDocument,
  SpacePostResponsesDocument,
  SpaceTreeDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { LinkContributionDialog as LinkContributionDialogType } from '@/crd/components/contribution/LinkContributionDialog';
import { linkResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import { LinkContributionAddConnector } from './LinkContributionAddConnector';

const uploadFileMock = vi.hoisted(() => vi.fn());
const createLinkMock = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useRequestVisualUploadMutation: () => [uploadFileMock],
  // A link response is a createPost under the callout (legacy createLinkOnCallout).
  useCalloutCreateResponseMutation: () => [createLinkMock],
}));
vi.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }), Trans: () => null };
});

const refetchQueriesMock = vi.hoisted(() => vi.fn());
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({ refetchQueries: refetchQueriesMock }),
}));

const notifyMock = vi.fn();
// The native client has no global error link: the upload reports a failure once through the Apollo handler.
const handleErrorMock = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/hooks/useApolloErrorHandler')>()),
  useApolloErrorHandler: () => handleErrorMock,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notifyMock,
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: React.ReactNode }) => children,
  useStorageConfigContext: () => ({
    storageBucketId: '',
    nativeOwner: 'callout-1',
    allowedMimeTypes: [],
    maxFileSize: 0,
    canUpload: true,
  }),
}));

vi.mock('./LinkTermsHelper', () => ({ LinkTermsHelper: () => null }));

type DialogProps = ComponentProps<typeof LinkContributionDialogType> & { mode: 'create' };
let dialogProps: DialogProps | undefined;
vi.mock('@/crd/components/contribution/LinkContributionDialog', async importOriginal => {
  const actual = await importOriginal<typeof import('@/crd/components/contribution/LinkContributionDialog')>();
  return {
    ...actual,
    LinkContributionDialog: (props: DialogProps) => {
      dialogProps = props;
      return <actual.LinkContributionDialog {...props} />;
    },
  };
});

// Each upload grant's PUT answers a new published file (server cmd/file/upload.go).
let uploadCount = 0;
const uploadGrant = { data: { requestUpload: { token: 'tok', url: '/api/storage/bucket/files' } } };
const fetchMock = vi.fn(async () => {
  uploadCount += 1;
  return { ok: true, json: async () => ({ id: `doc-${uploadCount}` }) };
});
const uploadSucceeds = () => uploadFileMock.mockResolvedValue(uploadGrant);

const fileInputs = () => Array.from(document.querySelectorAll('input[type="file"]')) as HTMLInputElement[];
const pickOne = async (input: HTMLInputElement, name: string) => {
  await act(async () => {
    fireEvent.change(input, { target: { files: [new File(['x'], name)] } });
  });
};
const urlInputs = () => screen.getAllByLabelText('callout.linkUrlLabel') as HTMLInputElement[];

const renderConnector = () => {
  const onOpenChange = vi.fn();
  const onCreated = vi.fn();
  render(
    <LinkContributionAddConnector calloutId="callout-1" open={true} onOpenChange={onOpenChange} onCreated={onCreated} />
  );
  return { onOpenChange, onCreated };
};

const discard = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'dialogs.cancel' }));
  await user.click(await screen.findByRole('button', { name: 'dialogs.discardChanges.confirm' }));
};

const rows = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ url: `https://l/${i}`, displayName: `Link ${i}`, description: '' }));

// "Add another" scrolls the new row into view; jsdom has no layout.
Element.prototype.scrollIntoView = vi.fn();

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  vi.clearAllMocks();
  uploadFileMock.mockReset();
  createLinkMock.mockReset();
  refetchQueriesMock.mockReset();
  vi.unstubAllGlobals();
  dialogProps = undefined;
});

describe('LinkContributionAddConnector — the client deletes no upload', () => {
  test('removing a row that holds an upload sends no deleteDocument', async () => {
    const user = userEvent.setup();
    uploadSucceeds();
    renderConnector();

    await user.click(screen.getByRole('button', { name: 'callout.linkAddAnother' }));
    await pickOne(fileInputs()[1], 'second.pdf');
    await waitFor(() => expect(urlInputs()[1].value).toMatch(/^\/api\/files\//));
    await user.click(screen.getAllByRole('button', { name: 'callout.linkRemoveRow' })[1]);

    expect(urlInputs()).toHaveLength(1);
  });

  test('replacing a row file by a second pick sends no deleteDocument', async () => {
    uploadSucceeds();
    renderConnector();

    await pickOne(fileInputs()[0], 'first.pdf');
    await waitFor(() => expect(urlInputs()[0].value).toMatch(/^\/api\/files\//));
    const firstUrl = urlInputs()[0].value;
    await pickOne(fileInputs()[0], 'second.pdf');
    await waitFor(() => expect(urlInputs()[0].value).not.toBe(firstUrl));
  });

  test('cancelling after an upload sends no deleteDocument', async () => {
    const user = userEvent.setup();
    uploadSucceeds();
    const { onOpenChange } = renderConnector();

    await pickOne(fileInputs()[0], 'first.pdf');
    await waitFor(() => expect(urlInputs()[0].value).toMatch(/^\/api\/files\//));
    await discard(user);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('a URL variant kept in one row and the upload removed in another sends no deleteDocument', async () => {
    const user = userEvent.setup();
    uploadSucceeds();
    renderConnector();

    await user.click(screen.getByRole('button', { name: 'callout.linkAddAnother' }));
    await pickOne(fileInputs()[1], 'shared.pdf');
    await waitFor(() => expect(urlInputs()[1].value).toMatch(/^\/api\/files\//));
    const uploadedUrl = urlInputs()[1].value;
    await user.clear(urlInputs()[0]);
    await user.type(urlInputs()[0], `${uploadedUrl}#page=2`);
    await user.click(screen.getAllByRole('button', { name: 'callout.linkRemoveRow' })[1]);
    await discard(user);
  });

  test("a refused one-file upload shows the server's reason once", async () => {
    const failure = new ApolloError({ graphQLErrors: [{ message: 'refused' }] });
    handleErrorMock.mockClear();
    uploadFileMock.mockRejectedValue(failure);
    renderConnector();

    await pickOne(fileInputs()[0], 'first.pdf');
    await waitFor(() => expect(uploadFileMock).toHaveBeenCalledTimes(1));

    expect(notifyMock).not.toHaveBeenCalledWith(expect.anything(), 'error');
    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(failure);
    expect(urlInputs()[0]).toHaveValue('');
  });
});

describe('LinkContributionAddConnector — creating the links', () => {
  const linkUri = (options: { variables: { input: { blueprint: { links: { uri: string }[] } } } }) =>
    options.variables.input.blueprint.links[0].uri;

  test('one link response per row under the callout, with the link’s uri, title and description', async () => {
    createLinkMock.mockResolvedValue({});
    refetchQueriesMock.mockResolvedValue([]);
    renderConnector();

    await act(async () => {
      await dialogProps?.onSubmit([
        { url: 'https://a', displayName: 'A', description: 'about a' },
        { url: 'https://b', displayName: 'B', description: '' },
      ]);
    });

    expect(createLinkMock.mock.calls).toEqual([
      [
        {
          variables: {
            input: {
              parent: 'callout-1',
              blueprint: linkResponseBlueprint({ uri: 'https://a', title: 'A', description: 'about a' }),
            },
          },
        },
      ],
      [
        {
          variables: {
            input: { parent: 'callout-1', blueprint: linkResponseBlueprint({ uri: 'https://b', title: 'B' }) },
          },
        },
      ],
    ]);
    expect(createLinkMock.mock.calls[0][0].variables.input.blueprint.links).toEqual([
      { owner: 'p', role: 'item', uri: 'https://a', title: 'A', description: 'about a' },
    ]);
  });

  test('the list refreshes once, after every row settled, then the dialog closes', async () => {
    const order: string[] = [];
    const settles: Array<() => void> = [];
    createLinkMock.mockImplementation(
      () =>
        new Promise(resolve => {
          settles.push(() => {
            order.push('created');
            resolve({});
          });
        })
    );
    refetchQueriesMock.mockImplementation(async () => {
      order.push('refresh');
      return [];
    });
    const { onOpenChange, onCreated } = renderConnector();
    onOpenChange.mockImplementation(() => order.push('close'));
    onCreated.mockImplementation(() => order.push('created-callback'));

    let submission: unknown;
    act(() => {
      submission = dialogProps?.onSubmit(rows(4));
    });
    await act(async () => settles[3]());
    expect(refetchQueriesMock).not.toHaveBeenCalled();
    await act(async () => {
      settles[0]();
      settles[2]();
    });
    expect(refetchQueriesMock).not.toHaveBeenCalled();
    await act(async () => {
      settles[1]();
      await submission;
    });

    expect(refetchQueriesMock).toHaveBeenCalledTimes(1);
    // The list on screen reads `SpacePostResponses` and its "Contributions (n)" count reads `PostDetail`: without
    // them a new link stays invisible until a reload.
    expect(refetchQueriesMock).toHaveBeenCalledWith(
      expect.objectContaining({ include: ['SpaceTree', 'SpacePostResponses', 'PostDetail'] })
    );
    expect(order).toEqual(['created', 'created', 'created', 'created', 'refresh', 'close', 'created-callback']);
  });

  test("the refresh re-reads this callout's list and count, and no other callout's", async () => {
    const requests: string[] = [];
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        ({ operationName, variables }) =>
          new Observable(observer => {
            requests.push(`${operationName}:${variables.post ?? variables.id ?? variables.space}`);
            observer.next({ data: { post: null, tree: null } });
            observer.complete();
          })
      ),
    });
    // Each card scrolled into view keeps these two queries active; so does the open space tree.
    const watched = [
      client.watchQuery({ query: PostDetailDocument, variables: { id: 'callout-1' } }),
      client.watchQuery({ query: PostDetailDocument, variables: { id: 'callout-2' } }),
      client.watchQuery({ query: SpacePostResponsesDocument, variables: { post: 'callout-1', first: 4 } }),
      client.watchQuery({ query: SpacePostResponsesDocument, variables: { post: 'callout-2', first: 4 } }),
      client.watchQuery({ query: SpaceTreeDocument, variables: { space: 'space-1', treeFirst: 10 } }),
    ].map(query => query.subscribe({}));
    await waitFor(() => expect(requests).toHaveLength(5));
    requests.length = 0;
    createLinkMock.mockResolvedValue({});
    refetchQueriesMock.mockImplementation(options => client.refetchQueries(options));
    const { onOpenChange } = renderConnector();

    await act(async () => {
      await dialogProps?.onSubmit(rows(1));
    });

    expect(requests.sort()).toEqual(['PostDetail:callout-1', 'SpacePostResponses:callout-1', 'SpaceTree:space-1']);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    for (const subscription of watched) subscription.unsubscribe();
  });

  test('a failed row still refreshes once, reports its index, keeps the dialog open and skips onCreated', async () => {
    createLinkMock.mockImplementation(options =>
      linkUri(options) === 'https://l/1' ? Promise.reject(new Error('row 2 failed')) : Promise.resolve({})
    );
    refetchQueriesMock.mockRejectedValue(new Error('refresh failed'));
    const { onOpenChange, onCreated } = renderConnector();

    await act(async () => {
      await expect(dialogProps?.onSubmit(rows(4))).resolves.toEqual([1]);
    });

    expect(createLinkMock).toHaveBeenCalledTimes(4);
    expect(refetchQueriesMock).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(onCreated).not.toHaveBeenCalled();
  });

  test('several failed rows raise one notification and no per-row error', async () => {
    createLinkMock.mockImplementation(options =>
      linkUri(options) === 'https://l/0' ? Promise.resolve({}) : Promise.reject(new Error('failed'))
    );
    refetchQueriesMock.mockResolvedValue([]);
    renderConnector();

    await act(async () => {
      await expect(dialogProps?.onSubmit(rows(3))).resolves.toEqual([1, 2]);
    });

    expect(notifyMock).toHaveBeenCalledTimes(1);
    expect(notifyMock).toHaveBeenCalledWith('callout.linksCreateFailed', 'error');
    expect(handleErrorMock).not.toHaveBeenCalled();
  });

  test("one failed row shows the server's reason once and raises no notification of its own", async () => {
    const failure = new ApolloError({ graphQLErrors: [{ message: 'refused' }] });
    createLinkMock.mockRejectedValue(failure);
    renderConnector();

    await act(async () => {
      await expect(dialogProps?.onSubmit(rows(1))).resolves.toEqual([0]);
    });

    expect(handleErrorMock).toHaveBeenCalledExactlyOnceWith(failure);
    expect(notifyMock).not.toHaveBeenCalled();
  });

  test('after a partial failure only the failed rows stay, so a retry creates no link twice', async () => {
    const user = userEvent.setup();
    let secondRowFails = true;
    createLinkMock.mockImplementation(options =>
      linkUri(options) === 'https://b' && secondRowFails ? Promise.reject(new Error('failed')) : Promise.resolve({})
    );
    refetchQueriesMock.mockResolvedValue([]);
    const { onOpenChange, onCreated } = renderConnector();

    await user.click(screen.getByRole('button', { name: 'callout.linkAddAnother' }));
    await user.type(urlInputs()[0], 'https://a');
    await user.type(urlInputs()[1], 'https://b');
    await user.click(screen.getByRole('button', { name: 'callout.linkCreate' }));

    await waitFor(() => expect(urlInputs()).toHaveLength(1));
    expect(urlInputs()[0]).toHaveValue('https://b');
    expect(notifyMock).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    secondRowFails = false;
    await user.click(screen.getByRole('button', { name: 'callout.linkCreate' }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(createLinkMock.mock.calls.map(([options]) => linkUri(options))).toEqual([
      'https://a',
      'https://b',
      'https://b',
    ]);
    expect(onCreated).toHaveBeenCalledTimes(1);
  });
});
