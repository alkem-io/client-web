/**
 * Per-tab registry of the one live Matrix session's sign-out, so the Alkemio
 * sign-out flow can stop it without holding a reference to it.
 */
type SignOut = () => void;

let current: SignOut | null = null;

const registerActiveSession = (stop: SignOut): void => {
  current = stop;
};

const unregisterActiveSession = (stop: SignOut): void => {
  if (current === stop) {
    current = null;
  }
};

/** Stops the registered session, if any. Returns whether one was registered. */
const stopActiveSession = (): boolean => {
  const stop = current;
  current = null;
  if (stop) {
    stop();
    return true;
  }
  return false;
};

export { registerActiveSession, stopActiveSession, unregisterActiveSession };
