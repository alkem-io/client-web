import type { RequestVisualUploadMutationFn } from '@/core/apollo/generated-v2/apollo-hooks';
import type { RequestVisualUploadMutationVariables } from '@/core/apollo/generated-v2/graphql-schema';

/** The owner's slot a file is uploaded into: the destination and the values it stores (alt, a gallery's sortOrder). */
export type NativeUploadSlot = Omit<RequestVisualUploadMutationVariables, 'mime' | 'size' | 'displayName'>;

/** Completes an upload grant with its one PUT; its body is the published file (server cmd/file/upload.go uploadResponse). */
export async function putNativeUpload(
  ticket: { url: string; token: string } | undefined,
  file: File,
  signal?: AbortSignal
) {
  if (!ticket) throw new Error('The server did not issue an upload ticket');
  const response = await fetch(ticket.url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${ticket.token}`,
      'Content-Type': file.type,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    },
    body: file,
    ...(signal && { signal }),
  });
  if (!response.ok) throw new Error(`Upload failed with HTTP ${response.status}`, { cause: response.status });
  return response;
}

/** requestUpload on the owner's slot, then the PUT to the token's URL, which publishes the file and attaches it there. */
export async function uploadNativeFile(
  requestUpload: RequestVisualUploadMutationFn,
  slot: NativeUploadSlot,
  file: File,
  signal?: AbortSignal
) {
  const { data } = await requestUpload({
    variables: { ...slot, mime: file.type, size: file.size, displayName: file.name },
    ...(signal && { context: { fetchOptions: { signal } } }),
  });
  return putNativeUpload(data?.requestUpload, file, signal);
}

/** uploadNativeFile, answering the published file's id; the file's URL is `/api/files/<id>` (files.md:707). */
export async function uploadNativeFileId(...upload: Parameters<typeof uploadNativeFile>) {
  const response = await uploadNativeFile(...upload);
  return ((await response.json()) as { id: string }).id;
}

export const uploadNativeAvatar = (
  requestUpload: RequestVisualUploadMutationFn,
  owner: string,
  file: File,
  altText: string
) => uploadNativeFile(requestUpload, { owner, destination: 'avatar', alt: altText || undefined }, file);
