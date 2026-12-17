import { CalloutContributionType } from '@/core/apollo/generated/graphql-schema';
import { DocType, type PostCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import type { CalloutListItem } from '@/crd/components/callout/CalloutListView';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { buildSpaceSectionUrl } from '@/main/routing/urlBuilders';
import { type CrdSpaceTranslator, ordinaryContributionTypes } from './calloutDataMapper';

/**
 * Bracketed response count i18n keys — kept in parity with
 * `CONTRIBUTION_COUNT_KEY` in `calloutDataMapper.ts`. The Post Index renders the
 * same "(2 memos)" summary as the inline list rows.
 */
const CONTRIBUTION_COUNT_KEY = {
  [CalloutContributionType.Post]: 'knowledge.count.post',
  [CalloutContributionType.Whiteboard]: 'knowledge.count.whiteboard',
  [CalloutContributionType.Memo]: 'knowledge.count.memo',
  [CalloutContributionType.Link]: 'knowledge.count.link',
  [CalloutContributionType.CollaboraDocument]: 'knowledge.count.document',
} as const satisfies Record<CalloutContributionType, string>;

/** An index row: one of the space's own posts in its space tree (SpaceTree). */
type IndexRow = PostCardFragment;

/** 021 D9: the index rows of one stage, in server order, with the legacy response-count meta. */
export function mapPostIndexRowsToListItems(
  rows: IndexRow[],
  tabSectionNumber: number,
  t: CrdSpaceTranslator
): CalloutListItem[] {
  return rows.map(row => {
    const types = [...new Set(ordinaryContributionTypes(row.allowedResponseTypes))];
    const framing = postFraming(row.content);
    const docType = framing?.__typename === 'DocumentContent' ? framing.document.docType : undefined;
    return {
      id: row.id,
      title: row.about.displayName ?? '',
      type: docType === DocType.Excalidraw ? 'whiteboard' : 'text',
      href: row.url ? buildSpaceSectionUrl(row.url, tabSectionNumber) : undefined,
      meta:
        row.responseCount > 0 && types.length > 0
          ? t(types.length === 1 ? CONTRIBUTION_COUNT_KEY[types[0]] : 'callout.contributionsHeader', {
              count: row.responseCount,
            })
          : undefined,
    };
  });
}
