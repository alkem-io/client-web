import type {
  NotificationChannels,
  NotificationSettings,
} from '@/domain/community/userAdmin/tabs/model/NotificationSettings.model';
import { asSettingsValue, type NativeSettingsValue } from '@/domain/community/userCurrent/native/useNativeUserSettings';
import type { ChannelType, NotificationGroupId, SoundKey } from './notificationPayloadBuilders';

/**
 * The legacy settings leaf of each native notification purpose: the importer's correspondence, the one mapping
 * (server cmd/importer/notifications/preferences.sql, A10.1/A10.2). Two purposes share one leaf
 * (membership_requested, organization_message_sender); signup_welcome and password_changed have none (not editable).
 */
export const PURPOSE_LEAF: Readonly<Record<string, string>> = {
  organization_message: 'organization.adminMessageReceived',
  organization_mention: 'organization.adminMentioned',
  organization_invited_to_space: 'organization.adminSpaceCommunityInvitation',
  organization_admin_associate_invitation_response: 'organization.adminAssociateInvitationResponse',
  organization_associate_application: 'organization.adminAssociateApplicationReceived',
  organization_admin_associate_joined: 'organization.adminAssociateJoined',
  forum_discussion: 'platform.forumDiscussionCreated',
  platform_forum_discussion_comment: 'platform.forumDiscussionComment',
  platform_admin_user_profile_created: 'platform.admin.userProfileCreated',
  platform_admin_user_profile_removed: 'platform.admin.userProfileRemoved',
  platform_admin_space_created: 'platform.admin.spaceCreated',
  platform_admin_user_global_role_changed: 'platform.admin.userGlobalRoleChanged',
  platform_admin_user_email_changed: 'platform.admin.userEmailChanged',
  membership_requested: 'space.admin.communityApplicationReceived',
  organization_message_sender: 'space.admin.communityApplicationReceived',
  member_joined: 'space.admin.communityNewMember',
  space_admin_community_invitation_response: 'space.admin.communityInvitationResponse',
  space_admin_communication_message_received: 'space.admin.communicationMessageReceived',
  space_admin_collaboration_callout_contribution_created: 'space.admin.collaborationCalloutContributionCreated',
  space_admin_user_email_changed: 'space.admin.userEmailChanged',
  space_admin_collaboration_callout_form_response_received: 'space.admin.collaborationCalloutFormResponseReceived',
  space_communication_updates: 'space.communicationUpdates',
  response_received: 'space.collaborationCalloutContributionCreated',
  space_collaboration_callout_post_contribution_comment: 'space.collaborationCalloutPostContributionComment',
  space_collaboration_callout_comment: 'space.collaborationCalloutComment',
  post_published: 'space.collaborationCalloutPublished',
  space_community_calendar_events: 'space.communityCalendarEvents',
  space_collaboration_poll_vote_cast_on_own_poll: 'space.collaborationPollVoteCastOnOwnPoll',
  space_collaboration_poll_vote_cast_on_poll_i_voted_on: 'space.collaborationPollVoteCastOnPollIVotedOn',
  space_collaboration_poll_modified_on_poll_i_voted_on: 'space.collaborationPollModifiedOnPollIVotedOn',
  space_collaboration_poll_vote_affected_by_option_change: 'space.collaborationPollVoteAffectedByOptionChange',
  space_collaboration_callout_reaction: 'space.collaborationCalloutReaction',
  mention: 'user.mentioned',
  comment_reply: 'user.commentReply',
  message_received: 'user.messageReceived',
  user_conversation_message_direct: 'user.conversationMessageDirect',
  user_conversation_message_group: 'user.conversationMessageGroup',
  invitation_received: 'user.membership.spaceCommunityInvitationReceived',
  user_membership_space_community_joined: 'user.membership.spaceCommunityJoined',
  user_membership_organization_associate_invitation_received: 'user.membership.organizationAssociateInvitationReceived',
  user_membership_organization_associate_application_decided: 'user.membership.organizationAssociateApplicationDecided',
  vc_invited: 'virtualContributor.adminSpaceCommunityInvitation',
};

