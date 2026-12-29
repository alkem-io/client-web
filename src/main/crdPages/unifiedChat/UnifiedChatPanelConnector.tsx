import { formatDistanceToNowStrict } from 'date-fns';
import { Info, Loader2, Trash2 } from 'lucide-react';
import { type ComponentProps, type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isAppMode } from '@/core/appMode/isAppMode';
import { useMatrixClient } from '@/core/matrix/activeClient';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { CallBanner } from '@/crd/components/chat/CallBanner';
import { CallControls, chatHeaderIconButtonClass, chatHeaderIconClass } from '@/crd/components/chat/CallControls';
import { ChatConnectionNotice } from '@/crd/components/chat/ChatConnectionNotice';
import { ChatConversationList } from '@/crd/components/chat/ChatConversationList';
import { ChatOptionsMenu } from '@/crd/components/chat/ChatOptionsMenu';
import { ChatPanel } from '@/crd/components/chat/ChatPanel';
import { ChatSettingsMenu } from '@/crd/components/chat/ChatSettingsMenu';
import { ConversationAvatar } from '@/crd/components/chat/ConversationAvatar';
import { GroupAvatar } from '@/crd/components/chat/GroupAvatar';
import { GroupSettingsDialog } from '@/crd/components/chat/GroupSettingsDialog';
import { GuidanceInfoDialog } from '@/crd/components/chat/GuidanceInfoDialog';
import { NewChatDialog } from '@/crd/components/chat/NewChatDialog';
import { PresenceIndicator } from '@/crd/components/chat/PresenceIndicator';
import { SetStatusDialog } from '@/crd/components/chat/SetStatusDialog';
import type { ChatThreadHeader } from '@/crd/components/chat/types';
import { UserPresencePopover } from '@/crd/components/chat/UserPresencePopover';
import { mentionsAsPlainText, serializeMentions } from '@/crd/components/comment/mentionMarkup';
import type { CommentAuthor } from '@/crd/components/comment/types';
import { ImageCropDialog } from '@/crd/components/common/ImageCropDialog';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { Avatar, AvatarImage } from '@/crd/primitives/avatar';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useMentionableContributors } from '@/main/crdPages/space/hooks/useMentionableContributors';
import { buildUserNotificationSettingsUrl } from '@/main/routing/urlBuilders';
import { useConversationDrafts } from '@/main/userMessaging/ConversationDraftsContext';
import { isWebRtcAvailable } from '@/main/userMessaging/calls/callConfig';
import { dismissCall } from '@/main/userMessaging/calls/callDismissalStore';
import { openCall } from '@/main/userMessaging/calls/callOverlayStore';
import { useLiveCalls } from '@/main/userMessaging/calls/useActiveCallRooms';
import {
  membersWithoutKind,
  useCallEligibility,
  useCallsShown,
  withMemberKinds,
} from '@/main/userMessaging/calls/useCallEligibility';
import { useRoomCallSession } from '@/main/userMessaging/calls/useRoomCallSession';
import { type CallAction, type CallMedia, callIntentFor } from '@/main/userMessaging/calls/widgetUrl';
import { storeFor } from '@/main/userMessaging/matrix/conversationSummaryStore';
import { actorIdOf } from '@/main/userMessaging/matrix/matrixEvents';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import { useActorProfiles } from '@/main/userMessaging/matrix/useActorProfiles';
import { useOwnStatusMessage } from '@/main/userMessaging/matrix/useMatrixPresence';
import { useShowOnlinePreference } from '@/main/userMessaging/matrix/useShowOnlinePreference';
import type { ConversationMessage } from '@/main/userMessaging/models';
import { useUserMessagingContext } from '@/main/userMessaging/UserMessagingContext';
import { useChatSound } from '@/main/userMessaging/useChatSound';
import { useConversationMessages } from '@/main/userMessaging/useConversationMessages';
import { ConversationThread } from './ConversationThread';
import { resolveChatLocale } from './chatLocale';
import {
  injectGuidanceIntro,
  mapConversationToListItem,
  mapMembersToGroupMembers,
  mapMemberToCommentAuthor,
  mapMessageToChatMessage,
  withActiveCallsFirst,
} from './dataMapper';
import { useUnifiedChatContext } from './UnifiedChatProvider';
import { CHAT_DEEP_LINK_PARAM, useChatDeepLinkSelect } from './useChatDeepLink';
import { useGroupSettings } from './useGroupSettings';
import { useGuidanceResponseState } from './useGuidanceResponseState';
import { useNewChat } from './useNewChat';
import { useUnifiedConversations } from './useUnifiedConversations';
import { useUnifiedConversationView } from './useUnifiedConversationView';

