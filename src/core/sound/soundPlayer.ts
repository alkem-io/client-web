/**
 * Autoplay-safe, self-debouncing player for the notification cues.
 *
 * - One lazily-constructed, preloaded `HTMLAudioElement` per key, reused across
 *   plays (`currentTime = 0; play()`), and re-pointed at the current sound set's
 *   file when the set has changed since it last played.
 * - `play()` rejections are swallowed so the browser autoplay policy's
 *   `NotAllowedError` never surfaces or blocks the page (FR-011).
 * - A module-level, per-key rolling 5-second debounce (FR-012). The debounce
 *   lives here — never at the call sites — so the unread badge and cache still
 *   process every event even when its sound is coalesced away.
 *
 * Assets live in `public/sounds/` and are referenced by absolute URL so they can
 * be swapped without a rebuild.
 */

export type SoundKey = 'chat' | 'notification' | 'call';

/** `subtle` is the original set and the default; `clear` is brighter and easier to tell apart. */
export type SoundSet = 'subtle' | 'clear';

const SOUND_SOURCES: Record<SoundSet, Record<SoundKey, string>> = {
  subtle: {
    chat: '/sounds/chat.mp3',
    notification: '/sounds/notification.mp3',
    // The chat ping's tone and key as a three-note rise: three rings a second apart (4.85 s), looped like the clear ring.
    call: '/sounds/call.wav',
  },
  clear: {
    chat: '/sounds/clear/chat.wav',
    notification: '/sounds/clear/notification.wav',
    call: '/sounds/clear/call.wav',
  },
};

/**
 * The chosen set is kept in this browser only: it does not follow the user to
 * another device, and clearing site data resets it to `subtle`.
 */
const SOUND_SET_STORAGE_KEY = 'alkemio.sound.set';

const DEBOUNCE_MS = 5000;

/**
 * The call sound loops like a phone ringing until it is stopped (answered, declined, seen, over).
 * An ignored group call stays "waiting" for as long as it runs, so the ring gives up after 30 s,
 * about as long as a phone rings before it counts as missed.
 */
const RING_MAX_MS = 30_000;
let ringTimeout: ReturnType<typeof setTimeout> | undefined;

const audioElements: Partial<Record<SoundKey, HTMLAudioElement>> = {};
const lastPlayedAt: Partial<Record<SoundKey, number>> = {};

/** Never throws: nothing stored, an unknown value or unavailable storage reads as `subtle`. */
export const getSoundSet = (): SoundSet => {
  try {
    return localStorage.getItem(SOUND_SET_STORAGE_KEY) === 'clear' ? 'clear' : 'subtle';
  } catch {
    return 'subtle';
  }
};

/** Never throws: with storage unavailable the choice is not kept and `subtle` plays. */
export const setSoundSet = (soundSet: SoundSet): void => {
  try {
    localStorage.setItem(SOUND_SET_STORAGE_KEY, soundSet);
  } catch {
    // Private mode or a full quota.
  }
};

const getAudio = (key: SoundKey): HTMLAudioElement => {
  const source = SOUND_SOURCES[getSoundSet()][key];
  let audio = audioElements[key];
  if (!audio) {
    audio = new Audio(source);
    audio.preload = 'auto';
    audio.loop = key === 'call';
    audioElements[key] = audio;
  } else if (audio.getAttribute('src') !== source) {
    audio.src = source;
  }
  return audio;
};

/** Plays a sound from the current set at once, e.g. after the set is changed; it neither waits for nor uses up the debounce. */
export const previewSound = (key: SoundKey): void => {
  const audio = getAudio(key);
  audio.currentTime = 0;
  if (key === 'call') {
    audio.muted = false;
  }
  // Swallow the rejection — the autoplay policy rejects with NotAllowedError
  // until the page has had a user gesture, and that must never surface (FR-011).
  void audio.play().catch(() => {});
  if (key === 'call') {
    clearTimeout(ringTimeout);
    ringTimeout = setTimeout(() => stopSound('call'), RING_MAX_MS);
  }
};

/** Returns whether playback was requested after applying the debounce. */
export const playSound = (key: SoundKey): boolean => {
  const now = Date.now();
  const last = lastPlayedAt[key];
  if (last !== undefined && now - last < DEBOUNCE_MS) {
    return false;
  }
  lastPlayedAt[key] = now;
  previewSound(key);
  return true;
};

/** Silences the active cue without restarting playback or its ring timer. */
export const setCallSoundMuted = (muted: boolean): void => {
  const audio = audioElements.call;
  if (audio) {
    audio.muted = muted;
  }
};

/** Cuts a sound short, e.g. the call sound once the call is answered; nothing happens if it is not playing. */
export const stopSound = (key: SoundKey): void => {
  if (key === 'call') {
    clearTimeout(ringTimeout);
  }
  const audio = audioElements[key];
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
};
