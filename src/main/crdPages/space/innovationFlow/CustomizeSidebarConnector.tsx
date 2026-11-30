import { PanelLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PhaseLayoutDialog, type PhaseLayoutValues } from '@/crd/components/space/settings/PhaseLayoutDialog';
import { SIDEBAR_WIDGET_IDS_BY_LEVEL } from '@/crd/components/space/settings/SpaceSettingsLayoutView.types';
import { Button } from '@/crd/primitives/button';
import { nativeSidebarLayout, nativeSidebarValues } from '../layout/sidebarWidgetPlan';

export type CustomizeSidebarConnectorProps = {
  sidebar: readonly string[];
  onSaveSidebar: (sidebar: readonly string[]) => Promise<void>;
  level: 'L1' | 'L2';
  /** True while the Layout tab's structural save, a phase delete or a flow replacement is in
   *  flight — the first phase may be about to change, so the dialog cannot be opened. */
  busy?: boolean;
};

const EMPTY_VALUES: PhaseLayoutValues = { descriptionCollapsed: false, showPublishDetails: true, sidebar: [] };

/**
 * A subspace stores one sidebar list for all phases. Keep unknown entries in their original
 * positions so saving supported widgets preserves the full stored plan.
 */
export function CustomizeSidebarConnector({
  sidebar,
  onSaveSidebar,
  level,
  busy = false,
}: CustomizeSidebarConnectorProps) {
  const { t } = useTranslation('crd-spaceSettings');
  const [open, setOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  const [values, setValues] = useState<PhaseLayoutValues>(EMPTY_VALUES);

  const vocabulary = SIDEBAR_WIDGET_IDS_BY_LEVEL[level];

  const handleOpen = () => {
    setValues({
      descriptionCollapsed: false,
      showPublishDetails: true,
      ...nativeSidebarLayout(sidebar, vocabulary),
    });
    // Remount the dialog per open so it re-seeds from the latest persisted list.
    setOpenCount(count => count + 1);
    setOpen(true);
  };

  const handleSave = async (edited: PhaseLayoutValues) => {
    await onSaveSidebar(nativeSidebarValues(edited.sidebar, edited.sidebarUnknown));
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" className="gap-2 shrink-0" onClick={handleOpen} disabled={busy}>
        <PanelLeft aria-hidden="true" className="size-4" />
        {t('layout.customizeSidebar.button')}
      </Button>

      <PhaseLayoutDialog
        key={openCount}
        open={open}
        onOpenChange={setOpen}
        phaseName=""
        values={values}
        onSave={handleSave}
        sidebarOnly={true}
        availableWidgets={vocabulary}
        subspace={true}
      />
    </>
  );
}
