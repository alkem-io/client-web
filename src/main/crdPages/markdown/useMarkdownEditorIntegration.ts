import { useStorageConfigContext } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useNativeMarkdownUpload } from './useNativeMarkdownUpload';

type MarkdownEditorIntegration = {
  onImageUpload: (file: File) => Promise<string>;
  iframeAllowedUrls: string[];
  onError: (message: string) => void;
};

/**
 * Glue hook for `MarkdownEditor` / `CollaborativeMarkdownEditor` consumers.
 *
 * Returns the props the CRD editor needs to enable image upload (an inline upload to the owner of the ambient
 * `StorageConfigContextProvider`, mounted at the page-shell level for space + forum routes) and iframe embed
 * validation (platform config).
 */
export const useMarkdownEditorIntegration = (): MarkdownEditorIntegration => {
  const { onImageUpload, iframeAllowedUrls, onError } = useNativeMarkdownUpload(useStorageConfigContext()?.nativeOwner);
  return { onImageUpload, iframeAllowedUrls, onError };
};
