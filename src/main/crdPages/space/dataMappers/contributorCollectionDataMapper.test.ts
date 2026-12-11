import { afterEach, describe, expect, test } from 'vitest';
import { formatJoinedMonth, mergeContributorTags, nativeContributorCards } from './contributorCollectionDataMapper';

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

describe('nativeContributorCards coordinates', () => {
  type Content = Parameters<typeof nativeContributorCards>[0];

  const cardFor = (location: unknown) => {
    const content = {
      __typename: 'ContributorsContent',
      contributorDetails: [
        {
          roleLabel: 'member',
          joinedDate: null,
          actor: {
            __typename: 'Organization',
            id: 'org-1',
            actorType: 'organization',
            url: null,
            about: { displayName: 'Delft Org', tagline: null, location, avatar: [] },
          },
        },
      ],
    } as unknown as Content;
    return nativeContributorCards(content)?.[0];
  };

  test('the server location keys lat/lng become a located card', () => {
    const card = cardFor({ city: 'Delft', country: 'NL', lat: 52, lng: 4 });
    expect(card?.hasValidCoordinates).toBe(true);
    expect(card?.latitude).toBe(52);
    expect(card?.longitude).toBe(4);
    expect(card?.locationLabel).toBe('Delft, NL');
  });

  // A viewer may be served lat without lng when the two are redacted separately.
  test('lat without lng leaves the card unlocated', () => {
    const card = cardFor({ city: 'Delft', country: 'NL', lat: 52 });
    expect(card?.hasValidCoordinates).toBe(false);
    expect(card?.latitude).toBeUndefined();
    expect(card?.longitude).toBeUndefined();
  });

  test('a non-finite coordinate leaves the card unlocated', () => {
    expect(cardFor({ lat: Number.NaN, lng: 4 })?.hasValidCoordinates).toBe(false);
  });
});

describe('mergeContributorTags', () => {
  test('keeps the lists in the given order, each in stored order', () => {
    expect(mergeContributorTags(['b', 'a'], ['d', 'c'])).toEqual(['b', 'a', 'd', 'c']);
  });

  test('trims tags and drops blank ones', () => {
    expect(mergeContributorTags(['  Design  ', '', '   '], ['\t'])).toEqual(['Design']);
  });

  test('keeps the first of case-insensitive duplicates, with its spelling', () => {
    expect(mergeContributorTags(['Design', 'design'], [' DESIGN ', 'Research'])).toEqual(['Design', 'Research']);
  });

  test('a missing list contributes nothing', () => {
    expect(mergeContributorTags(undefined, null, ['a'])).toEqual(['a']);
  });
});

describe('nativeContributorCards tags', () => {
  type Content = Parameters<typeof nativeContributorCards>[0];

  const tagsFor = (actor: Record<string, unknown>) => {
    const content = {
      __typename: 'ContributorsContent',
      contributorDetails: [
        {
          roleLabel: 'member',
          joinedDate: null,
          actor: { id: 'actor-1', url: null, about: { displayName: 'Actor', tagline: null, avatar: [] }, ...actor },
        },
      ],
    } as unknown as Content;
    return nativeContributorCards(content)?.[0]?.tags;
  };

  test('a user card shows skills, then keywords', () => {
    const tags = tagsFor({
      __typename: 'User',
      actorType: 'user',
      skills: ['Facilitation', 'Systems thinking'],
      keywords: ['facilitation', 'Climate'],
    });
    expect(tags).toEqual(['Facilitation', 'Systems thinking', 'Climate']);
  });

  test('an organisation card shows keywords, then capabilities', () => {
    const tags = tagsFor({
      __typename: 'Organization',
      actorType: 'organization',
      tags: ['Sustainability', 'Open source'],
      capabilities: ['Funding', 'sustainability'],
    });
    expect(tags).toEqual(['Sustainability', 'Open source', 'Funding']);
  });

  test('a virtual contributor card shows its keywords', () => {
    const tags = tagsFor({
      __typename: 'Agent',
      actorType: 'virtual_contributor',
      keywords: ['Knowledge base', ' Q&A ', 'q&a'],
    });
    expect(tags).toEqual(['Knowledge base', 'Q&A']);
  });

  test('an actor of another type has no tags', () => {
    expect(tagsFor({ __typename: 'GenericActor', actorType: 'service_actor' })).toEqual([]);
  });
});