/** Where each settings group sits in the legacy leaf paths. */
const GROUP_PATH: Readonly<Record<NotificationGroupId, string>> = {
  space: 'space',
  spaceAdmin: 'space.admin',
  user: 'user',
  organization: 'organization',
  platform: 'platform',
  platformAdmin: 'platform.admin',
  virtualContributor: 'virtualContributor',
};

/** The native channel of each legacy channel. */
const NATIVE_CHANNEL: Readonly<Record<ChannelType, string>> = { inApp: 'inapp', email: 'email', push: 'push' };

/** The native core/user_settings key of each sound. */
export const NATIVE_SOUND_KEY: Readonly<Record<SoundKey, string>> = {
  chatMessage: 'chat_message',
  inAppNotification: 'in_app',
};

const setLeaf = (root: Record<string, unknown>, leaf: string, value: NotificationChannels) => {
  const path = leaf.split('.');
  let node = root;
  for (const key of path.slice(0, -1)) {
    const child = asSettingsValue(node[key]) ?? {};
    node[key] = child;
    node = child;
  }
  const last = path[path.length - 1];
  // A shared leaf shows its first purpose (the importer wrote the same legacy choice into both).
  if (!(last in node)) node[last] = value;
};

/**
 * The settings tab's model from the native values: the effective channels per purpose (Actor.notificationPrefs; a
 * channel the purpose does not offer, or locks, is absent and shows off) and the sounds of core/user_settings.
 */
export const toNotificationSettings = (
  notificationPrefs: NativeSettingsValue,
  settings: NativeSettingsValue | undefined
): NotificationSettings => {
  const root: Record<string, unknown> = {};
  for (const [purpose, leaf] of Object.entries(PURPOSE_LEAF)) {
    const channels = asSettingsValue(notificationPrefs[purpose]);
    if (!channels) continue;
    setLeaf(root, leaf, {
      inApp: channels.inapp === true,
      email: channels.email === true,
      push: channels.push === true,
    });
  }
  const sounds = asSettingsValue(settings?.notification_sounds);
  const space = asSettingsValue(root.space);
  const platform = asSettingsValue(root.platform);
  return {
    space,
    spaceAdmin: asSettingsValue(space?.admin),
    user: asSettingsValue(root.user),
    organization: asSettingsValue(root.organization),
    platform,
    platformAdmin: asSettingsValue(platform?.admin),
    virtualContributor: asSettingsValue(root.virtualContributor),
    sound: {
      chatMessage: typeof sounds?.chat_message === 'boolean' ? sounds.chat_message : undefined,
      inAppNotification: typeof sounds?.in_app === 'boolean' ? sounds.in_app : undefined,
    },
  } as NotificationSettings;
};

/** Thrown for a channel no purpose of the row offers: nothing is written. */
export const CHANNEL_NOT_OFFERED = 'This notification channel cannot be changed';

/**
 * The whole core/notification_prefs value with one row's channel changed: setSettings replaces the user's choices,
 * so every other purpose keeps its current effective channels (written back as they are, which stores the same
 * choices), and the row's purposes that offer the channel take the new value.
 */
export const withNotificationChoice = (
  current: NativeSettingsValue,
  group: NotificationGroupId,
  property: string,
  type: ChannelType,
  next: boolean
): NativeSettingsValue => {
  const leaf = `${GROUP_PATH[group]}.${property}`;
  const channel = NATIVE_CHANNEL[type];
  const purposes = Object.entries(PURPOSE_LEAF)
    .filter(
      ([purpose, purposeLeaf]) => purposeLeaf === leaf && asSettingsValue(current[purpose])?.[channel] !== undefined
    )
    .map(([purpose]) => purpose);
  if (purposes.length === 0) throw new Error(CHANNEL_NOT_OFFERED);
  const value: NativeSettingsValue = { ...current };
  for (const purpose of purposes) value[purpose] = { ...asSettingsValue(current[purpose]), [channel]: next };
  return value;
};

/** core/user_settings with one sound changed, the sibling sound and every other key kept. */
export const withSound = (current: NativeSettingsValue, key: SoundKey, next: boolean): NativeSettingsValue => ({
  ...current,
  notification_sounds: { ...asSettingsValue(current.notification_sounds), [NATIVE_SOUND_KEY[key]]: next },
});
