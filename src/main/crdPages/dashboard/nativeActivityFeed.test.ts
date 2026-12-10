import { render, screen } from '@testing-library/react';
import type { TFunction } from 'i18next';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { V2DashboardActivityQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { ActivityItem } from '@/crd/components/dashboard/ActivityItem';
import commonEn from '@/crd/i18n/common/common.en.json';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { activityMessageRef, mapNativeActivityToFeedItems } from './dashboardDataMappers';

type NativeActivity = V2DashboardActivityQuery['activity']['edges'][number]['node'];

const t = ((key: string, options?: { subject?: string }) =>
  options?.subject ? `${key}:${options.subject}` : key) as unknown as TFunction;

const activity = (type: string, subject: NativeActivity['subject'], payload: unknown = {}): NativeActivity => ({
  id: `activity-${type}`,
  type,
  createdAt: '2026-11-20T10:00:00Z',
  payload,
  actor: { __typename: 'User', id: 'author', about: { displayName: 'Ann Author', ...aboutFacetFixture() } },
  space: { id: 'space-1', url: '/space-1', about: { displayName: 'Space one' } },
  subject,
});

const post = (url: string, displayName: string, parent?: { url: string; displayName: string }, roomId?: string) => ({
  __typename: 'Post' as const,
  id: url,
  entityType: 'post',
  url,
  about: { displayName },
  parentPost: parent ? { id: parent.url, url: parent.url, about: { displayName: parent.displayName } } : null,
  room: roomId ? { id: roomId } : null,
});

const map = (entry: NativeActivity) => mapNativeActivityToFeedItems([entry], t)[0];

// The native type is the legacy kebab kind (legacy-enums.tsv:10-21); the subject is the declared activity subject.
describe('mapNativeActivityToFeedItems (Query.activity → feed entries)', () => {
  it('callout published: the callout post, in its space', () => {
    expect(map(activity('callout-published', post('/c', 'Callout')))).toMatchObject({
      titlePlain: 'Callout',
      titleHref: '/c',
      contextName: 'Space one',
      userName: 'Ann Author',
      activityIconLabel: 'activity.iconLabel.CALLOUT_PUBLISHED',
    });
  });

  it('response and link: the subject post, with its parent callout as context (Post.parentPost)', () => {
    expect(map(activity('post-created', post('/r', 'Response', { url: '/c', displayName: 'Callout' })))).toMatchObject({
      titlePlain: 'Response',
      titleHref: '/r',
      contextName: 'Callout',
    });
    // Legacy links the whole row to the parent callout (links have no page of their own).
    expect(
      map(activity('callout-link-added', post('/l', 'Link', { url: '/c', displayName: 'Callout' })))
    ).toMatchObject({
      titlePlain: 'Link',
      titleHref: '/c',
      contextName: 'Callout',
    });
  });

  it('member joined, subspace and event: the subject actor / space / event post', () => {
    expect(
      map(
        activity('member-joined', {
          __typename: 'User',
          id: 'joiner',
          entityType: 'user',
          url: '/user/joiner',
          actorAbout: { displayName: 'Joe' },
        })
      )
    ).toMatchObject({
      titlePlain: 'components.activityLogView.description.MEMBER_JOINED:Joe',
      titleHref: '/user/joiner',
    });
    expect(
      map(
        activity('subspace-created', {
          __typename: 'Space',
          id: 'sub',
          entityType: 'space',
          url: '/space-1/sub',
          about: { displayName: 'Sub' },
        })
      )
    ).toMatchObject({ titlePlain: 'Sub', titleHref: '/space-1/sub', contextName: 'Space one' });
    expect(map(activity('calendar-event-created', post('/e', 'Event')))).toMatchObject({
      titlePlain: 'Event',
      contextName: 'Space one',
    });
  });

  it('whiteboard / memo created: the document, without a callout context (no parent carrier, H-activity-4)', () => {
    expect(
      map(
        activity('whiteboard-created', {
          __typename: 'Document',
          id: 'doc',
          entityType: 'document',
          url: '/doc',
          documentAbout: { displayName: 'Board' },
        })
      )
    ).toMatchObject({ titlePlain: 'Board', titleHref: '/doc', contextName: undefined });
  });

  it('comments and updates whose text is not read show their activity label, never a blank title', () => {
    expect(map(activity('post-comment', post('/r', 'Response')))).toMatchObject({
      title: 'activity.iconLabel.CALLOUT_POST_COMMENT',
      titlePlain: 'activity.iconLabel.CALLOUT_POST_COMMENT',
      titleHref: '/r',
      contextName: 'Response',
    });
    expect(map(activity('discussion-comment', post('/c', 'Callout')))).toMatchObject({
      titlePlain: 'activity.iconLabel.DISCUSSION_COMMENT',
      titleHref: '/c',
      contextName: 'Callout',
    });
    expect(map(activity('update-sent', { __typename: 'Room', id: 'room', entityType: 'room' }))).toMatchObject({
      titlePlain: 'activity.iconLabel.UPDATE_SENT',
      titleHref: '/space-1',
      contextName: 'Space one',
    });
  });

  it('comments and updates show the text read for their message, as markdown', () => {
    const comment = activity('post-comment', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm1' });
    const discussion = activity('discussion-comment', post('/c', 'Callout', undefined, 'callout-room'), {
      message_id: 'm2',
    });
    const update = activity(
      'update-sent',
      { __typename: 'Room', id: 'updates', entityType: 'room' },
      {
        message_id: 'm3',
      }
    );
    const unreadable = activity('post-comment', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm4' });
    const texts = new Map([
      ['m1', 'Nice **work**'],
      ['m2', 'Agreed'],
      ['m3', 'We moved the _meeting_'],
      ['m4', null],
    ]);
    const items = mapNativeActivityToFeedItems([comment, discussion, update, unreadable], t, texts);
    expect(items.map(item => item.titlePlain)).toEqual([
      'Nice work',
      'Agreed',
      'We moved the meeting',
      'activity.iconLabel.CALLOUT_POST_COMMENT',
    ]);
    render(createElement(ActivityItem, items[0]));
    expect(screen.getByText('work').tagName).toBe('STRONG');
  });

  it('a message with nothing to preview (only a rule or an image) keeps its activity label', () => {
    const rule = activity('post-comment', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm1' });
    const image = activity('post-comment', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm2' });
    const texts = new Map([
      ['m1', '---'],
      ['m2', '![chart](https://example.org/chart.png)'],
    ]);
    const items = mapNativeActivityToFeedItems([rule, image], t, texts);
    expect(items.map(item => [item.title, item.titlePlain])).toEqual([
      ['activity.iconLabel.CALLOUT_POST_COMMENT', 'activity.iconLabel.CALLOUT_POST_COMMENT'],
      ['activity.iconLabel.CALLOUT_POST_COMMENT', 'activity.iconLabel.CALLOUT_POST_COMMENT'],
    ]);
  });

  it('the message of a comment is in its post comments room, of an update in the updates room; other kinds have none', () => {
    expect(
      activityMessageRef(activity('post-comment', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm' }))
    ).toEqual({ roomId: 'post-room', messageId: 'm' });
    expect(
      activityMessageRef(
        activity('discussion-comment', post('/c', 'Callout', undefined, 'callout-room'), { message_id: 'm' })
      )
    ).toEqual({ roomId: 'callout-room', messageId: 'm' });
    expect(
      activityMessageRef(
        activity('update-sent', { __typename: 'Room', id: 'updates', entityType: 'room' }, { message_id: 'm' })
      )
    ).toEqual({ roomId: 'updates', messageId: 'm' });
    // No room readable, no message reference, or a kind without a message: nothing to read.
    expect(activityMessageRef(activity('post-comment', post('/r', 'Response'), { message_id: 'm' }))).toBeUndefined();
    expect(
      activityMessageRef(activity('post-comment', post('/r', 'Response', undefined, 'post-room')))
    ).toBeUndefined();
    expect(
      activityMessageRef(activity('post-created', post('/r', 'Response', undefined, 'post-room'), { message_id: 'm' }))
    ).toBeUndefined();
  });

  it("an actor the reader cannot read (actor null) shows as legacy's Former member, with no avatar and no profile link", () => {
    const tEn = ((key: string) =>
      key === 'components.activityLogView.formerMember'
        ? commonEn.components.activityLogView.formerMember
        : key) as unknown as TFunction;
    const [item] = mapNativeActivityToFeedItems(
      [{ ...activity('post-comment', post('/r', 'Response')), actor: null }],
      tEn
    );
    expect(item).toMatchObject({ userName: 'Former member', avatarInitials: 'FM', avatarUrl: undefined });
    render(createElement(ActivityItem, item));
    expect(screen.getByRole('link', { name: /^Former member/ })).toHaveAttribute('href', '/r');
    expect(screen.getByText('FM')).toBeInTheDocument();
    expect(screen.getByText('Former member')).toBeVisible();
    expect(screen.queryByRole('img', { name: 'Former member' })).toBeNull();
  });

  it('a present actor with a null display name keeps its own presentation and avatar, never Former member', () => {
    const avatar = { namespace: 'profile', name: 'avatar', value: { file_id: 'face' } };
    const [item] = mapNativeActivityToFeedItems(
      [
        {
          ...activity('post-comment', post('/r', 'Response')),
          actor: { __typename: 'User', id: 'nameless', about: { displayName: null, ...aboutFacetFixture([avatar]) } },
        },
      ],
      t
    );
    expect(item).toMatchObject({ userName: '', avatarInitials: '?', avatarUrl: '/api/files/face' });
  });

  it('a present actor whose about is null keeps its own presentation, never Former member', () => {
    const [item] = mapNativeActivityToFeedItems(
      [
        {
          ...activity('post-comment', post('/r', 'Response')),
          actor: { __typename: 'GenericActor', id: 'hidden', about: null },
        },
      ],
      t
    );
    expect(item).toMatchObject({ userName: '', avatarInitials: '?', avatarUrl: undefined });
  });
});
