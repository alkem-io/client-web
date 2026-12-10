import { print } from 'graphql';
import { describe, expect, it, test } from 'vitest';
import { RoleName } from '@/core/apollo/generated/graphql-schema';
import { SpaceDocumentFragmentDoc } from '@/core/apollo/generated-v2/apollo-hooks';
import { MembershipStatus, type SpaceDocumentFragment, SpaceStatus } from '@/core/apollo/generated-v2/graphql-schema';
import type { SpaceAboutData } from '@/crd/components/space/SpaceAboutView';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { mapNativeMembersToMemberCards, mapRoleSetToMemberCards } from './communityDataMapper';
import {
  actorsOfType,
  mapAboutLeads,
  mapNativeSpaceAbout,
  mapSidebarLeads,
  nativeClassifications,
} from './spacePageDataMapper';

// ---- Legacy oracle: the About mapping of C 71f8ddcf7 main/crdPages/space/about/CrdSpaceAbout.tsx:68-131, its leads as
// C 16f797efe CrdSpaceAbout.tsx:76-89 maps them (mapAboutLeads, the profile hover-card previews) ----
type LegacyProfile = {
  displayName: string;
  url: string;
  avatar?: { uri: string };
  location?: { city?: string; country?: string };
};
type LegacyAbout = {
  profile: { displayName: string; tagline?: string; description?: string; location?: LegacyProfile['location'] };
  metrics: { name: string; value: string }[];
  provider?: { profile?: LegacyProfile };
  membership: {
    leadUsers: { id: string; profile?: LegacyProfile }[];
    leadOrganizations: { id: string; profile?: LegacyProfile }[];
  };
  tags: string[];
};
const legacyLead = (type: 'person' | 'organization') => (profile: LegacyProfile) => ({
  name: profile.displayName,
  avatarUrl: profile.avatar?.uri,
  type,
  location: [profile.location?.city, profile.location?.country].filter(Boolean).join(', ') || undefined,
  href: profile.url,
});
const legacyAboutData = (about: LegacyAbout): SpaceAboutData => ({
  name: about.profile.displayName,
  tagline: about.profile.tagline,
  description: about.profile.description,
  location: [about.profile.location?.city, about.profile.location?.country].filter(Boolean).join(', ') || undefined,
  metrics: about.metrics,
  provider: about.provider?.profile ? legacyLead('organization')(about.provider.profile) : undefined,
  ...mapAboutLeads(about.membership.leadUsers, about.membership.leadOrganizations, undefined),
  references: [],
  tags: about.tags,
  classifications: [],
});

// ---- D2 fixtures: the Space document, its faces with their locations and its About's facets ----
const actor = (id: string, actorType: string, city: string | null) => ({
  __typename: 'User' as const,
  id,
  actorType,
  url: `/${id}`,
  about: {
    displayName: id.toUpperCase(),
    ...aboutFacetFixture([{ namespace: 'profile', name: 'avatar', value: { file_id: `${id}.png` } }]),
    location: { city, country: 'NL' },
  },
  can: { __typename: 'ActorCan' as const, message: actorType === 'user' },
});
const can = Object.fromEntries(
  ['read', 'update', 'delete', 'archive', 'createPost', 'createEvent', 'createSubspace', 'createDocument', 'invite']
    .concat(['manageMembers', 'manageTemplates', 'upload', 'readActivity', 'saveAsTemplate', 'join', 'apply'])
    .map(flag => [flag, false])
) as unknown as SpaceDocumentFragment['can'];
const doc = (overrides: Partial<SpaceDocumentFragment>): SpaceDocumentFragment => ({
  id: 'space',
  handle: 'space',
  url: '/space',
  depth: 0,
  status: SpaceStatus.Active,
  createdAt: '2026-01-01T00:00:00Z',
  tags: ['green', 'energy'],
  isContentPublic: false,
  about: {
    displayName: 'Green Space',
    tagline: 'Tag line',
    description: 'Long text',
    location: null,
    ...aboutFacetFixture(),
  },
  can,
  ...overrides,
});

