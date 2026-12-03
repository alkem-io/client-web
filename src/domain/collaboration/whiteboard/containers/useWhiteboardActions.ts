import {
  useWhiteboardDeleteDocumentMutation,
  useWhiteboardRenameDocumentMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { evictFromCache } from '@/core/apollo/utils/evictFromCache';
import type { Identifiable } from '@/core/utils/Identifiable';

export interface WhiteboardActionsContainerState {
  deletingWhiteboard?: boolean;
  changingWhiteboardLockState?: boolean;
  updatingWhiteboard?: boolean;
}

const useWhiteboardActions = () => {
  const [deleteWhiteboard, { loading: deletingWhiteboard }] = useWhiteboardDeleteDocumentMutation({});

  const handleDeleteWhiteboard = async (whiteboard: Identifiable) => {
    if (!whiteboard.id) {
      throw new Error('[whiteboard:onDelete]: Missing whiteboard ID');
    }

    await deleteWhiteboard({
      update: (cache, { data }) => {
        const output = data?.deleteDocument;
        if (output) {
          evictFromCache(cache, output.deletedId, 'Document');
        }
      },
      variables: {
        id: whiteboard.id,
      },
    });
  };

  // The name is the document's About; its content is saved by the collaboration service, not through GraphQL.
  const [updateWhiteboard, { loading: updatingWhiteboard }] = useWhiteboardRenameDocumentMutation({});
  const handleChangeDisplayName = async (whiteboardId: string | undefined, displayName: string) => {
    if (!whiteboardId) {
      return;
    }
    await updateWhiteboard({
      variables: {
        id: whiteboardId,
        displayName,
      },
    });
  };

  const actions = {
    onDelete: handleDeleteWhiteboard,
    onChangeDisplayName: handleChangeDisplayName,
  };

  const state: WhiteboardActionsContainerState = {
    deletingWhiteboard,
    updatingWhiteboard,
  };

  return { state, actions };
};

export default useWhiteboardActions;
