import { beforeEach, describe, expect, it, vi } from 'vitest';

const notify = vi.fn();

vi.mock('@/core/ui/notifications/useNotification', () => ({
  useNotification: () => notify,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';
import { isApolloAuthorizationError, isNotAvailableError, useApolloErrorHandler } from './useApolloErrorHandler';

/**
 * 9e9bee8c0's usePermissionDeniedNotifier suite, carried to the seam that replaced it. Upstream #10654 removed the
 * wrapper: refused actions are reported by the global error link. The native client has no global error link, so its
 * call sites report a failure through useApolloErrorHandler, which keeps the same rule: one message for a refusal,
 * the other errors' own messages, nothing on success, and the caller still sees the original rejection.
 */
const graphQLError = (code: string, message = 'nope') => ({ message, extensions: { code } });
const rejection = (...codes: string[]) => new ApolloError({ graphQLErrors: codes.map(code => graphQLError(code)) });

const setBrowserOnline = (value: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true });
};

/** The call-site pattern of the native client (e.g. useCalloutTemplateFramingSave, useLanguageOffer): report, rethrow. */
const useReportingAction = () => {
  const handleError = useApolloErrorHandler();
  return async <T>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      handleError(error as ApolloError);
      throw error;
    }
  };
};

describe('a refused action through useApolloErrorHandler (was usePermissionDeniedNotifier)', () => {
  beforeEach(() => {
    notify.mockClear();
    setBrowserOnline(true);
  });

  it('shows one message for a rejection consisting exclusively of FORBIDDEN_POLICY', async () => {
    const { result } = renderHook(useReportingAction);

    await expect(
      result.current(() => Promise.reject(rejection(AlkemioGraphqlErrorCode.FORBIDDEN_POLICY)))
    ).rejects.toBeDefined();

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(expect.any(String), 'error', undefined);
  });

  it('shows one message for a rejection consisting exclusively of FORBIDDEN', async () => {
    const { result } = renderHook(useReportingAction);

    await expect(
      result.current(() => Promise.reject(rejection(AlkemioGraphqlErrorCode.FORBIDDEN)))
    ).rejects.toBeDefined();

    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('shows the refusal once however many errors carry it', async () => {
    const { result } = renderHook(useReportingAction);
    const refusal = rejection(AlkemioGraphqlErrorCode.FORBIDDEN_POLICY, AlkemioGraphqlErrorCode.FORBIDDEN);

    await expect(result.current(() => Promise.reject(refusal))).rejects.toBe(refusal);

    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('shows the refusal once and the other error its own message when FORBIDDEN is mixed with another code', async () => {
    const { result } = renderHook(useReportingAction);
    await expect(
      result.current(() => Promise.reject(rejection(AlkemioGraphqlErrorCode.FORBIDDEN)))
    ).rejects.toBeDefined();
    const refusalMessage = notify.mock.calls[0][0];
    notify.mockClear();
    const mixed = new ApolloError({
      graphQLErrors: [
        graphQLError(AlkemioGraphqlErrorCode.FORBIDDEN),
        graphQLError(AlkemioGraphqlErrorCode.FORBIDDEN_POLICY),
        graphQLError(AlkemioGraphqlErrorCode.ENTITY_NOT_FOUND, 'gone'),
      ],
    });

    await expect(result.current(() => Promise.reject(mixed))).rejects.toBe(mixed);

    const messages = notify.mock.calls.map(call => call[0]);
    expect(messages.filter(message => message === refusalMessage)).toHaveLength(1);
    expect(messages).toContain('gone');
  });

  it('shows the connection failure, not a refusal, for a network error', async () => {
    const { result } = renderHook(useReportingAction);
    const offlineOrUnreachable = new ApolloError({ networkError: new Error('offline') });

    await expect(result.current(() => Promise.reject(offlineOrUnreachable))).rejects.toBe(offlineOrUnreachable);

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('apollo.errors.network.generic', 'error');
  });

  it('shows nothing when the action succeeds', async () => {
    const { result } = renderHook(useReportingAction);

    await expect(result.current(() => Promise.resolve('ok'))).resolves.toBe('ok');

    expect(notify).not.toHaveBeenCalled();
  });

  it('re-throws the original rejection', async () => {
    const { result } = renderHook(useReportingAction);
    const refusal = rejection(AlkemioGraphqlErrorCode.FORBIDDEN);

    await expect(result.current(() => Promise.reject(refusal))).rejects.toBe(refusal);
  });

  it('gives a rejection that is not an Apollo error one generic message instead of throwing', async () => {
    const { result } = renderHook(useReportingAction);
    const failure = new Error('boom');

    await expect(result.current(() => Promise.reject(failure))).rejects.toBe(failure);

    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('apollo.errors.generic', 'error');
  });
});

// 9e9bee8c0's isExclusivelyAuthorizationError cases on the predicates that replaced it (isApolloAuthorizationError
// asks whether a refusal is among the errors; the exclusive form had no caller left after #10654).
describe('isApolloAuthorizationError / isNotAvailableError (was isExclusivelyAuthorizationError)', () => {
  it('is true for a whole-response FORBIDDEN_POLICY rejection', () => {
    expect(isApolloAuthorizationError(rejection(AlkemioGraphqlErrorCode.FORBIDDEN_POLICY))).toBe(true);
    expect(isNotAvailableError(graphQLError(AlkemioGraphqlErrorCode.FORBIDDEN_POLICY))).toBe(true);
  });

  it('is false for a bare Error', () => {
    expect(isApolloAuthorizationError(new Error('boom') as never)).toBe(false);
  });

  it('is false for an empty graphQLErrors list', () => {
    expect(isApolloAuthorizationError({ graphQLErrors: [] } as never)).toBe(false);
  });
});
