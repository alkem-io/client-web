import type { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useRequestVisualUploadMutation,
  useSetSpaceCommunityRolesMutation,
  useV2VcCreateAgentMutation,
  useV2VcWizardSpacesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type {
  VcWizardCreatedVc,
  VcWizardDocument,
  VcWizardEngine,
  VcWizardExternalConfig,
  VcWizardStep,
} from '@/crd/components/virtualContributor/creationWizard/VCCreationWizardView.types';
import { useRefreshAgentKnowledge } from '@/domain/community/virtualContributor/knowledgeBase/useRefreshAgentKnowledge';
import { uploadNativeAvatar } from '@/main/crdPages/utils/uploadNativeFile';
import { modelIdFor, OPENAI_MODEL_OPTIONS, PROVIDER_DEFAULT_MODEL } from '../settings/settings/vcSettingsMapper';
import { mapNativeWizardSpaces } from './vcCreationWizardMapper';

/** Only a Post with a title and written content is created: an empty one would index nothing but its title. */
const isCompletePost = (post: { title: string; description: string }) =>
  post.title.trim().length >= 3 && post.description.trim().length > 0;

const ENGINE_MAP: Record<VcWizardEngine, string> = {
  expert: 'expert',
  genericOpenai: 'generic',
  openaiAssistant: 'openai-assistant',
};

export type UseVcCreationWizardArgs = {
  accountId?: string;
  accountName?: string;
  /** Close the wizard dialog (used as the external-path fallback when the
   *  created VC has no profile URL to navigate to). */
  onExit: () => void;
};

export const useVcCreationWizard = ({ accountId, onExit }: UseVcCreationWizardArgs) => {
  const { t } = useTranslation('crd-contributorSettings');
  const notify = useNotification();
  const navigate = useNavigate();

  const [step, setStep] = useState<VcWizardStep>('initial');
  const [identity, setIdentity] = useState({ name: '', tagline: '', description: '' });
  const [selectedPath, setSelectedPath] = useState<'writtenKnowledge' | 'existingSpace' | 'external'>();
  const [avatarFile, setAvatarFile] = useState<File>();
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>();
  const [posts, setPosts] = useState([{ title: '', description: '' }]);
  const [documents, setDocuments] = useState<VcWizardDocument[]>([]);
  const [externalConfig, setExternalConfig] = useState<VcWizardExternalConfig>({
    engine: 'genericOpenai',
    apiKey: '',
    model: PROVIDER_DEFAULT_MODEL,
    customModel: '',
    instructions: '',
  });
  const [createdVc, setCreatedVc] = useState<VcWizardCreatedVc>();
  const viewerAccount = useNativeFoundation().data?.viewer.account;
  const myAccountId = accountId ?? viewerAccount?.id;
  const { data, loading, error, fetchMore } = useV2VcWizardSpacesQuery({
    variables: { account: myAccountId ?? '' },
    skip: !myAccountId,
  });
  const page = data?.spaces;
  const nextCursor = page?.pageInfo.hasNextPage ? (page.pageInfo.endCursor ?? '') : undefined;
  const [pagingError, setPagingError] = useState<{ account: string; cursor: string }>();
  useEffect(() => {
    if (!myAccountId || nextCursor === undefined) return;
    if (!nextCursor) {
      setPagingError({ account: myAccountId, cursor: nextCursor });
      return;
    }
    void fetchMore({ variables: { after: nextCursor } })
      .then(({ data: next }) => {
        if (
          next.spaces.pageInfo.hasNextPage &&
          (!next.spaces.pageInfo.endCursor || next.spaces.pageInfo.endCursor === nextCursor)
        ) {
          setPagingError({ account: myAccountId, cursor: nextCursor });
        }
      })
      .catch(() => setPagingError({ account: myAccountId, cursor: nextCursor }));
  }, [myAccountId, nextCursor, fetchMore]);
  const spacesUnavailable = Boolean(
    error || (pagingError?.account === myAccountId && pagingError?.cursor === nextCursor)
  );
  const spaces = (page?.edges ?? []).map(edge => edge.node);
  const readableSpaces = mapNativeWizardSpaces(spaces);
  const existingSpaces = mapNativeWizardSpaces(spaces.filter(space => space.audience === 'PUBLIC'));
  const availableCommunities = readableSpaces.map(({ subspaces: _subspaces, ...space }) => space);

  const [requestUpload] = useRequestVisualUploadMutation();
  const handleError = useApolloErrorHandler();
  const [createAgent] = useV2VcCreateAgentMutation({
    refetchQueries: ['V2DashboardHostedResources', 'V2OrganizationAccountTab', 'V2UserAccountTab'],
  });
  const executeVcCreation = async (data: {
    engine: string;
    knowledge_source: 'owned' | 'space' | 'none';
    knowledge?: string;
    config?: { model: string | null; prompts: string[]; external: { api_key?: string } };
    posts?: object[];
    link_collection?: { title: string; links: { title: string; uri: string }[] };
  }) => {
    if (!myAccountId) return undefined;
    try {
      const { data: created } = await createAgent({
        variables: {
          account: myAccountId,
          blueprint: {
            v: 1,
            root: 'agent',
            nodes: [
              {
                key: 'agent',
                type: 'virtual_contributor',
                parent: null,
                data,
                attributes: [],
                profile: { display_name: identity.name, tagline: identity.tagline, description: identity.description },
              },
            ],
          },
        },
      });
      const vc = created?.createAgent.node;
      if (vc?.entityType !== 'virtual_contributor' || !('url' in vc)) return undefined;
      notify(t('wizard.createdVirtualContributor.successMessage', { name: identity.name }), 'success');
      if (avatarFile) {
        try {
          await uploadNativeAvatar(requestUpload, vc.id, avatarFile, '');
        } catch (error) {
          handleError(error as ApolloError);
        }
      }
      return vc;
    } catch (error) {
      handleError(error as ApolloError);
      return undefined;
    }
  };

  const { refreshKnowledge } = useRefreshAgentKnowledge();
  const [assignRole] = useSetSpaceCommunityRolesMutation();
  const addVcToCommunity = async (vcId: string, spaceId: string) => {
    try {
      // The wizard adds the newly created VC as a member of its first community.
      const result = await assignRole({ variables: { space: spaceId, actor: vcId, roles: ['member'] } });
      return Boolean(result.data?.setRoles.node?.id);
    } catch (error) {
      handleError(error as ApolloError);
      return false;
    }
  };

  const advanceAfterCreate = () => {
    if (spaces.some(space => space.depth === 0) && readableSpaces.length === 0) setStep('tryVcInfo');
    else setStep('chooseCommunity');
  };

  // ── handlers exposed to the view ──
  const onChangeIdentity = (patch: Partial<typeof identity>) => setIdentity(prev => ({ ...prev, ...patch }));
  // Track the live object URL so each new pick revokes the previous one, and the
  // last one is revoked on unmount — otherwise every re-pick leaks a blob URL for
  // the lifetime of the SPA session.
  const avatarUrlRef = useRef<string>(undefined);
  const onUploadAvatar = (file: File) => {
    if (avatarUrlRef.current) URL.revokeObjectURL(avatarUrlRef.current);
    const url = URL.createObjectURL(file);
    avatarUrlRef.current = url;
    setAvatarFile(file);
    setAvatarPreviewUrl(url);
  };
  useEffect(
    () => () => {
      if (avatarUrlRef.current) URL.revokeObjectURL(avatarUrlRef.current);
    },
    []
  );
  const identityValid = identity.name.trim().length >= 3;

  const onSubmitInitial = () => {
    if (selectedPath === 'writtenKnowledge') setStep('addKnowledge');
    else if (selectedPath === 'existingSpace') setStep('existingKnowledge');
    else if (selectedPath === 'external') setStep('externalProvider');
  };

  const onSubmitKnowledge = async () => {
    const initialPosts = posts.filter(isCompletePost).map(post => ({
      v: 1,
      root: 'post',
      nodes: [
        {
          key: 'post',
          type: 'post',
          parent: null,
          attributes: [],
          profile: { display_name: post.title, description: post.description },
          data: { content_kind: 'text', comments_enabled: false, settings: {}, response_policy: {} },
        },
      ],
      choiceSets: [],
      labels: [],
      references: [],
      links: [],
      defaults: [],
      files: [],
      assets: {},
      artifacts: {},
      bindings: { assets: {}, documents: {} },
    }));
    const links = documents
      .filter(doc => doc.name.trim() && doc.url.trim())
      .map(doc => ({ title: doc.name, uri: doc.url }));
    setStep('loadingStep');
    const vc = await executeVcCreation({
      engine: 'expert',
      knowledge_source: 'owned',
      posts: initialPosts,
      link_collection: links.length ? { title: t('wizard.addKnowledge.initialDocuments'), links } : undefined,
    });
    if (!vc?.id) {
      setStep('addKnowledge');
      return;
    }
    setCreatedVc({ id: vc.id, name: identity.name, profileUrl: vc.url ?? undefined });
    await refreshKnowledge(vc.id);
    advanceAfterCreate();
  };

  const onSubmitExistingSpace = async (spaceId: string) => {
    setStep('loadingStep');
    const vc = await executeVcCreation({
      engine: 'expert',
      knowledge_source: 'space',
      knowledge: spaceId,
    });
    if (!vc?.id) {
      setStep('existingKnowledge');
      return;
    }
    setCreatedVc({ id: vc.id, name: identity.name, profileUrl: vc.url ?? undefined });
    await refreshKnowledge(vc.id);
    advanceAfterCreate();
  };

  const modelId = modelIdFor({ choice: externalConfig.model, customModel: externalConfig.customModel });
  const customModelError =
    modelId === undefined && externalConfig.customModel.trim() !== ''
      ? t('vc.externalConfig.customModelInvalid')
      : undefined;
  const externalValid =
    modelId !== undefined &&
    (externalConfig.engine !== 'openaiAssistant' ||
      (externalConfig.apiKey.trim().length > 0 && externalConfig.instructions.trim().length > 0));

  const onSubmitExternal = async () => {
    if (modelId === undefined) return;
    setStep('loadingStep');
    const vc = await executeVcCreation({
      engine: ENGINE_MAP[externalConfig.engine],
      knowledge_source: 'none',
      config: {
        model: modelId,
        prompts: externalConfig.instructions.trim() ? [externalConfig.instructions] : [],
        external: { ...(externalConfig.apiKey.trim() && { api_key: externalConfig.apiKey }) },
      },
    });
    if (!vc?.id) {
      // Creation failed (error already surfaced by executeVcCreation). Stay on
      // the provider step so the entered API key / assistant config is kept.
      setStep('externalProvider');
      return;
    }
    if (vc.url) navigate(vc.url);
    else onExit();
  };

  const onChooseCommunity = async (spaceId: string | undefined) => {
    if (!createdVc) return;
    if (!spaceId) {
      setStep('tryVcInfo');
      return;
    }
    setStep('loadingStep');
    try {
      const added = await addVcToCommunity(createdVc.id, spaceId);
      if (added && createdVc.profileUrl) navigate(createdVc.profileUrl);
      else setStep('tryVcInfo');
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
      // A failed role-set lookup / assignment must not strand the user on the
      // loading spinner — fall back to the success step (the VC was created;
      // only the community add failed).
      setStep('tryVcInfo');
    }
  };

  const onBack = () => setStep('initial');

  return {
    loading,
    /** Owning account id — used to scope Body-of-Knowledge image uploads to the
     *  account's storage. */
    accountId: myAccountId,
    step,
    identity,
    onChangeIdentity,
    onUploadAvatar,
    avatarPreviewUrl,
    identityValid,
    selectedPath,
    onSelectPath: setSelectedPath,
    onSubmitInitial,
    posts,
    documents,
    onChangePosts: setPosts,
    onChangeDocuments: setDocuments,
    onSubmitKnowledge,
    availableSpaces: existingSpaces,
    onSubmitExistingSpace,
    externalConfig,
    modelOptions: OPENAI_MODEL_OPTIONS,
    customModelError,
    onChangeExternalConfig: (patch: Partial<typeof externalConfig>) =>
      setExternalConfig(prev => ({ ...prev, ...patch })),
    externalValid,
    onSubmitExternal,
    availableCommunities,
    onChooseCommunity,
    createdVc,
    onBack,
    spacesUnavailable,
    subspacesLoading: nextCursor !== undefined && !spacesUnavailable,
  };
};
