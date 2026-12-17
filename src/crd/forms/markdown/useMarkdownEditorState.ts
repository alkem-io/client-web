import type { EditorOptions } from '@tiptap/react';
import { useEditor } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';
import { loadHtmlToMarkdown, markdownToHtml } from './markdownConverter';

type UseMarkdownEditorStateOptions = {
  value: string;
  onChange: (value: string) => void;
  editorOptions: Partial<EditorOptions>;
};

export function useMarkdownEditorState({ value, onChange, editorOptions }: UseMarkdownEditorStateOptions) {
  const [htmlContent, setHtmlContent] = useState('');
  const [initialized, setInitialized] = useState(false);
  const isFocusedRef = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;
  // Loaded before the editor accepts input, so that every edit is converted and
  // reported to the parent in the same tick. A parent that reads its form state
  // on the very next event (a submit right after the last keystroke) then
  // already holds what was typed.
  const toMarkdownRef = useRef<((html: string) => string) | null>(null);
  // The markdown this editor last emitted through onChange. A parent that feeds
  // it back as `value` is echoing the editor's own state, not changing it.
  const lastEmittedRef = useRef<string | null>(null);

  // Convert inbound markdown to HTML and load the outbound converter on mount
  useEffect(() => {
    let cancelled = false;
    Promise.all([markdownToHtml(value), loadHtmlToMarkdown()]).then(([html, toMarkdown]) => {
      if (!cancelled) {
        toMarkdownRef.current = toMarkdown;
        setHtmlContent(html);
        setInitialized(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // Only run on mount
  }, []);

  // The editor shown while loading is replaced by the one holding the
  // converted content, so input into it would be thrown away.
  const editable = initialized && editorOptions.editable !== false;
  const editor = useEditor(
    {
      ...editorOptions,
      content: htmlContent,
      editable,
      onUpdate: ({ editor: ed }) => {
        const toMarkdown = toMarkdownRef.current;
        if (!toMarkdown) return;
        const md = toMarkdown(ed.getHTML());
        lastEmittedRef.current = md;
        onChangeRef.current(md);
      },
      onFocus: () => {
        isFocusedRef.current = true;
      },
      onBlur: () => {
        isFocusedRef.current = false;
      },
    },
    [initialized]
  );

  // useEditor applies `editable` only when it creates the editor, so a later change is applied here.
  useEffect(() => {
    if (editor && !editor.isDestroyed) editor.setEditable(editable, false);
  }, [editor, editable]);

  // Sync external value changes when editor is not focused. The echo of the
  // editor's own output is skipped: the markdown -> HTML round trip is not
  // byte-identical, so re-applying it would replace the document and move the
  // cursor to the end. A toolbar click blurs the editor until the command
  // re-focuses it, which is exactly when that echo arrives.
  useEffect(() => {
    if (!editor || !initialized || isFocusedRef.current || value === lastEmittedRef.current) return;

    let cancelled = false;
    markdownToHtml(value).then(newHtml => {
      if (cancelled || isFocusedRef.current || !editor) return;
      // Only update if the content actually changed
      const currentHtml = editor.getHTML();
      if (newHtml !== currentHtml) {
        // The editor now holds an outside value, so its last emission no
        // longer describes it and a later reset to that markdown must apply.
        lastEmittedRef.current = null;
        editor.commands.setContent(newHtml, { emitUpdate: false });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [value, editor, initialized]);

  return { editor };
}
