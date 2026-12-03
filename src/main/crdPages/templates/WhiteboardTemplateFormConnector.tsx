import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePublicWhiteboardDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import type { WhiteboardTemplateValues } from '@/crd/components/templates/types';
import { WhiteboardConfigCard } from '@/crd/components/whiteboard/WhiteboardConfigCard';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import buildGuestShareUrl from '@/domain/collaboration/whiteboard/utils/buildGuestShareUrl';
import CrdWhiteboardView from '@/main/crdPages/whiteboard/CrdWhiteboardView';

export type WhiteboardTemplateFormConnectorProps = {
  value: WhiteboardTemplateValues;
  /** The template-owned Whiteboard. Omit for create/duplicate drafts: their source must not be edited. */
  editableWhiteboardId?: string;
  /** Materialize the template-owned Whiteboard before opening a new template's live editor. */
  onMaterialize?: () => Promise<boolean>;
  disabled?: boolean;
};

export function WhiteboardTemplateFormConnector({
  value,
  editableWhiteboardId,
  onMaterialize,
  disabled,
}: WhiteboardTemplateFormConnectorProps) {
  const { t } = useTranslation('crd-templates');
  const { t: translate } = useTranslation();
  const [editorOpen, setEditorOpen] = useState(false);

  const { data, loading } = usePublicWhiteboardDocumentQuery({
    variables: { id: editableWhiteboardId ?? '' },
    skip: !editableWhiteboardId,
  });
  const board = data?.node;
  const whiteboard =
    board?.__typename === 'Document'
      ? nativeWhiteboard(board, value.name || board.about?.displayName || t('form.whiteboard.drawing'))
      : undefined;

  const openEditor = async () => {
    if (!editableWhiteboardId && !(await onMaterialize?.())) return;
    setEditorOpen(true);
  };

  return (
    <div className="space-y-4">
      <WhiteboardConfigCard
        title={t('form.whiteboard.drawing')}
        status={!editableWhiteboardId && !onMaterialize ? translate(NOT_AVAILABLE_YET_KEY) : undefined}
        actionLabel={editableWhiteboardId ? t('form.whiteboard.editDrawing') : t('form.whiteboard.startDrawing')}
        onAction={() => void openEditor()}
        disabled={disabled || loading || (editableWhiteboardId ? !whiteboard : !onMaterialize)}
      />

      {editorOpen && whiteboard && (
        <CrdWhiteboardView
          whiteboardId={whiteboard.id}
          whiteboard={whiteboard}
          authorization={whiteboard.authorization}
          whiteboardShareUrl={whiteboard.profile.url ?? ''}
          guestShareUrl={buildGuestShareUrl(whiteboard.id)}
          displayName={value.name || whiteboard.profile.displayName}
          readOnlyDisplayName={true}
          loadingWhiteboards={loading}
          preventWhiteboardDeletion={true}
          requireDurableClose={true}
          backToWhiteboards={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
}
