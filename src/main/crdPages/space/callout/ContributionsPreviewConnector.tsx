import type { ComponentProps } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalloutContributionType } from '@/core/apollo/generated/graphql-schema';
import type { ResponseCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { ContributionDocumentCard } from '@/crd/components/contribution/ContributionDocumentCard';
import { CONTRIBUTION_GRID_COLUMNS } from '@/crd/components/contribution/ContributionGrid';
import { ContributionLinkList } from '@/crd/components/contribution/ContributionLinkList';
import { ContributionMemoCard } from '@/crd/components/contribution/ContributionMemoCard';
import { ContributionPostCard } from '@/crd/components/contribution/ContributionPostCard';
import { ContributionsPreviewSkeleton } from '@/crd/components/contribution/ContributionsPreviewSkeleton';
import { ContributionWhiteboardCard } from '@/crd/components/contribution/ContributionWhiteboardCard';
import { useGridColumnCount } from '@/crd/hooks/useGridColumnCount';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { cn, fileImageSize } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { CroppedMarkdown } from '@/crd/primitives/croppedMarkdown';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { useMemoPreviewMarkdown } from '@/main/crdPages/memo/memoPreview';
import { mapContributionTypeToPreviewKind } from '@/main/crdPages/space/dataMappers/calloutDataMapper';
import {
  type ContributionCardData,
  mapContributionToLinkItem,
  mapResponseToCardData,
} from '../dataMappers/contributionDataMapper';
import { AddOrdinaryContribution } from './AddOrdinaryContribution';
import { LinkContributionEditConnector } from './LinkContributionEditConnector';

/** The card grid previews two rows of whatever column count it renders; the last slot becomes "+N more". */
const PREVIEW_ROWS = 2;
const PREVIEW_COLUMNS = 3;
/** The link list is not a grid: it keeps a fixed four slots. */
const LINK_PREVIEW_SLOTS = 4;

type MemoContributionCardProps = Omit<ComponentProps<typeof ContributionMemoCard>, 'markdownContent'> & {
  memoId: string | undefined;
  /** The memo's preview file (the collab-written .md). */
  previewUrl: string | undefined;
  /** Markdown a reader already carries (the legacy memo field), used when there is no preview file. */
  markdownContent?: string;
};

/** A memo contribution card whose preview is the memo's .md preview file, or the text its editor just left. */
export function MemoContributionCard({ memoId, previewUrl, markdownContent, ...card }: MemoContributionCardProps) {
  return (
    <ContributionMemoCard {...card} markdownContent={useMemoPreviewMarkdown(memoId, previewUrl, markdownContent)} />
  );
}

type ContributionsPreviewConnectorProps = {
  callout: CalloutDetailsModelExtended;
  /** The card's responses, its child posts in the page's space tree (021 FR-009); the preview shows two rows of them. */
  responses: ResponseCardFragment[];
  /** The post's `responseCount`. */
  total: number;
  /** False until the page's space tree has delivered the responses: the preview keeps its footprint meanwhile. */
  responsesLoaded?: boolean;
  onContributionClick?: (contributionId: string, memoId?: string) => void;
  /** Opens the post's detail dialog, the served way to the responses beyond the page's loaded window. */
  onShowRemaining?: () => void;
  onOpenMemoSignedCopies?: (memoId: string) => void;
  /**
   * True when this callout renders as a Tasks board. Retitles the section
   * header "Tasks (N)" instead of "Contributions (N)". Resolved asynchronously
   * by the parent (`LazyCalloutItem`); ordinary callouts leave it false.
   */
  isTaskBoard?: boolean;
};

export function ContributionsPreviewConnector({
  callout,
  responses,
  total,
  responsesLoaded = true,
  onContributionClick,
  onShowRemaining,
  onOpenMemoSignedCopies,
  isTaskBoard,
}: ContributionsPreviewConnectorProps) {
  const { t, i18n } = useTranslation('crd-space');
  const locale = resolveDateFnsLocale(i18n.language);

  const types = [...new Set(callout.settings.contribution.allowedTypes)];
  const contributionType = types.length === 1 ? types[0] : undefined;

  const contributions = responses.map(response => mapResponseToCardData(response, locale));

  // Until the responses arrive the card would show no grid and then grow; a same-footprint placeholder sized by the
  // post's response count holds the space meanwhile (upstream 16f797efe ContributionsPreviewConnector.tsx:211-222).
  const loadingBody =
    !responsesLoaded && total > 0 ? (
      <output className="block" aria-label={t('a11y.loadingContributions')}>
        <ContributionsPreviewSkeleton
          kind={contributionType ? mapContributionTypeToPreviewKind(contributionType) : 'post'}
          count={total}
          columns={PREVIEW_COLUMNS}
        />
      </output>
    ) : undefined;

  const [linkEditTarget, setLinkEditTarget] = useState<
    | {
        contributionId: string;
        url: string;
        displayName: string;
        description?: string;
        canDelete: boolean;
        intent?: 'edit' | 'delete';
      }
    | undefined
  >(undefined);

  const [columnCount, setGridNode] = useGridColumnCount();
  // "+N more" expands the preview in place over the responses already in the page's space tree (no request). The
  // responses beyond that loaded window stay reachable: the remaining "+N more" opens the post's detail dialog.
  const [expanded, setExpanded] = useState(false);

  if (types.length === 0) {
    return <div />;
  }

  const slots = contributionType === CalloutContributionType.Link ? LINK_PREVIEW_SLOTS : PREVIEW_ROWS * columnCount;
  const itemsBeforeMore = slots - 1;
  const collapsedMore = !expanded && total > slots;
  const remaining = total - contributions.length;
  const hasMore = collapsedMore || (remaining > 0 && Boolean(onShowRemaining));
  const visibleItems = collapsedMore ? contributions.slice(0, itemsBeforeMore) : contributions;
  const moreCount = collapsedMore ? total - itemsBeforeMore : remaining;
  const showAll = () =>
    collapsedMore && (contributions.length > itemsBeforeMore || !onShowRemaining)
      ? setExpanded(true)
      : onShowRemaining?.();

  // MUI parity (`CalloutContributionsBlock`): a `Contributions (n)` header
  // anchors the section so the callout's nature is obvious even with zero
  // contributions and contributions disabled. Without the header, a memo
  // callout whose toggles are off looks like a plain post in the feed and
  // there's no signal that contributions ever lived here.
  //
  // The header also hosts the `+` icon button that opens the create-contribution dialog
  // (any type — Post/Memo/Whiteboard/Link). This replaces the in-grid "+ Add" tile, which
  // disappeared when the section filled up to its preview slots and forced users into the
  // detail dialog just to add another contribution.
  const header = (
    <div className="mt-4 mb-2 flex items-center justify-between gap-2">
      <p className="text-label uppercase text-muted-foreground">
        {isTaskBoard ? t('callout.tasksHeader', { count: total }) : t('callout.contributionsHeader', { count: total })}
      </p>
      <AddOrdinaryContribution callout={callout} isTaskBoard={isTaskBoard} inline={true} />
    </div>
  );

  const openLinkTarget = (contributionId: string, intent: 'edit' | 'delete') => {
    const c = contributions.find(item => item.id === contributionId);
    if (!c?.linkId) return;
    setLinkEditTarget({
      contributionId: c.id,
      url: c.linkUrl ?? '',
      displayName: c.title,
      description: c.linkDescription,
      canDelete: Boolean(c.canDeleteLink),
      intent,
    });
  };
  const linkEdit = linkEditTarget && (
    <LinkContributionEditConnector
      calloutId={callout.id}
      target={linkEditTarget}
      canDelete={linkEditTarget.canDelete}
      onClose={() => setLinkEditTarget(undefined)}
    />
  );
  if (contributionType === CalloutContributionType.Link) {
    const links = contributions.map(mapContributionToLinkItem);

    return (
      <div>
        {header}
        {loadingBody ?? (
          <>
            {contributions.length > 0 && (
              <ContributionLinkList
                links={collapsedMore ? links.slice(0, itemsBeforeMore) : links}
                canAdd={false}
                onEdit={id => openLinkTarget(id, 'edit')}
                onDelete={id => openLinkTarget(id, 'delete')}
              />
            )}
            {hasMore && (
              <Button variant="ghost" size="sm" className="mt-2 text-muted-foreground" onClick={showAll}>
                {t('callout.moreContributions', { count: moreCount })}
              </Button>
            )}
          </>
        )}
        {linkEdit}
      </div>
    );
  }

  // Image-like contribution types (Whiteboard, Memo) use the "+N more" overlay on the last visible card.
  // Text-like types (Post) use a dashed "+N more" card.
  const usesOverlayPattern =
    contributionType === CalloutContributionType.Whiteboard || contributionType === CalloutContributionType.Memo;

  if (usesOverlayPattern && collapsedMore) {
    const lastContribution = contributions[itemsBeforeMore];
    return (
      <div>
        {header}
        <div ref={setGridNode} className={cn('grid gap-3', CONTRIBUTION_GRID_COLUMNS[PREVIEW_COLUMNS])}>
          {visibleItems.map(contribution => (
            <ContributionCard
              key={contribution.id}
              contribution={contribution}
              onClick={() => onContributionClick?.(contribution.id, contribution.memoId)}
              onOpenMemoSignedCopies={onOpenMemoSignedCopies}
            />
          ))}
          <OverlayMoreCard
            lastContribution={lastContribution}
            contributionType={contributionType}
            label={t('callout.moreContributions', { count: moreCount })}
            onClick={showAll}
          />
        </div>
      </div>
    );
  }

  // Default branch: header + grid. Renders even when the grid is empty (header
  // alone signals "this is a contribution-collecting callout, currently 0").
  return (
    <div>
      {header}
      {loadingBody ??
        ((visibleItems.length > 0 || hasMore) && (
          <div ref={setGridNode} className={cn('grid gap-3', CONTRIBUTION_GRID_COLUMNS[PREVIEW_COLUMNS])}>
            {visibleItems.map(contribution =>
              contribution.type === 'link' ? (
                <ContributionLinkList
                  key={contribution.id}
                  links={[mapContributionToLinkItem(contribution)]}
                  canAdd={false}
                  onEdit={id => openLinkTarget(id, 'edit')}
                  onDelete={id => openLinkTarget(id, 'delete')}
                />
              ) : (
                <ContributionCard
                  key={contribution.id}
                  contribution={contribution}
                  onClick={() => onContributionClick?.(contribution.id, contribution.memoId ?? contribution.postId)}
                  onOpenMemoSignedCopies={onOpenMemoSignedCopies}
                />
              )
            )}
            {hasMore && (
              <button
                type="button"
                className="flex items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer text-muted-foreground text-card-title min-h-[100px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={showAll}
              >
                {t('callout.moreContributions', { count: moreCount })}
              </button>
            )}
          </div>
        ))}
      {linkEdit}
    </div>
  );
}

function OverlayMoreCard({
  lastContribution,
  contributionType,
  label,
  onClick,
}: {
  lastContribution: ContributionCardData | undefined;
  contributionType: CalloutContributionType;
  label: string;
  onClick: () => void;
}) {
  const isMemo = contributionType === CalloutContributionType.Memo;
  const showImage = contributionType === CalloutContributionType.Whiteboard && lastContribution?.previewUrl;
  const memoMarkdown = useMemoPreviewMarkdown(
    isMemo ? lastContribution?.memoId : undefined,
    isMemo ? lastContribution?.previewUrl : undefined,
    lastContribution?.markdownContent
  );

  return (
    <button
      type="button"
      className={
        'relative w-full rounded-lg overflow-hidden border border-border bg-muted/30 min-h-[180px] cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      }
      onClick={onClick}
    >
      {showImage && (
        <img src={fileImageSize(lastContribution.previewUrl, 'card')} alt="" className="w-full h-full object-cover" />
      )}
      {isMemo && memoMarkdown && (
        <div className="p-4 h-full text-left">
          <CroppedMarkdown content={memoMarkdown} maxHeight="180px" />
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-primary/60 backdrop-blur-[2px]">
        <span className="text-white font-bold text-subsection-title">{label}</span>
      </div>
    </button>
  );
}

function ContributionCard({
  contribution,
  onClick,
  onOpenMemoSignedCopies,
}: {
  contribution: ContributionCardData;
  onClick?: () => void;
  onOpenMemoSignedCopies?: (memoId: string) => void;
}) {
  switch (contribution.type) {
    case 'whiteboard':
      return (
        <ContributionWhiteboardCard
          title={contribution.title}
          previewUrl={contribution.previewUrl}
          author={contribution.author?.name}
          onClick={onClick}
        />
      );
    case 'post':
      return (
        <ContributionPostCard
          title={contribution.title}
          author={contribution.author}
          createdDate={contribution.createdDate}
          description={contribution.description}
          tags={contribution.tags}
          commentCount={contribution.commentCount}
          onClick={onClick}
        />
      );
    case 'memo': {
      const memoId = contribution.memoId;
      return (
        <MemoContributionCard
          memoId={memoId}
          previewUrl={contribution.previewUrl}
          title={contribution.title}
          markdownContent={contribution.markdownContent}
          author={contribution.author?.name}
          onClick={onClick}
          signedCopiesCount={contribution.signedCopiesCount}
          onOpenSignedCopies={memoId && onOpenMemoSignedCopies ? () => onOpenMemoSignedCopies(memoId) : undefined}
        />
      );
    }
    case 'document':
      return (
        <ContributionDocumentCard
          title={contribution.title}
          documentType={contribution.documentType ?? 'text'}
          previewUrl={contribution.previewUrl}
          author={contribution.author?.name}
          onClick={onClick}
        />
      );
    default:
      return null;
  }
}
