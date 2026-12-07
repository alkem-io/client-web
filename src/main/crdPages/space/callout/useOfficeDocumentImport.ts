import {
  useCalloutCopyDocumentDraftMutation,
  useRequestVisualUploadMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { type CreateDocumentInput, DocDraftPurpose, type DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { collaboraDocumentTypeFromFilename } from '@/domain/collaboration/calloutContributions/collaboraDocument/collaboraDocumentTypeFromFile';
import { COLLABORA_TYPE } from '@/main/crdPages/space/dataMappers/calloutDataMapper';
import { uploadNativeFileId } from '@/main/crdPages/utils/uploadNativeFile';
import { replacementMIME } from './CollaboraFramingReplaceConnector';

export function useCalloutDocumentDraft() {
  const [create] = useCalloutCopyDocumentDraftMutation();
  return async (input: CreateDocumentInput, draftPurpose: DocDraftPurpose = DocDraftPurpose.CalloutDraft) => {
    const { data } = await create({ variables: { input: { ...input, draft: true, draftPurpose } } });
    if (!data) throw new Error('The document draft could not be created.');
    return data.createDocument.node.id;
  };
}

/**
 * Legacy importCollaboraDocument (a document created from the uploaded file, never a blank; an office file or a PDF):
 * the bytes become an attachment of the space, createDocument makes a callout draft of the space from them, and the
 * post the caller creates adopts the draft as its content document (server-go 4d0234530
 * TestCorePDFDocumentResponseImportsThroughADraft). The draft's type comes from the bytes; its name is displayName or
 * else the file's name without its extension. Answers the draft's id.
 */
export function useOfficeDocumentImport() {
  const [requestUpload] = useRequestVisualUploadMutation();
  const createDraft = useCalloutDocumentDraft();
  return async (space: string, file: File, displayName?: string, draftPurpose?: DocDraftPurpose) => {
    const collaboraType = collaboraDocumentTypeFromFilename(file.name);
    const docType = (Object.keys(COLLABORA_TYPE) as DocType[]).find(type => COLLABORA_TYPE[type] === collaboraType);
    if (!docType) throw new Error(`${file.name} is not an importable office document`);
    // The declared type is the extension's, as a browser may leave an office file's type empty.
    const typed = new File([file], file.name, {
      type: replacementMIME[file.name.slice(file.name.lastIndexOf('.')).toLowerCase()],
    });
    const uploaded = await uploadNativeFileId(requestUpload, { owner: space, destination: 'attachment' }, typed);
    return createDraft({ parent: space, docType, file: uploaded, displayName }, draftPurpose);
  };
}
