import { render, screen } from '@testing-library/react';
import type { TFunction } from 'i18next';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { V2DashboardActivityQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { ActivityItem } from '@/crd/components/dashboard/ActivityItem';
import commonEn from '@/crd/i18n/common/common.en.json';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { mapNativeActivityToFeedItems } from './dashboardDataMappers';

type NativeActivity = V2DashboardActivityQuery['activity']['edges'][number]['node'];

const t = ((key: string, options?: { subject?: string }) =>
  options?.subject ? `${key}:${options.subject}` : key) as unknown as TFunction;

const activity = (
  type: string,
  subject: NativeActivity['subject'],
  messageText: string | null = null,
  parentPost: NativeActivity['parentPost'] = null
): NativeActivity => ({
  id: `activity-${type}`,
  type,
  createdAt: '2026-11-20T10:00:00Z',
  messageText,
  actor: { __typename: 'User', id: 'author', about: { displayName: 'Ann Author', ...aboutFacetFixture() } },
  space: { id: 'space-1', url: '/space-1', about: { displayName: 'Space one' } },
  subject,
  parentPost,
});

const post = (url: string, displayName: string, parent?: { url: string; displayName: string }) => ({
  __typename: 'Post' as const,
  id: url,
  entityType: 'post',
  url,
  about: { displayName },
  parentPost: parent ? { id: parent.url, url: parent.url, about: { displayName: parent.displayName } } : null,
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

  it('whiteboard / memo created: the response named, in its collection (Activity.parentPost)', () => {
    const document = (url: string) => ({
      __typename: 'Document' as const,
      id: url,
      entityType: 'document',
      url,
      documentAbout: null,
    });
    const response = (id: string, displayName: string, collection: string) => ({
      id,
      about: { displayName },
      parentPost: { id: `${id}-collection`, about: { displayName: collection } },
    });
    const sketchUrl = '/space-1/collaboration/ideas/posts/sketch/sketch';
    const notesUrl = '/space-1/collaboration/notes/posts/meeting/meeting';
    expect(
      map(activity('whiteboard-created', document(sketchUrl), null, response('sketch', 'Team sketch', 'Ideas board')))
    ).toMatchObject({ titlePlain: 'Team sketch', titleHref: sketchUrl, contextName: 'Ideas board' });
    expect(
      map(activity('memo-created', document(notesUrl), null, response('meeting', 'Meeting notes', 'Notes')))
    ).toMatchObject({ titlePlain: 'Meeting notes', titleHref: notesUrl, contextName: 'Notes' });
  });

  it.each([
    ['whiteboard-created', 'CALLOUT_WHITEBOARD_CREATED'],
    ['memo-created', 'CALLOUT_MEMO_CREATED'],
  ])('uses the activity label for %s when its document and post names are unavailable', (type, label) => {
    const subject = { __typename: 'Document' as const, id: 'hidden-name', entityType: 'document', documentAbout: null };
    expect(map(activity(type, subject, null, null))).toMatchObject({
      title: `activity.iconLabel.${label}`,
      titlePlain: `activity.iconLabel.${label}`,
    });
  });

  it('uses the holding callout as context for a framing whiteboard', () => {
    const subject = { __typename: 'Document' as const, id: 'framing', entityType: 'document', documentAbout: null };
    const callout = { id: 'callout', about: { displayName: 'Ideas' }, parentPost: null };
    expect(map(activity('whiteboard-content-modified', subject, null, callout))).toMatchObject({
      titlePlain: 'Ideas',
      contextName: 'Ideas',
    });
  });

  it('keeps a standalone document’s name and uses its holding callout as context', () => {
    const subject = {
      __typename: 'Document' as const,
      id: 'document',
      entityType: 'document',
      url: '/document',
      documentAbout: { displayName: 'Meeting notes' },
    };
    const callout = { id: 'callout', about: { displayName: 'Notes' } };
    expect(map(activity('memo-created', subject, null, callout))).toMatchObject({
      titlePlain: 'Meeting notes',
      titleHref: '/document',
      contextName: 'Notes',
    });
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

  it('comments and updates show the text returned with the page as markdown', () => {
    const comment = activity('post-comment', post('/r', 'Response'), 'Nice **work**');
    const discussion = activity('discussion-comment', post('/c', 'Callout'), 'Agreed');
    const update = activity(
      'update-sent',
      { __typename: 'Room', id: 'updates', entityType: 'room' },
      'We moved the _meeting_'
    );
    const unreadable = activity('post-comment', post('/r', 'Response'));
    const items = mapNativeActivityToFeedItems([comment, discussion, update, unreadable], t);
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
    const rule = activity('post-comment', post('/r', 'Response'), '---');
    const image = activity('post-comment', post('/r', 'Response'), '![chart](https://example.org/chart.png)');
    const items = mapNativeActivityToFeedItems([rule, image], t);
    expect(items.map(item => [item.title, item.titlePlain])).toEqual([
      ['activity.iconLabel.CALLOUT_POST_COMMENT', 'activity.iconLabel.CALLOUT_POST_COMMENT'],
      ['activity.iconLabel.CALLOUT_POST_COMMENT', 'activity.iconLabel.CALLOUT_POST_COMMENT'],
    ]);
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
