import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSpaceApplyFlowTemplateMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { ApplyFlowOptions } from '@/crd/components/space/innovationFlow/CrdApplySpaceTemplateDialog';
import type { TemplatePickerSelectProps } from '@/crd/components/templates/types';
import { useSpaceTemplatePicker } from '@/main/crdPages/templates/spaceTemplates/useSpaceTemplatePicker';

export type UseFlowReplaceFlowOptions = {
  spaceId: string | undefined;
  levelZeroSpaceId: string | undefined;
  accountId: string | undefined;
  onApplyComplete?: () => Promise<void>;
};

export type FlowReplaceFlowState = {
  /** Props to spread onto the CRD `TemplatePicker`. */
  pickerProps: TemplatePickerSelectProps;
  /** Whether the apply-template (options) dialog should be open. */
  applyDialogOpen: boolean;
  /** Whether the mutation is in flight (after user confirms). */
  importing: boolean;
  /** Open the template picker. */
  open: () => void;
  /** Called from `CrdApplySpaceTemplateDialog.onClose`. */
  onApplyDialogClose: () => void;
  /** Called from `CrdApplySpaceTemplateDialog.onConfirm`. */
  onApplyConfirm: (options: ApplyFlowOptions) => Promise<void>;
};

export function useFlowReplaceFlow({
  spaceId,
  levelZeroSpaceId,
  accountId,
  onApplyComplete,
}: UseFlowReplaceFlowOptions): FlowReplaceFlowState {
  const { t } = useTranslation('crd-spaceSettings');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const [importing, setImporting] = useState(false);

  const picker = useSpaceTemplatePicker({ rootSpaceId: levelZeroSpaceId, accountId });
  const { selectedTemplateId, clearSelection } = picker;
  const [applyTemplate] = useSpaceApplyFlowTemplateMutation();

  const onApplyDialogClose = () => {
    // Cancel / X on the Apply dialog only dismisses the Apply layer; clearing
    // the picker's selection lets the admin pick another template.
    clearSelection();
  };

  const onApplyConfirm = async (options: ApplyFlowOptions) => {
    const template = selectedTemplateId;
    if (!template || !spaceId || importing) return;
    clearSelection();
    setImporting(true);
    const { addCallouts, deleteExistingCallouts } = options;
    let mode = addCallouts ? 'add' : 'flow';
    if (deleteExistingCallouts) mode = addCallouts ? 'replace' : 'delete';

    try {
      await applyTemplate({ variables: { space: spaceId, template, mode } });
      await onApplyComplete?.();
    } catch (err) {
      // The flow is unchanged and the admin can retry from the button. The native client has no global error link, so
      // the failure is reported here, with the server's reason (#10654).
      logError(new Error('Replace innovation flow failed', { cause: err }));
      notify(serverErrorMessage(err, t('layout.replaceFlow.error')), 'error');
    } finally {
      setImporting(false);
    }
  };

  return {
    pickerProps: picker.pickerProps,
    applyDialogOpen: selectedTemplateId !== null,
    importing,
    open: picker.openPicker,
    onApplyDialogClose,
    onApplyConfirm,
  };
}