// Reader: every field at its READ tier.
const reader = doc({
  memberCount: 12,
  about: {
    displayName: 'Green Space',
    tagline: 'Tag line',
    description: 'Long text',
    location: { city: 'Amsterdam', country: 'NL' },
    ...aboutFacetFixture(),
  },
  host: { ...actor('host-org', 'organization', 'Utrecht'), account: null },
  leads: [actor('ann', 'user', 'Delft'), actor('org', 'organization', null), actor('bob', 'user', null)],
  membership: { status: MembershipStatus.Member },
});
const legacyProfile = (id: string, city?: string): LegacyProfile => ({
  displayName: id.toUpperCase(),
  url: `/${id}`,
  avatar: { uri: `/api/files/${id}.png` },
  location: { city, country: 'NL' },
});
const legacyReader: LegacyAbout = {
  profile: {
    displayName: 'Green Space',
    tagline: 'Tag line',
    description: 'Long text',
    location: { city: 'Amsterdam', country: 'NL' },
  },
  metrics: [{ name: 'members', value: '12' }],
  provider: { profile: legacyProfile('host-org', 'Utrecht') },
  membership: {
    leadUsers: [
      { id: 'ann', profile: legacyProfile('ann', 'Delft') },
      { id: 'bob', profile: legacyProfile('bob') },
    ],
    leadOrganizations: [{ id: 'org', profile: legacyProfile('org') }],
  },
  tags: ['green', 'energy'],
};

// Face-only (and anonymous): the face tier — leads, host, own membership, location and memberCount are null until
// the face additions requested of WP-SEEDFIX1 are declared (021 tasks.md S07), and render as absent data.
const faceOnly = doc({ memberCount: null, host: null, leads: null, membership: null });
const legacyFaceOnly: LegacyAbout = {
  profile: { displayName: 'Green Space', tagline: 'Tag line', description: 'Long text' },
  metrics: [],
  membership: { leadUsers: [], leadOrganizations: [] },
  tags: ['green', 'energy'],
};
const anonymous = doc({
  memberCount: null,
  host: null,
  leads: null,
  membership: null,
  about: { displayName: 'Green Space', location: null, ...aboutFacetFixture() },
});
const legacyAnonymous: LegacyAbout = {
  profile: { displayName: 'Green Space' },
  metrics: [],
  membership: { leadUsers: [], leadOrganizations: [] },
  tags: ['green', 'energy'],
};

