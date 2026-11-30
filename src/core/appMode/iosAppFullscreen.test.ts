import { afterEach, describe, expect, test, vi } from 'vitest';
import { disableElementFullscreenInIosApp } from './iosAppFullscreen';

const MEMBERS = [
  [Document.prototype, 'fullscreenEnabled'],
  [Document.prototype, 'webkitFullscreenEnabled'],
  [Element.prototype, 'requestFullscreen'],
  [Element.prototype, 'webkitRequestFullscreen'],
] as const;

const setShell = (platform?: string) => {
  window.Capacitor = platform ? { isNativePlatform: () => true, getPlatform: () => platform } : undefined;
};

describe('disableElementFullscreenInIosApp', () => {
  const request = vi.fn();

  const offerFullscreen = () => {
    Object.defineProperty(Document.prototype, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: request });
    Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', { configurable: true, value: request });
  };

  afterEach(() => {
    for (const [target, name] of MEMBERS) Reflect.deleteProperty(target, name);
    setShell(undefined);
  });

  test('in the iOS app the page is offered no element fullscreen', () => {
    offerFullscreen();
    setShell('ios');

    disableElementFullscreenInIosApp();

    expect(document.fullscreenEnabled).toBeUndefined();
    expect((document as unknown as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled).toBeUndefined();
    expect(document.createElement('div').requestFullscreen).toBeUndefined();
    expect(
      (document.createElement('div') as unknown as { webkitRequestFullscreen?: unknown }).webkitRequestFullscreen
    ).toBeUndefined();
  });

  test.each([['android'], [undefined]])('on %s fullscreen is left alone', platform => {
    offerFullscreen();
    setShell(platform);

    disableElementFullscreenInIosApp();

    expect(document.fullscreenEnabled).toBe(true);
    expect(document.createElement('div').requestFullscreen).toBe(request);
  });
});
