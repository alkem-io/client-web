import { type MouseEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ParkMode } from '@/core/apollo/generated-v2/graphql-schema';
import { ConfirmationDialog } from './ConfirmationDialog';

type ActorParkingDialogProps = {
  name: string;
  canKeepData: boolean;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (mode: ParkMode, event: MouseEvent<HTMLButtonElement>) => void;
};

export function ActorParkingDialog({ name, canKeepData, loading, onClose, onConfirm }: ActorParkingDialogProps) {
  const { t } = useTranslation('crd-admin');
  const [removeData, setRemoveData] = useState(false);

  return (
    <ConfirmationDialog
      open={true}
      onOpenChange={open => {
        if (!open && !loading) onClose();
      }}
      variant="destructive"
      title={t('table.deleteTitle', { name })}
      description={t(canKeepData ? 'table.parkActorDescription' : 'table.scrubActorDescription')}
      confirmLabel={t('table.delete')}
      loading={loading}
      onConfirm={event => onConfirm(canKeepData && !removeData ? ParkMode.Kept : ParkMode.Scrub, event)}
    >
      {canKeepData && (
        <label className="flex items-center gap-2 text-body">
          <input
            type="checkbox"
            className="accent-primary"
            checked={removeData}
            disabled={loading}
            onChange={event => setRemoveData(event.target.checked)}
          />
          {t('table.scrubActorOption')}
        </label>
      )}
    </ConfirmationDialog>
  );
}
