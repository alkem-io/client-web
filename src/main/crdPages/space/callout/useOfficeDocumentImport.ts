import {
  useCalloutCopyDocumentDraftMutation,
  useRequestVisualUploadMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { DocDraftPurpose, type DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { collaboraDocumentTypeFromFilename } from '@/domain/collaboration/calloutContributions/collaboraDocument/collaboraDocumentTypeFromFile';
import { COLLABORA_TYPE } from '@/main/crdPages/space/dataMappers/calloutDataMapper';
import { uploadNativeFileId } from '@/main/crdPages/utils/uploadNativeFile';
import { replacementMIME } from './CollaboraFramingReplaceConnector';

/**
 * Legacy importCollaboraDocument (a document created from the uploaded file, never a blank; an office file or a PDF):
 * the bytes become an attachment of the space, createDocument makes a callout draft of the space from them, and the
 * post the caller creates adopts the draft as its content document (server-go 4d0234530
 * TestCorePDFDocumentResponseImportsThroughADraft). The draft's type comes from the bytes; its name is displayName or
 * else the file's name without its extension. Answers the draft's id.
 */
export function useOfficeDocumentImport() {
  const [requestUpload] = useRequestVisualUploadMutation();
  const [createDraft] = useCalloutCopyDocumentDraftMutation();
  return async (space: string, file: File, displayName?: string) => {
    const collaboraType = collaboraDocumentTypeFromFilename(file.name);
    const docType = (Object.keys(COLLABORA_TYPE) as DocType[]).find(type => COLLABORA_TYPE[type] === collaboraType);
    if (!docType) throw new Error(`${file.name} is not an importable office document`);
    // The declared type is the extension's, as a browser may leave an office file's type empty.
    const typed = new File([file], file.name, {
      type: replacementMIME[file.name.slice(file.name.lastIndexOf('.')).toLowerCase()],
    });
    const uploaded = await uploadNativeFileId(requestUpload, { owner: space, destination: 'attachment' }, typed);
    const { data } = await createDraft({
      variables: {
        input: {
          parent: space,
          docType,
          draft: true,
          draftPurpose: DocDraftPurpose.CalloutDraft,
          file: uploaded,
          displayName,
        },
      },
    });
    if (!data) throw new Error(`The import of ${file.name} created no draft`);
    return data.createDocument.node.id;
  };
}
