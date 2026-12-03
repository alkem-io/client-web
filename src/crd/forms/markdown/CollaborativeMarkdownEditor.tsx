import { type Editor, EditorContent, useEditor } from '@tiptap/react';
import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Loading } from '@/crd/components/common/Loading';
import { cn } from '@/crd/lib/utils';
import type { CollabProviderLike, YDocLike } from './collabProviderTypes';
import { MarkdownToolbar } from './MarkdownToolbar';
import { type AttachImageSource, buildCrdMarkdownExtensions } from './sharedExtensions';
import './styles.css';

type CollaborativeMarkdownEditorProps = {
  ydoc: YDocLike;
  provider: CollabProviderLike;
  user: { name: string; color: string };
  disabled?: boolean;
  placeholder?: string;
  onReady?: (editor: Editor) => void;
  className?: string;
  onImageUpload?: (file: File) => Promise<string>;
  attachImageSource?: AttachImageSource;
  iframeAllowedUrls?: string[];
  onError?: (message: string) => void;
  hideImageOptions?: boolean;
  /** Hides only the embed/iframe button (image stays). */
  hideEmbedOption?: boolean;
};

// Local Suspense boundary contains the lazy `crd-markdown` namespace load. Without it the
// suspension bubbles up to the page-level Suspense in CrdSpacePageLayout, which hides the
// entire page (and any host dialog) on the first open before the namespace is cached.
export function CollaborativeMarkdownEditor(props: CollaborativeMarkdownEditorProps) {
  return (
    <Suspense fallback={<Loading />}>
      <CollaborativeMarkdownEditorLazy {...props} />
    </Suspense>
  );
}

function CollaborativeMarkdownEditorLazy({
  ydoc,
  provider,
  user,
  disabled,
  placeholder,
  onReady,
  className,
  onImageUpload,
  attachImageSource,
  iframeAllowedUrls,
  onError,
  hideImageOptions,
  hideEmbedOption,
}: CollaborativeMarkdownEditorProps) {
  const { t } = useTranslation('crd-markdown');

  // Mirrors MUI's `useEditorConfig` (src/core/ui/forms/MarkdownInput/hooks/useEditorConfig.ts):
  // the editor is rebuilt whenever the editable state flips. With the collaboration
  // extensions, `setEditable` after-the-fact doesn't always re-engage typing — recreating
  // the editor is the path the legacy MUI memo dialog has used reliably for both first-load
  // and reconnect transitions. Content lives in the ydoc, so a rebuild is non-lossy.
  const editorOptions = buildCrdMarkdownExtensions({
    collaborative: true,
    ydoc,
    provider,
    user,
    disabled,
    ariaLabel: placeholder ?? t('editor.toolbar'),
    onImageUpload,
    attachImageSource,
    onError,
  });

  // The deps list MUST be on stable values (not the freshly-built `editorOptions`
  // object) — otherwise Tiptap destroys and recreates the editor on every render,
  // which kills typing because each instance has a brand-new ProseMirror state
  // before keystrokes can land. `ydoc` / `provider` are memoized in `useCollaboration`,
  // and `disabled` is the only intentional rebuild trigger (permissions / sync state).
  const editor = useEditor(editorOptions, [ydoc, provider, disabled]);

  useEffect(() => {
    if (editor && onReady) {
      onReady(editor);
    }
  }, [editor, onReady]);

  if (!editor) return null;

  return (
    <div
      className={cn(
        'crd-markdown-editor flex flex-col h-full border border-border rounded-lg overflow-hidden bg-input-background',
        disabled && 'opacity-60',
        className
      )}
    >
      <MarkdownToolbar
        editor={editor}
        collaborative={true}
        className="border-b border-border bg-muted/30 shrink-0"
        onImageUpload={onImageUpload}
        attachImageSource={attachImageSource}
        iframeAllowedUrls={iframeAllowedUrls}
        onError={onError}
        hideImageOptions={hideImageOptions}
        hideEmbedOption={hideEmbedOption}
      />
      <EditorContent
        editor={editor}
        className="flex flex-col flex-1 min-h-0 overflow-y-auto"
        {...(placeholder ? { 'data-placeholder': placeholder } : {})}
      />
    </div>
  );
}
