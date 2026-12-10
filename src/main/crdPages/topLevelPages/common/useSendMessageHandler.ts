import { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSendContactMessageMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';
import { getMessageSendLimitMessage } from '@/main/constants/messageSendLimit';
import { useStartDirectChat } from '@/main/crdPages/unifiedChat/useStartDirectChat';

export type SendMessageHandlerResult = {
  onSendMessage: (messageText: string) => Promise<void>;
};

export type OpenDirectChatHandlerResult = {
  onOpenChat: (targetUserId?: string) => Promise<void>;
};

/**
 * Profile "Message" flow (US1, FR-001): clicking Message opens the chat panel
 * directly on the persistent 1:1 chat with the recipient — focusing the
 * existing conversation if one exists, creating and opening it otherwise
 * (dedup-or-create, FR-002). There is NO intermediate compose dialog: the user
 * writes inside the chat thread itself, so the handler opens/focuses the
 * conversation and does not send any message.
 *
 * `onOpenChat` takes an optional call-time recipient for hosts that list many
 * contributors; it defaults to `recipientUserId`.
 */
export const useOpenDirectChatHandler = (params: {
  recipientUserId: string | undefined;
}): OpenDirectChatHandlerResult => {
  const { recipientUserId } = params;
  // Lazily loaded namespace: without useSuspense: false every host suspends on first render; `t` is read only at click time.
  const { t } = useTranslation('crd-profilePages', { useSuspense: false });
  const { startDirectChat } = useStartDirectChat(recipientUserId);
  const serverErrorMessage = useServerErrorMessage();

  const onOpenChat = async (targetUserId: string | undefined = recipientUserId) => {
    if (!targetUserId) {
      throw new Error('Recipient user not loaded.');
    }
    try {
      await startDirectChat(targetUserId);
    } catch (err) {
      const code = err instanceof ApolloError ? err.graphQLErrors[0]?.extensions?.code : undefined;
      // Matrix refuses the room with M_FORBIDDEN when the recipient accepts no direct messages.
      const matrixRefused = err instanceof Error && 'errcode' in err && err.errcode === 'M_FORBIDDEN';
      toast.error(
        code === AlkemioGraphqlErrorCode.MESSAGING_NOT_ENABLED || matrixRefused
          ? t('common.messagePopover.cannotBeReached')
          : serverErrorMessage(err, t('common.messagePopover.openChatError'))
      );
    }
  };

  return { onOpenChat };
};

/** The hover card's Message action for hosts that list many contributors: a direct chat with the one clicked. */
export const useMessageContributor = () => {
  const { onOpenChat } = useOpenDirectChatHandler({ recipientUserId: undefined });
  return (contributor: Pick<ContributorPreviewData, 'id'>) => void onOpenChat(contributor.id);
};

const useContactMessageHandler = (
  actor: string | undefined,
  recipientKind: 'user' | 'organization',
  onBehalfOf?: string
): SendMessageHandlerResult => {
  const { t } = useTranslation('crd-profilePages');
  const serverErrorMessage = useServerErrorMessage();
  const [sendContactMessage] = useSendContactMessageMutation();

  const onSendMessage = async (messageText: string) => {
    if (!actor) {
      throw new Error(`Recipient ${recipientKind} not loaded.`);
    }
    try {
      await sendContactMessage({ variables: { actor, message: messageText, onBehalfOf } });
    } catch (error) {
      // The compose surface shows the rejection's message inline.
      throw new Error(
        getMessageSendLimitMessage(error) ?? serverErrorMessage(error, t('common.messagePopover.errorTitle'))
      );
    }
    toast.success(
      t(recipientKind === 'user' ? 'common.messagePopover.emailSuccessToast' : 'common.messagePopover.successToast')
    );
  };

  return { onSendMessage };
};

/** User email fallback for profiles that offer email contact. */
export const useSendEmailToUserHandler = (params: {
  recipientUserId: string | undefined;
  onBehalfOf?: string;
}): SendMessageHandlerResult => useContactMessageHandler(params.recipientUserId, 'user', params.onBehalfOf);

export const useSendMessageToOrganizationHandler = (params: {
  recipientOrganizationId: string | undefined;
  onBehalfOf?: string;
}): SendMessageHandlerResult =>
  useContactMessageHandler(params.recipientOrganizationId, 'organization', params.onBehalfOf);
