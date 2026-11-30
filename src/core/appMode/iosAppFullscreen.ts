import { appPlatform } from '@/core/appMode/isAppMode';

/**
 * Takes element fullscreen away from the page inside the iOS app shell.
 *
 * The shell's web view cannot come back from element fullscreen: it shows black while
 * fullscreen and a blank page after leaving it, until the app is restarted. Newer shells
 * switch the feature off in the web view itself, which leaves these four members
 * undefined; this gives a page loaded by an older, already installed shell the same view,
 * so every fullscreen control hides or does nothing, as it does in Safari on an iPhone.
 *
 * Delete this once no installed iOS shell older than the one with that switch is in use.
 */
export const disableElementFullscreenInIosApp = (): void => {
  if (appPlatform() !== 'ios') return;
  const hide = (target: object, name: string) =>
    Object.defineProperty(target, name, { configurable: true, value: undefined });
  hide(Document.prototype, 'fullscreenEnabled');
  hide(Document.prototype, 'webkitFullscreenEnabled');
  hide(Element.prototype, 'requestFullscreen');
  hide(Element.prototype, 'webkitRequestFullscreen');
};
