import type { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import {
  useSpaceDeletePreflightQuery,
  useV2DeleteHostedSpaceMutation,
  type V2DeleteHostedSpaceMutationOptions,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { DeleteBlockerKind } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';

type Props = {
  spaceId: string | null | undefined;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  refetchQueries?: V2DeleteHostedSpaceMutationOptions['refetchQueries'];
  onClose: () => void;
  onDeleted?: () => void;
};

export function SpaceDeleteConfirmation({ spaceId, refetchQueries, onClose, onDeleted, ...copy }: Props) {
  const { t } = useTranslation('crd-space');
  const handleError = useApolloErrorHandler();
  const { data, loading, error, refetch } = useSpaceDeletePreflightQuery({
    variables: { id: spaceId ?? '' },
    skip: !spaceId,
    fetchPolicy: 'no-cache',
    notifyOnNetworkStatusChange: true,
  });
  const [remove, { loading: deleting }] = useV2DeleteHostedSpaceMutation({
    context: OWN_ERROR_HANDLING,
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const plan = data?.deletePreflight;

  return (
    <ConfirmationDialog
      {...copy}
      open={Boolean(spaceId)}
      onOpenChange={open => {
        if (!open && !deleting) onClose();
      }}
      variant="destructive"
      loading={deleting}
      confirmDisabled={loading || Boolean(error) || !plan?.allowed}
      onConfirm={async event => {
        event.preventDefault();
        if (!spaceId || deleting || loading || error || !plan?.allowed) return;
        let deletedOnServer = false;
        try {
          await remove({
            variables: { id: spaceId },
            update: () => {
              deletedOnServer = true;
            },
          });
        } catch (failure) {
          // After an acknowledged delete only the list refetch failed; the global error link has reported that query.
          if (!deletedOnServer) {
            handleError(failure as ApolloError);
            void refetch().catch(() => undefined);
            return;
          }
        }
        onClose();
        onDeleted?.();
      }}
    >
      {loading && <p role="status">{t('spaceDeletion.checking')}</p>}
      {error && <p role="alert">{t('spaceDeletion.unavailable')}</p>}
      {!loading &&
        plan?.blockers.map(blocker => {
          const knowledge = blocker.kind === DeleteBlockerKind.KnowledgeUsers;
          const label = knowledge
            ? plan.allowed
              ? t('spaceDeletion.knowledgeUsers')
              : t('spaceDeletion.knowledgeBlockers')
            : blocker.kind === DeleteBlockerKind.ChildSpaces
              ? t('spaceDeletion.children')
              : t('spaceDeletion.other');
          return (
            <div key={`${blocker.kind}:${blocker.resourceKind}`} className="text-body">
              <p>
                {label} ({blocker.count})
              </p>
              {blocker.samples.length > 0 && (
                <ul>
                  {blocker.samples.map(({ node, url, selfResolvable }) => (
                    <li key={node.id}>
                      <a className="underline" href={url}>
                        {'about' in node ? (node.about?.displayName ?? url) : url}
                      </a>
                      {knowledge && !selfResolvable && ` (${t('spaceDeletion.denied')})`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
    </ConfirmationDialog>
  );
}
