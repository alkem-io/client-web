import { render, screen } from '@testing-library/react';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { expect, it } from 'vitest';
import {
  NotificationCategory,
  NotificationMessageMediaKind,
  NotificationState,
} from '@/core/apollo/generated-v2/graphql-schema';
import bg from '@/crd/i18n/common/common.bg.json';
import de from '@/crd/i18n/common/common.de.json';
import en from '@/crd/i18n/common/common.en.json';
import es from '@/crd/i18n/common/common.es.json';
import fr from '@/crd/i18n/common/common.fr.json';
import nl from '@/crd/i18n/common/common.nl.json';
import notifications from '@/crd/i18n/notifications/notifications.en.json';
import { noticeContent, notificationItem } from './notificationItem';
import { notificationSubjects } from './notificationSubjects';

it.each(Object.entries({ bg, de, en, es, fr, nl }))('has a subject in %s for every inbox purpose', (_, locale) => {
  const subjects: Record<string, { subject: string }> = locale.components.inAppNotifications.type;
  for (const key of notificationSubjects.values()) {
    expect(subjects[key]?.subject, key).toBeTruthy();
  }
  const named = subjects.NATIVE_CHAT_MENTION?.subject;
  const unnamed = subjects.NATIVE_CHAT_MENTION_UNNAMED?.subject;
  expect(named).toContain('{{triggeredByName}}');
  expect(named).toContain('{{chatName}}');
  expect(unnamed).toContain('{{triggeredByName}}');
  expect(unnamed).not.toContain('{{chatName}}');
});

it.each([
  ['member joined', 'member_joined', undefined, '"Marc Member" joined Garden'],
  ['plain join', 'user_membership_space_community_joined', undefined, 'Garden - Welcome to the community!'],
  [
    'imported join after an accepted application',
    'user_membership_space_community_joined',
    undefined,
    'Garden - Welcome to the community!',
  ],
  [
    'imported declined application',
    'user_membership_space_community_joined',
    'declined',
    'Ada Admin declined your application to join Garden',
  ],
  ['accepted application', 'user_membership_space_community_joined', 'accepted', 'Garden - Welcome to the community!'],
  [
    'invitation with no outcome',
    'space_admin_community_invitation_response',
    undefined,
    'Marc Member responded to the invitation to join Garden.',
  ],
  [
    'accepted invitation',
    'space_admin_community_invitation_response',
    'accepted',
    'Marc Member accepted the invitation to join Garden',
  ],
  [
    'declined invitation',
    'space_admin_community_invitation_response',
    'declined',
    'Marc Member declined the invitation to join Garden',
  ],
  [
    'accepted associate invitation',
    'organization_admin_associate_invitation_response',
    'accepted',
    'Ada Admin accepted the invitation to associate with Garden',
  ],
  [
    'associate application with no outcome',
    'user_membership_organization_associate_application_decided',
    undefined,
    'Your application to associate with Garden has been decided.',
  ],
  [
    'accepted associate application',
    'user_membership_organization_associate_application_decided',
    'accepted',
    'Your application to associate with Garden was accepted.',
  ],
  [
    'declined associate application',
    'user_membership_organization_associate_application_decided',
    'declined',
    'Your application to associate with Garden was declined.',
  ],
])('reads actors in performer-then-subject order for %s', async (scenario, type, outcome, expected) => {
  const i18n = createInstance();
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': en, 'crd-notifications': notifications } },
  });
  const [admin, member, space, request] = [
    '0b5b2f7e-6c1f-4a8e-9a43-2f4f0c7d1a11',
    '1c6c3f8f-7d2a-4b9f-8b54-3a5a1d8e2b22',
    '2d7d4a9a-8e3b-4caa-9c65-4b6b2e9f3c33',
    '3e8e5bab-9f4c-4dbb-8d76-5c7c3faa4d44',
  ];
  const place = type.includes('organization') ? { organizations: [space] } : { spaces: [space] };
  const requests =
    type === 'user_membership_space_community_joined' && scenario !== 'plain join' ? { requests: [request] } : {};
  const payload = { refs: { actors: [admin, member], ...place, ...requests }, ...(outcome ? { outcome } : {}) };
  const content = noticeContent(payload);
  expect(content).toMatchObject({ actor: admin, target: member });
  const item = notificationItem(
    {
      id: member,
      type,
      category: NotificationCategory.SpaceAdmin,
      state: NotificationState.Unread,
      createdAt: '2026-11-29T21:00:00Z',
      payload,
      messageText: null,
    },
    content,
    new Map([
      [admin, { displayName: 'Ada Admin', avatar: [] }],
      [member, { displayName: 'Marc Member', avatar: [] }],
      [space, { displayName: 'Garden', avatar: [] }],
    ]),
    i18n.getFixedT('en', 'crd-notifications'),
    i18n.getFixedT('en', 'crd-common')
  );
  render(<I18nextProvider i18n={i18n}>{item.title}</I18nextProvider>);
  expect(screen.getByText(expected)).toBeVisible();
  expect(item.avatarFallback).toBe(type === 'member_joined' ? 'MM' : 'AA');
});

