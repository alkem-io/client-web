import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { DefaultWhiteboardPreviewSettings } from '@/domain/collaboration/whiteboard/WhiteboardPreviewSettings/WhiteboardPreviewSettingsModel';
import { WhiteboardPreviewVisualDimensions } from '@/domain/collaboration/whiteboard/WhiteboardVisuals/WhiteboardVisualsDimensions';

type NativeWhiteboardDocument = {
  id: string;
  url?: string | null;
  preview?: { url: string } | null;
  can: { edit: boolean; share: boolean };
};

/** The editor's whiteboard for a native Document, as the space page and the public whiteboard page open it
 * (DocumentCan.share is PUBLIC_SHARE, server resolver/document_faces.go:35). */
export const nativeWhiteboard = (document: NativeWhiteboardDocument, displayName: string) => ({
  id: document.id,
  nativeDocument: true as const,
  nameID: document.id,
  authorization: {
    myPrivileges: [
      AuthorizationPrivilege.Read,
      ...(document.can.edit ? [AuthorizationPrivilege.UpdateContent] : []),
      ...(document.can.share ? [AuthorizationPrivilege.PublicShare] : []),
    ],
  },
  profile: {
    id: document.id,
    displayName,
    // Storage buckets are not served (021 tasks.md): upload controls of these surfaces have no bucket.
    storageBucket: { id: '', allowedMimeTypes: [], maxFileSize: 0 },
    preview: document.preview
      ? { id: document.id, uri: document.preview.url, ...WhiteboardPreviewVisualDimensions }
      : undefined,
    url: document.url ?? undefined,
  },
  previewSettings: DefaultWhiteboardPreviewSettings,
});
