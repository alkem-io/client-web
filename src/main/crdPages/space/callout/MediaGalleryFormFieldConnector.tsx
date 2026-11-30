import { MediaGalleryField, type MediaGalleryFieldVisual } from '@/crd/forms/mediaGallery/MediaGalleryField';
import { useVisualConstraints } from '@/domain/common/visual/v2/useVisualConstraints';

type MediaGalleryFormFieldConnectorProps = {
  visuals: MediaGalleryFieldVisual[];
  onVisualsChange: (next: MediaGalleryFieldVisual[]) => void;
  disabled?: boolean;
  uploading?: boolean;
};

/**
 * Integration wrapper around `MediaGalleryField`. Supplies client-side validation
 * constraints from the platform's declared visual roles. Upload
 * persistence is handled at the callout-form level (post-save) via
 * `useUploadMediaGalleryVisuals`, not here — this connector only validates the
 * files the user picks and keeps them in the form state until submit.
 */
export function MediaGalleryFormFieldConnector({
  visuals,
  onVisualsChange,
  disabled,
  uploading,
}: MediaGalleryFormFieldConnectorProps) {
  const { constraintsFor, loading } = useVisualConstraints();
  const rawConstraints = constraintsFor('media_gallery_image');
  const constraints = rawConstraints ? { ...rawConstraints, allowedMimeTypes: rawConstraints.allowedTypes } : undefined;

  // Block uploads until platform constraints arrive; otherwise the validator runs
  // with no dimension limits and may accept a file the server would later reject.
  const constraintsLoading = loading || !rawConstraints;

  return (
    <MediaGalleryField
      visuals={visuals}
      onVisualsChange={onVisualsChange}
      constraints={constraints}
      disabled={disabled || constraintsLoading}
      uploading={uploading}
    />
  );
}
