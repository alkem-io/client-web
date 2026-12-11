import { type WhiteboardPreviewCoordinates, WhiteboardPreviewMode } from '@/core/apollo/generated/graphql-schema';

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

export function readWhiteboardPreviewSettings(value: unknown): WhiteboardPreviewSettings | undefined {
  if (!value || typeof value !== 'object' || !('mode' in value)) return;
  if (value.mode === 'auto') return DefaultWhiteboardPreviewSettings;
  if (value.mode !== 'custom' && value.mode !== 'fixed') return;

  const mode = value.mode === 'custom' ? WhiteboardPreviewMode.Custom : WhiteboardPreviewMode.Fixed;
  const coordinates = 'coordinates' in value ? value.coordinates : undefined;
  if (
    coordinates &&
    typeof coordinates === 'object' &&
    'x' in coordinates &&
    typeof coordinates.x === 'number' &&
    'y' in coordinates &&
    typeof coordinates.y === 'number' &&
    'width' in coordinates &&
    typeof coordinates.width === 'number' &&
    'height' in coordinates &&
    typeof coordinates.height === 'number'
  ) {
    const { x, y, width, height } = coordinates;
    return { mode, coordinates: { x, y, width, height } };
  }
  return { mode };
}
