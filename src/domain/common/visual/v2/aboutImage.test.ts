import { describe, expect, it } from 'vitest';
import { aboutImage } from './aboutImage';

describe('About profile images', () => {
  it('uses the file id and metadata from the requested slot', () => {
    const about = {
      banner_wide: [
        { namespace: 'profile', name: 'banner_wide', value: { file_id: 'wide', alt: 'Wide banner', aspect_ratio: 8 } },
      ],
      banner: [{ namespace: 'profile', name: 'banner', value: { file_id: 'page', alt: null, aspect_ratio: null } }],
    };
    expect(aboutImage(about, 'banner_wide')).toEqual({
      id: 'wide',
      uri: '/api/files/wide',
      alternativeText: 'Wide banner',
      aspectRatio: 8,
    });
    expect(aboutImage(about, 'banner')).toEqual({
      id: 'page',
      uri: '/api/files/page',
      alternativeText: undefined,
      aspectRatio: undefined,
    });
  });

  it('leaves an unset slot empty even when another namespace has a facet with the same name', () => {
    const about = {
      avatar: [
        { namespace: 'feed', name: 'avatar', value: { file_id: 'different-slot' } },
        { namespace: 'profile', name: 'avatar', value: null },
      ],
    };
    expect(aboutImage(about, 'avatar')).toBeUndefined();
  });
});
