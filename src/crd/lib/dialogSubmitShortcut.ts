import { flushSync } from 'react-dom';

/**
 * Spread onto the submit button of a dialog: `<Button {...dialogSubmitMarker} onClick={onSave}>`.
 * Cmd+Enter on macOS and iPadOS, or Ctrl+Enter on any other system, then clicks it while its dialog
 * is the top one. Mark at most one mounted button per dialog, and none in a dialog that submits nothing.
 */
export const dialogSubmitMarker = { 'data-dialog-submit': '' };

// Radix popovers also have role="dialog"; `data-side` is what tells them apart. Floating panels such as
// the chat have no `data-state`.
const OPEN_DIALOG = ':is([role="dialog"], [role="alertdialog"])[data-state="open"]:not([data-side])';

const DIALOG = '[role="dialog"], [role="alertdialog"]';
const IGNORED = '[data-dialog-submit-ignore]';

const zIndexOf = (element: Element) => Number(getComputedStyle(element).zIndex) || 0;

/** The dialog painted on top: the highest z-index and, among equals, the last one opened, as each portals to the end of the body. */
const findTopDialog = () =>
  Array.from(document.querySelectorAll(OPEN_DIALOG)).reduce<Element | undefined>(
    (top, dialog) => (top && zIndexOf(top) > zIndexOf(dialog) ? top : dialog),
    undefined
  );

// The dialog, or the chat panel, in which something with its own key (a comment box) was the last control
// the user went to. The focus falls from there to the dialog itself or to the body when Send is disabled,
// when a reply box closes, and when Radix restores it after a node is removed. The user is still commenting then.
let dialogLeftFromIgnored: Element | null = null;

const rememberControl = ({ target }: Event) => {
  if (!(target instanceof Element)) return;
  const control = target.closest('button, a, input, textarea, select, label, [contenteditable="true"], [tabindex]');
  // The dialog itself is where the focus falls to. A popover, such as the emoji picker of the comment box,
  // belongs to whatever opened it.
  if (!control || control.matches(DIALOG) || control.closest('[data-side]')) return;
  dialogLeftFromIgnored = control.closest(IGNORED) && control.closest(DIALOG);
};

const findSubmitButton = (target: EventTarget | null) => {
  if (!(target instanceof Element) || target.closest(IGNORED)) return null;
  const dialog = findTopDialog();
  if (dialogLeftFromIgnored?.isConnected) {
    // Only a dialog opened over the one the user was commenting in may still submit from its own element.
    const openedOver = dialog !== dialogLeftFromIgnored && dialogLeftFromIgnored.matches(OPEN_DIALOG);
    if (target === document.body || (target === dialog && !openedOver)) return null;
  }
  // The browser moves focus to the body when the focused element is disabled or removed. Anywhere else
  // outside the dialog (a popover, the chat panel) the key belongs to whatever has the focus.
  const focusInDialog = target === document.body || target.closest(DIALOG) === dialog;
  // A collapsed form stays mounted under `hidden`, where a mouse cannot reach its button.
  return dialog && focusInDialog
    ? dialog.querySelector<HTMLElement>('[data-dialog-submit]:not([hidden], [hidden] *)')
    : null;
};

// A held press keeps repeating after the dialog it submitted is gone, onto whatever has the focus next.
let pressHandled = false;

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter') return;
  if (!event.repeat) pressHandled = false;

  const isChord = event.metaKey !== event.ctrlKey && !event.shiftKey && !event.altKey && !event.isComposing;
  const button = !pressHandled && isChord ? findSubmitButton(event.target) : null;
  if (!pressHandled && !button) return;

  // Also for a press that submits nothing, so that no field in the dialog acts on it instead.
  pressHandled = true;
  event.preventDefault();
  event.stopImmediatePropagation();

  const isPlatformChord = /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? event.metaKey : event.ctrlKey;
  if (!button || event.repeat || !isPlatformChord || button.getAttribute('aria-busy') === 'true') return;

  // As with a mouse click, the field being edited loses focus first and commits what it holds (a
  // half-typed tag, a URL without a scheme) before the button's handler reads the form.
  flushSync(() => button.focus({ preventScroll: true }));
  button.click();
};

// Capturing on the document runs before the handlers of React and of the markdown editor.
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', handleKeyDown, true);
  document.addEventListener('focusin', rememberControl, true);
  // Safari does not focus a button, a checkbox or a radio on a click.
  document.addEventListener('pointerdown', rememberControl, true);
}
