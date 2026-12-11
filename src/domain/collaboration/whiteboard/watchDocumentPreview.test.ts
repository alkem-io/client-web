import { ApolloClient, gql } from '@apollo/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { fileVersions } from '@/core/apollo/v2/fileVersions';
import { fileImageSize } from '@/crd/lib/utils';
import { PREVIEW_POLL_ATTEMPTS, PREVIEW_POLL_MS, watchDocumentPreview } from './watchDocumentPreview';

const PREVIEW = '/api/files/01a264ee-a878-700a-8557-cd295c19cab9';
const READ = gql`
  query Card {
    node(id: "doc") {
      id
      ... on Document {
        preview {
          url
        }
      }
    }
  }
`;
const document = (url: string | null) => ({
  data: { node: { __typename: 'Document', id: 'doc', preview: url ? { __typename: 'File', url } : null } },
});
const picture = (etag: string) => ({ ok: true, headers: new Headers({ etag }), body: null }) as Response;

describe('watchDocumentPreview', () => {
  let client: ApolloClient<object>;
  const shownOnTheCard = () => {
    const node = client.readQuery<{ node: { preview: { url: string } | null } }>({ query: READ })?.node;
    return fileImageSize(node?.preview?.url, 'card');
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fileVersions({});
    vi.stubGlobal('fetch', vi.fn());
    client = new ApolloClient({ cache: createV2Cache() });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('gives a picture replaced at the same address a new address once its content changes', async () => {
    client.writeQuery({ query: READ, data: document(PREVIEW).data });
    const query = vi.spyOn(client, 'query').mockResolvedValue(document(PREVIEW) as never);
    vi.mocked(fetch)
      .mockResolvedValueOnce(picture('"old"'))
      .mockResolvedValueOnce(picture('"old"'))
      .mockResolvedValue(picture('"new"'));

    const watching = watchDocumentPreview(client, 'doc');
    await vi.advanceTimersByTimeAsync(PREVIEW_POLL_MS);
    expect(shownOnTheCard()).toBe(`${PREVIEW}?size=card`);
    await vi.advanceTimersByTimeAsync(PREVIEW_POLL_MS);
    await watching;

    expect(shownOnTheCard()).toMatch(new RegExp(`^${PREVIEW}\\?size=card&v=[0-9a-z]+$`));
    expect(query).toHaveBeenCalledTimes(3);
    expect(fetch).toHaveBeenCalledWith(PREVIEW, { cache: 'no-cache', credentials: 'include' });
  });

  it('waits for the first picture of a document that had none', async () => {
    const query = vi
      .spyOn(client, 'query')
      .mockResolvedValueOnce(document(null) as never)
      .mockResolvedValue(document(PREVIEW) as never);
    vi.mocked(fetch).mockResolvedValue(picture('"first"'));

    const watching = watchDocumentPreview(client, 'doc');
    await vi.advanceTimersByTimeAsync(PREVIEW_POLL_MS);
    await watching;

    expect(query).toHaveBeenCalledTimes(2);
    expect(Object.keys(fileVersions())).toEqual([PREVIEW]);
  });

  it('stops after the last attempt and still reloads the picture it saw', async () => {
    const query = vi.spyOn(client, 'query').mockResolvedValue(document(PREVIEW) as never);
    vi.mocked(fetch).mockResolvedValue(picture('"same"'));

    const watching = watchDocumentPreview(client, 'doc');
    await vi.advanceTimersByTimeAsync(PREVIEW_POLL_MS * PREVIEW_POLL_ATTEMPTS);
    await watching;

    expect(query).toHaveBeenCalledTimes(PREVIEW_POLL_ATTEMPTS + 1);
    expect(Object.keys(fileVersions())).toEqual([PREVIEW]);
  });
});
