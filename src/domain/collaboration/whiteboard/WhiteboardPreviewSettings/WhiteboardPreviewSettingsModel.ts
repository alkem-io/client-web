import { type WhiteboardPreviewCoordinates, WhiteboardPreviewMode } from '@/core/apollo/generated/graphql-schema';
import type { PreviewSettings } from '@/core/apollo/generated-v2/graphql-schema';

export interface WhiteboardPreviewSettings {
  mode: WhiteboardPreviewMode;
  coordinates?: {
    x: WhiteboardPreviewCoordinates['x'];
    y: WhiteboardPreviewCoordinates['y'];
    width: WhiteboardPreviewCoordinates['width'];
    height: WhiteboardPreviewCoordinates['height'];
  };
}

export const DefaultWhiteboardPreviewSettings: WhiteboardPreviewSettings = {
  mode: WhiteboardPreviewMode.Auto,
  coordinates: undefined,
} as const;

const previewModes: Record<PreviewSettings['mode'], WhiteboardPreviewMode> = {
  AUTO: WhiteboardPreviewMode.Auto,
  CUSTOM: WhiteboardPreviewMode.Custom,
  FIXED: WhiteboardPreviewMode.Fixed,
};

export function readWhiteboardPreviewSettings(
  settings?: PreviewSettings | null
): WhiteboardPreviewSettings | undefined {
  if (!settings) return;
  const mode = previewModes[settings.mode];
  if (!settings.coordinates) return { mode };
  const { x, y, width, height } = settings.coordinates;
  return { mode, coordinates: { x, y, width, height } };
}
