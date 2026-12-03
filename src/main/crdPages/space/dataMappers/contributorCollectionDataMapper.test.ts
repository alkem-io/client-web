import { afterEach, describe, expect, test } from 'vitest';
import { formatJoinedMonth } from './contributorCollectionDataMapper';

describe('formatJoinedMonth', () => {
  const ORIGINAL_TZ = process.env.TZ;

  afterEach(() => {
    // Assigning undefined to an env var stores the string "undefined".
    if (ORIGINAL_TZ === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = ORIGINAL_TZ;
    }
  });

  test.each(['America/Los_Angeles', 'UTC', 'Pacific/Kiritimati'])(
    'a month-boundary UTC date reads "Oct 2023" from every device timezone (%s)',
    tz => {
      process.env.TZ = tz;
      expect(formatJoinedMonth('2023-10-01T00:00:00.000Z', undefined)).toBe('Oct 2023');
    }
  );

  // The West-of-UTC failure this guards against: naively formatting the raw
  // date in local time (`format(parseISO(iso), 'MMM yyyy')`) reads the local
  // calendar day, which is still September in America/Los_Angeles when the
  // server always truncates to the first of the month at 00:00 UTC.
  test('America/Los_Angeles never reads "Sep 2023" for a value truncated to Oct 2023', () => {
    process.env.TZ = 'America/Los_Angeles';
    expect(formatJoinedMonth('2023-10-01T00:00:00.000Z', undefined)).not.toBe('Sep 2023');
  });

  test('an unparsable date string returns undefined, never "Invalid Date"', () => {
    process.env.TZ = 'UTC';
    expect(formatJoinedMonth('garbage', undefined)).toBeUndefined();
  });

  test('a non-English locale produces its own month abbreviation', async () => {
    process.env.TZ = 'UTC';
    const { nl } = await import('date-fns/locale/nl');
    expect(formatJoinedMonth('2023-10-01T00:00:00.000Z', nl)).toMatch(/okt/i);
  });
});
