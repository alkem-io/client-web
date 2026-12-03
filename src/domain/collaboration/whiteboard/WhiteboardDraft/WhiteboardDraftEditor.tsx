import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useWhiteboardDraftDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import CrdWhiteboardView from '@/main/crdPages/whiteboard/CrdWhiteboardView';

type WhiteboardDraftEditorProps = {
  whiteboardID: string;
  displayName: string;
  onClose: () => void;
};

/** Opens a draft through the same collaborative editor used by final boards. */
export const WhiteboardDraftEditor = ({ whiteboardID, displayName, onClose }: WhiteboardDraftEditorProps) => {
  const { data, loading } = useWhiteboardDraftDocumentQuery({ variables: { id: whiteboardID } });
  const document = data?.node && 'preview' in data.node ? data.node : undefined;
  const whiteboard = document && nativeWhiteboard(document, document.about?.displayName ?? displayName);
  if (whiteboard && document?.can.rename) whiteboard.authorization.myPrivileges.push(AuthorizationPrivilege.Update);
  return (
    <CrdWhiteboardView
      whiteboardId={whiteboardID}
      whiteboard={whiteboard}
      authorization={whiteboard?.authorization}
      whiteboardShareUrl=""
      displayName={displayName}
      readOnlyDisplayName={true}
      preventWhiteboardDeletion={true}
      requireDurableClose={true}
      loadingWhiteboards={loading}
      backToWhiteboards={onClose}
    />
  );
};
