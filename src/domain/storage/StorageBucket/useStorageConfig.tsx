import type { ApolloError } from '@apollo/client';
import {
  useAccountStorageConfigQuery,
  useCalloutPostStorageConfigQuery,
  useCalloutStorageConfigQuery,
  useInnovationHubStorageConfigQuery,
  useInnovationPackStorageConfigQuery,
  useOrganizationStorageConfigQuery,
  usePlatformStorageConfigQuery,
  useSpaceStorageConfigQuery,
  useTemplateStorageConfigQuery,
  useUserStorageConfigQuery,
  useVirtualContributorStorageConfigQuery,
} from '@/core/apollo/generated/apollo-hooks';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { isNotServedYet } from '@/core/apollo/hooks/nativeErrorWording';

export interface StorageConfig {
  storageBucketId: string;
  allowedMimeTypes: string[];
  maxFileSize: number;
  canUpload: boolean;
  temporaryLocation: boolean;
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
  temporaryLocation?: boolean;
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

const useStorageConfig = ({ locationType, skip, ...options }: StorageConfigOptions): StorageConfigProvided => {
  const spaceOptions = options as UseStorageConfigOptionsSpace;
  const { data: spaceStorageConfigData, error: spaceStorageConfigError } = useSpaceStorageConfigQuery({
    variables: {
      spaceId: spaceOptions.spaceId!,
      // Only request the auth-gated SPACE bucket (`space.profile`) when we actually need it — i.e. the
      // temporary-upload (callout-create) flow. Leaving it false keeps the shared space-page query safe
      // for anonymous visitors / non-members on private spaces.
      includeSpaceProfile: locationType === 'space' && Boolean(spaceOptions.temporaryLocation),
    },
    skip: skip || locationType !== 'space' || !spaceOptions.spaceId,
  });

  const calloutOptions = options as UseStorageConfigOptionsCallout;
  const { data: calloutStorageConfigData } = useCalloutStorageConfigQuery({
    variables: {
      calloutId: calloutOptions.calloutId!,
    },
    skip: skip || locationType !== 'callout' || !calloutOptions.calloutId,
  });

  const postOptions = options as UseStorageConfigOptionsPost;
  const { data: postStorageConfigData } = useCalloutPostStorageConfigQuery({
    variables: {
      postId: postOptions.postId!, // ensured by skip
    },
    skip: skip || locationType !== 'post' || !postOptions.postId,
  });

  const templateOptions = options as UseStorageConfigOptionsTemplate;
  const { data: templateStorageConfigData } = useTemplateStorageConfigQuery({
    variables: {
      templateId: templateOptions.templateId!,
    },
    skip: skip || locationType !== 'template' || !templateOptions.templateId,
  });

  const userOptions = options as UseStorageConfigOptionsUser;
  const { data: userStorageConfigData } = useUserStorageConfigQuery({
    variables: userOptions,
    skip: skip || locationType !== 'user' || !userOptions.userId,
  });

  const virtualContributorOptions = options as UseStorageConfigOptionsVirtualContributor;
  const { data: virtualContributorStorageConfigData } = useVirtualContributorStorageConfigQuery({
    variables: virtualContributorOptions,
    skip: skip || locationType !== 'virtualContributor' || !virtualContributorOptions.virtualContributorId,
  });

  const organizationOptions = options as UseStorageConfigOptionsOrganization;
  const { data: organizationStorageConfigData } = useOrganizationStorageConfigQuery({
    variables: {
      organizationId: organizationOptions.organizationId!, // presence ensured by skip
    },
    skip: skip || locationType !== 'organization' || !organizationOptions.organizationId,
  });

  const innovationPackOptions = options as UseStorageConfigOptionsInnovationPack;
  const { data: innovationPackStorageConfigData } = useInnovationPackStorageConfigQuery({
    variables: {
      innovationPackId: innovationPackOptions.innovationPackId!, // presence ensured by skip
    },
    skip: skip || locationType !== 'innovationPack' || !innovationPackOptions.innovationPackId,
  });

  const innovationHubOptions = options as UseStorageConfigOptionsInnovationHub;
  const { data: innovationHubStorageConfigData } = useInnovationHubStorageConfigQuery({
    variables: {
      innovationHubId: innovationHubOptions.innovationHubId!, // presence ensured by skip
    },
    skip: skip || locationType !== 'innovationHub' || !innovationHubOptions.innovationHubId,
  });

  const { data: platformStorageConfigData } = usePlatformStorageConfigQuery({
    skip: skip || locationType !== 'platform',
  });

  const accountOptions = options as UseStorageConfigOptionsAccount;
  const { data: accountContributorStorageConfigData } = useAccountStorageConfigQuery({
    variables: accountOptions,
    skip: skip || locationType !== 'account' || !accountOptions.accountId,
  });

  const space =
    locationType === 'space'
      ? options.temporaryLocation
        ? spaceStorageConfigData?.lookup.space
        : // Non-temporary location: use the ABOUT bucket (`space.about.profile.storageBucket`).
          spaceStorageConfigData?.lookup.space?.about
      : undefined;

  const callout = calloutStorageConfigData?.lookup.callout;

  const { profile } =
    space ??
    callout?.framing ??
    postStorageConfigData?.lookup.post ??
    templateStorageConfigData?.lookup.template ??
    userStorageConfigData?.lookup.user ??
    virtualContributorStorageConfigData?.lookup.virtualContributor ??
    organizationStorageConfigData?.lookup.organization ??
    innovationPackStorageConfigData?.lookup.innovationPack ??
    innovationHubStorageConfigData?.platform.innovationHub ??
    {};

  const storageConfig =
    profile?.storageBucket ??
    accountContributorStorageConfigData?.lookup.account?.storageAggregator.directStorageBucket ??
    platformStorageConfigData?.platform.storageAggregator.directStorageBucket;

  // Native (S30-CLIENT-FEATURES-STAY): the native server refuses the legacy space storage read (422, not served yet).
  // That refusal is the state: no bucket id and no upload privilege are made up. The upload controls stay and a
  // reference file upload shows this refusal without sending anything (useReferenceFileUpload); a markdown image
  // upload reports "not available yet" for the missing bucket (useMarkdownEditorIntegration).
  if (
    !storageConfig &&
    locationType === 'space' &&
    spaceStorageConfigError &&
    isNotServedYet(spaceStorageConfigError)
  ) {
    return {
      storageConfig: {
        storageBucketId: '',
        allowedMimeTypes: [],
        maxFileSize: 0,
        canUpload: false,
        temporaryLocation: options.temporaryLocation ?? false,
        unavailable: spaceStorageConfigError,
      },
    };
  }

  return {
    storageConfig: storageConfig
      ? {
          storageBucketId: storageConfig.id,
          allowedMimeTypes: storageConfig.allowedMimeTypes,
          maxFileSize: storageConfig.maxFileSize,
          canUpload: (storageConfig?.authorization?.myPrivileges ?? []).includes(AuthorizationPrivilege.FileUpload),
          temporaryLocation: options.temporaryLocation ?? false, // Here should be false by default. Change it to true only on the components that need it.
        }
      : undefined,
  };
};

export default useStorageConfig;
