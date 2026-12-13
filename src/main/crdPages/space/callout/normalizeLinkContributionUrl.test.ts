import { describe, expect, test } from 'vitest';
import { normalizeLinkContributionUrl } from './normalizeLinkContributionUrl';

describe('normalizeLinkContributionUrl', () => {
  const fileUrl = '/api/files/01940000-0000-7000-8000-000000000000';

  test.each([
    [' example.org/path ', 'https://example.org/path'],
    ['example.org:8443/path', 'https://example.org:8443/path'],
    ['intranet:8443/docs', 'https://intranet:8443/docs'],
    [fileUrl, fileUrl],
  ])('normalizes %s to %s', (input, url) => {
    expect(normalizeLinkContributionUrl(input)).toBe(url);
  });

  test.each(['ftp://example.org', 'mailto:a@b.co', 'http:', 'a@b.co', 'tel:12345', 'javascript:1234'])(
    'rejects %s',
    input => {
      expect(normalizeLinkContributionUrl(input)).toBeUndefined();
    }
  );
});
