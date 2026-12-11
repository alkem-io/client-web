import type { NativeAdminUserQuery, UpdateAboutInput } from '@/core/apollo/generated-v2/graphql-schema';
import type { UserFormValues } from '@/crd/components/admin/users/UserEditForm';

export const EMPTY_USER_FORM: UserFormValues = {
  firstName: '',
  lastName: '',
  displayName: '',
  email: '',
  phone: '',
  tagline: '',
  bio: '',
  city: '',
  country: '',
  references: [],
};

/** The native User face the admin user page reads (NativeAdminUser.v2.graphql). */
export type AdminUserNode = Extract<NonNullable<NativeAdminUserQuery['node']>, { __typename?: 'User' }>;

/** The link roles of the social links; their name is the role (importer about/source.sql:12), every other link a title. */
const RECOGNIZED = ['linkedin', 'bsky', 'github'];
const isRecognized = (role: string) => RECOGNIZED.includes(role);

type Location = { city?: unknown; country?: unknown };
const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const mapUserToFormValues = (user: AdminUserNode): UserFormValues => {
  const location = (user.about.location ?? {}) as Location;
  return {
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    displayName: user.about.displayName ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
    tagline: user.about.tagline ?? '',
    bio: user.about.description ?? '',
    city: text(location.city),
    country: text(location.country),
    references: user.links.map(link => ({
      id: link.id,
      name: isRecognized(link.role) ? link.role : (link.title ?? ''),
      uri: link.uri,
      description: link.description ?? '',
    })),
  };
};

export type AdminUserLinkUpdate = {
  id: string;
  role: string;
  uri: string;
  title: string | undefined;
  description: string;
};

export type AdminUserSave = {
  about?: UpdateAboutInput;
  fields?: Record<string, string>;
  links: AdminUserLinkUpdate[];
};

const trimmedOrUndefined = (value: string): string | undefined => value.trim() || undefined;

/**
 * The native writes for the changed values (legacy updateUser at parity): names and phone are the user's identity
 * fields, the rest is about (location sends only city and country), and only existing links are updated, keeping their
 * role. As legacy, an emptied tagline, city or phone is not sent; an emptied bio is (clearing it persists).
 */
export const toAdminUserSave = (user: AdminUserNode, seed: UserFormValues, values: UserFormValues): AdminUserSave => {
  const about: UpdateAboutInput = {};
  const fields: Record<string, string> = {};
  if (values.firstName.trim() !== seed.firstName) fields.firstName = values.firstName.trim();
  if (values.lastName.trim() !== seed.lastName) fields.lastName = values.lastName.trim();
  const phone = trimmedOrUndefined(values.phone);
  if (phone !== undefined && phone !== seed.phone) fields.phone = phone;
  if (values.displayName.trim() !== seed.displayName) about.displayName = values.displayName.trim();
  const tagline = trimmedOrUndefined(values.tagline);
  if (tagline !== undefined && tagline !== seed.tagline) about.tagline = tagline;
  if (values.bio !== seed.bio) about.description = values.bio;
  const city = trimmedOrUndefined(values.city) ?? seed.city;
  const country = values.country || seed.country;
  if (city !== seed.city || country !== seed.country) {
    // The location patch accepts only city and country; the server rebuilds the stored location from them.
    about.location = { city, country };
  }
  const saved = new Map(user.links.map(link => [link.id, link]));
  const before = new Map(seed.references.map(reference => [reference.id, reference]));
  const links = values.references.flatMap(reference => {
    const link = reference.id ? saved.get(reference.id) : undefined;
    const previous = reference.id ? before.get(reference.id) : undefined;
    if (!link || !previous) return [];
    const description = reference.description ?? '';
    if (
      reference.name === previous.name &&
      reference.uri === previous.uri &&
      description === (previous.description ?? '')
    )
      return [];
    return [
      {
        id: link.id,
        role: link.role,
        uri: reference.uri,
        title: isRecognized(link.role) ? (link.title ?? undefined) : reference.name,
        description,
      },
    ];
  });
  return {
    about: Object.keys(about).length ? about : undefined,
    fields: Object.keys(fields).length ? fields : undefined,
    links,
  };
};
