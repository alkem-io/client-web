import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { MatrixError } from 'matrix-js-sdk';
import { afterEach, describe, expect, test, vi } from 'vitest';

// ---- Mocks ----

const startDirectChatMock = vi.fn();
vi.mock('@/main/crdPages/unifiedChat/useStartDirectChat', () => ({
  useStartDirectChat: (userId: string | undefined) => ({
    startDirectChat: (id = userId) => startDirectChatMock(id),
  }),
}));

const sendContactMessageMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSendContactMessageMutation: () => [sendContactMessageMock],
}));

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: i18next }),
}));

const toastErrorMock = vi.fn();
const toastSuccessMock = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}));

import i18next from 'i18next';
import '@/core/i18n/config';
import commonEN from '@/crd/i18n/common/common.en.json';
import commonNL from '@/crd/i18n/common/common.nl.json';
import {
  useMessageContributor,
  useOpenDirectChatHandler,
  useSendEmailToUserHandler,
  useSendMessageToOrganizationHandler,
} from './useSendMessageHandler';

afterEach(() => {
  vi.resetAllMocks();
});

describe('useOpenDirectChatHandler (US1 — profile Message → open 1:1 chat)', () => {
  test('opens/focuses the direct chat WITHOUT sending a message (FR-001)', async () => {
    startDirectChatMock.mockResolvedValue({ conversationId: 'conv-1', roomId: 'room-1' });

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(startDirectChatMock).toHaveBeenCalledWith('user-2');
    expect(sendContactMessageMock).not.toHaveBeenCalled();
  });

  test('reuses an existing conversation (dedup) — startDirectChat is the single seam', async () => {
    // startDirectChat dedups server-side; the handler always routes through it
    // and opens/focuses whatever conversation it returns (existing or new).
    startDirectChatMock.mockResolvedValue({ conversationId: 'existing-conv', roomId: 'existing-room' });

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(startDirectChatMock).toHaveBeenCalledTimes(1);
  });

  test('surfaces an error toast when the chat cannot be opened', async () => {
    startDirectChatMock.mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(toastErrorMock).toHaveBeenCalledWith('common.messagePopover.openChatError');
  });

  test('opens the chat with a call-time recipient when the hook has none', async () => {
    startDirectChatMock.mockResolvedValue({ conversationId: 'conv-9', roomId: 'room-9' });

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: undefined }));
    await result.current.onOpenChat('user-9');

    expect(startDirectChatMock).toHaveBeenCalledWith('user-9');
  });

  test('a MESSAGING_NOT_ENABLED refusal shows exactly one cannotBeReached toast', async () => {
    startDirectChatMock.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [new GraphQLError('not enabled', { extensions: { code: 'MESSAGING_NOT_ENABLED' } })],
      })
    );

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(toastErrorMock).toHaveBeenCalledTimes(1);
    expect(toastErrorMock).toHaveBeenCalledWith('common.messagePopover.cannotBeReached');
  });

  test('a Matrix M_FORBIDDEN refusal to create the room shows exactly one cannotBeReached toast', async () => {
    // The shape matrix-js-sdk rejects createRoom with when the recipient accepts no direct messages.
    startDirectChatMock.mockRejectedValue(new MatrixError({ errcode: 'M_FORBIDDEN', error: 'forbidden' }, 403));

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(toastErrorMock).toHaveBeenCalledTimes(1);
    expect(toastErrorMock).toHaveBeenCalledWith('common.messagePopover.cannotBeReached');
  });

  test('any other Matrix failure keeps the generic open-chat toast', async () => {
    startDirectChatMock.mockRejectedValue(new MatrixError({ errcode: 'M_UNKNOWN', error: 'internal error' }, 500));

    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: 'user-2' }));
    await result.current.onOpenChat();

    expect(toastErrorMock).toHaveBeenCalledTimes(1);
    expect(toastErrorMock).toHaveBeenCalledWith('common.messagePopover.openChatError');
  });

  test('throws when no recipient is loaded', async () => {
    const { result } = renderHook(() => useOpenDirectChatHandler({ recipientUserId: undefined }));
    await expect(result.current.onOpenChat()).rejects.toThrow('Recipient user not loaded.');
    expect(startDirectChatMock).not.toHaveBeenCalled();
  });
});

