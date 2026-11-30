import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { MemoContributionCard } from '@/main/crdPages/space/callout/ContributionsPreviewConnector';
import { MemoFramingConnector } from '@/main/crdPages/space/callout/MemoFramingConnector';
import { rememberEditedMemoMarkdown, useMemoPreviewMarkdown } from './memoPreview';

const servePreview = (body: string, init: ResponseInit = { status: 200 }) => {
  const fetchMock = vi.fn(async () => new Response(body, init));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useMemoPreviewMarkdown', () => {
  it("reads the memo's collab-written .md preview file with the session", async () => {
    const fetchMock = servePreview('# From the preview file');
    const { result } = renderHook(() => useMemoPreviewMarkdown('memo-a', '/api/files/memo-a-preview'));
    await waitFor(() => expect(result.current).toBe('# From the preview file'));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/files/memo-a-preview',
      expect.objectContaining({ credentials: 'include' })
    );
  });

  it('fetches nothing for a memo without a preview file, and keeps the empty state', () => {
    const fetchMock = servePreview('unused');
    const { result } = renderHook(() => useMemoPreviewMarkdown('memo-b', undefined));
    expect(result.current).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a refused read', () => servePreview('forbidden', { status: 403 })],
    [
      'a network failure',
      () =>
        vi.stubGlobal(
          'fetch',
          vi.fn(async () => Promise.reject(new TypeError('offline')))
        ),
    ],
  ])('keeps the empty state on %s, with nothing logged', async (_, failing) => {
    const consoleError = vi.spyOn(console, 'error');
    failing();
    const { result } = renderHook(() => useMemoPreviewMarkdown('memo-c', '/api/files/memo-c-preview'));
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    await act(async () => undefined);
    expect(result.current).toBeUndefined();
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe('memo cards after the editor closes', () => {
  it('the framing memo shows the edited text on the same page, without another read', async () => {
    const fetchMock = servePreview('Before the edit');
    const callout = { framing: { memo: { id: 'memo-framing', previewUrl: '/api/files/memo-framing-preview' } } };
    render(
      <MemoFramingConnector callout={callout as unknown as CalloutDetailsModelExtended} onOpen={() => undefined} />
    );
    expect(await screen.findByText('Before the edit')).toBeTruthy();

    act(() => rememberEditedMemoMarkdown('memo-framing', 'After the edit'));
    expect(await screen.findByText('After the edit')).toBeTruthy();
    expect(screen.queryByText('Before the edit')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('a contribution memo card shows the edited text on the same page, and its empty state before any preview', async () => {
    const fetchMock = servePreview('unused');
    render(<MemoContributionCard title="Notes" memoId="memo-contribution" previewUrl={undefined} />);
    expect(screen.queryByText('Edited contribution')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => rememberEditedMemoMarkdown('memo-contribution', 'Edited contribution'));
    expect(await screen.findByText('Edited contribution')).toBeTruthy();
  });

  it('hands over to the server preview once a fresh one is served, so the local text never hides it', async () => {
    const fetchMock = vi.fn(
      async (url: string) => new Response(url.endsWith('v2') ? 'From the fresh file' : 'From the old file')
    );
    vi.stubGlobal('fetch', fetchMock);
    const { result, rerender } = renderHook(({ url }) => useMemoPreviewMarkdown('memo-fresh', url), {
      initialProps: { url: '/api/files/memo-fresh-v1' },
    });
    await waitFor(() => expect(result.current).toBe('From the old file'));

    act(() => rememberEditedMemoMarkdown('memo-fresh', 'Local edit'));
    expect(result.current).toBe('Local edit');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    rerender({ url: '/api/files/memo-fresh-v2' });
    await waitFor(() => expect(result.current).toBe('From the fresh file'));
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/files/memo-fresh-v2',
      expect.objectContaining({ credentials: 'include' })
    );
  });

  it('hands over to the overwritten preview file at the same id on the next read, and keeps the edit while it is unchanged', async () => {
    let body = 'Published before the edit';
    const fetchMock = vi.fn(async () => new Response(body));
    vi.stubGlobal('fetch', fetchMock);
    const url = '/api/files/memo-stable-preview';
    const first = renderHook(() => useMemoPreviewMarkdown('memo-stable', url));
    await waitFor(() => expect(first.result.current).toBe('Published before the edit'));
    act(() => rememberEditedMemoMarkdown('memo-stable', 'Local edit'));
    expect(first.result.current).toBe('Local edit');
    first.unmount();

    const notYetPublished = renderHook(() => useMemoPreviewMarkdown('memo-stable', url));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await act(async () => undefined);
    expect(notYetPublished.result.current).toBe('Local edit');
    notYetPublished.unmount();

    body = 'Published by the collab service';
    const overwritten = renderHook(() => useMemoPreviewMarkdown('memo-stable', url));
    await waitFor(() => expect(overwritten.result.current).toBe('Published by the collab service'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
