/**
 * ContributorMap — the map library is told where its worker is.
 *
 * maplibre-gl 6 ships its worker as a separate file and, unless told otherwise,
 * asks for it beside its own chunk — a file no build of this app emits. The map
 * then stays a blank box. The map must be given the URL of the worker the
 * bundler emits; `react-map-gl` hands its `workerUrl` prop to maplibre's
 * `setWorkerUrl` before it creates the map.
 */
import { render } from '@testing-library/react';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { expect, test, vi } from 'vitest';
import ContributorMap from './ContributorMap';

const mapProps = vi.hoisted(() => [] as { workerUrl?: string }[]);

// Only the WebGL layer is replaced: jsdom has no WebGL to draw a real map on.
vi.mock('react-map-gl/maplibre', () => ({
  Map: (props: { workerUrl?: string }) => {
    mapProps.push(props);
    return null;
  },
  AttributionControl: () => null,
  Marker: () => null,
  Popup: () => null,
}));

test('the map is pointed at the bundled maplibre worker', () => {
  render(<ContributorMap pins={[]} ariaLabel="Contributors map" />);

  expect(maplibreWorkerUrl).toContain('maplibre-gl-worker');
  expect(mapProps.at(-1)?.workerUrl).toBe(maplibreWorkerUrl);
});
