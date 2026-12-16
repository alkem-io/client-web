import type { ApolloError } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import {
  useV2VcDiscoverySettingsQuery,
  useV2VcKnowledgeVisibilityQuery,
  useV2VcSavePromptGraphPolicyMutation,
  useV2VcSetKnowledgeVisibilityMutation,
  useV2VcUpdateAgentMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { SAVED_FLASH_MS } from '@/crd/components/common/FieldFooter';
import type {
  VcPromptGraphCardProps,
  VcPromptGraphNode,
  VcPromptGraphProperty,
} from '@/crd/components/virtualContributor/settings/VCPromptGraphCard.types';
import type {
  SectionSaveStatus,
  VcBodyOfKnowledgeCardProps,
  VcExternalConfigCardProps,
  VcPromptCardProps,
  VcSearchVisibility,
  VcVisibilityCardProps,
} from '@/crd/components/virtualContributor/settings/VCSettingsTabView.types';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { useAgentKnowledgeRefreshStatus } from '@/domain/community/virtualContributor/knowledgeBase/useAgentKnowledgeRefreshStatus';
import { useRefreshAgentKnowledge } from '@/domain/community/virtualContributor/knowledgeBase/useRefreshAgentKnowledge';
import { NO_UNSAVED_CHANGES, type TabUnsavedChanges } from '@/main/crdPages/utils/tabUnsavedChanges';
import {
  computeEngineCardVisibility,
  isUnifiedPromptGraph,
  type ModelSelection,
  mapBokTypeToView,
  mapEngineToView,
  mapNodesToPromptGraph,
  mapPromptGraphToNodes,
  mapSearchVisibilityToServer,
  mapSearchVisibilityToView,
  modelIdFor,
  modelSelectionFor,
  OPENAI_MODEL_OPTIONS,
  type SavedPromptGraph,
} from './vcSettingsMapper';

/**
 * The hook's result reuses the CRD view contract types — the integration
 * page adds the i18n-resolved `refreshLabel` / `helpText` / fallback copy
 * before passing them into the view (parity with the User Profile +
 * Membership integration pages). Cards the engine doesn't expose are `undefined`.
 */
type UseVcSettingsTabDataResult = {
  loading: boolean;
  discoveryUnavailable: boolean;
  visibility: VcVisibilityCardProps;
  bodyOfKnowledge?: Omit<VcBodyOfKnowledgeCardProps, 'refreshLabel'>;
  prompt?: Omit<VcPromptCardProps, 'helpText'>;
  externalConfig?: VcExternalConfigCardProps;
  promptGraph?: Omit<VcPromptGraphCardProps, 'labels'>;
  /** The External Config changes, saved through the settings page's unsaved-changes bar. */
  unsaved: TabUnsavedChanges;
};

/**
 * Integration hook for the VC Settings tab. Implements Decision #17:
 * engine-conditional sub-section presence with the optimistic-revert
 * commit-on-change pattern for Visibility + BoK privacy (parity with User
 * Notifications), the per-section Save pattern for Prompt, and the page's
 * unsaved-changes bar for External Config.
 *
 * `apiKey` is **never echoed back** — the field is rendered empty regardless
 * of server state. Only NEW values are sent in the mutation payload (matches
 * MUI semantics in `ExternalConfig.tsx`).
 */
export type UseVcSettingsTabDataArgs = {
  vcId: string | undefined;
};

export const useVcSettingsTabData = ({ vcId }: UseVcSettingsTabDataArgs): UseVcSettingsTabDataResult => {
  const { t } = useTranslation('crd-contributorSettings');
  const {
    data: discoveryData,
    error: discoveryError,
    loading: discoveryLoading,
    refetch: refetchDiscovery,
  } = useV2VcDiscoverySettingsQuery({ variables: { id: vcId ?? '' }, skip: !vcId });
  const node = discoveryData?.node;
  const discovery = node?.entityType === 'virtual_contributor' && 'listed' in node ? node : undefined;

  // A failed immediate commit (visibility, listed-in-store, BoK privacy, graph editing) is reported
  // by the global error handler, with the server's reason. A failed section save shows in that
  // section's own error state instead.
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  const [updateAgent] = useV2VcUpdateAgentMutation();
  const config = discovery?.config as
    | {
        prompts?: string[];
        model?: string | null;
        external?: { assistant_id?: string | null };
        prompt_graph?: SavedPromptGraph;
      }
    | undefined;
  const engine = mapEngineToView(discovery?.engine?.name);
  const bokType = mapBokTypeToView(discovery?.knowledgeKind);

  const cards = computeEngineCardVisibility({
    engine,
    bodyOfKnowledgeType: bokType,
  });

  // ────────────────── Visibility ──────────────────
  // Optimistic-revert pattern: visual flip first, mutation second, revert
  // on hard failure (parity with User Notifications + Org Settings).
  const [overrideSearchVisibility, setOverrideSearchVisibility] = useState<VcSearchVisibility | null>(null);
  const [overrideListedInStore, setOverrideListedInStore] = useState<boolean | null>(null);
  const [searchVisibilitySaving, setSearchVisibilitySaving] = useState(false);
  const [listedInStoreSaving, setListedInStoreSaving] = useState(false);

  const serverSearchVisibility = mapSearchVisibilityToView(discovery?.searchVisibility);
  const serverListedInStore = discovery?.listed ?? false;
  const searchVisibility = overrideSearchVisibility ?? serverSearchVisibility;
  const listedInStore = overrideListedInStore ?? serverListedInStore;

  const onChangeSearchVisibility = async (next: VcSearchVisibility) => {
    if (!vcId) return;
    setOverrideSearchVisibility(next);
    setSearchVisibilitySaving(true);
    try {
      await updateAgent({ variables: { id: vcId, searchVisibility: mapSearchVisibilityToServer(next) } });
      await refetchDiscovery();
      setOverrideSearchVisibility(null);
    } catch (error) {
      setOverrideSearchVisibility(null); // revert
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    } finally {
      setSearchVisibilitySaving(false);
    }
  };

  const onToggleListedInStore = async (next: boolean) => {
    if (!vcId) return;
    setOverrideListedInStore(next);
    setListedInStoreSaving(true);
    try {
      await updateAgent({ variables: { id: vcId, listed: next } });
      await refetchDiscovery();
      setOverrideListedInStore(null);
    } catch (error) {
      setOverrideListedInStore(null); // revert
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    } finally {
      setListedInStoreSaving(false);
    }
  };

  // ────────────────── BoK ──────────────────
  const { refreshKnowledge } = useRefreshAgentKnowledge();
  const canRefresh = Boolean(
    vcId &&
      discovery?.id === vcId &&
      !discoveryLoading &&
      !discoveryError &&
      discovery.can.privileges.includes('UPDATE')
  );
  const refreshStatus = useAgentKnowledgeRefreshStatus(vcId, cards.showBodyOfKnowledge && canRefresh);
  const [pendingRefreshes, setPendingRefreshes] = useState(() => new Set<string>());
  const refreshing = Boolean(vcId && pendingRefreshes.has(vcId));
  const onRefresh = async () => {
    if (
      !vcId ||
      !canRefresh ||
      !cards.showBodyOfKnowledge ||
      refreshing ||
      refreshStatus.refreshInProgress ||
      refreshStatus.checkingStatus
    )
      return;
    setPendingRefreshes(previous => new Set(previous).add(vcId));
    try {
      if (await refreshKnowledge(vcId)) refreshStatus.checkStatus(vcId);
    } finally {
      setPendingRefreshes(previous => {
        const pending = new Set(previous);
        pending.delete(vcId);
        return pending;
      });
    }
  };
  // Keep discovery refetches from overwriting the visibility returned by a successful save.
  const { data: knowledgeVisibility } = useV2VcKnowledgeVisibilityQuery({
    variables: { id: vcId ?? '' },
    skip: !vcId || !cards.showBodyOfKnowledge,
  });
  const knowledgeAgent = knowledgeVisibility?.node;
  const serverContentVisible =
    knowledgeAgent && knowledgeAgent.id === vcId && 'knowledgeContentsVisible' in knowledgeAgent
      ? (knowledgeAgent.knowledgeContentsVisible ?? undefined)
      : undefined;
  const [setKnowledgeVisibility] = useV2VcSetKnowledgeVisibilityMutation();
  const [pendingVisibility, setPendingVisibility] = useState(() => new Map<string, boolean>());
  const optimisticContentVisible = vcId ? pendingVisibility.get(vcId) : undefined;

  const onToggleContentVisible = async (next: boolean) => {
    if (!vcId || serverContentVisible === undefined || pendingVisibility.has(vcId)) return;
    setPendingVisibility(previous => new Map(previous).set(vcId, next));
    try {
      await setKnowledgeVisibility({ variables: { id: vcId, visible: next } });
    } catch (error) {
      handleError(error as ApolloError);
    } finally {
      setPendingVisibility(previous => {
        const pending = new Map(previous);
        pending.delete(vcId);
        return pending;
      });
    }
  };

  // ────────────────── Prompt (per-section save) ──────────────────
  const [promptDraft, setPromptDraft] = useState<string | null>(null);
  const [promptStatus, setPromptStatus] = useState<SectionSaveStatus>({ kind: 'idle' });
  const promptFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const serverPrompt = config?.prompts?.[0] ?? '';
  const promptValue = promptDraft ?? serverPrompt;
  const promptDirty = promptDraft !== null && promptDraft !== serverPrompt;

  useEffect(
    () => () => {
      if (promptFlashTimer.current) clearTimeout(promptFlashTimer.current);
    },
    []
  );

  const flashPromptSaved = () => {
    setPromptStatus({ kind: 'saved', at: Date.now() });
    if (promptFlashTimer.current) clearTimeout(promptFlashTimer.current);
    promptFlashTimer.current = setTimeout(() => setPromptStatus({ kind: 'idle' }), SAVED_FLASH_MS);
  };

  const onChangePrompt = (next: string) => {
    setPromptDraft(next);
    if (promptStatus.kind === 'error') setPromptStatus({ kind: 'idle' });
  };

  const onSavePrompt = async () => {
    if (!vcId || promptDraft === null) return;
    setPromptStatus({ kind: 'saving' });
    try {
      await updateAgent({
        variables: { id: vcId, config: { prompts: [promptDraft, ...(config?.prompts?.slice(1) ?? [])] } },
      });
      await refetchDiscovery();
      setPromptDraft(null);
      flashPromptSaved();
    } catch (err) {
      setPromptStatus({
        kind: 'error',
        message: serverErrorMessage(err, err instanceof Error ? err.message : 'Save failed'),
      });
    }
  };

  // ────────────────── External Config (saved from the unsaved-changes bar) ──────────────────
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [assistantIdDraft, setAssistantIdDraft] = useState<string | null>(null);
  const [modelDraft, setModelDraft] = useState<ModelSelection | null>(null);
  const [externalSaving, setExternalSaving] = useState(false);
  const [externalError, setExternalError] = useState<string | null>(null);

  const serverAssistantId = config?.external?.assistant_id ?? '';
  const assistantIdValue = assistantIdDraft ?? serverAssistantId;
  const modelSelection = modelDraft ?? modelSelectionFor(config?.model);
  const modelId = modelIdFor(modelSelection);
  const modelRefused = modelId === undefined;
  const customModelError =
    modelRefused && modelSelection.customModel.trim() !== '' ? t('vc.externalConfig.customModelInvalid') : undefined;

  // One per changed field; a stored legacy model id counts until it is saved as its provider id.
  const externalChanges = [
    apiKeyDraft.trim() !== '',
    modelId !== (config?.model ?? null),
    assistantIdDraft !== null && assistantIdDraft !== serverAssistantId,
  ].filter(Boolean).length;

  const resetExternal = () => {
    setApiKeyDraft('');
    setAssistantIdDraft(null);
    setModelDraft(null);
    setExternalError(null);
  };

  const onSaveExternal = async () => {
    if (!vcId || modelRefused) return false;
    setExternalSaving(true);
    const external = {
      ...(apiKeyDraft.trim() !== '' && { api_key: apiKeyDraft }),
      ...(engine === 'openaiAssistant' && { assistant_id: assistantIdValue || null }),
    };
    try {
      await updateAgent({ variables: { id: vcId, config: { external, model: modelId } } });
      await refetchDiscovery();
      resetExternal();
      return true;
    } catch (err) {
      setExternalError(serverErrorMessage(err, err instanceof Error ? err.message : 'Save failed'));
      return false;
    } finally {
      setExternalSaving(false);
    }
  };

  // ────────────────── Prompt Graph (whole-section save + reset) ──────────────────
  const { platformPrivilegeWrapper } = useCurrentUserContext();
  // spec-clientweb-5 (2026-07-31): this gates `promptGraphEditingEnabled`,
  // a VC *platform setting*. T013 (Slice B) CORRECTS the target as well as
  // dropping the catch-all: the server gates
  // `updateVirtualContributorPlatformSettings` on `PLATFORM_OPERATIONS_ADMIN`,
  // not `PLATFORM_SETTINGS_ADMIN`. The only setting behind it is
  // `promptGraphEditingEnabled` — assistant-capability config, which spec
  // §Target global role model row 5 (A11) owns, not row 4's platform settings.
  // Offering the toggle on Settings Admin would render an affordance the server
  // rejects.
  const isPlatformAdmin = [AuthorizationPrivilege.PlatformOperationsAdmin].some(privilege =>
    Boolean(platformPrivilegeWrapper?.hasPlatformPrivilege(privilege))
  );
  const settings = discovery?.settings;
  const editingEnabled = Boolean(
    settings &&
      typeof settings === 'object' &&
      'prompt_graph_editing_enabled' in settings &&
      settings.prompt_graph_editing_enabled === true
  );

  const [updatePlatformSettings, { loading: togglingPlatformSetting }] = useV2VcSavePromptGraphPolicyMutation();

  const [graphDraft, setGraphDraft] = useState<VcPromptGraphNode[] | null>(null);
  const [graphStatus, setGraphStatus] = useState<SectionSaveStatus>({ kind: 'idle' });
  const graphFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const serverGraphNodes = mapPromptGraphToNodes(config?.prompt_graph);
  const graphNodes = graphDraft ?? serverGraphNodes;
  const graphDirty = graphDraft !== null && JSON.stringify(graphDraft) !== JSON.stringify(serverGraphNodes);

  useEffect(
    () => () => {
      if (graphFlashTimer.current) clearTimeout(graphFlashTimer.current);
    },
    []
  );

  const flashGraphSaved = () => {
    setGraphStatus({ kind: 'saved', at: Date.now() });
    if (graphFlashTimer.current) clearTimeout(graphFlashTimer.current);
    graphFlashTimer.current = setTimeout(() => setGraphStatus({ kind: 'idle' }), SAVED_FLASH_MS);
  };

  const onChangeNodePrompt = (nodeName: string, prompt: string) => {
    setGraphDraft((graphDraft ?? serverGraphNodes).map(n => (n.name === nodeName ? { ...n, prompt } : n)));
    if (graphStatus.kind === 'error') setGraphStatus({ kind: 'idle' });
  };

  const onChangeNodeProperties = (nodeName: string, outputProperties: VcPromptGraphProperty[]) => {
    setGraphDraft((graphDraft ?? serverGraphNodes).map(n => (n.name === nodeName ? { ...n, outputProperties } : n)));
    if (graphStatus.kind === 'error') setGraphStatus({ kind: 'idle' });
  };

  const onSaveGraph = async () => {
    if (!vcId || graphDraft === null) return;
    setGraphStatus({ kind: 'saving' });
    try {
      await updateAgent({
        variables: { id: vcId, config: { prompt_graph: mapNodesToPromptGraph(graphDraft, config?.prompt_graph) } },
      });
      await refetchDiscovery();
      setGraphDraft(null);
      flashGraphSaved();
    } catch (err) {
      setGraphStatus({
        kind: 'error',
        message: serverErrorMessage(err, err instanceof Error ? err.message : 'Save failed'),
      });
    }
  };

  const onResetGraph = async () => {
    if (!vcId) return;
    setGraphStatus({ kind: 'saving' });
    try {
      await updateAgent({ variables: { id: vcId, config: { prompt_graph: null } } });
      await refetchDiscovery();
      setGraphDraft(null);
      flashGraphSaved();
    } catch (err) {
      setGraphStatus({
        kind: 'error',
        message: serverErrorMessage(err, err instanceof Error ? err.message : 'Reset failed'),
      });
    }
  };

  const onToggleEditingEnabled = async (next: boolean) => {
    if (!vcId) return;
    try {
      await updatePlatformSettings({
        variables: { id: vcId, value: { prompt_graph_editing_enabled: next } },
      });
      await refetchDiscovery();
    } catch (error) {
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has no global error link.
      handleError(error as ApolloError);
    }
  };

  return {
    loading: discoveryLoading,
    discoveryUnavailable: Boolean(discoveryError),
    visibility: {
      searchVisibility,
      onChangeSearchVisibility,
      searchVisibilitySaving,
      listedInStore,
      onToggleListedInStore,
      listedInStoreSaving,
    },
    bodyOfKnowledge: cards.showBodyOfKnowledge
      ? {
          bodyOfKnowledgeType: bokType ?? 'alkemioSpace',
          contentVisible: optimisticContentVisible ?? serverContentVisible,
          onToggleContentVisible,
          contentVisibleSaving: optimisticContentVisible !== undefined,
          lastUpdatedIso: refreshStatus.lastUpdatedIso,
          lastUpdatedUnavailable: refreshStatus.lastUpdatedUnavailable,
          refreshInProgress: refreshStatus.refreshInProgress,
          checkingStatus: refreshStatus.checkingStatus,
          onCheckStatus: vcId && canRefresh ? () => refreshStatus.checkStatus(vcId) : undefined,
          canRefresh,
          refreshHelp:
            canRefresh && engine !== 'guidance' && bokType === 'alkemioSpace'
              ? t('vc.bodyOfKnowledge.linkedRefreshHelp')
              : undefined,
          onRefresh,
          refreshing,
        }
      : undefined,
    prompt: cards.showPrompt
      ? {
          value: promptValue,
          onChange: onChangePrompt,
          dirty: promptDirty,
          status: promptStatus,
          onSave: onSavePrompt,
        }
      : undefined,
    externalConfig: cards.showExternalConfig
      ? {
          apiKey: apiKeyDraft,
          onChangeApiKey: setApiKeyDraft,
          retiredAssistantId: engine === 'openaiAssistant' ? assistantIdValue : undefined,
          onMigrateAssistant: () => setAssistantIdDraft(''),
          modelOptions: OPENAI_MODEL_OPTIONS,
          modelChoice: modelSelection.choice,
          onChangeModelChoice: choice => setModelDraft({ ...modelSelection, choice }),
          customModel: modelSelection.customModel,
          onChangeCustomModel: customModel => setModelDraft({ ...modelSelection, customModel }),
          customModelError,
          disabled: externalSaving,
        }
      : undefined,
    promptGraph:
      editingEnabled || isPlatformAdmin
        ? {
            nodes: graphNodes,
            onChangeNodePrompt,
            onChangeNodeProperties: isUnifiedPromptGraph(config?.prompt_graph) ? undefined : onChangeNodeProperties,
            onSave: onSaveGraph,
            onReset: onResetGraph,
            dirty: graphDirty,
            status: graphStatus,
            editingEnabled,
            canTogglePlatformSetting: isPlatformAdmin,
            onToggleEditingEnabled,
            toggleSaving: togglingPlatformSetting,
          }
        : undefined,
    unsaved: cards.showExternalConfig
      ? {
          count: externalChanges,
          canSave: !modelRefused,
          saveBlockedReason: modelRefused ? t('vc.externalConfig.customModelInvalid') : undefined,
          saving: externalSaving,
          error: externalError,
          saveAll: onSaveExternal,
          reset: resetExternal,
        }
      : NO_UNSAVED_CHANGES,
  };
};

export default useVcSettingsTabData;