/**
 * Wires the unified conversation list + selected thread to the CRD ChatPanel.
 * Owns list/thread selection, realtime, send + reactions, and Guidance behaviors.
 */
type UnifiedChatPanelConnectorProps = {
  /** The Matrix sync is catching up. Tracked by the always-mounted launcher, so a resume that happened before the panel opened still counts. */
  catchingUp?: boolean;
  /** Sync has stayed lost past the notice delay (computed by the always-mounted launcher). */
  connectionLost?: boolean;
};

/** A message as it shows once deleted: in its place, with nothing of what it said. */
const asDeleted = (message: ConversationMessage): ConversationMessage => ({
  ...message,
  message: '',
  formattedBody: undefined,
  mentions: undefined,
  reactions: [],
  attachments: [],
  replyTo: undefined,
  editedAt: undefined,
  deleted: true,
});

/**
 * The conversation list with each unsent draft in place of its conversation's last message. The drafts are
 * read here and in the thread, never in the connector: they change on every keystroke.
 */
const ConversationListWithDrafts = ({ conversations, ...list }: ComponentProps<typeof ChatConversationList>) => {
  const { drafts } = useConversationDrafts();
  return (
    <ChatConversationList
      {...list}
      // A draft replaces the last-message preview but leaves the ordering and the
      // timestamp alone — the conversation does not jump the list for it.
      conversations={conversations.map(item => {
        const draft = drafts[item.id];
        return draft ? { ...item, draftPreview: mentionsAsPlainText(draft.trim()) } : item;
      })}
    />
  );
};

