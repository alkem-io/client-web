import { validate as isFileId } from 'uuid';

export function fileImageSource(src: string): string {
  return isFileId(src) ? `/api/files/${src}` : src;
}
