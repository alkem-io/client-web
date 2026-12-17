import { type EditorOptions, type Extensions, mergeAttributes } from '@tiptap/core';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCaret from '@tiptap/extension-collaboration-caret';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Table } from '@tiptap/extension-table';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableRow } from '@tiptap/extension-table-row';
import { Fragment, type Node as ProseMirrorNode, Slice } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';
import StarterKit from '@tiptap/starter-kit';
import type { CollabProviderLike, YDocLike } from './collabProviderTypes';
import { Iframe } from './extensions/iframe/Iframe';
import { fileImageSource } from './fileImageSource';

export type AttachImageSource = (source: string) => Promise<string> | undefined;

type SharedConfig = {
  disabled?: boolean;
  ariaLabel?: string;
  /**
   * Optional uploader for pasted/dropped image files. When provided, image files
   * in clipboard or drag-drop payloads are uploaded via this callback and the
   * returned file reference is inserted as `<img src>` — bypassing the data-URL path that
   * the markdown sanitizer would later strip on round-trip.
   */
  onImageUpload?: (file: File) => Promise<string>;
  /** Called with a user-facing error message when an image upload fails. */
  onError?: (message: string) => void;
};

type NonCollabConfig = SharedConfig & {
  collaborative: false;
};

type CollabConfig = SharedConfig & {
  collaborative: true;
  attachImageSource?: AttachImageSource;
  ydoc: YDocLike;
  provider: CollabProviderLike;
  user: { name: string; color: string };
};

type BuildConfig = NonCollabConfig | CollabConfig;

const CollaborativeImage = Image.extend({
  renderHTML({ HTMLAttributes }) {
    const { src } = HTMLAttributes;
    return [
      'img',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        src: typeof src === 'string' ? fileImageSource(src) : src,
      }),
    ];
  },
});

const isImageFile = (item: DataTransferItem) => item.kind === 'file' && item.type.startsWith('image/');

function createImagePasteHandler(
  onImageUpload?: (file: File) => Promise<string>,
  attachImageSource?: AttachImageSource,
  onError?: (message: string) => void
) {
  const insertAt = async (view: EditorView, files: File[], startPos: number) => {
    if (!onImageUpload) return;
    let pos = startPos;
    for (const file of files) {
      if (view.isDestroyed || !view.editable) return;
      try {
        const source = await onImageUpload(file);
        if (view.isDestroyed || !view.editable) return;
        const { schema } = view.state;
        const node = schema.nodes.image?.create({ src: source, alt: file.name });
        if (!node) continue;
        const tr = view.state.tr.insert(pos, node);
        view.dispatch(tr);
        pos += node.nodeSize;
      } catch (err) {
        onError?.(err instanceof Error ? err.message : 'Image upload failed');
      }
    }
  };

  const handlePaste = (view: EditorView, event: ClipboardEvent, slice: Slice): boolean => {
    if (onImageUpload) {
      const files = Array.from(event.clipboardData?.items ?? [])
        .filter(isImageFile)
        .flatMap(item => item.getAsFile() ?? []);
      if (files.length > 0) {
        event.preventDefault();
        void insertAt(view, files, view.state.selection.from);
        return true;
      }
    }
    if (!attachImageSource) return false;

    const attachments: Promise<readonly [ProseMirrorNode, string]>[] = [];
    slice.content.descendants(node => {
      if (node.type.name !== 'image' || typeof node.attrs.src !== 'string') return;
      const attachment = attachImageSource(node.attrs.src);
      if (attachment) attachments.push(attachment.then(src => [node, src] as const));
    });
    if (attachments.length === 0) return false;
    event.preventDefault();
    void Promise.all(attachments)
      .then(entries => {
        if (view.isDestroyed || !view.editable) return;
        const sources = new Map(entries);
        const replaceImages = (fragment: Fragment): Fragment => {
          const nodes: ProseMirrorNode[] = [];
          fragment.forEach(node => {
            const src = sources.get(node);
            nodes.push(
              src
                ? node.type.create({ ...node.attrs, src }, node.content, node.marks)
                : node.isLeaf
                  ? node
                  : node.copy(replaceImages(node.content))
            );
          });
          return Fragment.fromArray(nodes);
        };
        const attached = new Slice(replaceImages(slice.content), slice.openStart, slice.openEnd);
        view.dispatch(view.state.tr.replaceSelection(attached).scrollIntoView());
      })
      .catch(err => onError?.(err instanceof Error ? err.message : 'Image upload failed'));
    return true;
  };

  const handleDrop = (view: EditorView, event: DragEvent): boolean => {
    const files = event.dataTransfer?.files;
    if (!onImageUpload || !files || files.length === 0) return false;
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return false;
    event.preventDefault();
    const dropPos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.from;
    void insertAt(view, imageFiles, dropPos);
    return true;
  };

  return { handlePaste, handleDrop };
}

/**
 * Mirrors the Tiptap extension list used by the MUI `useEditorConfig` hook
 * (src/core/ui/forms/MarkdownInput/hooks/useEditorConfig.ts) so both editors
 * round-trip identical HTML.
 *
 * Collaborative mode disables StarterKit's undo/redo (Yjs owns history) and
 * appends Collaboration + CollaborationCaret. The `ydoc` and `provider` are
 * opaque from CRD's perspective (see collabProviderTypes.ts) — the `as never`
 * casts bridge CRD's opaque shapes to Tiptap's concrete Yjs/provider types
 * at the single point where both sides meet.
 */
export function buildCrdMarkdownExtensions(config: BuildConfig): Partial<EditorOptions> {
  const { collaborative, disabled = false, ariaLabel = 'Markdown editor', onImageUpload, onError } = config;

  const extensions: Extensions = [
    StarterKit.configure({
      link: false,
      undoRedo: collaborative ? false : undefined,
    }),
    (collaborative ? CollaborativeImage : Image).configure({ inline: true }),
    Link.configure({ openOnClick: false }),
    Highlight,
    Iframe,
    Table,
    TableRow,
    TableHeader,
    TableCell,
  ];

  if (collaborative) {
    // Opaque → concrete boundary: CRD never imports `yjs` or the collab provider.
    extensions.push(
      Collaboration.configure({ document: config.ydoc as never }),
      CollaborationCaret.configure({
        provider: config.provider as never,
        user: { name: config.user.name, color: config.user.color },
      })
    );
  }

  const attachImageSource = collaborative ? config.attachImageSource : undefined;
  const pasteHandlers =
    onImageUpload || attachImageSource ? createImagePasteHandler(onImageUpload, attachImageSource, onError) : undefined;

  return {
    extensions,
    editable: !disabled,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': ariaLabel,
      },
      ...(pasteHandlers ?? {}),
    },
  };
}