it.each([
  ['Message excerpt', 'user_conversation_message_direct', 'Ada Admin sent you a DM', 'Message excerpt', null],
  [
    'Message excerpt',
    'user_conversation_message_group',
    'Ada Admin sent a message in the group chat',
    'Message excerpt',
    null,
  ],
  ['Image', 'user_conversation_message_direct', 'Ada Admin sent you a DM', null, NotificationMessageMediaKind.Image],
  [
    'Attachment',
    'user_conversation_message_direct',
    'Ada Admin sent you a DM',
    '  ',
    NotificationMessageMediaKind.File,
  ],
  [
    'A caption',
    'user_conversation_message_direct',
    'Ada Admin sent you a DM',
    'A caption',
    NotificationMessageMediaKind.Image,
  ],
])('shows %s and the sender sentence for %s', async (excerpt, type, title, messageText, messageMediaKind) => {
  const i18n = createInstance();
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': en, 'crd-notifications': notifications } },
  });
  const actor = '0b5b2f7e-6c1f-4a8e-9a43-2f4f0c7d1a11';
  const room = '03851ac3-549d-4fce-afad-39237fd6c0e6';
  const message = '452071d2-4280-46c4-989a-e2e1a05e4fb8';
  const payload = { refs: { actors: [actor], rooms: [room], messages: [message] } };
  const item = notificationItem(
    {
      id: message,
      type,
      category: NotificationCategory.Messages,
      state: NotificationState.Unread,
      createdAt: '2026-11-29T21:00:00Z',
      payload,
      messageText,
      messageMediaKind,
    },
    noticeContent(payload),
    new Map([[actor, { displayName: 'Ada Admin', avatar: [] }]]),
    i18n.getFixedT('en', 'crd-notifications'),
    i18n.getFixedT('en', 'crd-common')
  );
  render(
    <I18nextProvider i18n={i18n}>
      {item.title}
      {item.comment}
    </I18nextProvider>
  );
  expect(screen.getByText(title)).toBeVisible();
  expect(screen.getByText(excerpt)).toBeVisible();
});

const [mentioner, mentionRoom, mentionMessage, mentionPost] = [
  '0b5b2f7e-6c1f-4a8e-9a43-2f4f0c7d1a11',
  '03851ac3-549d-4fce-afad-39237fd6c0e6',
  '452071d2-4280-46c4-989a-e2e1a05e4fb8',
  '2d7d4a9a-8e3b-4caa-9c65-4b6b2e9f3c33',
];

it.each([
  [
    'names the group chat in a chat mention',
    {
      refs: { actors: [mentioner], rooms: [mentionRoom], messages: [mentionMessage] },
      chat_name: 'Design team',
    },
    'Ada mentioned you in Design team.',
  ],
  [
    'calls an unnamed chat a group chat in a chat mention',
    { refs: { actors: [mentioner], rooms: [mentionRoom], messages: [mentionMessage] } },
    'Ada mentioned you in a group chat.',
  ],
  [
    'keeps the comment mention sentence when the mention is on a post',
    { refs: { actors: [mentioner], posts: [mentionPost], rooms: [mentionRoom], messages: [mentionMessage] } },
    'Ada mentioned you in a comment on Weekly update:',
  ],
])('%s', async (_, payload, title) => {
  const i18n = createInstance();
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': en, 'crd-notifications': notifications } },
  });
  const item = notificationItem(
    {
      id: mentionMessage,
      type: 'mention',
      category: NotificationCategory.Messages,
      state: NotificationState.Unread,
      createdAt: '2026-11-29T21:00:00Z',
      payload,
      messageText: null,
    },
    noticeContent(payload),
    new Map([
      [mentioner, { displayName: 'Ada', avatar: [] }],
      [mentionPost, { displayName: 'Weekly update', avatar: [] }],
    ]),
    i18n.getFixedT('en', 'crd-notifications'),
    i18n.getFixedT('en', 'crd-common')
  );
  render(<I18nextProvider i18n={i18n}>{item.title}</I18nextProvider>);
  expect(screen.getByText(title)).toBeVisible();
});

it.each([
  ['names the offered role that was not given', { withheld_roles: ['owner'] }, 'The Owner role could not be granted.'],
  ['adds nothing when every offered role was given', {}, undefined],
])('%s on the admins’ invitation-accepted notice (server-go#392)', async (_, withheld, expected) => {
  const i18n = createInstance();
  await i18n.init({
    lng: 'en',
    defaultNS: 'crd-common',
    resources: { en: { 'crd-common': en, 'crd-notifications': notifications } },
  });
  const [invitee, organization] = ['1c6c3f8f-7d2a-4b9f-8b54-3a5a1d8e2b22', '2d7d4a9a-8e3b-4caa-9c65-4b6b2e9f3c33'];
  const payload = {
    refs: { actors: [invitee, invitee], organizations: [organization] },
    outcome: 'accepted',
    ...withheld,
  };
  const item = notificationItem(
    {
      id: invitee,
      type: 'organization_admin_associate_invitation_response',
      category: NotificationCategory.Organization,
      state: NotificationState.Unread,
      createdAt: '2026-12-24T21:00:00Z',
      payload,
      messageText: null,
    },
    noticeContent(payload),
    new Map([
      [invitee, { displayName: 'Ivy Invitee', avatar: [] }],
      [organization, { displayName: 'Garden', avatar: [] }],
    ]),
    i18n.getFixedT('en', 'crd-notifications'),
    i18n.getFixedT('en', 'crd-common')
  );
  render(
    <I18nextProvider i18n={i18n}>
      {item.title}
      {item.comment}
    </I18nextProvider>
  );
  expect(screen.getByText('Ivy Invitee accepted the invitation to associate with Garden')).toBeVisible();
  if (expected) {
    expect(screen.getByText(expected)).toBeVisible();
  } else {
    expect(item.comment).toBeUndefined();
  }
});