describe('About props from the D2 Space document (021 T010)', () => {
  test.each([
    ['reader', reader, legacyReader],
    ['face-only viewer', faceOnly, legacyFaceOnly],
    ['anonymous visitor', anonymous, legacyAnonymous],
  ])('%s: deep-equal to the legacy mapping of the equivalent legacy data', (_, native, legacy) => {
    expect(mapNativeSpaceAbout(native)).toEqual(legacyAboutData(legacy));
  });

  test('a tag the server repeats is shown once, in its first position', () => {
    expect(mapNativeSpaceAbout(doc({ tags: ['green', 'energy', 'green'] })).tags).toEqual(['green', 'energy']);
  });

  test('why/who come from the core/purpose facet and references from the reference link roles in their order', () => {
    expect(print(SpaceDocumentFragmentDoc)).toContain('facets(namespace: "core")');
    const socialLinks = ['linkedin', 'bsky', 'github'];
    const native = doc({
      about: {
        displayName: 'Green Space',
        location: null,
        ...aboutFacetFixture([
          { namespace: 'core', name: 'purpose', value: { why: 'Because', who: 'Everyone' } },
          {
            namespace: 'core',
            name: 'link_role.reference',
            value: [
              { id: 'k2', role: 'reference', uri: 'https://b', title: 'B', description: null, sortOrder: 2 },
              { id: 'k1', role: 'reference', uri: 'https://a', title: 'A', description: 'First', sortOrder: 0 },
            ],
          },
          {
            namespace: 'core',
            name: 'link_role.website',
            value: [{ id: 'k3', role: 'website', uri: 'https://c', title: 'C', description: null, sortOrder: 1 }],
          },
          ...socialLinks.map((role, index) => ({
            namespace: 'core',
            name: `link_role.${role}`,
            value: [
              { id: role, role, uri: `https://${role}.example`, title: role, description: null, sortOrder: 3 + index },
            ],
          })),
          {
            namespace: 'core',
            name: 'link_role.guidelines',
            value: [{ id: 'k4', role: 'guidelines', uri: 'https://d', title: 'D', description: null, sortOrder: 0 }],
          },
        ]),
      },
    });
    expect(mapNativeSpaceAbout(native)).toMatchObject({
      why: 'Because',
      who: 'Everyone',
      references: [
        { name: 'A', uri: 'https://a', description: 'First' },
        { name: 'C', uri: 'https://c', description: undefined },
        { name: 'B', uri: 'https://b', description: undefined },
        ...socialLinks.map(name => ({ name, uri: `https://${name}.example`, description: undefined })),
      ],
    });
  });

  test('classifications come from the core/classification sets and their settings (label, visible, order)', () => {
    const set = (id: string, selected: string[], settings?: Record<string, unknown>) => ({
      choiceSet: {
        id,
        namespace: 'core',
        name: 'classification',
        mode: 'closed',
        ...(settings && { settings }),
        values: [
          { id: `${id}-b`, value: 'Beta', description: null, sortOrder: 1, settings: null },
          { id: `${id}-a`, value: 'Alpha', description: null, sortOrder: 0, settings: null },
        ],
      },
      selected,
    });
    const native = doc({
      about: {
        displayName: 'Green Space',
        location: null,
        ...aboutFacetFixture([
          {
            namespace: 'core',
            name: 'classification',
            value: [
              set('region', ['region-a'], { display_label: 'Region', visible: true, order: 1, selection: 'one' }),
              set('sector', ['sector-b'], { display_label: 'Sector', visible: true, order: 0, selection: 'many' }),
              set('hidden', ['hidden-a'], { display_label: 'Hidden', visible: false, order: 2 }),
              set('unserved', ['unserved-a']),
            ],
          },
        ]),
      },
    });
    // A reader sees the shown sets in their order, and an editor also sees the hidden one.
    expect(nativeClassifications(native, false)).toEqual([
      { id: 'sector', displayLabel: 'Sector', values: ['Beta'], hidden: false },
      { id: 'region', displayLabel: 'Region', values: ['Alpha'], hidden: false },
      { id: 'unserved', displayLabel: '', values: ['Alpha'], hidden: false },
    ]);
    expect(nativeClassifications(native, true).map(entry => [entry.id, entry.hidden])).toEqual([
      ['sector', false],
      ['region', false],
      ['hidden', true],
      ['unserved', false],
    ]);
  });

  test('sidebar leads: users first, then organizations, as the legacy mapper on legacy lead lists', () => {
    const toLegacy = (profile: LegacyProfile, id: string) => ({ id, profile });
    const leads = reader.leads;
    expect(mapSidebarLeads(actorsOfType(leads, 'user'), actorsOfType(leads, 'organization'), undefined)).toEqual(
      mapSidebarLeads(
        [toLegacy(legacyProfile('ann', 'Delft'), 'ann'), toLegacy(legacyProfile('bob'), 'bob')],
        [toLegacy(legacyProfile('org'), 'org')],
        undefined
      )
    );
  });
});

describe('Community roster rows from D6 (021 T016)', () => {
  test('deep-equal to the legacy role-set mapping; VCs are not on the roster', () => {
    const user = { ...actor('ann', 'user', 'Delft'), skills: ['go'], keywords: ['energy'] };
    const org = {
      ...actor('org', 'organization', null),
      __typename: 'Organization' as const,
      about: { ...actor('org', 'organization', null).about, description: 'An organisation' },
      tags: ['ngo'],
    };
    const vc = { ...actor('vc', 'virtual_contributor', null), skills: [], keywords: [] };
    const native = [
      { id: 'm1', roles: ['lead', 'member'], actor: user },
      { id: 'm2', roles: ['member'], actor: org },
      { id: 'm3', roles: ['member'], actor: vc },
    ];
    const legacy = mapRoleSetToMemberCards(
      [
        {
          id: 'ann',
          roles: [RoleName.Lead, RoleName.Member],
          profile: { ...legacyProfile('ann', 'Delft'), tagsets: [{ tags: ['go'] }, { tags: ['energy'] }] },
        },
      ],
      [
        {
          id: 'org',
          roles: [RoleName.Member],
          profile: { ...legacyProfile('org'), description: 'An organisation', tagsets: [{ tags: ['ngo'] }] },
        },
      ]
    );
    expect(mapNativeMembersToMemberCards(native)).toEqual(legacy);
  });
});

