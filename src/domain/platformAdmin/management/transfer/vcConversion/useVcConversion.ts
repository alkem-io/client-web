import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useV2ConvertAgentKnowledgeMutation,
  useV2VcConversionLookupQuery,
  useV2VcConversionSourceSpaceCalloutsQuery,
  useV2VcConversionUrlResolveQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import {
  CalloutFormErrorCode,
  getCalloutFormErrorCode,
} from '@/domain/collaboration/callout-form/utils/calloutFormErrors';
import toFullUrl from '../toFullUrl';

const T_PREFIX = 'pages.admin.vcConversion';

const useVcConversion = () => {
  const { t } = useTranslation();
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const [vcUrl, setVcUrl] = useState('');
  const [mutationCompleted, setMutationCompleted] = useState(false);

  // Step 1: Resolve URL
  const {
    data: resolveData,
    loading: resolveLoading,
    error: resolveError,
  } = useV2VcConversionUrlResolveQuery({
    variables: { url: vcUrl },
    skip: !vcUrl,
    fetchPolicy: 'no-cache',
  });

  const resolved = resolveData?.resolve;
  const resolvedVcId =
    resolved?.state === ResolveState.Ok &&
    !resolved.remainder.length &&
    resolved.node?.entityType === 'virtual_contributor'
      ? resolved.node.id
      : undefined;

  // Step 2: Fetch VC details
  const {
    data: vcData,
    loading: vcLoading,
    error: vcError,
  } = useV2VcConversionLookupQuery({
    variables: { agent: resolvedVcId ?? '' },
    skip: !resolvedVcId,
    fetchPolicy: 'network-only',
  });

  const node = vcData?.node;
  const vc = node && 'knowledgeKind' in node ? node : undefined;
  const bodyOfKnowledgeId = vc?.knowledge?.id;
  const isSpaceBased = vc?.knowledgeKind === 'space';
  const isAlreadyConverted = vc?.knowledgeKind === 'knowledge_base';

  const accountOwnerName = vc?.account?.host?.about?.displayName;

  // Step 3: Fetch source space callout count (only for space-based VCs)
  const {
    data: spaceData,
    loading: spaceLoading,
    error: spaceError,
  } = useV2VcConversionSourceSpaceCalloutsQuery({
    variables: { space: bodyOfKnowledgeId ?? '' },
    skip: !isSpaceBased || !bodyOfKnowledgeId,
  });

  const sourceSpaceName = vc?.knowledge?.about.displayName;
  const calloutCount = spaceData?.spacePosts.totalCount ?? undefined;

  // Mutation
  const [convertMutation, { loading: convertLoading }] = useV2ConvertAgentKnowledgeMutation();

  // Error derivation
  const isLoading = resolveLoading || vcLoading || (isSpaceBased && spaceLoading);
  const readError = resolveError ?? vcError ?? spaceError;
  const error = isLoading
    ? undefined
    : readError
      ? serverErrorMessage(readError, t(`${T_PREFIX}.errorMessage`))
      : resolved?.state === ResolveState.NotFound
        ? t(`${T_PREFIX}.urlNotFound`)
        : resolved?.state === ResolveState.Forbidden
          ? t(`${T_PREFIX}.urlForbidden`)
          : resolved && !resolvedVcId
            ? t(`${T_PREFIX}.urlNotVc`)
            : undefined;

  const handleResolve = (url: string) => {
    setMutationCompleted(false);
    setVcUrl(toFullUrl(url));
  };

  const handleConvert = async () => {
    if (!vc?.id) return;
    try {
      await convertMutation({
        variables: { agent: vc.id },
        // Handled below, so a Form rejection gets its own message instead of the generic one.
        context: OWN_ERROR_HANDLING,
      });
      notify(t(`${T_PREFIX}.successMessage`), 'success');
      setVcUrl('');
      setMutationCompleted(true);
    } catch (error) {
      // The source space holds a Form: nothing was moved, and the reason is specific.
      if (getCalloutFormErrorCode(error) === CalloutFormErrorCode.FORM_TRANSFER_NOT_ALLOWED) {
        notify(t(`${T_PREFIX}.formNotAllowed`), 'error');
        return;
      }
      notify(serverErrorMessage(error, t(`${T_PREFIX}.errorMessage`)), 'error');
    }
  };

  return {
    vc: mutationCompleted ? undefined : vc,
    isSpaceBased,
    isAlreadyConverted,
    accountOwnerName,
    sourceSpaceName,
    calloutCount,
    spaceLoading,
    loading: isLoading,
    convertLoading,
    error,
    handleResolve,
    handleConvert,
  };
};

export default useVcConversion;
