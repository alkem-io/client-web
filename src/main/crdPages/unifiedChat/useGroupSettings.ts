import { debounce } from 'lodash-es';
import { ClientEvent, EventType, type IPowerLevelsContent, MatrixError, RoomStateEvent } from 'matrix-js-sdk';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import { useMatrixClient } from '@/core/matrix/activeClient';
import { useVisualConstraints } from '@/domain/common/visual/v2/useVisualConstraints';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';
import { uploadNativeRoomMedia } from '@/main/userMessaging/matrix/nativeRoomMedia';
import type { ConversationMember } from '@/main/userMessaging/models';
import { groupNameIssue } from './groupName';
import { useChatRecipientDirectory } from './useChatRecipientDirectory';

type GroupInitialValues = {
  displayName: string;
  avatarUrl: string;
};

/**
 * Drives the group-settings flow: contributor search, add/remove members
 * (immediate), rename + avatar (on save). The avatar is cropped via the CRD
 * `ImageCropDialog`, staged through Matrix media, and applied to the
 * conversation only on Save. Mirrors the legacy GroupChatManagementDialog wiring.
 */
export const useGroupSettings = (
  conversationId: string | undefined,
  members: ConversationMember[],
  initial: GroupInitialValues
) => {
  const { userModel: currentUser } = useCurrentUserContext();
  const client = useMatrixClient();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [terms, setTerms] = useState('');
  const [saving, setSaving] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>();
  const userId = client?.getUserId();
  const roomId = client && conversationId ? nativeMatrixId(conversationId, '!', client) : undefined;
  const dialogSession = useRef<{ client: typeof client; roomId: typeof roomId } | undefined>(undefined);
  useEffect(() => {
    const session = dialogSession.current;
    if (session && (session.client !== client || session.roomId !== roomId)) {
      dialogSession.current = { client, roomId };
      setSaving(false);
      setUpdateError(undefined);
    }
  }, [client, roomId]);
  const readLevels = () => {
    if (!open || !client || !roomId) return undefined;
    return client
      .getRoom(roomId)
      ?.currentState.getStateEvents(EventType.RoomPowerLevels, '')
      ?.getContent<IPowerLevelsContent>();
  };
  const levels = useSyncExternalStore(listener => {
    if (!open || !client || !roomId) return () => {};
    client.on(ClientEvent.Room, listener);
    client.on(RoomStateEvent.Update, listener);
    return () => {
      client.off(ClientEvent.Room, listener);
      client.off(RoomStateEvent.Update, listener);
    };
  }, readLevels);
  const hasPower = (current: IPowerLevelsContent | undefined, required: number) =>
    Boolean(current && userId && (current.users?.[userId] ?? current.users_default ?? 0) >= required);
  const mayEditState = (current: IPowerLevelsContent | undefined, event: EventType) =>
    hasPower(current, current?.events?.[event] ?? current?.state_default ?? 50);
  const canRename = mayEditState(levels, EventType.RoomName);
  const canChangeAvatar = mayEditState(levels, EventType.RoomAvatar);
  const canAddMember = hasPower(levels, levels?.invite ?? 0);
  const canRemoveMember = hasPower(levels, levels?.kick ?? 50);

  const reportUpdateError = (session: (typeof dialogSession)['current'], error: unknown) => {
    if (!session || dialogSession.current !== session) return;
    setUpdateError(error instanceof MatrixError && typeof error.data.error === 'string' ? error.data.error : null);
  };

  // The name as edited so far, re-seeded whenever the dialog (re)opens for a conversation.
  const [name, setName] = useState(initial.displayName);
  useEffect(() => {
    if (open) setName(initial.displayName);
  }, [open, initial.displayName]);

  // Avatar (pending until Save)
  const [avatar, setAvatar] = useState<{ mxc: string; preview: string }>();
  const [isUploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarUpload = useRef<AbortController>(undefined);
  const [cropFile, setCropFile] = useState<File>();
  const [cropOpen, setCropOpen] = useState(false);
  const discardName = !canRename && name.trim() !== initial.displayName.trim();
  const discardAvatar = !canChangeAvatar && Boolean(avatar);

  useEffect(() => {
    if (canChangeAvatar) return;
    avatarUpload.current?.abort();
    setCropOpen(false);
    setCropFile(undefined);
  }, [canChangeAvatar]);

  const searchPending = searchQuery.trim() !== terms;
  const {
    searchResults: candidates,
    loading,
    error,
  } = useChatRecipientDirectory(canAddMember && !searchPending ? terms : '', currentUser?.id);
  useReportedQueryError(error);

  const { constraintsFor } = useVisualConstraints({ skip: !open });
  const visualConstraints = constraintsFor('avatar') ?? undefined;

  useEffect(() => {
    setAvatar(undefined);
    return () => avatarUpload.current?.abort();
  }, [open, conversationId]);

  useEffect(
    () => () => {
      if (avatar) URL.revokeObjectURL(avatar.preview);
    },
    [avatar]
  );

  const memberIds = new Set(members.map(member => member.id));
  const searchResults = candidates.filter(user => !memberIds.has(user.id));
  const setSearchTerms = useRef(debounce((value: string) => setTerms(value.trim()), 300)).current;
  useEffect(() => () => setSearchTerms.cancel(), [setSearchTerms]);

  const clearSearch = () => {
    setSearchTerms.cancel();
    setSearchQuery('');
    setTerms('');
  };

  const onSearchChange = (query: string) => {
    setSearchQuery(query);
    setSearchTerms(query);
  };

  const groupRoom = () => {
    if (!client || !roomId) throw new Error('No Matrix room for the group');
    return { client, roomId };
  };

  const onAddMember = async (userId: string) => {
    const { client, roomId } = groupRoom();
    const member = nativeMatrixId(userId, '@', client);
    if (!member) throw new Error('Invalid Matrix member');
    await client.invite(roomId, member);
    clearSearch();
  };

  const onRemoveMember = async (userId: string) => {
    const { client, roomId } = groupRoom();
    const member = nativeMatrixId(userId, '@', client);
    if (!member) throw new Error('Invalid Matrix member');
    setUpdateError(undefined);
    const session = dialogSession.current;
    await client.kick(roomId, member).catch(error => reportUpdateError(session, error));
  };

  const onAvatarFileSelected = (file: File) => {
    setCropFile(file);
    setCropOpen(true);
  };

  const onCropSave = async (file: File) => {
    if (!mayEditState(readLevels(), EventType.RoomAvatar)) return;
    const { client } = groupRoom();
    avatarUpload.current?.abort();
    const upload = new AbortController();
    avatarUpload.current = upload;
    setUploadingAvatar(true);
    try {
      const mxc = await uploadNativeRoomMedia(client, file, upload.signal);
      if (upload.signal.aborted || !mayEditState(readLevels(), EventType.RoomAvatar)) return;
      setAvatar({ mxc, preview: URL.createObjectURL(file) });
      setCropOpen(false);
      setCropFile(undefined);
    } catch (error) {
      if (!upload.signal.aborted) throw error;
    } finally {
      if (avatarUpload.current === upload) {
        avatarUpload.current = undefined;
        setUploadingAvatar(false);
      }
    }
  };

  const onCropCancel = () => {
    avatarUpload.current?.abort();
    setCropOpen(false);
    setCropFile(undefined);
  };

  const onSave = async (displayName: string) => {
    const name = displayName.trim();
    const rename = name !== initial.displayName.trim();
    const currentLevels = readLevels();
    if (
      (rename && !mayEditState(currentLevels, EventType.RoomName)) ||
      (avatar && !mayEditState(currentLevels, EventType.RoomAvatar))
    ) {
      return;
    }
    const { client, roomId } = groupRoom();
    setUpdateError(undefined);
    setSaving(true);
    const session = dialogSession.current;
    try {
      if (rename) await client.setRoomName(roomId, name);
      if (avatar) await client.sendStateEvent(roomId, EventType.RoomAvatar, { url: avatar.mxc });
      if (session === dialogSession.current) onOpenChange(false);
    } catch (error) {
      reportUpdateError(session, error);
    } finally {
      if (session === dialogSession.current) setSaving(false);
    }
  };

  const onOpenChange = (next: boolean) => {
    dialogSession.current = next ? { client, roomId } : undefined;
    setUpdateError(undefined);
    setSaving(false);
    setOpen(next);
    if (!next) {
      clearSearch();
      setCropOpen(false);
      setCropFile(undefined);
    }
  };

  const openDialog = () => {
    clearSearch();
    onOpenChange(true);
  };

  const avatarUrl = avatar?.preview ?? initial.avatarUrl;

  return {
    open,
    openDialog,
    onOpenChange,
    searchQuery,
    onSearchChange,
    searchResults,
    loading: loading || searchPending,
    onAddMember: canAddMember ? onAddMember : undefined,
    onRemoveMember: canRemoveMember ? onRemoveMember : undefined,
    name,
    onNameChange: canRename ? setName : undefined,
    nameIssue: canRename ? groupNameIssue(name) : undefined,
    onSave: canRename || canChangeAvatar ? onSave : undefined,
    onDiscardUnavailableChanges:
      discardName || discardAvatar
        ? () => {
            if (discardName) setName(initial.displayName);
            if (discardAvatar) setAvatar(undefined);
          }
        : undefined,
    updateError,
    saving,
    // avatar
    avatarUrl,
    avatarDirty: Boolean(avatar),
    isUploadingAvatar,
    onAvatarFileSelected: canChangeAvatar ? onAvatarFileSelected : undefined,
    cropFile,
    cropOpen,
    onCropSave,
    onCropCancel,
    visualConstraints,
  };
};