type Leads = NonNullable<Parameters<typeof mapSidebarLeads>[0]>;

const leadUsers: Leads = [
  {
    id: 'bob',
    canMessage: true,
    profile: {
      displayName: 'Bob Builder',
      url: '/user/bob',
      avatar: { uri: 'https://example.org/bob.png' },
      tagline: 'Builds things',
      location: { city: 'Utrecht', country: 'NL' },
      keywords: { tags: ['climate'] },
    },
  },
  {
    id: 'me',
    canMessage: true,
    profile: { displayName: 'Me Myself', url: '/user/me', location: { city: 'Utrecht' } },
  },
];

const leadOrganizations: Leads = [
  { id: 'acme', profile: { displayName: 'Acme', url: '/organization/acme', tagline: 'We make anvils' } },
];

describe('mapSidebarLeads', () => {
  it('sets a preview per lead and reads the item fields from it', () => {
    const leads = mapSidebarLeads(leadUsers, leadOrganizations, 'me');

    expect(leads.map(lead => [lead.type, lead.preview?.type])).toEqual([
      ['person', 'user'],
      ['person', 'user'],
      ['org', 'organization'],
    ]);
    for (const lead of leads) {
      expect(lead.name).toBe(lead.preview?.name);
      expect(lead.avatarUrl).toBe(lead.preview?.avatarUrl);
      expect(lead.href).toBe(lead.preview?.href);
      expect(lead.location).toBe(lead.preview?.locationLabel);
    }
    expect(leads[0].preview).toMatchObject({ tagline: 'Builds things', tags: ['climate'], canMessage: true });
    expect(leads[0].initials).toBe('BB');
    expect(leads[2].preview?.canMessage).toBe(false);
  });

  it('gives the viewer themselves no message action', () => {
    const me = mapSidebarLeads(leadUsers, undefined, 'me').find(lead => lead.id === 'me');
    expect(me?.preview?.canMessage).toBe(false);
  });

  it('shows the city alone without a stray comma', () => {
    const me = mapSidebarLeads(leadUsers, undefined, 'me').find(lead => lead.id === 'me');
    expect(me?.location).toBe('Utrecht');
  });

  it('skips leads without a profile', () => {
    expect(mapSidebarLeads([{ id: 'ghost', profile: null }], undefined, 'me')).toEqual([]);
  });
});

describe('mapAboutLeads', () => {
  it('builds the About lead lists from the same previews as the sidebar', () => {
    const { leadUsers: users, leadOrganizations: orgs } = mapAboutLeads(leadUsers, leadOrganizations, 'me');
    const sidebar = mapSidebarLeads(leadUsers, leadOrganizations, 'me');

    expect([...users, ...orgs].map(lead => lead.preview)).toEqual(sidebar.map(lead => lead.preview));
    expect(users.map(lead => lead.type)).toEqual(['person', 'person']);
    expect(orgs.map(lead => lead.type)).toEqual(['organization']);
    for (const lead of [...users, ...orgs]) {
      expect(lead.name).toBe(lead.preview?.name);
      expect(lead.href).toBe(lead.preview?.href);
      expect(lead.location).toBe(lead.preview?.locationLabel);
    }
  });

  it('skips leads without a profile', () => {
    expect(mapAboutLeads([{ id: 'ghost', profile: null }], undefined, 'me')).toEqual({
      leadUsers: [],
      leadOrganizations: [],
    });
  });
});