describe('native contact submission', () => {
  test.each([
    {
      actor: 'user-recipient',
      onBehalfOf: undefined,
      useHandler: () => useSendEmailToUserHandler({ recipientUserId: 'user-recipient' }),
      successKey: 'common.messagePopover.emailSuccessToast',
    },
    {
      actor: 'organization-recipient',
      onBehalfOf: undefined,
      useHandler: () => useSendMessageToOrganizationHandler({ recipientOrganizationId: 'organization-recipient' }),
      successKey: 'common.messagePopover.successToast',
    },
    {
      actor: 'organization-recipient',
      onBehalfOf: 'sending-organization',
      useHandler: () =>
        useSendMessageToOrganizationHandler({
          recipientOrganizationId: 'organization-recipient',
          onBehalfOf: 'sending-organization',
        }),
      successKey: 'common.messagePopover.successToast',
    },
  ])('sends once to $actor on behalf of $onBehalfOf', async ({ actor, onBehalfOf, useHandler, successKey }) => {
    sendContactMessageMock.mockResolvedValue({ data: { sendContactMessage: true } });
    const { result } = renderHook(useHandler);

    await result.current.onSendMessage('Hello there');

    expect(sendContactMessageMock).toHaveBeenCalledExactlyOnceWith({
      variables: { actor, message: 'Hello there', onBehalfOf },
    });
    expect(toastSuccessMock).toHaveBeenCalledExactlyOnceWith(successKey);
  });

  test('rejects a GraphQL refusal to the composer with its reason, without a success toast or console error', async () => {
    const consoleError = vi.spyOn(console, 'error');
    const refusal = new ApolloError({
      graphQLErrors: [new GraphQLError('Forbidden', { extensions: { code: 'FORBIDDEN' } })],
    });
    sendContactMessageMock.mockRejectedValue(refusal);
    const { result } = renderHook(() => useSendEmailToUserHandler({ recipientUserId: 'user-recipient' }));

    try {
      const rejection = result.current.onSendMessage('Hello there');
      // The compose surface shows the rejection's message inline (the server's reason, not the raw ApolloError).
      await expect(rejection).rejects.toBeInstanceOf(Error);
      await expect(rejection).rejects.not.toBeInstanceOf(ApolloError);
      expect(sendContactMessageMock).toHaveBeenCalledTimes(1);
      expect(toastSuccessMock).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe('useMessageContributor (hover card Message action)', () => {
  afterEach(() => vi.clearAllMocks());

  test('opens a direct chat with the clicked contributor', async () => {
    startDirectChatMock.mockResolvedValue({ conversationId: 'conv-3', roomId: 'room-3' });

    const { result } = renderHook(() => useMessageContributor());
    result.current({ id: 'user-3' });

    await vi.waitFor(() => expect(startDirectChatMock).toHaveBeenCalledWith('user-3'));
  });
});

describe('useSendMessageToOrganizationHandler — hourly message allowance used up', () => {
  const limitError = () =>
    new ApolloError({
      graphQLErrors: [new GraphQLError('refused', { extensions: { code: 'MESSAGE_SEND_LIMIT_REACHED' } })],
    });

  afterEach(async () => {
    vi.clearAllMocks();
    await i18next.changeLanguage('en');
  });

  test('rejects with an Error whose message is the limit text', async () => {
    sendContactMessageMock.mockRejectedValue(limitError());

    const { result } = renderHook(() => useSendMessageToOrganizationHandler({ recipientOrganizationId: 'org-1' }));
    const rejection = result.current.onSendMessage('hello');

    await expect(rejection).rejects.toBeInstanceOf(Error);
    await expect(rejection).rejects.toThrow(commonEN.apollo.errors.userMessages.operations.messageSendLimitReached);
  });

  test('the limit text follows the active language', async () => {
    await i18next.changeLanguage('nl');
    sendContactMessageMock.mockRejectedValue(limitError());

    const { result } = renderHook(() => useSendMessageToOrganizationHandler({ recipientOrganizationId: 'org-1' }));

    await expect(result.current.onSendMessage('hello')).rejects.toThrow(
      commonNL.apollo.errors.userMessages.operations.messageSendLimitReached
    );
  });

  test("any other refusal rejects with the server's reason", async () => {
    sendContactMessageMock.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [
          new GraphQLError('Organization does not accept messages', {
            extensions: { code: 'OPERATION_NOT_ALLOWED', userMessage: 'userMessages.operations.operationNotAllowed' },
          }),
        ],
      })
    );

    const { result } = renderHook(() => useSendMessageToOrganizationHandler({ recipientOrganizationId: 'org-1' }));

    await expect(result.current.onSendMessage('hello')).rejects.toThrow(
      'apollo.errors.userMessages.operations.operationNotAllowed Organization does not accept messages'
    );
  });

  test('a failure with no server reply rejects with the generic send failure', async () => {
    sendContactMessageMock.mockRejectedValue(new ApolloError({ networkError: new Error('Failed to fetch') }));

    const { result } = renderHook(() => useSendMessageToOrganizationHandler({ recipientOrganizationId: 'org-1' }));

    await expect(result.current.onSendMessage('hello')).rejects.toThrow('common.messagePopover.errorTitle');
  });
});
