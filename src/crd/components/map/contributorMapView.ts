/**
 * The stored map view and its guard, kept apart from `ContributorMap.tsx`.
 *
 * Code that only reads or validates a stored view (mappers, forms) imports
 * from here. This module must stay free of React, CSS and the map library:
 * a static import of the map component from such code would load the map with
 * every page that code is on, instead of only when a map is shown.
 */

/**
 * Admin-fixed initial map view. Absent/null ⇒ automatic framing.
 * Mirrors the server shape (longitude, latitude, zoom) — three floats.
 */
export type ContributorMapFixedView = {
  longitude: number;
  latitude: number;
  zoom: number;
};

/**
 * Guard predicate. Returns true ONLY when all three
 * values are finite numbers within MapLibre's safe ranges:
 *  - latitude ∈ [−90, 90]
 *  - longitude ∈ [−180, 180]
 *  - zoom ∈ [0, 22]
 *
 * MapLibre throws at mount on any out-of-range value (especially lat > ±90),
 * which would crash the map for every viewer — including anonymous ones. An
 * invalid stored view always falls back to automatic framing; no clamping.
 */
export function isRenderableMapView(v: ContributorMapFixedView | null | undefined): v is ContributorMapFixedView {
  if (!v) return false;
  const { longitude, latitude, zoom } = v;
  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    Number.isFinite(zoom) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    zoom >= 0 &&
    zoom <= 22
  );
}
