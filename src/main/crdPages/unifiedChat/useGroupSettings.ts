import { debounce } from 'lodash-es';
import type { EventType } from 'matrix-js-sdk';
import { useEffect, useRef, useState } from 'react';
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

  const searchPending = searchQuery.trim() !== terms;
  const {
    searchResults: candidates,
    loading,
    error,
  } = useChatRecipientDirectory(open && !searchPending ? terms : '', currentUser?.id);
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
    const roomId = client && conversationId && nativeMatrixId(conversationId, '!', client);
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
    await client.kick(roomId, member);
  };

  const onAvatarFileSelected = (file: File) => {
    setCropFile(file);
    setCropOpen(true);
  };

  const onCropSave = async (file: File) => {
    const { client } = groupRoom();
    avatarUpload.current?.abort();
    const upload = new AbortController();
    avatarUpload.current = upload;
    setUploadingAvatar(true);
    try {
      const mxc = await uploadNativeRoomMedia(client, file, upload.signal);
      if (upload.signal.aborted) return;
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
    const { client, roomId } = groupRoom();
    const name = displayName.trim();
    setSaving(true);
    try {
      if (name !== initial.displayName) await client.setRoomName(roomId, name);
      if (avatar) await client.sendStateEvent(roomId, 'm.room.avatar' as EventType.RoomAvatar, { url: avatar.mxc });
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const openDialog = () => {
    clearSearch();
    setOpen(true);
  };

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      clearSearch();
      setCropOpen(false);
      setCropFile(undefined);
    }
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
    onAddMember,
    onRemoveMember,
    name,
    onNameChange: setName,
    // A group with a photo, saved or pending, must keep a name.
    nameIssue: groupNameIssue(name, Boolean(avatarUrl)),
    onSave,
    saving,
    // avatar
    avatarUrl,
    avatarDirty: Boolean(avatar),
    isUploadingAvatar,
    onAvatarFileSelected,
    cropFile,
    cropOpen,
    onCropSave,
    onCropCancel,
    visualConstraints,
  };
};