export const UnifiedChatPanelConnector = ({
  catchingUp = false,
  connectionLost = false,
}: UnifiedChatPanelConnectorProps) => {
  const { t, i18n } = useTranslation('crd-chat');
  const { userModel } = useCurrentUserContext();
  const currentUserId = userModel?.id;
  const navigate = useNavigate();
  const notify = useNotification();
  const chatSound = useChatSound();

  const {
    isOpen,
    setIsOpen,
    newlyCreatedConversationId,
    selectedConversationId,
    selectedRoomId,
    setSelectedConversationId,
    setSelectedRoomId,
    setNewlyCreatedConversationId,
  } = useUserMessagingContext();
  const { guidanceVcId } = useUnifiedChatContext();

  const newChat = useNewChat((conversationId, roomId) => {
    setNewlyCreatedConversationId(conversationId);
    setSelectedConversationId(conversationId);
    setSelectedRoomId(roomId);
  });

  const { conversations: listed, isLoading } = useUnifiedConversations();
  // A 1:1 is callable only with another user; the members' kinds come from the actor directory, looked up only for
  // those who see the call controls.
  const callsShown = useCallsShown();
  const memberProfiles = useActorProfiles(callsShown ? membersWithoutKind(listed) : []);
  // Calls are watched only for those who see the call controls; for everyone else none is live.
  const liveCalls = useLiveCalls(listed.map(conversation => withMemberKinds(conversation, memberProfiles)));
  // A call membership outlives a device that vanished without leaving, until it expires.
  // That device is offline within seconds, so only someone the chat server still sees
  // counts as in a call.
  const present = new Set(
    listed
      .flatMap(conversation => conversation.members)
      .filter(member => member.presence === 'online' || member.presence === 'away')
      .map(member => member.id)
  );
  const inCall = new Set(
    [...liveCalls.values()].flatMap(call => call.participants).filter(actorId => present.has(actorId))
  );
  // Someone in a live call shows as busy wherever their dot appears, over their chat presence.
  const conversations = listed.map(conversation => ({
    ...conversation,
    members: conversation.members.map(member =>
      inCall.has(member.id) ? { ...member, presence: 'busy' as const } : member
    ),
  }));
  // `?chat={conversationID}` deep link (contract C-6 / US1) — selects the
  // conversation once this list resolves, then strips the param regardless
  // of match (unknown/inaccessible id degrades to the default list, no error UI).
  useChatDeepLinkSelect(conversations, isLoading);
  const selectedConversation = conversations.find(conversation => conversation.id === selectedConversationId);
  const pendingRoomId =
    !selectedConversation && selectedConversationId === newlyCreatedConversationId ? selectedRoomId : null;
  const {
    messages: rawMessages,
    replyPreviews,
    readUpToEventId,
    seenBy,
    isLoading: messagesLoading,
    hasOlder,
    canSeekOlder,
    isLoadingOlder,
    loadOlder,
  } = useConversationMessages(selectedConversation ?? null);
  const isGuidanceThread = selectedConversation?.isGuidance ?? false;

  // Calls: shown only to beta testers, in a synced session, where the environment has calls.
  const callEligibility = useCallEligibility(
    selectedConversation ? withMemberKinds(selectedConversation, memberProfiles) : null
  );
  const callSession = useRoomCallSession(callEligibility.matrixRoomId);
  const openCallWith = (
    conversation: { readonly id: string; readonly isGroup: boolean },
    matrixRoomId: string,
    action: CallAction,
    media: CallMedia
  ) => {
    if (!isWebRtcAvailable()) {
      // The call UI would only show an error that names no cause.
      notify(t('call.webRtcUnavailable'), 'error');
      return;
    }
    openCall({ matrixRoomId, intent: callIntentFor({ isGroup: conversation.isGroup, action, media }) });
  };

  // Realtime conversation events are subscribed globally by
  // <ConversationEventsSubscriber /> (mounted in root.tsx) so they arrive with
  // the panel closed too. The selected room's message stream is inside the view hook.
  // The conversation the reader has scrolled up in. Messages that arrive there are not on
  // screen, so the read marker waits until the reader is back at the latest message.
  const [scrolledUpIn, setScrolledUpIn] = useState<string | null>(null);
  const isReadingOlder = scrolledUpIn !== null && scrolledUpIn === selectedConversationId;
  // Not inline in the thread's props: the thread's rows are memoized on it, and the props are rebuilt on every render.
  const handleFollowingChange = (following: boolean) =>
    setScrolledUpIn(following ? null : (selectedConversationId ?? null));
  const { isSending, handleSendMessage, handleAddReaction, handleRedact, handleLeaveGroup, clearGuidance } =
    useUnifiedConversationView(selectedConversation ?? null, isReadingOlder ? null : readUpToEventId);

  const groupSettings = useGroupSettings(selectedConversation?.id, selectedConversation?.members ?? [], {
    displayName: selectedConversation?.roomDisplayName ?? '',
    avatarUrl: selectedConversation?.avatarUri ?? '',
  });
  const { onAddMember } = groupSettings;
  const linkedProfiles = useActorProfiles(
    groupSettings.open ? (selectedConversation?.members ?? []).map(member => member.id) : [],
    true
  );
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [infoOpen, setInfoOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const guidanceConversation = conversations.find(conversation => conversation.isGuidance);
  const guidanceResponse = useGuidanceResponseState(guidanceConversation, currentUserId);

  const locale = resolveDateFnsLocale(i18n.language);
  const formatTimestamp = (timestampMs: number) =>
    formatDistanceToNowStrict(new Date(timestampMs), { addSuffix: true, locale });

  const matrixClient = useMatrixClient();
  // A group thread offers mentions of the people who can read it, the room's members, as comments do (FC-D19).
  const mentionRoom = selectedConversation?.isGroup && !isGuidanceThread ? selectedConversation.roomId : undefined;
  const { searchMentions } = useMentionableContributors(mentionRoom);
  // The conversation whose last send was stopped because a mention in it is not a picked actor.
  const [unresolvedMentionIn, setUnresolvedMentionIn] = useState<string>();
  // A message being deleted shows as deleted until sync brings its redaction, so it offers no second Delete.
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(new Set());
  // The store shows a pin or mute at once and takes it back if the write fails.
  const handleToggleTag = (id: string, tag: 'Pin' | 'Mute') => {
    const conversation = conversations.find(item => item.id === id);
    if (!conversation) {
      return;
    }
    const errorKey = tag === 'Pin' ? 'list.pinError' : 'list.muteError';
    if (!matrixClient) {
      notify(t(errorKey), 'error');
      return;
    }
    const store = storeFor(matrixClient);
    (tag === 'Pin' ? store.togglePin(conversation.roomId) : store.toggleMute(conversation.roomId)).catch(() =>
      notify(t(errorKey), 'error')
    );
  };

  // The link the backend puts in chat push and email notifications.
  const handleCopyLink = (id: string) => {
    if (!navigator.clipboard) {
      notify(t('list.copyLinkError'), 'error');
      return;
    }
    navigator.clipboard.writeText(`${window.location.origin}/?${CHAT_DEEP_LINK_PARAM}=${id}`).then(
      () => notify(t('list.linkCopied'), 'success'),
      () => notify(t('list.copyLinkError'), 'error')
    );
  };

  const ownStatus = useOwnStatusMessage();
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const handleSaveStatus = (statusMessage: string) => {
    ownStatus.setStatusMessage(statusMessage).catch(() => notify(t('status.saveError'), 'error'));
  };
  // While off there is no status: switching off clears it, and setting one would say online.
  const { showOnline, setShowOnline } = useShowOnlinePreference();
  const ownStatusMessage = showOnline ? ownStatus.statusMessage : '';
  const handleShowOnlineChange = (value: boolean) => {
    setShowOnline(value).catch(() => notify(t('status.showOnlineSaveError'), 'error'));
  };

  const listItems = withActiveCallsFirst(
    conversations.map(conversation => {
      const mapped = mapConversationToListItem(conversation, { currentUserId, formatTimestamp });
      // A group shows as busy while someone is really in its call. A 1:1 keeps the
      // counterpart's own dot, which is busy once they have joined: while you ring
      // them they are not in a call.
      const call = liveCalls.get(conversation.roomId);
      const groupBusy = conversation.isGroup && call?.participants.some(actorId => inCall.has(actorId));
      return call
        ? {
            ...mapped,
            hasActiveCall: true,
            presence: groupBusy ? ('busy' as const) : mapped.presence,
            // Joining opens the conversation too. As in the banner, no Join while this browser's
            // device is in the call; joined on another device, the user may still join here.
            onJoinCall: call.withMyDevice
              ? undefined
              : () => {
                  handleSelect(conversation.id);
                  openCallWith(conversation, call.matrixRoomId, 'join', 'video');
                },
          }
        : mapped;
    }),
    newlyCreatedConversationId
  );

  const view = selectedConversationId ? 'thread' : 'list';

  // Header identity is derived from the same mapped list item the conversation
  // list renders for this conversation — header ≡ list row by construction
  // (research D4), so the two surfaces can never disagree (US2/US3).
  const selectedListItem = listItems.find(item => item.id === selectedConversationId);
  const conversationAvatar = selectedListItem && (
    <ConversationAvatar
      size="sm"
      displayName={selectedListItem.displayName}
      avatarUrl={selectedListItem.avatarUrl}
      isGroup={selectedListItem.isGroup}
      isGuidance={selectedListItem.isGuidance}
      memberAvatars={selectedListItem.memberAvatars}
    />
  );
  // A 1:1 header avatar is the counterpart's: it opens their card. Its dot is the list row's.
  const counterpart =
    selectedConversation && !selectedConversation.isGroup && !selectedConversation.isGuidance
      ? selectedConversation.members.find(member => member.id !== currentUserId)
      : undefined;
  let titleAvatar: ReactNode;
  if (view === 'thread' && conversationAvatar) {
    titleAvatar = counterpart ? (
      <UserPresencePopover
        displayName={counterpart.displayName}
        statusMessage={counterpart.statusMessage}
        presence={selectedListItem.presence}
      >
        {conversationAvatar}
      </UserPresencePopover>
    ) : (
      <span className="relative flex shrink-0">
        {conversationAvatar}
        <PresenceIndicator presence={selectedListItem.presence} />
      </span>
    );
  }

  const threadHeader: ChatThreadHeader | undefined = selectedConversation
    ? {
        id: selectedConversation.id,
        displayName: selectedConversation.displayName ?? '',
        avatarUrl: selectedConversation.avatarUri,
        isGroup: selectedConversation.isGroup,
        isGuidance: selectedConversation.isGuidance,
        memberCount: selectedConversation.members.length,
      }
    : undefined;

  const shownMessages = rawMessages.map(message => (deletingIds.has(message.id) ? asDeleted(message) : message));
  const loadedMessages = new Map(shownMessages.map(message => [message.id, message]));
  let chatMessages = shownMessages.map(message =>
    mapMessageToChatMessage(message, {
      currentUserId,
      loadedMessages,
      replyPreviews,
      seenBy,
      isGroup: selectedConversation?.isGroup,
    })
  );
  if (isGuidanceThread && selectedConversation) {
    const vcMember = selectedConversation.members.find(member => member.id === guidanceVcId);
    const author: CommentAuthor = vcMember
      ? mapMemberToCommentAuthor(vcMember)
      : { id: guidanceVcId ?? 'guidance', name: selectedConversation.displayName ?? '', isVirtualContributor: true };
    chatMessages = injectGuidanceIntro(chatMessages, { text: t('guidance.intro'), author });
  }

  const currentUser: CommentAuthor | undefined = userModel?.id
    ? { id: userModel.id, name: userModel.profile?.displayName ?? '', avatarUrl: userModel.profile?.avatar?.uri }
    : undefined;

  const handleSelect = (id: string) => {
    setSelectedConversationId(id);
    const conversation = conversations.find(item => item.id === id);
    setSelectedRoomId(conversation?.roomId ?? null);
  };

  const handleBack = () => {
    setScrolledUpIn(null);
    setSelectedConversationId(null);
    setSelectedRoomId(null);
  };

  // When Matrix refuses an event (a reaction, a decline) nothing changes, so surface the same
  // generic error toast a failed GraphQL mutation shows.
  const notifyMatrixFailed = () => notify(t('apollo.errors.generic', { ns: 'crd-common' }), 'error');

  const onAddReaction = (messageId: string, emoji: string) => {
    handleAddReaction(messageId)(emoji)?.catch(notifyMatrixFailed);
  };

  // CommentReactions toggles by emoji; resolve the current user's reaction id for removal.
  const onRemoveReaction = (messageId: string, emoji: string) => {
    const raw = rawMessages.find(message => message.id === messageId);
    const reaction = raw?.reactions.find(item => item.emoji === emoji && item.sender?.id === currentUserId);
    if (reaction) {
      handleRedact(reaction.id)?.catch(notifyMatrixFailed);
    }
  };

  const onDeleteMessage = (messageId: string) => {
    const redaction = deletingIds.has(messageId) ? undefined : handleRedact(messageId);
    if (!redaction) return;
    setDeletingIds(ids => new Set(ids).add(messageId));
    redaction.catch(() => {
      setDeletingIds(ids => new Set([...ids].filter(id => id !== messageId)));
      notifyMatrixFailed();
    });
  };

  // Promise chains rather than `try`/`finally`: React Compiler skips a component that has one.
  const handleClearGuidance = () => {
    if (!selectedConversation?.roomId) {
      return;
    }
    setClearing(true);
    clearGuidance(selectedConversation.roomId)
      .then(() => guidanceResponse.stop())
      .catch(notifyMatrixFailed)
      .finally(() => {
        setClearing(false);
        setClearConfirmOpen(false);
      });
  };

  // About chat in general: in the open conversation's own menu, or in the gear where there is none.
  const chatSettings = {
    statusLabel: ownStatusMessage ? t('status.change') : t('status.set'),
    onEditStatus: () => setStatusDialogOpen(true),
    notificationSettingsLabel: t('panel.settings'),
    onOpenNotificationSettings: () => {
      // Close first: the panel lives outside <Routes> and the messaging context has
      // no route listener, so navigating alone leaves it mounted. On a small screen
      // it is `fixed inset-0`, which would cover the settings page it just opened.
      setIsOpen(false);
      navigate(buildUserNotificationSettingsUrl());
    },
  };

  let headerActions: ReactNode;
  let optionsMenu: ComponentProps<typeof ChatPanel>['optionsMenu'];
  let callBanner: ReactNode;
  // A missed call's row offers a call back while a call could be started from the header.
  let callBack: (() => void) | undefined;
  if (isGuidanceThread) {
    headerActions = (
      <>
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          aria-label={t('guidance.infoButton')}
          className={chatHeaderIconButtonClass}
        >
          <Info aria-hidden="true" className={chatHeaderIconClass} />
        </button>
        <button
          type="button"
          onClick={() => setClearConfirmOpen(true)}
          aria-label={t('guidance.clear')}
          className={chatHeaderIconButtonClass}
        >
          <Trash2 aria-hidden="true" className={chatHeaderIconClass} />
        </button>
      </>
    );
  } else if (selectedConversation) {
    const { isGroup } = selectedConversation;
    const { matrixRoomId } = callEligibility;
    const openSelectedCall = (action: CallAction, media: CallMedia) => {
      if (matrixRoomId) {
        openCallWith(selectedConversation, matrixRoomId, action, media);
      }
    };
    if (callEligibility.eligible && callSession.participantCount === 0) {
      // One start mode: the call opens with the camera off, and the camera is turned on inside the call.
      const startCall = () => openSelectedCall('start', 'voice');
      callBack = startCall;
      headerActions = <CallControls label={t('call.start')} onStart={startCall} />;
    }
    // A running call gets the banner under the header, unless this tab is in it: the call is open here.
    if (callEligibility.eligible && callSession.participantCount > 0 && !callSession.isJoinedHere) {
      const { roomId, members, ringing } = selectedConversation;
      const call = liveCalls.get(roomId);
      const firstName = (displayName: string) => displayName.split(' ')[0];
      // Not where this device is already in the call (another tab): the running banner says so.
      if (call && ringing && matrixRoomId && matrixClient && !callSession.isJoinedOnThisDevice) {
        // Rings for as long as the other person's ring does, answered with the media the caller chose.
        // Declining tells the caller, every device and every tab.
        callBanner = (
          <CallBanner
            variant="ringing"
            callerName={firstName(counterpart?.displayName ?? '')}
            onAnswer={() => openSelectedCall('join', ringing.media)}
            onDecline={() =>
              matrixClient
                .sendRtcDecline(matrixRoomId, ringing.eventId)
                .then(() => dismissCall(roomId, call.latestTs), notifyMatrixFailed)
            }
          />
        );
      } else {
        const names = callSession.participants
          .map(actorIdOf)
          .filter(actorId => actorId !== currentUserId)
          .flatMap(actorId => {
            const member = members.find(item => item.id === actorId);
            return member ? [firstName(member.displayName)] : [];
          });
        callBanner = (
          <CallBanner
            variant="running"
            names={names}
            startedAt={call?.startedTs}
            // Every tab of a browser is the same chat device: a join from a second tab would
            // write over the first tab's membership, and its leave would end both.
            onJoin={callSession.isJoinedOnThisDevice ? undefined : media => openSelectedCall('join', media)}
          />
        );
      }
    }
    const pinned = selectedListItem?.userPinned ?? false;
    const muted = selectedListItem?.userMuted ?? false;
    optionsMenu = toggles => (
      <ChatOptionsMenu
        {...toggles}
        {...chatSettings}
        label={t('thread.options')}
        pinned={pinned}
        pinLabel={pinned ? t('list.unpin') : t('list.pin')}
        onTogglePin={() => handleToggleTag(selectedConversation.id, 'Pin')}
        muted={muted}
        mutePending={selectedListItem?.mutePending}
        muteLabel={muted ? t('list.unmute') : t('list.mute')}
        onToggleMute={() => handleToggleTag(selectedConversation.id, 'Mute')}
        {...(isGroup && {
          settingsLabel: t('group.settings'),
          onOpenSettings: groupSettings.openDialog,
          leaveLabel: t('group.leave'),
          onLeave: () => setLeaveConfirmOpen(true),
        })}
      />
    );
  }
  const isGroupThread = view === 'thread' && Boolean(selectedConversation?.isGroup);

  const groupMembers = selectedConversation
    ? mapMembersToGroupMembers(selectedConversation.members, currentUserId, linkedProfiles)
    : [];

  const handleLeaveGroupConfirmed = async () => {
    try {
      await handleLeaveGroup();
      groupSettings.onOpenChange(false);
      handleBack();
    } catch {
      notifyMatrixFailed();
    }
  };

  const groupAvatar = groupSettings.isUploadingAvatar ? (
    <span className="flex size-12 items-center justify-center rounded-full bg-muted">
      <Loader2 aria-hidden="true" className="size-5 animate-spin text-muted-foreground" />
    </span>
  ) : groupSettings.avatarUrl ? (
    <Avatar className="size-12">
      <AvatarImage src={groupSettings.avatarUrl} alt="" />
    </Avatar>
  ) : (
    <GroupAvatar members={selectedListItem?.memberAvatars ?? []} size="lg" />
  );
  const groupAvatarSlot = groupSettings.onAvatarFileSelected ? (
    <>
      <button
        type="button"
        onClick={() => avatarInputRef.current?.click()}
        aria-label={t('group.avatar.edit')}
        className="flex items-center gap-3 rounded-md p-1 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {groupAvatar}
        <span className="text-control text-muted-foreground">{t('group.avatar.edit')}</span>
      </button>
      <input
        ref={avatarInputRef}
        type="file"
        accept={(groupSettings.visualConstraints?.allowedTypes ?? []).join(',')}
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) {
            groupSettings.onAvatarFileSelected?.(file);
          }
          event.target.value = '';
        }}
      />
    </>
  ) : (
    groupAvatar
  );

  return (
    <>
      <ChatPanel
        open={isOpen}
        title={view === 'thread' ? (threadHeader?.displayName ?? '') : t('panel.title')}
        onClose={() => setIsOpen(false)}
        closeLabel={t('launcher.close')}
        onBack={view === 'thread' ? handleBack : undefined}
        backLabel={t('thread.back')}
        // The gear, for a header without a conversation's own menu: the list, the assistant, a thread still being resolved.
        settingsMenu={toggles => <ChatSettingsMenu {...toggles} {...chatSettings} label={t('panel.settings')} />}
        optionsMenu={optionsMenu}
        // The sound is on or off for the whole chat, never per conversation, so only the list offers it.
        onToggleSound={
          view === 'list' && chatSound.setEnabled
            ? () => {
                // A failed save is reported by the global error handler; the toggle stays as it was.
                chatSound.setEnabled?.(!chatSound.enabled).catch(() => undefined);
              }
            : undefined
        }
        soundMuted={!chatSound.enabled}
        muteSoundLabel={t('panel.muteSound')}
        unmuteSoundLabel={t('panel.unmuteSound')}
        expandLabel={t('panel.expand')}
        collapseLabel={t('panel.collapse')}
        titleAvatar={titleAvatar}
        onTitleClick={isGroupThread ? groupSettings.openDialog : undefined}
        titleActionLabel={isGroupThread ? t('group.settings') : undefined}
        subtitle={
          // In a 1:1 thread: the counterpart's status message, never their availability label.
          view === 'thread' && counterpart?.statusMessage ? (
            <span className="min-w-0 truncate" title={counterpart.statusMessage}>
              {counterpart.statusMessage}
            </span>
          ) : view === 'list' && ownStatusMessage ? (
            <button
              type="button"
              onClick={() => setStatusDialogOpen(true)}
              aria-label={t('status.edit', { status: ownStatusMessage })}
              className="min-w-0 truncate rounded-sm text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ownStatusMessage}
            </button>
          ) : undefined
        }
        headerActions={view === 'thread' ? headerActions : undefined}
        banner={view === 'thread' ? callBanner : undefined}
        notice={connectionLost ? <ChatConnectionNotice message={t('panel.reconnecting')} /> : undefined}
      >
        {view === 'thread' && selectedConversationId ? (
          <ConversationThread
            key={selectedConversationId}
            conversationId={selectedConversationId}
            roomId={selectedConversation?.roomId ?? pendingRoomId ?? undefined}
            attachmentsAllowed={!isGuidanceThread && Boolean(selectedConversation?.roomId)}
            conversation={threadHeader}
            onFollowingChange={handleFollowingChange}
            messages={chatMessages}
            // The first page paging in, or the sync bringing newer messages: both may change what the thread shows.
            messagesLoading={Boolean(pendingRoomId) || messagesLoading || catchingUp}
            hasOlder={hasOlder}
            isLoadingOlder={isLoadingOlder}
            onLoadOlder={loadOlder}
            canSeekOlder={canSeekOlder}
            locale={resolveChatLocale(i18n.language, navigator.languages)}
            currentUser={currentUser}
            isSending={Boolean(pendingRoomId) || isSending}
            // No reactions on the AI assistant thread (incl. the synthetic intro) — FR-016a.
            canReact={Boolean(selectedConversation) && !isGuidanceThread}
            canReply={Boolean(selectedConversation) && !isGuidanceThread}
            // Background-tracked, but only shown while the guidance thread is open.
            isAwaitingGuidanceResponse={isGuidanceThread && guidanceResponse.awaiting}
            mentionSearch={mentionRoom ? searchMentions : undefined}
            sendEvent={async (message, attachmentUpload, replyToEventId, replacesEventId, alreadyMentioned) => {
              if (isGuidanceThread) guidanceResponse.markSent();
              // An edit carries no media and no reply.
              const send = (body: string, mention?: { formattedBody: string; userIds: readonly string[] }) =>
                replacesEventId
                  ? handleSendMessage(body, undefined, undefined, mention, replacesEventId, alreadyMentioned)
                  : handleSendMessage(body, attachmentUpload, replyToEventId, mention);
              if (!mentionRoom) {
                return replacesEventId ? send(message) : handleSendMessage(message, attachmentUpload, replyToEventId);
              }
              const serialized = serializeMentions(
                message,
                actorId => (matrixClient && nativeMatrixId(actorId, '@', matrixClient)) ?? undefined
              );
              // A draft whose mention is not a picked actor is not sent: it stays, and the composer says why.
              setUnresolvedMentionIn(serialized ? undefined : selectedConversationId);
              if (!serialized) return false;
              const { body, formattedBody, userIds } = serialized;
              return send(body, formattedBody && userIds ? { formattedBody, userIds } : undefined);
            }}
            mentionUnresolved={unresolvedMentionIn === selectedConversationId}
            // Told of a change and not of the draft itself: reading the draft here would rebuild the thread on every keystroke.
            onDraftChange={() => setUnresolvedMentionIn(undefined)}
            onAddReaction={onAddReaction}
            onRemoveReaction={onRemoveReaction}
            onDelete={selectedConversation && !isGuidanceThread ? onDeleteMessage : undefined}
            onCallBack={callBack}
          />
        ) : (
          <ConversationListWithDrafts
            conversations={listItems}
            selectedConversationId={selectedConversationId ?? undefined}
            isLoading={isLoading}
            onSelectConversation={handleSelect}
            onNewMessage={newChat.openDialog}
            onTogglePin={id => handleToggleTag(id, 'Pin')}
            onToggleMute={id => handleToggleTag(id, 'Mute')}
            onCopyLink={handleCopyLink}
          />
        )}
      </ChatPanel>

      <SetStatusDialog
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        statusMessage={ownStatusMessage}
        onSave={handleSaveStatus}
        showOnline={showOnline}
        onShowOnlineChange={handleShowOnlineChange}
      />
      <NewChatDialog
        open={newChat.open}
        onOpenChange={newChat.onOpenChange}
        searchQuery={newChat.searchQuery}
        onSearchChange={newChat.onSearchChange}
        searchResults={newChat.searchResults}
        selectedUsers={newChat.selectedUsers}
        onSelect={newChat.onSelect}
        onRemove={newChat.onRemove}
        loading={newChat.loading}
        creating={newChat.creating}
        onCreate={newChat.create}
      />
      <GroupSettingsDialog
        open={groupSettings.open}
        onOpenChange={groupSettings.onOpenChange}
        displayName={selectedConversation?.roomDisplayName ?? ''}
        name={groupSettings.name}
        onNameChange={groupSettings.onNameChange}
        nameIssue={groupSettings.nameIssue}
        members={groupMembers}
        newTabLinks={isAppMode() ? 'external' : 'all'}
        avatarSlot={groupAvatarSlot}
        avatarDirty={groupSettings.avatarDirty}
        searchQuery={groupSettings.searchQuery}
        onSearchChange={groupSettings.onSearchChange}
        searchResults={groupSettings.searchResults}
        loadingSearch={groupSettings.loading}
        onAddMember={onAddMember ? id => onAddMember(id).catch(notifyMatrixFailed) : undefined}
        onRemoveMember={groupSettings.onRemoveMember}
        onLeaveGroup={handleLeaveGroupConfirmed}
        onSave={groupSettings.onSave}
        onDiscardUnavailableChanges={groupSettings.onDiscardUnavailableChanges}
        updateError={groupSettings.updateError}
        saving={groupSettings.saving}
      />
      <ImageCropDialog
        open={groupSettings.cropOpen}
        file={groupSettings.cropFile}
        config={groupSettings.visualConstraints ?? {}}
        onSave={({ file }) => groupSettings.onCropSave(file).catch(notifyMatrixFailed)}
        onCancel={groupSettings.onCropCancel}
        title={t('group.avatar.cropTitle')}
        saveLabel={t('group.save')}
        savingLabel={t('group.avatar.saving')}
        cancelLabel={t('actions.cancel')}
        altTextLabel={t('group.avatar.altLabel')}
        altTextPlaceholder={t('group.avatar.altPlaceholder')}
      />
      <ConfirmationDialog
        open={leaveConfirmOpen}
        onOpenChange={setLeaveConfirmOpen}
        title={t('group.leaveConfirm.title')}
        description={t('group.leaveConfirm.description')}
        confirmLabel={t('group.leaveConfirm.confirm')}
        variant="destructive"
        onConfirm={() => {
          setLeaveConfirmOpen(false);
          return handleLeaveGroupConfirmed();
        }}
      />
      <GuidanceInfoDialog open={infoOpen} onOpenChange={setInfoOpen} />
      <ConfirmationDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title={t('guidance.clearConfirm.title')}
        description={t('guidance.clearConfirm.description')}
        confirmLabel={t('guidance.clearConfirm.confirm')}
        variant="destructive"
        loading={clearing}
        onConfirm={handleClearGuidance}
      />
    </>
  );
};
