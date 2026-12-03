import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useNavigate from '@/core/routing/useNavigate';
import type { ContributorCardData } from '@/crd/components/callout/ContributorCollection/ContributorCard';
import { ContributorCollection } from '@/crd/components/callout/ContributorCollection/ContributorCollection';
import { MessageDialog } from '@/crd/components/common/MessageDialog';
import type { ContributorTypeId } from '@/crd/forms/callout/types';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { formatJoinedMonth } from '@/main/crdPages/space/dataMappers/contributorCollectionDataMapper';
import { canMessageContributor } from '@/main/crdPages/space/dataMappers/contributorPreviewMapper';
import { useCrdSpaceContributors } from '@/main/crdPages/space/hooks/useCrdSpaceContributors';
import { useCrdSpaceLocale } from '@/main/crdPages/space/hooks/useCrdSpaceLocale';
import {
  useOpenDirectChatHandler,
  useSendMessageToOrganizationHandler,
} from '@/main/crdPages/topLevelPages/common/useSendMessageHandler';

type ContributorCollectionConnectorProps = {
  calloutId: string;
  className?: string;
};

export function ContributorCollectionConnector({ calloutId, className }: ContributorCollectionConnectorProps) {
  const navigate = useNavigate();
  const { t } = useTranslation('crd-profilePages');
  const [activeType, setActiveType] = useState<ContributorTypeId>();
  const {
    types,
    activeType: resolvedType,
    defaultView,
    mapView: fixedView,
    getCards,
    counts,
    isCustomSelection,
    loading,
  } = useCrdSpaceContributors(calloutId, activeType);

  // Render-time decoration only — never stored in state, so a live language
  // switch re-labels every already-loaded card without a new fetch.
  const locale = useCrdSpaceLocale();
  const { userModel } = useCurrentUserContext();
  // The card item carries no per-user "is contactable" value (the five-value rule), so a
  // recipient with messaging disabled is handled on click by the shared handler.
  const { onOpenChat } = useOpenDirectChatHandler({ recipientUserId: undefined });
  const [orgMessageTarget, setOrgMessageTarget] = useState<{ id: string; name: string } | null>(null);
  const { onSendMessage } = useSendMessageToOrganizationHandler({ recipientOrganizationId: orgMessageTarget?.id });

  const cards = getCards(resolvedType)?.map(({ joinedDate, ...card }) => ({
    ...card,
    joinedMonthLabel: joinedDate ? formatJoinedMonth(joinedDate, locale) : undefined,
    canMessage: canMessageContributor(card, userModel?.id),
  }));

  const handleMessage = async (contributor: ContributorCardData) => {
    if (contributor.type === 'organization') {
      // No standalone "message this organisation" dialog exists to bind a
      // trigger to (MessagePopover is trigger-bound) — the controlled
      // MessageDialog fills that gap, fed by the existing send handler.
      setOrgMessageTarget({ id: contributor.id, name: contributor.name });
      return;
    }
    await onOpenChat(contributor.id);
  };

  return (
    <>
      <ContributorCollection
        className={className}
        types={types}
        activeType={resolvedType}
        onActiveTypeChange={setActiveType}
        defaultView={defaultView}
        fixedView={fixedView}
        counts={counts}
        cards={cards}
        loading={loading}
        isCustomSelection={isCustomSelection}
        onContributorClick={href => navigate(href)}
        onMessage={handleMessage}
      />
      <MessageDialog
        open={Boolean(orgMessageTarget)}
        onOpenChange={open => {
          if (!open) setOrgMessageTarget(null);
        }}
        onSendMessage={onSendMessage}
        title={t('orgProfile.hero.messageEmailTitle')}
        notice={t('orgProfile.hero.messageEmailNotice')}
        placeholder={t('orgProfile.hero.messageEmailPlaceholder')}
      />
    </>
  );
}
