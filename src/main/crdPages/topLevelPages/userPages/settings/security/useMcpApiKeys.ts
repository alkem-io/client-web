import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  useNativeMcpApiKeysQuery,
  useNativeMintMcpApiKeyMutation,
  useNativeRevokeMcpApiKeyMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { ApiKeyStatus, type NativeMcpApiKeyMetadataFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { McpApiKeyCreateInput } from '@/crd/components/user/settings/McpApiKeyCreateDialog';
import type {
  McpApiKeyOperationOption,
  McpApiKeyRevealData,
  McpApiKeyRowData,
  McpApiKeyStatusOption,
} from '@/crd/components/user/settings/McpApiKeys.types';

const NS = 'crd-contributorSettings';

const STATUS_FROM_GRAPHQL: Record<ApiKeyStatus, McpApiKeyStatusOption> = {
  [ApiKeyStatus.Active]: 'active',
  [ApiKeyStatus.Expired]: 'expired',
  [ApiKeyStatus.Revoked]: 'revoked',
};

const mapKey = (key: NativeMcpApiKeyMetadataFragment): McpApiKeyRowData => ({
  id: key.id,
  name: key.name,
  description: key.description ?? undefined,
  operations: key.scopes.filter((scope): scope is McpApiKeyOperationOption => scope === 'read' || scope === 'tools'),
  createdDate: new Date(key.createdAt),
  expiresAt: key.expiresAt ? new Date(key.expiresAt) : undefined,
  lastUsedAt: key.lastUsedAt ? new Date(key.lastUsedAt) : undefined,
  lastUsedFromIp: key.lastUsedFromIp ?? undefined,
  status: STATUS_FROM_GRAPHQL[key.status],
});

export type UseMcpApiKeysResult = {
  loading: boolean;
  /** True when the key listing failed — the card must not show the empty state. */
  loadError: boolean;
  /** Re-runs the key listing after a failed load. */
  retryLoad: () => void;
  keys: McpApiKeyRowData[];
  createDialogOpen: boolean;
  openCreateDialog: () => void;
  closeCreateDialog: () => void;
  creating: boolean;
  createError: string | undefined;
  createKey: (input: McpApiKeyCreateInput) => Promise<void>;
  revealData: McpApiKeyRevealData | undefined;
  closeReveal: () => void;
  onRevealCopied: () => void;
  revokingId: string | undefined;
  interruptedRevealKeyId: string | undefined;
  revokeKey: (key: McpApiKeyRowData, options?: { recreate?: boolean }) => Promise<void>;
};

/**
 * Container hook for the MCP API Keys card (038). The mint mutation uses
 * `fetchPolicy: 'no-cache'` so the plaintext returned by `mintApiKey`
 * never enters the Apollo cache (FR-026) — it lives only in this hook's
 * local `revealData` state, which is cleared on close (`closeReveal`) and
 * whenever the component unmounts (React discards the state automatically).
 * The list refetches after mint and revoke so metadata stays current.
 */
export function useMcpApiKeys(): UseMcpApiKeysResult {
  const { t } = useTranslation(NS);
  const reportError = useApolloErrorHandler();
  const serverErrorMessage = useServerErrorMessage();
  const { data, loading, error: loadError, refetch } = useNativeMcpApiKeysQuery({ context: OWN_ERROR_HANDLING });

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createError, setCreateError] = useState<string | undefined>(undefined);
  const [revealData, setRevealData] = useState<McpApiKeyRevealData | undefined>(undefined);
  const [revealCopied, setRevealCopied] = useState(false);
  const [revokingId, setRevokingId] = useState<string | undefined>(undefined);
  const [interruptedRevealKeyId, setInterruptedRevealKeyId] = useState<string | undefined>(undefined);

  // Create failures appear in the dialog while revoke failures use the shared notification wording.
  const [mintMutation, { loading: creating }] = useNativeMintMcpApiKeyMutation({
    fetchPolicy: 'no-cache',
    context: OWN_ERROR_HANDLING,
  });
  const [revokeMutation] = useNativeRevokeMcpApiKeyMutation();

  const keys = (data?.viewer.apiKeys ?? []).map(mapKey);

  const openCreateDialog = () => {
    setCreateError(undefined);
    setCreateDialogOpen(true);
  };

  const closeCreateDialog = () => {
    setCreateDialogOpen(false);
    setCreateError(undefined);
  };

  const createKey = async (input: McpApiKeyCreateInput) => {
    setCreateError(undefined);
    const actor = data?.viewer.actor?.id;
    if (!actor) {
      setCreateError(t('user.security.mcpApiKeys.create.genericError'));
      return;
    }
    try {
      const result = await mintMutation({
        variables: {
          input: {
            actor,
            name: input.name,
            description: input.description,
            scopes: input.operations,
            expiresAt: input.expiresAt?.toISOString(),
          },
        },
      });
      const mintResult = result.data?.mintApiKey;
      if (!mintResult) {
        setCreateError(t('user.security.mcpApiKeys.create.genericError'));
        return;
      }
      setCreateDialogOpen(false);
      setRevealCopied(false);
      setRevealData({ apiKey: mintResult.plaintext, key: mapKey(mintResult.key) });
      void refetch().catch(() => undefined);
    } catch (err) {
      setCreateError(serverErrorMessage(err, t('user.security.mcpApiKeys.create.genericError')));
    }
  };

  const onRevealCopied = () => {
    setRevealCopied(true);
  };

  const closeReveal = () => {
    // Interrupted-reveal edge case: the panel was dismissed before the value
    // was copied — the card offers revoke-and-recreate for this key.
    if (revealData && !revealCopied) {
      setInterruptedRevealKeyId(revealData.key.id);
    }
    setRevealData(undefined);
  };

  const revokeKey = async (key: McpApiKeyRowData, options?: { recreate?: boolean }) => {
    setRevokingId(key.id);
    try {
      await revokeMutation({ variables: { id: key.id } });
      if (interruptedRevealKeyId === key.id) setInterruptedRevealKeyId(undefined);
      void refetch().catch(() => undefined);
      toast.success(t('user.security.mcpApiKeys.revoke.success', { name: key.name }));
      // The interrupted-reveal recovery is labelled "Revoke and create new
      // key". Honour the second half of that promise — but only after the
      // revoke actually succeeded, so a failed revoke never leaves the user
      // creating a replacement while the compromised key is still live.
      if (options?.recreate) setCreateDialogOpen(true);
    } catch (error) {
      reportError(error as ApolloError);
    } finally {
      setRevokingId(undefined);
    }
  };

  return {
    loading,
    loadError: Boolean(loadError),
    retryLoad: () => {
      void refetch().catch(() => undefined);
    },
    keys,
    createDialogOpen,
    openCreateDialog,
    closeCreateDialog,
    creating,
    createError,
    createKey,
    revealData,
    closeReveal,
    onRevealCopied,
    revokingId,
    interruptedRevealKeyId,
    revokeKey,
  };
}

export default useMcpApiKeys;
