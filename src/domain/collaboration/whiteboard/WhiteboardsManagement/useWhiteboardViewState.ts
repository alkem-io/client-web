import { useState } from 'react';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useDocumentCollaborationMetadata } from '../../realTimeCollaboration/CollaborationSettings/useDocumentCollaborationMetadata';
import useWhiteboardActions from '../containers/useWhiteboardActions';
import useWhiteboardGuestAccess from '../hooks/useWhiteboardGuestAccess';
import { buildGuestShareUrl } from '../utils/buildGuestShareUrl';
import type { WhiteboardDetails } from '../WhiteboardDialog/WhiteboardDialog.model';
import { readWhiteboardPreviewSettings } from '../WhiteboardPreviewSettings/WhiteboardPreviewSettingsModel';

interface UseWhiteboardViewStateParams {
  whiteboard: Pick<WhiteboardDetails, 'id' | 'nameID' | 'authorization' | 'guestContributionsAllowed'> | undefined;
  authorization: { myPrivileges?: AuthorizationPrivilege[] } | undefined;
  guestShareUrl?: string;
  preventWhiteboardDeletion?: boolean;
}

export const useWhiteboardViewState = ({
  whiteboard,
  authorization,
  guestShareUrl,
  preventWhiteboardDeletion,
}: UseWhiteboardViewStateParams) => {
  const [localSave, setLocalSave] = useState<{ id: string; date: Date }>();
  const id = whiteboard?.id;
  const document = useDocumentCollaborationMetadata(id, true);

  const hasUpdatePrivileges =
    document?.can?.rename ?? authorization?.myPrivileges?.includes(AuthorizationPrivilege.Update);
  const hasUpdateContentPrivileges = authorization?.myPrivileges?.includes(AuthorizationPrivilege.UpdateContent);
  const hasDeletePrivileges =
    !preventWhiteboardDeletion && authorization?.myPrivileges?.includes(AuthorizationPrivilege.Delete);
  const hasPublicSharePrivilege =
    whiteboard?.authorization?.myPrivileges?.includes(AuthorizationPrivilege.PublicShare) ?? false;

  const computedGuestShareUrl = guestShareUrl ?? buildGuestShareUrl(whiteboard?.id ?? whiteboard?.nameID);
  const guestAccess = useWhiteboardGuestAccess({ whiteboard, guestShareUrl: computedGuestShareUrl });

  const lastSuccessfulSavedDate =
    localSave && localSave.id === id ? localSave.date : document?.updatedAt ? new Date(document.updatedAt) : undefined;
  const setLastSuccessfulSavedDate = (date: Date) => {
    if (id) setLocalSave({ id, date });
  };

  const { state: actionsState, actions } = useWhiteboardActions();

  return {
    lastSuccessfulSavedDate,
    setLastSuccessfulSavedDate,
    updatePolicy: document?.updatePolicy,
    documentOwner: document?.createdBy,
    previewSettings: readWhiteboardPreviewSettings(document?.previewSettings),
    hasUpdatePrivileges,
    hasUpdateContentPrivileges,
    hasDeletePrivileges,
    hasPublicSharePrivilege,
    guestAccess,
    actionsState,
    actions,
  };
};
