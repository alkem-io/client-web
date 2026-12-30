import type { CSSProperties } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

// sonner puts the close button at the inline start (top-left in LTR); we want it top right.
// These three custom properties are its only positioning hook, and they have to be set as an
// inline style rather than a Tailwind utility class: sonner injects its own stylesheet at
// runtime and unlayered, so its `[data-sonner-toaster][dir='ltr']` rule outranks any utility
// class on the same element. An inline style outranks both.
const CLOSE_BUTTON_TOP_RIGHT = {
  '--toast-close-button-start': 'unset',
  '--toast-close-button-end': '0',
  '--toast-close-button-transform': 'translate(35%, -35%)',
} as CSSProperties;

// For the same reason the dark colours are important, which does outrank an unlayered rule. The light
// toast keeps sonner's own colours.
const DARK_SURFACE =
  'dark:[--normal-bg:var(--popover)]! dark:[--normal-text:var(--popover-foreground)]! dark:[--normal-border:var(--border)]!';

const Toaster = ({ style, toastOptions, ...props }: ToasterProps) => (
  <Sonner
    theme="light"
    closeButton={true}
    className={`toaster group ${DARK_SURFACE}`}
    style={{ ...CLOSE_BUTTON_TOP_RIGHT, ...style }}
    toastOptions={{
      ...toastOptions,
      classNames: {
        description: 'dark:text-popover-foreground!',
        closeButton: 'dark:hover:border-border! dark:hover:bg-muted!',
        error: '!border-l-4 !border-l-destructive',
        success: '!border-l-4 !border-l-success',
        warning: '!border-l-4 !border-l-warning',
        info: '!border-l-4 !border-l-info',
        ...toastOptions?.classNames,
      },
    }}
    {...props}
  />
);

export { Toaster };
