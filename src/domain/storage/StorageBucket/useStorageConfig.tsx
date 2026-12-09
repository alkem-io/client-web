import type { ApolloError } from '@apollo/client';
import {
  useNativePlatformStorageQuery,
  useNativeStorageOwnerQuery,
  useNativeStoragePostOwnerQuery,
  useSpaceStorageQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { isNotServedYet } from '@/core/apollo/hooks/nativeErrorWording';

export interface StorageConfig {
  storageBucketId: string;
  allowedMimeTypes: string[];
  maxFileSize: number;
  canUpload: boolean;
  /**
   * Native: the entity that owns the storage (hard rule 14: no bucket id is served). Uploads name it through
   * `requestUpload` instead of sending `storageBucketId`, which is empty then.
   */
  nativeOwner?: string;
  /**
   * Native: the server refused this location's storage read as not served yet (see useStorageConfig). The refusal is
   * the whole state: no bucket and no upload privilege are made up, and an upload shows this refusal instead of sending.
   */
  unavailable?: ApolloError;
}

type StorageConfigLocation =
  | 'space'
  | 'user'
  | 'virtualContributor'
  | 'organization'
  | 'callout'
  | 'post'
  | 'template'
  | 'innovationPack'
  | 'innovationHub'
  | 'platform'
  | 'account';

interface UseStorageConfigOptionsBase {
  locationType: StorageConfigLocation;
  skip?: boolean;
}

interface UseStorageConfigOptionsSpace extends UseStorageConfigOptionsBase {
  spaceId: string | undefined;
  locationType: 'space';
}

interface UseStorageConfigOptionsCallout extends UseStorageConfigOptionsBase {
  calloutId: string | undefined;
  locationType: 'callout';
}

interface UseStorageConfigOptionsPost extends UseStorageConfigOptionsBase {
  postId: string | undefined;
  locationType: 'post';
}

interface UseStorageConfigOptionsTemplate extends UseStorageConfigOptionsBase {
  templateId: string | undefined;
  locationType: 'template';
}

interface UseStorageConfigOptionsUser extends UseStorageConfigOptionsBase {
  userId: string;
  locationType: 'user';
}

interface UseStorageConfigOptionsVirtualContributor extends UseStorageConfigOptionsBase {
  virtualContributorId: string;
  locationType: 'virtualContributor';
}

interface UseStorageConfigOptionsOrganization extends UseStorageConfigOptionsBase {
  organizationId: string | undefined;
  locationType: 'organization';
}

interface UseStorageConfigOptionsInnovationPack extends UseStorageConfigOptionsBase {
  innovationPackId: string | undefined;
  locationType: 'innovationPack';
}

interface UseStorageConfigOptionsInnovationHub extends UseStorageConfigOptionsBase {
  innovationHubId: string | undefined;
  locationType: 'innovationHub';
}

interface UseStorageConfigOptionsPlatform extends UseStorageConfigOptionsBase {
  locationType: 'platform';
}

interface UseStorageConfigOptionsAccount extends UseStorageConfigOptionsBase {
  accountId: string;
  locationType: 'account';
}

export type StorageConfigOptions =
  | UseStorageConfigOptionsSpace
  | UseStorageConfigOptionsUser
  | UseStorageConfigOptionsVirtualContributor
  | UseStorageConfigOptionsOrganization
  | UseStorageConfigOptionsCallout
  | UseStorageConfigOptionsPost
  | UseStorageConfigOptionsTemplate
  | UseStorageConfigOptionsInnovationPack
  | UseStorageConfigOptionsInnovationHub
  | UseStorageConfigOptionsPlatform
  | UseStorageConfigOptionsAccount;

export interface StorageConfigProvided {
  storageConfig: StorageConfig | undefined;
}

/** The privilege a native face carries when the viewer may upload to the owner (legacy storage.bucket FILE_UPLOAD). */
const FILE_UPLOAD = 'FILE_UPLOAD';

/** The owner a non-space location uploads to, natively (requestUpload names it; no bucket id is served). */
const ownerOf = (
  locationType: StorageConfigLocation,
  options: Partial<Record<string, unknown>>
): string | undefined => {
  const id = {
    callout: options.calloutId,
    post: options.postId,
    template: options.templateId,
    user: options.userId,
    virtualContributor: options.virtualContributorId,
    organization: options.organizationId,
    innovationPack: options.innovationPackId,
    innovationHub: options.innovationHubId,
    account: options.accountId,
    space: undefined,
    platform: undefined,
  }[locationType];
  return typeof id === 'string' && id ? id : undefined;
};

/** Locations whose face serves the viewer's privileges (PostCan, TemplateCan, ActorCan): the upload verdict is FILE_UPLOAD. */
const WITH_VERDICT: ReadonlySet<StorageConfigLocation> = new Set([
  'callout',
  'post',
  'template',
  'user',
  'virtualContributor',
  'organization',
]);

/** Locations whose owner is a post (a callout is one): read through post(id), since node(id) refuses a post card's privileges. */
const POST_OWNER: ReadonlySet<StorageConfigLocation> = new Set(['callout', 'post']);

const refused = (error: ApolloError): StorageConfigProvided => ({
  storageConfig: {
    storageBucketId: '',
    allowedMimeTypes: [],
    maxFileSize: 0,
    canUpload: false,
    unavailable: error,
  },
});

/**
 * The storage of an upload location on server-go. A space reads its own storage (Space.storage: limits and the
 * viewer's upload verdict). Every other location names its owner for requestUpload (nativeOwner; the platform's id for
 * the platform) with the platform's limits (Config.storage; the upload ticket carries the bucket's own). The upload
 * verdict is the owner's FILE_UPLOAD privilege where its face serves one; packs, hubs, the platform and an account serve
 * none (H-platform-d1), so the upload is offered and the server's requestUpload refusal shows. A read the server does
 * not serve yet stays visible as its refusal (S30-CLIENT-FEATURES-STAY): no limit and no upload privilege are made up.
 */
const useStorageConfig = ({ locationType, skip, ...options }: StorageConfigOptions): StorageConfigProvided => {
  const spaceOptions = options as UseStorageConfigOptionsSpace;
  const { data: spaceStorageData, error: spaceStorageError } = useSpaceStorageQuery({
    variables: { space: spaceOptions.spaceId ?? '' },
    skip: skip || locationType !== 'space' || !spaceOptions.spaceId,
  });

  const owner = ownerOf(locationType, options as Partial<Record<string, unknown>>);
  const withVerdict = WITH_VERDICT.has(locationType);
  const postOwner = POST_OWNER.has(locationType);
  const { data: nodeOwnerData, error: nodeOwnerError } = useNativeStorageOwnerQuery({
    variables: { id: owner ?? '' },
    skip: skip || !withVerdict || postOwner || !owner,
  });
  const { data: postOwnerData, error: postOwnerError } = useNativeStoragePostOwnerQuery({
    variables: { id: owner ?? '' },
    skip: skip || !postOwner || !owner,
  });
  const { data: platformData, error: platformError } = useNativePlatformStorageQuery({
    skip: skip || locationType === 'space' || withVerdict || (locationType !== 'platform' && !owner),
  });

  if (locationType === 'space') {
    const storage = spaceStorageData?.node?.__typename === 'Space' ? spaceStorageData.node.storage : undefined;
    if (storage) {
      return {
        storageConfig: {
          storageBucketId: '',
          nativeOwner: spaceOptions.spaceId,
          allowedMimeTypes: storage.allowedMimeTypes,
          maxFileSize: storage.maxFileSize,
          canUpload: storage.can.upload,
        },
      };
    }
    if (spaceStorageError && isNotServedYet(spaceStorageError)) return refused(spaceStorageError);
    return { storageConfig: undefined };
  }

  if (withVerdict) {
    const ownerData = postOwner ? postOwnerData : nodeOwnerData;
    const ownerError = postOwner ? postOwnerError : nodeOwnerError;
    const node = postOwner ? postOwnerData?.post : nodeOwnerData?.node;
    const can = node && 'can' in node ? node.can : undefined;
    if (owner && ownerData && can) {
      return {
        storageConfig: {
          storageBucketId: '',
          nativeOwner: owner,
          allowedMimeTypes: ownerData.config.storage.allowedMime,
          maxFileSize: ownerData.config.storage.maxFileSize,
          canUpload: can.privileges.includes(FILE_UPLOAD),
        },
      };
    }
    if (ownerError && isNotServedYet(ownerError)) return refused(ownerError);
    return { storageConfig: undefined };
  }

  const config = platformData?.config;
  const nativeOwner = locationType === 'platform' ? config?.platformId : owner;
  if (config && nativeOwner) {
    return {
      storageConfig: {
        storageBucketId: '',
        nativeOwner,
        allowedMimeTypes: config.storage.allowedMime,
        maxFileSize: config.storage.maxFileSize,
        canUpload: true,
      },
    };
  }
  if (platformError && isNotServedYet(platformError)) return refused(platformError);
  return { storageConfig: undefined };
};

export default useStorageConfig;
