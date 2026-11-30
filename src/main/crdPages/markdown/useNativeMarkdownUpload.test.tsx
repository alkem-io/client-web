import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation } from '@apollo/client';
import { render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Editor } from '@tiptap/react';
import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { Awareness } from 'y-protocols/awareness';
import { Doc, XmlElement } from 'yjs';
import { CollaborativeMarkdownEditor } from '@/crd/forms/markdown/CollaborativeMarkdownEditor';
import type { CollabProviderLike, YDocLike } from '@/crd/forms/markdown/collabProviderTypes';
import { htmlToMarkdown } from '@/crd/forms/markdown/markdownConverter';
import { CroppedMarkdown } from '@/crd/primitives/croppedMarkdown';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ integration: { iframeAllowedUrls: [] } }),
}));

import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useNativeMarkdownUpload } from './useNativeMarkdownUpload';

const setup = () => {
  const operations: Operation[] = [];
  const link = new ApolloLink(
    operation =>
      new Observable(observer => {
        operations.push(operation);
        observer.next({
          data: {
            requestUpload: { __typename: 'UploadToken', token: 'tok', url: 'https://files.test/api/storage/b/files' },
          },
        });
        observer.complete();
      })
  );
  const client = new ApolloClient({ cache: createV2Cache(), link });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return { operations, wrapper };
};

describe('useNativeMarkdownUpload', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uploads an inline image with an inline grant on the owner and inserts its /api/files URL', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ id: 'file-9', mime: 'image/png', size: 2, reused: false })));
    vi.stubGlobal('fetch', fetchMock);
    const { operations, wrapper } = setup();
    const { result } = renderHook(() => useNativeMarkdownUpload('space-1'), { wrapper });

    const url = await result.current.onImageUpload(new File(['ab'], 'pic.png', { type: 'image/png' }));

    expect(operations[0].variables).toEqual({ owner: 'space-1', mime: 'image/png', size: 2, destination: 'inline' });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok');
    expect(url).toBe('/api/files/file-9');
  });

  it('rejects with the upload-error text when the upload is refused', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    const { wrapper } = setup();
    const { result } = renderHook(() => useNativeMarkdownUpload('space-1'), { wrapper });
    await expect(result.current.onImageUpload(new File(['x'], 'p.png', { type: 'image/png' }))).rejects.toThrow(
      'components.file-upload.file-upload-error'
    );
  });

  it('attaches a memo upload to the memo and stores its UUID while the image displays', async () => {
    const memoId = '65af02ad-4d8a-41d5-a1f0-b8ca5ce45eb0';
    const fileId = '77cbebd8-9021-77d2-a46c-81f3d85faa31';
    const externalUrl = 'https://images.example.com/older.png';
    const uploadedUrl = `/api/files/${fileId}`;
    const doc = new Doc();
    const awareness = new Awareness(doc);
    onTestFinished(() => {
      awareness.destroy();
      doc.destroy();
    });
    const oldImage = new XmlElement('image');
    oldImage.setAttribute('src', externalUrl);
    oldImage.setAttribute('alt', 'Older image');
    const paragraph = new XmlElement('paragraph');
    paragraph.insert(0, [oldImage]);
    doc.getXmlFragment('default').insert(0, [paragraph]);

    const provider: CollabProviderLike = {
      awareness,
      status: 'connected',
      on: vi.fn(),
      off: vi.fn(),
      destroy: vi.fn(),
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: fileId })));
    vi.stubGlobal('fetch', fetchMock);
    const ready = vi.fn<(editor: Editor) => void>();
    const { operations, wrapper } = setup();

    function MemoEditor() {
      const { uploadImage } = useNativeMarkdownUpload(memoId);
      return (
        <CollaborativeMarkdownEditor
          ydoc={doc as unknown as YDocLike}
          provider={provider}
          user={{ name: 'Memo author', color: '#0284c7' }}
          onReady={ready}
          onImageUpload={uploadImage}
        />
      );
    }

    const editor = render(<MemoEditor />, { wrapper });
    expect(await screen.findByRole('img', { name: 'Older image' })).toHaveAttribute('src', externalUrl);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'editor.image.insert' }));
    const dialog = await screen.findByRole('dialog');
    const upload = dialog.querySelector<HTMLInputElement>('input[type=file]');
    if (!upload) throw new Error('Missing memo image input');
    const file = new File(['png'], 'memo.png', { type: 'image/png' });
    await user.upload(upload, file);
    expect(await within(dialog).findByDisplayValue(uploadedUrl)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('editor.image.alt'), 'Uploaded memo image');
    await user.click(within(dialog).getByRole('button', { name: 'editor.insert' }));

    expect(operations[0].variables).toEqual({
      owner: memoId,
      mime: 'image/png',
      size: file.size,
      destination: 'inline',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('img', { name: 'Uploaded memo image' })).toHaveAttribute('src', uploadedUrl);
    const saved = doc.getXmlFragment('default').toJSON();
    expect(saved).toContain(`src="${fileId}"`);
    expect(saved).toContain(`src="${externalUrl}"`);
    expect(saved).not.toContain(uploadedUrl);

    const markdown = await htmlToMarkdown(ready.mock.lastCall?.[0].getHTML() ?? '');
    editor.unmount();
    render(<CroppedMarkdown content={markdown} />);
    expect(screen.getByRole('img', { name: 'Uploaded memo image' })).toHaveAttribute('src', uploadedUrl);
    expect(screen.getByRole('img', { name: 'Older image' })).toHaveAttribute('src', externalUrl);
  });
});
