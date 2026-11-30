import type { ApolloError } from '@apollo/client';
import { useApplicationDialogQuery } from '@/core/apollo/generated/apollo-hooks';
import { useSubmitMembershipApplicationMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import {
  type ApplicationAnswer,
  ApplicationFormDialog,
  type ApplicationQuestion,
} from '@/crd/components/community/ApplicationFormDialog';
import { pageSpace } from '@/domain/space/context/spacePageShellMapper';
import { useSpacePageData } from '@/domain/space/hooks/useSpacePage';
import { nativeGuidelines } from '../dataMappers/spacePageDataMapper';

/** Space.applicationForm, the core.application_form section (SpaceSettingsApplicationForm.v2.graphql). */
type ApplicationFormJson = {
  description?: string | null;
  questions?: { question: string; required: boolean; max_length: number; sort_order: number }[];
} | null;

type ApplyDialogConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spaceId: string;
  actor: string | undefined;
  canJoinCommunity: boolean;
  onJoin: () => Promise<boolean>;
  onApplied: () => void;
};

export function ApplyDialogConnector({
  open,
  onOpenChange,
  spaceId,
  actor,
  canJoinCommunity,
  onJoin,
  onApplied,
}: ApplyDialogConnectorProps) {
  const { data } = useApplicationDialogQuery({
    variables: { spaceId },
    skip: !open || !spaceId || canJoinCommunity,
  });

  // The space's D2 document, already cached by the page; the role set is the space itself (no wrapper id natively).
  const space = pageSpace(useSpacePageData(spaceId || undefined, 'space')?.node, spaceId);
  const communityName = space?.about.displayName ?? '';
  const form = space?.applicationForm as ApplicationFormJson | undefined;
  const questions: ApplicationQuestion[] = (form?.questions ?? []).map(q => ({
    question: q.question,
    required: q.required,
    maxLength: q.max_length,
    sortOrder: q.sort_order,
  }));
  const spaceAbout = data?.lookup.space?.about;
  const native = nativeGuidelines(space);
  const guidelines = native
    ? {
        ...native,
        references: spaceAbout?.guidelines.profile?.references?.map(r => ({
          name: r.name,
          uri: r.uri,
          description: r.description ?? undefined,
        })),
      }
    : undefined;

  const [submitApplication, { loading: submitting }] = useSubmitMembershipApplicationMutation();
  const handleError = useApolloErrorHandler();

  // FR-025: a refusal leaves the answers in the open dialog for retry.
  const handleSubmit = async (answers: ApplicationAnswer[]) => {
    if (canJoinCommunity) {
      if (await onJoin()) onOpenChange(false);
      return;
    }
    if (!actor || !space) return;
    try {
      await submitApplication({
        variables: {
          actor,
          target: space.id,
          answers: answers.map(a => ({ question: a.name, value: a.value, sort_order: a.sortOrder })),
        },
      });
    } catch (error) {
      handleError(error as ApolloError);
      return;
    }
    onOpenChange(false);
    onApplied();
  };

  return (
    <ApplicationFormDialog
      open={open}
      onOpenChange={onOpenChange}
      communityName={communityName}
      formDescription={form?.description ?? undefined}
      questions={canJoinCommunity ? [] : questions}
      guidelines={guidelines}
      mode={canJoinCommunity ? 'join' : 'apply'}
      submitting={submitting}
      onSubmit={handleSubmit}
    />
  );
}
