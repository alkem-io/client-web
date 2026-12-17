import type { EventType, MsgType } from 'matrix-js-sdk';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { LONG_TEXT_LENGTH } from '@/core/ui/forms/field-length.constants';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { type ContactLeadRecipient, ContactLeadsDialog } from '@/crd/components/chat/ContactLeadsDialog';
import { SendConfirmationDialog } from '@/crd/components/chat/SendConfirmationDialog';
import { openNativeConversation } from '@/main/crdPages/unifiedChat/useStartDirectChat';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import { useUserMessagingContext } from '@/main/userMessaging/UserMessagingContext';

export type ContactLeadsDialogConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipients: ContactLeadRecipient[];
};

/**
 * Integration glue for the CRD "Contact the leads" flow (US3): fans the message
 * out to each lead's direct chat, then shows the
 * shared confirmation — surfacing any not-reached leads (FR-013).
 */
export const ContactLeadsDialogConnector = ({ open, onOpenChange, recipients }: ContactLeadsDialogConnectorProps) => {
  const { t } = useTranslation('crd-chat');
  const notify = useNotification();
  const { setIsOpen, setSelectedConversationId } = useUserMessagingContext();

  const matrix = useMatrixClient();
  const sender = matrix?.getUserId();
  const otherLeads =
    sender && matrix ? recipients.filter(lead => nativeMatrixId(lead.id, '@', matrix) !== sender) : recipients;
  const [sending, setSending] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [notReached, setNotReached] = useState<string[]>([]);
  const [sentConversationIds, setSentConversationIds] = useState<string[]>([]);

  const handleSend = async (message: string) => {
    if (!matrix) throw new Error('Messaging is not connected.');
    if (sending || otherLeads.length === 0) return;

    const failedNames: string[] = [];
    const sentIds: string[] = [];
    setSending(true);
    try {
      for (const recipient of otherLeads) {
        try {
          const room = await openNativeConversation(matrix, [recipient.id]);
          const roomId = nativeMatrixId(room, '!', matrix);
          if (!roomId) throw new Error('Conversation could not be opened.');
          await matrix.sendEvent(roomId, 'm.room.message' as EventType.RoomMessage, {
            msgtype: 'm.text' as MsgType.Text,
            body: message,
          });
          sentIds.push(room);
        } catch {
          failedNames.push(recipient.displayName);
        }
      }
    } finally {
      setSending(false);
    }
    if (!sentIds.length && failedNames.length) throw new Error('No message reached a lead.');

    setNotReached(failedNames);
    setSentConversationIds(sentIds);
    onOpenChange(false);
    setConfirmationOpen(true);
  };

  const handleSendWithErrorBoundary = async (message: string) => {
    try {
      await handleSend(message);
    } catch {
      notify(t('contactLeads.errors.sendFailed'), 'error');
      // Re-throw so the dialog keeps the draft (does not close on failure).
      throw new Error('send-failed');
    }
  };

  const handleOpenChat = () => {
    // Multiple leads were messaged individually, so there is no single thread to
    // land in — open the chat panel on the conversation list (null selection).
    // Only when exactly one lead was reached do we focus that conversation.
    setSelectedConversationId(sentConversationIds.length === 1 ? sentConversationIds[0] : null);
    setIsOpen(true);
    setConfirmationOpen(false);
  };

  return (
    <>
      <ContactLeadsDialog
        open={open}
        onOpenChange={onOpenChange}
        recipients={otherLeads}
        maxLength={LONG_TEXT_LENGTH}
        sending={sending}
        onSend={handleSendWithErrorBoundary}
      />
      <SendConfirmationDialog
        open={confirmationOpen}
        onOpenChange={setConfirmationOpen}
        notReached={notReached}
        onOpenChat={sentConversationIds.length > 0 ? handleOpenChat : undefined}
      />
    </>
  );
};
