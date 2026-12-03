import { VCCreationWizardView } from '@/crd/components/virtualContributor/creationWizard/VCCreationWizardView';
import {
  StorageConfigContextProvider,
  useStorageConfigContext,
} from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useMarkdownEditorIntegration } from '@/main/crdPages/markdown/useMarkdownEditorIntegration';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import { useVcCreationWizard } from './useVcCreationWizard';

export type CrdVCCreationWizardDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Defaults to the current viewer's account when launched from the dashboard. */
  accountId?: string;
  accountName?: string;
};

/**
 * Controlled CRD "Create Virtual Contributor" wizard dialog. The launch point
 * owns the open state and supplies the target account; this connector runs the
 * step machine + GraphQL orchestration (`useVcCreationWizard`) and renders the
 * pure dialog view.
 */
export const CrdVCCreationWizardDialog = ({
  open,
  onClose,
  accountId: hostingAccount,
  accountName,
}: CrdVCCreationWizardDialogProps) => {
  const { accountId, ...wizard } = useVcCreationWizard({
    accountId: hostingAccount,
    accountName,
    onExit: onClose,
  });

  const loading = wizard.loading || wizard.subspacesLoading;

  // Body-of-knowledge post/document images upload into the owning account's
  // storage, as the VC does not exist yet. With no resolved account id there is
  // no bucket to scope to, so the editors fall back to link-only (no upload button).
  if (!accountId) {
    return <VCCreationWizardView {...wizard} open={open} onClose={onClose} loading={loading} />;
  }

  return (
    <StorageConfigContextProvider locationType="account" accountId={accountId}>
      <VCCreationWizardWithUpload wizard={wizard} open={open} onClose={onClose} loading={loading} />
    </StorageConfigContextProvider>
  );
};

type WizardProps = Omit<ReturnType<typeof useVcCreationWizard>, 'accountId'>;

/**
 * Renders the wizard inside the account storage scope and wires markdown image
 * upload — but only when the viewer holds the `FileUpload` privilege on the
 * account bucket. Without it, the upload affordance is hidden (link-only).
 */
const VCCreationWizardWithUpload = ({
  wizard,
  open,
  onClose,
  loading,
}: {
  wizard: WizardProps;
  open: boolean;
  onClose: () => void;
  loading: boolean;
}) => {
  const storageConfig = useStorageConfigContext();
  const canUpload = storageConfig?.canUpload ?? false;
  const markdownUpload = useMarkdownEditorIntegration();
  const uploadProps = canUpload ? markdownUpload : undefined;

  // Document-row paperclip (FR-025): uploads to the same account as the markdown images, since the VC does not exist
  // yet. The hook returns an undefined callback when the viewer can't upload, so the row stays link-only — matching
  // the markdown image-upload gating above.
  const { onFileUpload: onDocumentUpload, accept: documentUploadAccept } = useReferenceFileUpload(storageConfig);

  return (
    <VCCreationWizardView
      {...wizard}
      {...uploadProps}
      onDocumentUpload={onDocumentUpload}
      documentUploadAccept={documentUploadAccept}
      open={open}
      onClose={onClose}
      loading={loading}
    />
  );
};
