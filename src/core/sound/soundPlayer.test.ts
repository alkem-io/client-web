import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

/**
 * jsdom does not implement `HTMLMediaElement.prototype.play`, so it is stubbed.
 * The player holds module-level debounce state, so each test re-imports the
 * module fresh via `vi.resetModules()`.
 */
describe('soundPlayer', () => {
  let playMock: Mock<() => Promise<void>>;

  // The file the element played was pointing at when `play()` was last called.
  const lastPlayedSrc = () => (playMock.mock.contexts.at(-1) as HTMLAudioElement).getAttribute('src');

  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    vi.useFakeTimers();
    playMock = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(playMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('plays at t=0', async () => {
    const { playSound } = await import('./soundPlayer');
    playSound('chat');
    expect(playMock).toHaveBeenCalledTimes(1);
  });

  it('debounces within the rolling 5s window and plays again exactly at the boundary', async () => {
    const { playSound } = await import('./soundPlayer');

    expect(playSound('chat')).toBe(true);
    expect(playMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(4999);
    expect(playSound('chat')).toBe(false);
    expect(playMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    expect(playSound('chat')).toBe(true);
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it('debounces each key independently', async () => {
    const { playSound } = await import('./soundPlayer');

    playSound('chat');
    playSound('notification');
    expect(playMock).toHaveBeenCalledTimes(2);

    // A second chat within the window is skipped, but notification is unaffected.
    vi.advanceTimersByTime(1000);
    playSound('chat'); // skipped
    playSound('notification'); // skipped (its own window is still open)
    expect(playMock).toHaveBeenCalledTimes(2);
  });

  it('does not throw when play() rejects (autoplay policy — FR-011)', async () => {
    playMock.mockRejectedValue(new DOMException('play() failed', 'NotAllowedError'));
    const { playSound } = await import('./soundPlayer');

    expect(() => playSound('chat')).not.toThrow();
    // Flush the swallowed rejection so no unhandled-rejection warning leaks.
    await Promise.resolve();
    expect(playMock).toHaveBeenCalledTimes(1);
  });

  it('stops a playing sound and rewinds it; stopping one never played does nothing', async () => {
    const pauseMock = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { playSound, stopSound } = await import('./soundPlayer');

    stopSound('call');
    expect(pauseMock).not.toHaveBeenCalled();

    playSound('call');
    stopSound('call');
    expect(pauseMock).toHaveBeenCalledTimes(1);
  });

  it('plays the original Subtle files when no set is stored', async () => {
    const { getSoundSet, playSound } = await import('./soundPlayer');

    expect(getSoundSet()).toBe('subtle');
    playSound('chat');
    expect(lastPlayedSrc()).toBe('/sounds/chat.mp3');
    playSound('notification');
    expect(lastPlayedSrc()).toBe('/sounds/notification.mp3');
    playSound('call');
    expect(lastPlayedSrc()).toBe('/sounds/call.wav');
  });

  it('keeps the chosen set in storage and re-points the cached elements when it changes', async () => {
    const { getSoundSet, playSound, setSoundSet } = await import('./soundPlayer');

    playSound('chat');
    expect(lastPlayedSrc()).toBe('/sounds/chat.mp3');

    setSoundSet('clear');
    expect(localStorage.getItem('alkemio.sound.set')).toBe('clear');
    expect(getSoundSet()).toBe('clear');

    vi.advanceTimersByTime(5000);
    playSound('chat');
    expect(lastPlayedSrc()).toBe('/sounds/clear/chat.wav');
    playSound('notification');
    expect(lastPlayedSrc()).toBe('/sounds/clear/notification.wav');
    playSound('call');
    expect(lastPlayedSrc()).toBe('/sounds/clear/call.wav');

    setSoundSet('subtle');
    vi.advanceTimersByTime(5000);
    playSound('chat');
    expect(lastPlayedSrc()).toBe('/sounds/chat.mp3');
  });

  it('reads the stored set after a reload', async () => {
    localStorage.setItem('alkemio.sound.set', 'clear');
    const { getSoundSet, playSound } = await import('./soundPlayer');

    expect(getSoundSet()).toBe('clear');
    playSound('notification');
    expect(lastPlayedSrc()).toBe('/sounds/clear/notification.wav');
  });

  it('falls back to Subtle on an unknown stored value or unavailable storage', async () => {
    localStorage.setItem('alkemio.sound.set', 'loud');
    const { getSoundSet, setSoundSet } = await import('./soundPlayer');
    expect(getSoundSet()).toBe('subtle');

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => setSoundSet('clear')).not.toThrow();
    expect(getSoundSet()).toBe('subtle');
  });

  it('previews without waiting for or using up the debounce', async () => {
    const { playSound, previewSound } = await import('./soundPlayer');

    playSound('chat'); // t=0 → plays, opens the chat window
    vi.advanceTimersByTime(4000);
    previewSound('chat'); // t=4000, inside the window → still plays
    expect(playMock).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1000);
    playSound('chat'); // t=5000 → plays: the window still runs from t=0, not from the preview
    expect(playMock).toHaveBeenCalledTimes(3);

    previewSound('notification');
    playSound('notification'); // the preview opened no window of its own
    expect(playMock).toHaveBeenCalledTimes(5);
  });

  describe('the call ring', () => {
    let pauseMock: Mock<() => void>;
    beforeEach(() => {
      pauseMock = vi.fn();
      vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pauseMock);
    });

    it('loops the call sound in both sets, but not the short cues', async () => {
      const { playSound, setSoundSet } = await import('./soundPlayer');
      playSound('call');
      playSound('chat');
      const [call, chat] = playMock.mock.contexts as HTMLAudioElement[];
      expect(call.loop).toBe(true);
      expect(chat.loop).toBe(false);

      setSoundSet('clear');
      vi.advanceTimersByTime(5000);
      playSound('call');
      const clearCall = playMock.mock.contexts.at(-1) as HTMLAudioElement;
      expect(clearCall.getAttribute('src')).toBe('/sounds/clear/call.wav');
      expect(clearCall.loop).toBe(true);
    });

    it('gives up ringing after 30 s when nothing stops it', async () => {
      const { playSound } = await import('./soundPlayer');
      playSound('call');
      vi.advanceTimersByTime(29_999);
      expect(pauseMock).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(pauseMock).toHaveBeenCalledTimes(1);
    });

    it('can silence and restore the active ring within its original playback window', async () => {
      const { playSound, setCallSoundMuted } = await import('./soundPlayer');
      playSound('call');
      const call = playMock.mock.contexts[0] as HTMLAudioElement;
      vi.advanceTimersByTime(10_000);
      setCallSoundMuted(true);
      expect(call.muted).toBe(true);

      vi.advanceTimersByTime(10_000);
      setCallSoundMuted(false);
      expect(call.muted).toBe(false);
      expect(playMock).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(10_000);
      expect(pauseMock).toHaveBeenCalledTimes(1);
    });

    it("does not cut a later ring short with an earlier ring's timeout", async () => {
      const { playSound, stopSound } = await import('./soundPlayer');
      playSound('call');
      vi.advanceTimersByTime(10_000);
      stopSound('call');
      expect(pauseMock).toHaveBeenCalledTimes(1);

      playSound('call'); // a new call 10 s after the first
      vi.advanceTimersByTime(25_000); // 35 s after the first ring, 25 s into the second
      expect(pauseMock).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(5_000);
      expect(pauseMock).toHaveBeenCalledTimes(2);
    });
  });
});
