import { describe, expect, test } from 'vitest';
import { NativeConfigurationDocument, V2FoundationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeConfigurationQuery, V2FoundationQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import { writeCachedPlatformLogo } from '../writeCachedPlatformLogo';

describe('writeCachedPlatformLogo', () => {
  test('a saved logo reaches the configuration and the foundation observation', () => {
    const cache = createV2Cache();
    const data = foundationTestData();
    const variables = { origin: 'https://platform.example.test/', resolveHomepage: false };
    cache.writeQuery({ query: NativeConfigurationDocument, data: { config: data.config } });
    cache.writeQuery({ query: V2FoundationDocument, variables, data });

    writeCachedPlatformLogo(cache, 'halloween');

    const expected = { ...data.config, logo: 'halloween' };
    expect(cache.readQuery<NativeConfigurationQuery>({ query: NativeConfigurationDocument })?.config).toEqual(expected);
    expect(cache.readQuery<V2FoundationQuery>({ query: V2FoundationDocument, variables })?.config).toEqual(expected);
  });
});
