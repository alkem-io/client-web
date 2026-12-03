import { stopActiveSession } from './activeSession';

/**
 * The Alkemio sign-out hook for Matrix: stop this tab's session. The native session rides the platform session cookie
 * and stores no Matrix credential (nativeMatrixSessionFetch.ts), so there is nothing to clear and no homeserver device
 * to log out; another tab's session ends with the platform session. Runs before the logout navigation proceeds, and also
 * when the Alkemio session is found gone.
 */
const runMatrixLogoutCleanup = async (): Promise<void> => {
  stopActiveSession();
};

export { runMatrixLogoutCleanup };
