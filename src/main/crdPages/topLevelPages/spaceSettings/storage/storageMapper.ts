import type { SpaceStorageFilesQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { formatFileSize } from '@/core/utils/Storage';
import type { DocumentFolder, DocumentNode } from '@/crd/components/space/settings/SpaceSettingsStorageView';

type StorageFile = SpaceStorageFilesQuery['files']['edges'][number]['node'];

export function mapStorageFilesToTree(
  files: StorageFile[],
  childSpaces: { id: string; about: { displayName?: string | null } }[],
  documentsLabel: string
): DocumentNode[] {
  const folders = new Map<string, DocumentFolder>();

  for (const file of files) {
    const face = file.folder;
    const about = face && ('about' in face ? face.about : 'optionalAbout' in face ? face.optionalAbout : null);
    const folderId = face?.id ?? 'documents';
    let folder = folders.get(folderId);
    if (!folder) {
      folder = { id: folderId, kind: 'folder', name: about?.displayName ?? documentsLabel, children: [] };
      folders.set(folderId, folder);
    }
    folder.children.push({
      id: file.id,
      kind: 'file',
      name: file.name ?? about?.displayName ?? '',
      sizeFormatted: formatFileSize(file.size),
      uploaderName: file.uploadedBy?.about?.displayName ?? '',
      uploaderHref: file.uploadedBy?.url ?? '',
      uploadedAt: file.createdAt ? new Date(file.createdAt).toLocaleDateString() : '',
      openHref: `/api/files/${file.id}`,
      canDelete: file.can.delete,
    });
  }

  for (const child of childSpaces) {
    if (!folders.has(child.id)) {
      folders.set(child.id, { id: child.id, kind: 'folder', name: child.about.displayName ?? '', children: [] });
    }
  }

  return [...folders.values()];
}
