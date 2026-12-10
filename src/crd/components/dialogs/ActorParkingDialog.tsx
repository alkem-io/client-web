import type { ChangeEventHandler, MouseEvent, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmationDialog } from './ConfirmationDialog';

type ActorParkingDialogProps = {
  open: boolean;
  name: string;
  canKeepData: boolean;
  removeData: boolean;
  loading?: boolean;
  trigger?: ReactElement;
  onOpenChange: (open: boolean) => void;
  onRemoveDataChange: ChangeEventHandler<HTMLInputElement>;
  onConfirm: (event: MouseEvent<HTMLButtonElement>) => void;
};

export function ActorParkingDialog({
  open,
  name,
  canKeepData,
  removeData,
  loading,
  trigger,
  onOpenChange,
  onRemoveDataChange,
  onConfirm,
}: ActorParkingDialogProps) {
  const { t } = useTranslation('crd-admin');

  return (
    <ConfirmationDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      variant="destructive"
      title={t('table.deleteTitle', { name })}
      description={t(canKeepData ? 'table.parkActorDescription' : 'table.scrubActorDescription')}
      confirmLabel={t('table.delete')}
      loading={loading}
      onConfirm={onConfirm}
    >
      {canKeepData && (
        <label className="flex items-center gap-2 text-body">
          <input
            type="checkbox"
            className="accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            checked={removeData}
            disabled={loading}
            onChange={onRemoveDataChange}
          />
          {t('table.scrubActorOption')}
        </label>
      )}
    </ConfirmationDialog>
  );
}
