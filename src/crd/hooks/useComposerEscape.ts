import { type RefObject, useEffect, useEffectEvent } from 'react';
import { claimEscape } from '@/crd/lib/claimEscape';

/**
 * Gives an Escape pressed in the composer inside `ref` to `onEscape`, and to nothing around it. An Escape that ends
 * something of the composer's own, such as its mention list, ends only that. Without `onEscape` every other Escape
 * is left to whatever is around the composer.
 */
export function useComposerEscape(ref: RefObject<HTMLElement | null>, onEscape: (() => void) | undefined) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { target } = event;
    if (!(target instanceof Element) || !ref.current?.contains(target)) return;
    const expanded = target.getAttribute('aria-expanded') === 'true';
    // An open emoji picker keeps focus on its button and closes itself.
    if (expanded && !(target instanceof HTMLTextAreaElement)) return;
    // With the mention list open, or text being composed by an input method, this Escape ends only that.
    const isComposersOwn = expanded || event.isComposing;
    if (!(isComposersOwn || onEscape) || !claimEscape(event)) return;
    if (!isComposersOwn) onEscape?.();
  });

  // A window capture listener runs before Radix's document-level one, which would close the dialog around the composer.
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, []);
}
