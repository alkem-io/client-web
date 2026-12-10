import type {
  NativeCreateOrganizationMutationVariables,
  NativeOrganizationEditQuery,
  V2UpdateUserProfileMutationVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import type { OrgFormValues } from '@/crd/components/admin/organizations/OrganizationForm';

export const EMPTY_ORG_FORM: OrgFormValues = {
  nameID: '',
  displayName: '',
  contactEmail: '',
  domain: '',
  legalEntityName: '',
  website: '',
  tagline: '',
  description: '',
  city: '',
  country: '',
  references: [],
};

export type NativeOrganizationEdit = Extract<
  NonNullable<NativeOrganizationEditQuery['node']>,
  { __typename: 'Organization' }
>;

export const mapOrgToFormValues = (org: NativeOrganizationEdit): OrgFormValues => {
  const location = org.about.location as { city?: unknown; country?: unknown } | null;
  return {
    nameID: org.handle,
    displayName: org.about.displayName ?? '',
    contactEmail: org.contactEmail ?? '',
    domain: org.domain ?? '',
    legalEntityName: org.legalName ?? '',
    website: org.website ?? '',
    tagline: org.about.tagline ?? '',
    description: org.about.description ?? '',
    city: typeof location?.city === 'string' ? location.city : '',
    country: typeof location?.country === 'string' ? location.country : '',
    references: org.links.map(link => ({
      id: link.id,
      name: link.title ?? '',
      uri: link.uri,
      description: link.description ?? '',
    })),
  };
};

const trimmedOrUndefined = (value: string): string | undefined => value.trim() || undefined;

const referencesWithContent = (values: OrgFormValues) =>
  values.references.filter(reference => reference.name.trim() || reference.uri.trim());

export const toCreateOrganizationVariables = (values: OrgFormValues): NativeCreateOrganizationMutationVariables => {
  const root = 'organization';
  const city = trimmedOrUndefined(values.city);
  const country = trimmedOrUndefined(values.country);
  return {
    handle: trimmedOrUndefined(values.nameID),
    blueprint: {
      v: 1,
      root,
      nodes: [
        {
          key: root,
          parent: null,
          type: 'organization',
          profile: {
            display_name: values.displayName.trim(),
            description: values.description,
            tagline: trimmedOrUndefined(values.tagline),
            location: city || country ? { city, country } : undefined,
          },
          data: {
            contact_email: trimmedOrUndefined(values.contactEmail),
            domain: trimmedOrUndefined(values.domain),
            legal_name: trimmedOrUndefined(values.legalEntityName),
            website: trimmedOrUndefined(values.website),
          },
          attributes: [],
        },
      ],
      choiceSets: [],
      labels: [],
      references: [],
      links: referencesWithContent(values).map((reference, sort_order) => ({
        owner: root,
        role: 'reference',
        title: reference.name,
        uri: reference.uri,
        description: reference.description,
        sort_order,
      })),
      defaults: [],
      files: [],
      assets: {},
      artifacts: {},
      bindings: { assets: {} },
    },
  };
};

export const toOrganizationEdit = (
  org: NativeOrganizationEdit,
  values: OrgFormValues
): V2UpdateUserProfileMutationVariables => {
  const saved = mapOrgToFormValues(org);
  const fields: Record<string, string> = {};
  for (const [field, key] of [
    ['contactEmail', 'contactEmail'],
    ['domain', 'domain'],
    ['legalEntityName', 'legalName'],
    ['website', 'website'],
  ] as const) {
    const value = trimmedOrUndefined(values[field]);
    if (values[field] !== saved[field] && value !== undefined) fields[key] = value;
  }
  const about: NonNullable<V2UpdateUserProfileMutationVariables['about']> = {};
  if (values.displayName !== saved.displayName) about.displayName = values.displayName.trim();
  const tagline = trimmedOrUndefined(values.tagline);
  if (values.tagline !== saved.tagline && tagline !== undefined) about.tagline = tagline;
  if (values.description !== saved.description) about.description = values.description;
  if (values.city !== saved.city || values.country !== saved.country) {
    // The location patch accepts only city and country; the server rebuilds the stored location from them.
    about.location = { city: values.city.trim(), country: values.country };
  }
  return {
    id: org.id,
    about: Object.keys(about).length ? about : undefined,
    fields: Object.keys(fields).length ? fields : undefined,
  };
};
