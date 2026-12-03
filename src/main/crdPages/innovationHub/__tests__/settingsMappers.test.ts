import { describe, expect, test } from 'vitest';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { mapInnovationHubToAboutValues } from '../dataMappers/mapInnovationHubToAboutValues';
import { mapInnovationHubToSettingsHeader } from '../dataMappers/mapInnovationHubToSettingsHeader';

const baseHub: NativeHubDetailsFragment = {
  id: 'hub-1',
  url: '/hub/demo-name-id',
  subdomain: 'demo',
  can: { update: true },
  tags: ['alpha', 'beta'],
  about: {
    displayName: 'Demo Innovation Hub',
    description: 'long description',
    tagline: 'innovation everywhere',
    banner: [{ namespace: 'profile', name: 'banner', value: { file_id: 'banner-1', alt: 'banner alt' } }],
  },
};

describe('mapInnovationHubToSettingsHeader', () => {
  test('maps display name, tagline, banner image, color, and initials', () => {
    const result = mapInnovationHubToSettingsHeader(baseHub);
    expect(result.name).toBe('Demo Innovation Hub');
    expect(result.tagline).toBe('innovation everywhere');
    expect(result.bannerImageUrl).toBe('/api/files/banner-1');
    expect(result.thumbnailColor).toMatch(/^#/);
    expect(result.initials).toBeTruthy();
  });

  test('falls back when banner is absent', () => {
    const result = mapInnovationHubToSettingsHeader({
      ...baseHub,
      about: { ...baseHub.about, banner: [] },
    });
    expect(result.bannerImageUrl).toBeUndefined();
  });

  test('falls back when tagline is empty', () => {
    const result = mapInnovationHubToSettingsHeader({
      ...baseHub,
      about: { ...baseHub.about, tagline: null },
    });
    expect(result.tagline).toBe('');
  });
});

describe('mapInnovationHubToAboutValues', () => {
  test('maps all editable fields', () => {
    const result = mapInnovationHubToAboutValues(baseHub);
    expect(result.subdomain).toBe('demo');
    expect(result.name).toBe('Demo Innovation Hub');
    expect(result.tagline).toBe('innovation everywhere');
    expect(result.description).toBe('long description');
    expect(result.tags).toEqual(['alpha', 'beta']);
    expect(result.bannerImageUrl).toBe('/api/files/banner-1');
  });

  test('handles missing tags', () => {
    const result = mapInnovationHubToAboutValues({
      ...baseHub,
      tags: [],
    });
    expect(result.tags).toEqual([]);
  });
});
