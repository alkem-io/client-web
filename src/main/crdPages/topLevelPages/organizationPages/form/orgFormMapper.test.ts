import { describe, expect, it } from 'vitest';
import {
  EMPTY_ORG_FORM,
  mapOrgToFormValues,
  type NativeOrganizationEdit,
  toCreateOrganizationVariables,
  toOrganizationEdit,
} from './orgFormMapper';

describe('toCreateOrganizationVariables', () => {
  it('sends the entire create form in one organization blueprint', () => {
    expect(
      toCreateOrganizationVariables({
        ...EMPTY_ORG_FORM,
        nameID: ' Cano ',
        displayName: ' Cano Foundation ',
        tagline: ' Open cooperation ',
        description: 'Our work',
        city: 'Amsterdam',
        country: 'NL',
        legalEntityName: ' Cano Foundation BV ',
        domain: 'cano.test',
        website: 'https://cano.test',
        contactEmail: 'contact@cano.test',
        references: [
          { name: '', uri: '', description: '' },
          { name: 'Report', uri: 'https://cano.test/report', description: '2026' },
        ],
      })
    ).toEqual({
      handle: 'Cano',
      blueprint: {
        v: 1,
        root: 'organization',
        nodes: [
          {
            key: 'organization',
            parent: null,
            type: 'organization',
            attributes: [],
            profile: {
              display_name: 'Cano Foundation',
              tagline: 'Open cooperation',
              description: 'Our work',
              location: { city: 'Amsterdam', country: 'NL' },
            },
            data: {
              legal_name: 'Cano Foundation BV',
              domain: 'cano.test',
              website: 'https://cano.test',
              contact_email: 'contact@cano.test',
            },
          },
        ],
        choiceSets: [],
        labels: [],
        references: [],
        defaults: [],
        files: [],
        assets: {},
        artifacts: {},
        bindings: { assets: {} },
        links: [
          {
            owner: 'organization',
            role: 'reference',
            title: 'Report',
            uri: 'https://cano.test/report',
            description: '2026',
            sort_order: 0,
          },
        ],
      },
    });
  });

  it('lets Core mint a handle when the form leaves it blank', () => {
    expect(toCreateOrganizationVariables({ ...EMPTY_ORG_FORM, displayName: 'Cano' }).handle).toBeUndefined();
  });
});

describe('toOrganizationEdit', () => {
  const org: NativeOrganizationEdit = {
    __typename: 'Organization',
    id: 'existing',
    handle: 'same-handle',
    legalName: 'Original BV',
    contactEmail: null,
    about: {
      displayName: 'Original name',
      tagline: 'Working together',
      description: 'Original description',
      location: {
        postalCode: '1234',
        addressLine1: 'Dam 1',
        city: 'Amsterdam',
        country: 'NL',
        geoLocation: { latitude: 52.37, longitude: 4.89 },
        lat: 52.37,
        lng: 4.89,
      },
    },
    can: { privileges: ['UPDATE'] },
    links: [{ id: 'original-reference', role: 'reference', title: 'Guide', uri: 'https://example.test/guide' }],
  };

  it('only submits changed fields, retaining the handle, masked email, and sending only city and country as the location', () => {
    const saved = mapOrgToFormValues(org);
    expect(saved.nameID).toBe('same-handle');
    expect(saved.references[0]).toMatchObject({ id: 'original-reference', name: 'Guide' });
    expect(
      toOrganizationEdit(org, { ...saved, city: 'Delft', description: '', legalEntityName: ' Updated BV ' })
    ).toEqual({
      id: org.id,
      about: { description: '', location: { city: 'Delft', country: 'NL' } },
      fields: { legalName: 'Updated BV' },
    });
    expect(toOrganizationEdit(org, saved)).toEqual({ id: org.id, about: undefined, fields: undefined });
  });
});
