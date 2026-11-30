import { describe, expect, it } from 'vitest';
import {
  CHANNEL_NOT_OFFERED,
  PURPOSE_LEAF,
  toNotificationSettings,
  withNotificationChoice,
  withSound,
} from '../nativeNotificationPrefs';

describe('nativeNotificationPrefs — the importer correspondence', () => {
  it('maps the 42 editable purposes onto 41 legacy leaves (one leaf shared by two purposes)', () => {
    expect(Object.keys(PURPOSE_LEAF)).toHaveLength(42);
    expect(new Set(Object.values(PURPOSE_LEAF)).size).toBe(41);
    expect(PURPOSE_LEAF.membership_requested).toBe(PURPOSE_LEAF.organization_message_sender);
  });
});

describe('toNotificationSettings', () => {
  it('reads the effective channels per purpose into the tab model, absent channels off', () => {
    const settings = toNotificationSettings(
      {
        space_communication_updates: { inapp: true, email: false, push: true },
        member_joined: { email: true },
        invitation_received: { inapp: true, email: true },
        platform_admin_space_created: { inapp: false, email: true, push: false },
        vc_invited: { inapp: true, email: false, push: false },
      },
      { notification_sounds: { chat_message: false, in_app: true } }
    );

    expect(settings.space?.communicationUpdates).toEqual({ inApp: true, email: false, push: true });
    expect(settings.spaceAdmin?.communityNewMember).toEqual({ inApp: false, email: true, push: false });
    expect(settings.user?.membership?.spaceCommunityInvitationReceived).toEqual({
      inApp: true,
      email: true,
      push: false,
    });
    expect(settings.platformAdmin?.spaceCreated).toEqual({ inApp: false, email: true, push: false });
    expect(settings.virtualContributor?.adminSpaceCommunityInvitation).toEqual({
      inApp: true,
      email: false,
      push: false,
    });
    expect(settings.sound).toEqual({ chatMessage: false, inAppNotification: true });
    // A purpose the server did not report has no row value (the mapper shows it off), never an invented one.
    expect(settings.space?.collaborationCalloutPublished).toBeUndefined();
  });

  it('leaves the sounds unset when core/user_settings carries none', () => {
    expect(toNotificationSettings({}, {}).sound).toEqual({ chatMessage: undefined, inAppNotification: undefined });
  });
});

describe('withNotificationChoice', () => {
  const current = {
    membership_requested: { inapp: true, email: true },
    organization_message_sender: { email: true },
    comment_reply: { inapp: false, email: true, push: false },
  };

  it('changes the channel on every purpose of a shared leaf that offers it, keeping all other purposes', () => {
    expect(withNotificationChoice(current, 'spaceAdmin', 'communityApplicationReceived', 'email', false)).toEqual({
      membership_requested: { inapp: true, email: false },
      organization_message_sender: { email: false },
      comment_reply: { inapp: false, email: true, push: false },
    });
  });

  it('changes only the purposes that offer the channel', () => {
    expect(withNotificationChoice(current, 'spaceAdmin', 'communityApplicationReceived', 'inApp', false)).toEqual({
      ...current,
      membership_requested: { inapp: false, email: true },
    });
  });

  it('refuses a channel no purpose of the row offers, writing nothing', () => {
    expect(() => withNotificationChoice(current, 'spaceAdmin', 'communityApplicationReceived', 'push', true)).toThrow(
      CHANNEL_NOT_OFFERED
    );
    expect(() => withNotificationChoice(current, 'space', 'communicationUpdates', 'email', true)).toThrow(
      CHANNEL_NOT_OFFERED
    );
  });

  it('addresses nested user membership rows by their dot path', () => {
    expect(
      withNotificationChoice(
        { invitation_received: { inapp: true, email: true } },
        'user',
        'membership.spaceCommunityInvitationReceived',
        'email',
        false
      )
    ).toEqual({ invitation_received: { inapp: true, email: false } });
  });
});

describe('withSound', () => {
  it('changes one sound and keeps the sibling and every other setting', () => {
    expect(
      withSound(
        { language: 'de', notification_sounds: { chat_message: true, in_app: false } },
        'inAppNotification',
        true
      )
    ).toEqual({
      language: 'de',
      notification_sounds: { chat_message: true, in_app: true },
    });
    expect(withSound({}, 'chatMessage', false)).toEqual({ notification_sounds: { chat_message: false } });
  });
});
