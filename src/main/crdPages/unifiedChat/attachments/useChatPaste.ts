import { type RefObject, useEffect, useEffectEvent } from 'react';
import type { ChatThreadHandle } from '@/crd/components/chat/ChatThreadView';
import { pastedFiles } from '@/crd/lib/pastedFiles';

/**
 * While the focus is anywhere in the chat, a pasted file goes to the draft; `attachFiles` is undefined while the
 * draft takes none. The composer stops the pastes it takes itself. The focus decides, not the event's target: that
 * is where the text selection is, which can be on the page behind.
 */
export function useChatPaste(
  thread: RefObject<ChatThreadHandle | null>,
  attachFiles: ((files: File[]) => void) | undefined
) {
  const attachPaste = useEffectEvent((event: ClipboardEvent) => {
    if (!attachFiles || event.defaultPrevented || !thread.current?.hasFocus()) return;
    const files = pastedFiles(event.clipboardData);
    if (files.length === 0) return;
    event.preventDefault();
    attachFiles(files);
    thread.current.focusComposer();
  });
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => attachPaste(event);
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, []);
}
