/**
 * The embed dialog must refuse what the reader strips. `MarkdownContent` drops
 * every iframe whose origin is not in the platform allow-list, so an embed
 * accepted here against an empty list showed in the editor and was gone from
 * the saved description.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { type Editor, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import i18n from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Iframe } from './extensions/iframe/Iframe';
import { ToolbarEmbedDialog } from './ToolbarEmbedDialog';

const EMBED_CODE = '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="560" height="315"></iframe>';

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    resources: {
      en: {
        'crd-markdown': {
          editor: {
            cancel: 'Cancel',
            insert: 'Insert',
            'embed.insert': 'Insert embed',
            'embed.dialogTitle': 'Embed',
            'embed.placeholder': 'Paste',
            'embed.codeLabel': 'Embed code',
            'embed.invalid': 'Invalid or unsupported embed',
          },
        },
      },
    },
  });
});

// Module-level capture cell, written from `onCreate`: react-compiler forbids
// mutating props inside a component.
let capturedEditor: Editor | null = null;
const captureEditor = (e: Editor | null) => {
  capturedEditor = e;
};
const editorHtml = () => capturedEditor?.getHTML() ?? '';

function Wrapper({ iframeAllowedUrls, onError }: { iframeAllowedUrls?: string[]; onError: (m: string) => void }) {
  const editor = useEditor({
    extensions: [StarterKit, Iframe],
    content: '',
    onCreate({ editor: created }) {
      captureEditor(created);
    },
  });
  if (!editor) return null;
  return (
    <I18nextProvider i18n={i18n}>
      <ToolbarEmbedDialog editor={editor} iframeAllowedUrls={iframeAllowedUrls} onError={onError} />
    </I18nextProvider>
  );
}

const insertEmbed = async (iframeAllowedUrls: string[] | undefined) => {
  captureEditor(null);
  const onError = vi.fn();
  render(<Wrapper iframeAllowedUrls={iframeAllowedUrls} onError={onError} />);
  await act(async () => {});
  fireEvent.click(screen.getByLabelText('Insert embed'));
  fireEvent.change(screen.getByLabelText('Embed code'), { target: { value: EMBED_CODE } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }));
  });
  return { onError, html: editorHtml() };
};

describe('ToolbarEmbedDialog origin check', () => {
  it('refuses an embed when the allow-list is empty', async () => {
    const { onError, html } = await insertEmbed([]);
    expect(onError).toHaveBeenCalledWith('Invalid or unsupported embed');
    expect(html).not.toContain('<iframe');
  });

  it('refuses an embed whose origin is not in the allow-list', async () => {
    const { onError, html } = await insertEmbed(['https://player.vimeo.com']);
    expect(onError).toHaveBeenCalledWith('Invalid or unsupported embed');
    expect(html).not.toContain('<iframe');
  });

  it('inserts an embed whose origin is in the allow-list', async () => {
    const { onError, html } = await insertEmbed(['https://www.youtube.com']);
    expect(onError).not.toHaveBeenCalled();
    expect(html).toContain('src="https://www.youtube.com/embed/dQw4w9WgXcQ"');
  });
});
