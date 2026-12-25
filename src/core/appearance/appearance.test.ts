import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { indexHtml, runAppearanceScript } from '@/test/runAppearanceScript';

const STORAGE_KEY = 'alkemio.appearance';
const LIGHT = { darkClass: false, colorScheme: 'light', themeColor: '#ffffff' };
const DARK = { darkClass: true, colorScheme: 'dark', themeColor: '#1d384a' };

let device: { matches: boolean; onChange?: () => void };

const setDevice = (dark: boolean) => {
  device.matches = dark;
  device.onChange?.();
};

const page = () => ({
  darkClass: document.documentElement.classList.contains('dark'),
  colorScheme: document.documentElement.style.colorScheme,
  themeColor: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content,
});

/** The inline script, then a fresh copy of the module, as `index.tsx` starts it. */
const loadPage = async () => {
  runAppearanceScript();
  vi.resetModules();
  const appearance = await import('./appearance');
  appearance.startAppearance();
  return appearance;
};

const blockStorage = () => {
  const blocked = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
};

describe('appearance', () => {
  beforeEach(() => {
    device = { matches: false };
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return device.matches;
      },
      addEventListener: (_event: string, listener: () => void) => {
        device.onChange = listener;
      },
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it.each([
    { stored: 'light', onLight: LIGHT, onDark: LIGHT, choice: 'light' },
    { stored: 'dark', onLight: DARK, onDark: DARK, choice: 'dark' },
    { stored: null, onLight: LIGHT, onDark: DARK, choice: 'system' },
    { stored: 'sepia', onLight: LIGHT, onDark: DARK, choice: 'system' },
  ])('stored $stored shows as $choice on a light and a dark device', async ({ stored, onLight, onDark, choice }) => {
    if (stored) localStorage.setItem(STORAGE_KEY, stored);

    expect((await loadPage()).getAppearance()).toBe(choice);
    expect(page()).toEqual(onLight);

    device.matches = true;
    await loadPage();
    expect(page()).toEqual(onDark);
  });

  it('stays light in the app whatever is stored or set on the device', async () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });

    for (const stored of ['light', 'dark', null]) {
      localStorage.clear();
      if (stored) localStorage.setItem(STORAGE_KEY, stored);
      device.matches = true;
      await loadPage();
      expect(page()).toEqual(LIGHT);
      setDevice(false);
      setDevice(true);
      expect(page()).toEqual(LIGHT);
    }
  });

  it('follows the device on System and ignores it on Light and Dark', async () => {
    const { setAppearance } = await loadPage();

    setDevice(true);
    expect(page()).toEqual(DARK);
    setDevice(false);
    expect(page()).toEqual(LIGHT);

    setAppearance('dark');
    setDevice(true);
    setDevice(false);
    expect(page()).toEqual(DARK);

    setAppearance('light');
    setDevice(true);
    expect(page()).toEqual(LIGHT);
  });

  it('catches a device change made between the first paint and the app starting', async () => {
    runAppearanceScript();
    expect(page()).toEqual(LIGHT);

    device.matches = true;
    vi.resetModules();
    (await import('./appearance')).startAppearance();
    expect(page()).toEqual(DARK);
  });

  it('keeps the choice for the next page load, and System clears it', async () => {
    (await loadPage()).setAppearance('dark');
    expect(page()).toEqual(DARK);

    const reloaded = await loadPage();
    expect(page()).toEqual(DARK);
    expect(reloaded.getAppearance()).toBe('dark');

    reloaded.setAppearance('system');
    expect(page()).toEqual(LIGHT);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('follows the device when storage throws, and still applies a choice to the open page', async () => {
    blockStorage();
    device.matches = true;

    const { getAppearance, setAppearance } = await loadPage();
    expect(getAppearance()).toBe('system');
    expect(page()).toEqual(DARK);

    setAppearance('light');
    setDevice(true);
    expect(getAppearance()).toBe('light');
    expect(page()).toEqual(LIGHT);
  });

  it('still starts and keeps the choice when the inline script did not run', async () => {
    vi.stubGlobal('applyAppearance', undefined);
    vi.resetModules();
    const { startAppearance, setAppearance, getAppearance } = await import('./appearance');

    expect(() => startAppearance()).not.toThrow();
    expect(() => setAppearance('dark')).not.toThrow();
    setDevice(true);
    expect(getAppearance()).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
  });

  it('runs in the head, before anything is painted and before the app loads', () => {
    const scripts = [...indexHtml.querySelectorAll('script')];

    expect(indexHtml.querySelectorAll('head script:not([src])')).toHaveLength(1);
    expect(scripts[0]).toBe(indexHtml.querySelector('head script:not([src])'));
    expect(scripts.at(-1)?.type).toBe('module');
  });

  it('gives the browser the colour of the dark page background', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/crd/styles/theme.css'), 'utf8');
    const [, r, g, b] = css.match(/\.dark \{\s*--background: rgba\((\d+), (\d+), (\d+)/)!;
    const hex = [r, g, b].map(channel => Number(channel).toString(16).padStart(2, '0')).join('');

    expect(`#${hex}`).toBe(DARK.themeColor);
  });
});
