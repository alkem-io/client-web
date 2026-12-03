import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

// The link edit dialog runs Apollo mutations; it plays no part in the preview's "+N more".
vi.mock('./LinkContributionEditConnector', () => ({ LinkContributionEditConnector: () => null }));

const title = (index: number) => `Sprint review ${index + 1}`;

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

describe('ContributionsPreviewConnector show more', () => {
  it('reveals the remaining contributions inline instead of opening the detail dialog', async () => {
    const user = userEvent.setup();
    gridMock.columnCount = 2;
    const { onContributionClick, onShowRemaining } = renderPreview('whiteboard', 6);

    expect(screen.queryByText(title(3))).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+3 more' }));

    expect(shownTitles(6)).toHaveLength(6);
    expect(screen.queryByRole('button', { name: /more$/ })).not.toBeInTheDocument();
    expect(onContributionClick).not.toHaveBeenCalled();
    expect(onShowRemaining).not.toHaveBeenCalled();
  });

  // Upstream retried a failed full request here; the native preview has no such request (the responses come from the
  // page's space tree), so the served counterpart is a total beyond the loaded window: the rest stays reachable.
  it.each([
    // kind, collapsed "+N more", cards shown collapsed
    ['whiteboard', '+4 more', 5],
    ['link', '+6 more', 3],
  ] as const)(
    'keeps the %s preview\'s rest beyond the loaded window reachable after "%s"',
    async (kind, moreLabel, shownCollapsed) => {
      const user = userEvent.setup();
      gridMock.columnCount = 3;
      const { onShowRemaining } = renderPreview(kind, 9, 7);

      expect(shownTitles(9)).toHaveLength(shownCollapsed);
      await user.click(screen.getByRole('button', { name: moreLabel }));

      expect(shownTitles(9)).toHaveLength(7);
      expect(onShowRemaining).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: '+2 more' }));
      expect(onShowRemaining).toHaveBeenCalledOnce();
    }
  );

  it('opens the detail dialog at once when the loaded window holds nothing beyond the collapsed cards', async () => {
    const user = userEvent.setup();
    const { onShowRemaining } = renderPreview('link', 9, 3);

    await user.click(screen.getByRole('button', { name: '+6 more' }));

    expect(onShowRemaining).toHaveBeenCalledOnce();
    expect(shownTitles(9)).toHaveLength(3);
  });
});
