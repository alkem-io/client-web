import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalloutContributionType } from '@/core/apollo/generated/graphql-schema';
import { Button } from '@/crd/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/crd/primitives/dropdown-menu';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import useCalloutCollaborationPermissions from '@/domain/collaboration/calloutContributions/useCalloutContributions/useCalloutCollaborationPermissions';
import { DocumentContributionAddConnector } from './DocumentContributionAddConnector';
import { LinkContributionAddConnector } from './LinkContributionAddConnector';
import { MemoContributionAddConnector } from './MemoContributionAddConnector';
import { PostContributionAddConnector } from './PostContributionAddConnector';
import { WhiteboardContributionAddConnector } from './WhiteboardContributionAddConnector';

const labels = {
  [CalloutContributionType.Whiteboard]: 'callout.addWhiteboard',
  [CalloutContributionType.Memo]: 'callout.addMemo',
  [CalloutContributionType.Post]: 'callout.addPost',
  [CalloutContributionType.Link]: 'callout.addLinkOrFile',
  [CalloutContributionType.CollaboraDocument]: 'callout.addDocument',
} as const;

export function AddOrdinaryContribution({
  callout,
  inline,
  isTaskBoard,
  onCreated,
}: {
  callout: CalloutDetailsModelExtended;
  inline?: boolean;
  isTaskBoard?: boolean;
  onCreated?: () => void;
}) {
  const { t } = useTranslation('crd-space');
  const { t: tCommon } = useTranslation();
  const [picked, setPicked] = useState<CalloutContributionType>();
  const { canCreateContribution } = useCalloutCollaborationPermissions({
    callout,
    contributionType: CalloutContributionType.Link,
  });
  const choices = [...new Set(callout.settings.contribution.allowedTypes)];
  if (!canCreateContribution) return null;
  if (choices.length === 0) return null;
  const [first] = choices;
  const type = picked ?? first;
  if (!type || !choices.includes(type)) return null;
  const useTrigger = inline || choices.length > 1;
  const shared = {
    calloutId: callout.id,
    onCreated,
    inlineTrigger: useTrigger,
    ...(useTrigger
      ? {
          open: Boolean(picked),
          onOpenChange: (open: boolean) => {
            if (!open) setPicked(undefined);
          },
        }
      : { open: undefined, onOpenChange: undefined }),
  };
  const doc = { ...shared, spaceId: callout.calloutsSetId };
  const defaults = callout.contributionDefaults;
  const add = {
    [CalloutContributionType.Whiteboard]: (
      <WhiteboardContributionAddConnector {...doc} defaultDisplayName={defaults.defaultDisplayName} />
    ),
    [CalloutContributionType.Memo]: (
      <MemoContributionAddConnector {...doc} defaultDisplayName={defaults.defaultDisplayName} />
    ),
    [CalloutContributionType.Post]: (
      <PostContributionAddConnector
        {...shared}
        isTaskBoard={isTaskBoard}
        defaultDisplayName={defaults.defaultDisplayName}
        defaultDescription={defaults.postDescription}
      />
    ),
    [CalloutContributionType.Link]: <LinkContributionAddConnector {...shared} />,
    [CalloutContributionType.CollaboraDocument]: <DocumentContributionAddConnector {...doc} />,
  }[type];

  return (
    <>
      {choices.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild={true}>
            <Button variant="ghost" size="sm" className="text-primary">
              <Plus className="size-4" aria-hidden="true" />
              {tCommon('common.add')}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {choices.map(choice => (
              <DropdownMenuItem key={choice} onSelect={() => setPicked(choice)}>
                {t(labels[choice])}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : inline ? (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1 px-2 text-primary hover:bg-primary/10 hover:text-primary"
          onClick={() => setPicked(first)}
        >
          <Plus className="size-4" aria-hidden="true" />
          {t(labels[first])}
        </Button>
      ) : null}
      {add}
    </>
  );
}
