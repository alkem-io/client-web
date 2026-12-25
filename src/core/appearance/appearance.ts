export type Appearance = 'light' | 'dark' | 'system';

declare global {
  interface Window {
    /**
     * Defined by the inline script in `index.html`, the one owner of what a choice looks like on the page.
     * Missing where inline scripts are blocked: the page then stays light and the app still starts.
     */
    applyAppearance?: (choice: Appearance) => void;
  }
}

/** Kept in this browser only. Nothing stored means System. The inline script in `index.html` reads the same key. */
const STORAGE_KEY = 'alkemio.appearance';

const readStoredChoice = (): Appearance => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
};

// The choice this page shows: it still holds when storage is unavailable.
let choice = readStoredChoice();

export const getAppearance = (): Appearance => choice;

export const setAppearance = (next: Appearance): void => {
  choice = next;
  try {
    if (next === 'system') {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, next);
    }
  } catch {
    // Storage is blocked or full: the choice lasts until the page closes.
  }
  window.applyAppearance?.(next);
};

/**
 * The inline script has already painted the page; this keeps System in step with the device from then on.
 * Applying once more here covers a device change made while the bundle was still loading.
 */
export const startAppearance = (): void => {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.applyAppearance?.(choice));
  window.applyAppearance?.(choice);
};
