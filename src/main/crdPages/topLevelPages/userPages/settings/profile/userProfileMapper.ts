import type { V2UserProfileTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type {
  UserProfileFormValues,
  UserProfileReference,
} from '@/crd/components/user/settings/UserProfileTabView.types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

/** The native User face the Profile tab reads (UserProfileTab.v2.graphql). */
export type UserProfileQueryUser = Extract<NonNullable<V2UserProfileTabQuery['node']>, { __typename?: 'User' }>;

/** The link roles of the three social tiles (importer about/source.sql:12: one link role per network). */
const RECOGNIZED = ['linkedin', 'bsky', 'github'] as const;
type RecognizedKind = (typeof RECOGNIZED)[number];

const isRecognized = (role: string): role is RecognizedKind => RECOGNIZED.includes(role as RecognizedKind);

/** The role every other user link carries. */
export const REFERENCE_ROLE = 'reference';

const placeholder = (kind: RecognizedKind): UserProfileReference => ({
  id: '',
  name: kind,
  uri: '',
  description: '',
  recognized: true,
});

type Location = { city?: unknown; country?: unknown };

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/**
 * Map the native User face to the plain CRD form values `useUserProfileTabData` consumes. This is the only place
 * GraphQL types meet CRD prop types (FR-006). Skills and keywords are whole label sets, so they carry no id. This
 * schema has no phone read, so the phone is null (shown unavailable), never an empty number.
 */
export const mapUserToProfileFormValues = (user: UserProfileQueryUser): UserProfileFormValues => {
  const about = user.about;
  // A tile's name is its role (the network); the title it was stored with stays on the server.
  const links: UserProfileReference[] = user.links.map(link => ({
    id: link.id,
    name: isRecognized(link.role) ? link.role : (link.title ?? ''),
    uri: link.uri,
    description: link.description ?? '',
    recognized: isRecognized(link.role),
  }));
  // The first link of a network's role fills its tile (parity: legacy took the first reference of that name).
  const tile = (kind: RecognizedKind) => links.find((_, index) => user.links[index].role === kind) ?? placeholder(kind);
  const location = (about.location ?? {}) as Location;
  const avatar = aboutImage(about, 'avatar');

  return {
    profileId: user.id,
    displayName: about.displayName ?? '',
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    email: user.email ?? '',
    phone: null,
    tagline: about.tagline ?? '',
    city: text(location.city),
    country: text(location.country),
    bio: about.description ?? '',
    skills: { tags: user.skills },
    keywords: { tags: user.keywords },
    avatar: avatar
      ? { id: avatar.id, uri: avatar.uri, altText: avatar.alternativeText ?? null }
      : { id: '', uri: null, altText: null },
    references: links.filter(link => !link.recognized),
    recognizedReferences: { linkedin: tile('linkedin'), bsky: tile('bsky'), github: tile('github') },
  };
};

/** Phone-format validator. Mirrors the existing MUI `UserForm` regex. */
export const PHONE_REGEX = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/im;

/** Loose URL validator — accepts blank (optional refs) or a parseable URL. */
export const isValidUrlOrEmpty = (value: string): boolean => {
  if (!value) return true;
  try {
    void new URL(value);
    return true;
  } catch {
    return false;
  }
};
