import { type MouseEvent, useState } from 'react';
import { NotFoundError } from '@/core/40XErrorHandler/40XErrors';
import {
  useSpaceSettingsAccountQuery,
  useSpaceSettingsDeleteSpaceMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import type {
  AccountHost,
  AccountPlan,
  AccountVisibility,
} from '@/crd/components/space/settings/SpaceSettingsAccountView';
import { useConfig } from '@/domain/platform/config/useConfig';
import { ROUTE_HOME } from '@/domain/platform/routes/constants';
import { type AccountSpace, mapAccountHost, mapAccountPlan, mapAccountVisibility } from './accountMapper';

export type UseAccountTabDataResult = {
  url: string;
  plan: AccountPlan | null;
  visibility: AccountVisibility | null;
  host: AccountHost | null;
  contactSupportHref: string;
  changeLicenseHref: string | null;
  canDeleteSpace: boolean;
  loading: boolean;
  onDeleteSpace: () => void;
  onCopyUrl: () => Promise<boolean>;
  pendingDeleteSpace: boolean;
  deletingSpace: boolean;
  confirmDeleteSpace: (event: MouseEvent<HTMLButtonElement>) => void;
  cancelDeleteSpace: () => void;
};

export function useAccountTabData(spaceId: string): UseAccountTabDataResult {
  const { data, loading, error } = useSpaceSettingsAccountQuery({
    variables: { id: spaceId },
    skip: !spaceId,
  });
  if (spaceId && error) throw error;
  if (spaceId && data && !loading && !data.node) throw new NotFoundError();

  const space =
    data?.node?.id === spaceId && data.node.entityType === 'space' ? (data.node as AccountSpace) : undefined;
  // The support location is the native Config.links `support` entry, served through the config context.
  const { locations } = useConfig();

  const url = space?.url ?? '';
  const visibility = mapAccountVisibility(space?.status);
  const plan = space ? mapAccountPlan(space) : null;
  const host = space ? mapAccountHost(space) : null;
  const contactSupportHref = locations?.support ?? '';
  // "Change License" routes users to the Alkemio contact page so the team can
  // walk them through plan changes — not a self-service plans list.
  const changeLicenseHref = locations?.support ?? null;

  const canDeleteSpace = space?.can.delete ?? false;

  const handleError = useApolloErrorHandler();
  // Spec 045 FR-024a: the deleted space's pages no longer exist, and a hard navigation also drops its
  // cached data. No success toast — notifications are in memory and would not survive the reload.
  const [pendingDeleteSpace, setPendingDeleteSpace] = useState(false);
  // The dialog stays open with a busy Confirm until the reload, so the delete cannot be sent twice.
  // A failure (the held write's not-available refusal, or the server's reason, e.g. the Space still has
  // subspaces) is reported through the error handler and closes the dialog.
  const [deleteSpace, { loading: deletingSpace }] = useSpaceSettingsDeleteSpaceMutation({
    onCompleted: () => window.location.replace(ROUTE_HOME),
    onError: error => {
      setPendingDeleteSpace(false);
      handleError(error);
    },
  });

  const onDeleteSpace = () => {
    setPendingDeleteSpace(true);
  };

  const confirmDeleteSpace = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (deletingSpace) return;
    void deleteSpace({ variables: { id: spaceId } });
  };

  const cancelDeleteSpace = () => {
    if (deletingSpace) return;
    setPendingDeleteSpace(false);
  };

  const onCopyUrl = async (): Promise<boolean> => {
    if (!url) return false;
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  };

  return {
    url,
    plan,
    visibility,
    host,
    contactSupportHref,
    changeLicenseHref,
    canDeleteSpace,
    loading,
    onDeleteSpace,
    onCopyUrl,
    pendingDeleteSpace,
    deletingSpace,
    confirmDeleteSpace,
    cancelDeleteSpace,
  };
}
