import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { ContributionsPreviewConnector } from './ContributionsPreviewConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en' },
    t: (key: string, variables?: { count?: number }) =>
      key === 'callout.moreContributions' ? `+${variables?.count} more` : key,
  }),
}));

vi.mock(
  '@/domain/collaboration/calloutContributions/useCalloutContributions/useCalloutCollaborationPermissions',
  () => ({
    default: () => ({ canCreateContribution: false }),
  })
);

// jsdom has no grid layout: force the column count the preview grid reads.
const gridMock = vi.hoisted(() => ({ columnCount: 3 }));
vi.mock('@/crd/hooks/useGridColumnCount', () => ({
  useGridColumnCount: () => [gridMock.columnCount, () => {}],
}));

afterEach(() => {
  gridMock.columnCount = 3;
});

const title = (index: number) => `Contribution ${index + 1}`;

type Kind = 'whiteboard' | 'post' | 'link';

// The card's responses are its child posts in the page's space tree (021 FR-009): `loaded` of them are in the page's
// window, `total` is the post's responseCount.
const response = (kind: Kind, i: number) => ({
  id: `contribution-${i + 1}`,
  url: `/responses/${i + 1}`,
  contentKind: kind === 'whiteboard' ? 'document' : kind,
  createdAt: '2026-01-01T00:00:00Z',
  tags: [],
  sortOrder: i,
  about: { displayName: title(i) },
  links: [],
  can: { update: false, delete: false, moveTask: false },
  content:
    kind === 'whiteboard'
      ? {
          __typename: 'DocumentContent' as const,
          document: { id: `whiteboard-${i + 1}`, docType: DocType.Excalidraw, about: { displayName: title(i) } },
        }
      : kind === 'link'
        ? {
            __typename: 'LinkContent' as const,
            link: { id: `link-${i + 1}`, uri: `https://example.com/${i + 1}`, title: title(i) },
          }
        : null,
});

const allowedType = (kind: Kind) =>
  kind === 'whiteboard'
    ? CalloutContributionType.Whiteboard
    : kind === 'link'
      ? CalloutContributionType.Link
      : CalloutContributionType.Post;

const renderPreview = (kind: Kind, total: number, loaded = total) => {
  const callout = {
    id: 'callout-1',
    framing: { type: CalloutFramingType.None, profile: { displayName: 'Callout' } },
    settings: {
      framing: { commentsEnabled: true },
      contribution: {
        enabled: true,
        allowedTypes: [allowedType(kind)],
        canAddContributions: 'NONE',
        commentsEnabled: false,
      },
    },
  };
  const responses = Array.from({ length: loaded }, (_, i) => response(kind, i));
  const onContributionClick = vi.fn();
  const onShowRemaining = vi.fn();
  render(
    <ContributionsPreviewConnector
      callout={callout as never}
      responses={responses as never}
      total={total}
      onContributionClick={onContributionClick}
      onShowRemaining={onShowRemaining}
    />
  );
  return { onContributionClick, onShowRemaining };
};

const shownTitles = (total: number) =>
  Array.from({ length: total }, (_, i) => title(i)).filter(text => screen.queryByText(text));

describe('ContributionsPreviewConnector preview slots', () => {
  it('keeps a same-footprint placeholder until the space tree delivers the responses (#10043)', () => {
    render(
      <ContributionsPreviewConnector
        callout={
          {
            id: 'callout-1',
            framing: { type: CalloutFramingType.None, profile: { displayName: 'Callout' } },
            settings: {
              framing: { commentsEnabled: true },
              contribution: {
                enabled: true,
                allowedTypes: [CalloutContributionType.Post],
                canAddContributions: 'NONE',
                commentsEnabled: false,
              },
            },
          } as never
        }
        responses={[]}
        total={3}
        responsesLoaded={false}
      />
    );
    expect(screen.getByRole('status', { name: 'a11y.loadingContributions' })).toBeInTheDocument();
  });

  it.each([
    [3, 6],
    [2, 4],
    [1, 2],
  ])('shows every contribution and no "more" tile when %i columns fit all %i', (columns, total) => {
    gridMock.columnCount = columns;
    renderPreview('whiteboard', total);

    expect(shownTitles(total)).toHaveLength(total);
    expect(screen.queryByRole('button', { name: /more$/ })).not.toBeInTheDocument();
  });

  it.each([
    // columns, total, cards shown, N in "+N more"
    [3, 7, 5, 2],
    [3, 9, 5, 4],
    [2, 5, 3, 2],
    [2, 9, 3, 6],
    [1, 3, 1, 2],
  ])('with %i columns and %i contributions fills two rows: %i cards and "+%i more"', (columns, total, shown, more) => {
    gridMock.columnCount = columns;
    renderPreview('whiteboard', total);

    expect(shownTitles(total)).toEqual(Array.from({ length: shown }, (_, i) => title(i)));
    expect(screen.getByRole('button', { name: `+${more} more` })).toBeInTheDocument();
  });

  it('puts the dashed "+N more" card in the last slot for posts', () => {
    gridMock.columnCount = 3;
    renderPreview('post', 7);

    expect(shownTitles(7)).toEqual(Array.from({ length: 5 }, (_, i) => title(i)));
    expect(screen.getByRole('button', { name: '+2 more' })).toBeInTheDocument();
  });
});
