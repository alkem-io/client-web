import type { MouseEvent } from 'react';

/**
 * True for an unmodified primary-button click: the only click a link may take over for in-app navigation.
 * Ctrl/Cmd/Shift/Alt clicks and other buttons stay with the browser (new tab, new window, download).
 */
export const isPlainLeftClick = (event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
