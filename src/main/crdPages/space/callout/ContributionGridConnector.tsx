import type { ReactNode } from 'react';
import { ContributionDocumentCard } from '@/crd/components/contribution/ContributionDocumentCard';
import { ContributionGrid } from '@/crd/components/contribution/ContributionGrid';
import { ContributionPostCard } from '@/crd/components/contribution/ContributionPostCard';
import { ContributionWhiteboardCard } from '@/crd/components/contribution/ContributionWhiteboardCard';
import type { ContributionCardData } from '../dataMappers/contributionDataMapper';
import { MemoContributionCard } from './ContributionsPreviewConnector';

type ContributionGridConnectorProps = {
  contributions: ContributionCardData[];
  /**
   * Click handler for contribution cards.
   * Memo and post types pass their underlying entity id as the second argument
   * (memos via `memoId`, posts via `postId`) — the connector uses one optional
   * `entityId` slot to keep the signature flat.
   */
  onContributionClick?: (id: string, entityId?: string) => void;
  onOpenMemoSignedCopies?: (memoId: string) => void;
  /** Rendered at the end of the grid — used for the "Add Response" card */
  trailingSlot?: ReactNode;
  renderLink?: (link: ContributionCardData) => ReactNode;
};

export function ContributionGridConnector({
  contributions,
  onContributionClick,
  onOpenMemoSignedCopies,
  trailingSlot,
  renderLink,
}: ContributionGridConnectorProps) {
  if (contributions.length === 0 && !trailingSlot) return null;

  return (
    <ContributionGrid contributionCount={contributions.length} columns={3}>
      {contributions.map(contribution => {
        switch (contribution.type) {
          case 'link':
            return renderLink?.(contribution);
          case 'whiteboard':
            return (
              <ContributionWhiteboardCard
                key={contribution.id}
                title={contribution.title}
                previewUrl={contribution.previewUrl}
                author={contribution.author?.name}
                onClick={() => onContributionClick?.(contribution.id)}
              />
            );
          case 'memo': {
            const memoId = contribution.memoId;
            return (
              <MemoContributionCard
                key={contribution.id}
                memoId={memoId}
                previewUrl={contribution.previewUrl}
                title={contribution.title}
                markdownContent={contribution.markdownContent}
                author={contribution.author?.name}
                onClick={() => onContributionClick?.(contribution.id, contribution.memoId)}
                signedCopiesCount={contribution.signedCopiesCount}
                onOpenSignedCopies={memoId && onOpenMemoSignedCopies ? () => onOpenMemoSignedCopies(memoId) : undefined}
              />
            );
          }
          case 'document':
            return (
              <ContributionDocumentCard
                key={contribution.id}
                title={contribution.title}
                documentType={contribution.documentType ?? 'text'}
                previewUrl={contribution.previewUrl}
                author={contribution.author?.name}
                onClick={() => onContributionClick?.(contribution.id, contribution.documentId)}
              />
            );
          default:
            return (
              <ContributionPostCard
                key={contribution.id}
                title={contribution.title}
                author={contribution.author}
                createdDate={contribution.createdDate}
                description={contribution.description}
                tags={contribution.tags}
                commentCount={contribution.commentCount}
                onClick={() => onContributionClick?.(contribution.id, contribution.postId)}
              />
            );
        }
      })}
      {trailingSlot}
    </ContributionGrid>
  );
}
