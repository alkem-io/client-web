import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import useStorageConfig, { type StorageConfigOptions } from './useStorageConfig';

const config = {
  __typename: 'Config',
  platformId: 'platform-1',
  storage: { __typename: 'StorageLimits', maxFileSize: 5_000_000, allowedMime: ['image/png', 'application/pdf'] },
};

const notServed = { message: 'not served', locations: [{ line: 1, column: 1 }], extensions: { code: 'VALIDATION' } };

const harness = (answer: (operation: string, variables: Record<string, unknown>) => unknown) => {
  const requests: string[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push(operation.operationName);
          observer.next(answer(operation.operationName, operation.variables) as never);
          observer.complete();
        })
    ),
  });
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  const render = (options: StorageConfigOptions) => renderHook(() => useStorageConfig(options), { wrapper });
  return { requests, render };
};

const owner = (typename: string, privileges: string[]) => ({
  data: { config, node: { __typename: typename, id: 'owner-1', can: { __typename: `${typename}Can`, privileges } } },
});

const postOwner = (privileges: string[]) => ({
  data: { config, post: { __typename: 'Post', id: 'owner-1', can: { __typename: 'PostCan', privileges } } },
});

describe('useStorageConfig on server-go', () => {
  it('a user names itself as the upload owner, with the platform limits and its FILE_UPLOAD verdict', async () => {
    const { requests, render } = harness(() => owner('User', ['READ', 'UPDATE', 'FILE_UPLOAD']));
    const { result } = render({ locationType: 'user', userId: 'owner-1' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig).toEqual({
      storageBucketId: '',
      nativeOwner: 'owner-1',
      allowedMimeTypes: ['image/png', 'application/pdf'],
      maxFileSize: 5_000_000,
      canUpload: true,
    });
    expect(requests).toEqual(['NativeStorageOwner']);
  });

  it('a post without FILE_UPLOAD offers no upload', async () => {
    const { render } = harness(() => postOwner(['READ']));
    const { result } = render({ locationType: 'post', postId: 'owner-1' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig?.canUpload).toBe(false);
    expect(result.current.storageConfig?.nativeOwner).toBe('owner-1');
  });

  it('a post reads its verdict through post(id), since node(id) refuses a post card its privileges', async () => {
    const { requests, render } = harness(() => postOwner(['READ', 'FILE_UPLOAD']));
    const { result } = render({ locationType: 'post', postId: 'owner-1' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig).toMatchObject({ nativeOwner: 'owner-1', canUpload: true });
    expect(requests).toEqual(['NativeStoragePostOwner']);
  });

  it('a callout is a post: its verdict is read through post(id) too', async () => {
    const { requests, render } = harness(() => postOwner(['READ', 'FILE_UPLOAD']));
    const { result } = render({ locationType: 'callout', calloutId: 'owner-1' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig).toMatchObject({ nativeOwner: 'owner-1', canUpload: true });
    expect(requests).toEqual(['NativeStoragePostOwner']);
  });

  it('the platform uploads to its own id; the server decides the upload (no verdict is served)', async () => {
    const { requests, render } = harness(() => ({ data: { config } }));
    const { result } = render({ locationType: 'platform' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig).toMatchObject({
      nativeOwner: 'platform-1',
      canUpload: true,
      maxFileSize: 5_000_000,
    });
    expect(requests).toEqual(['NativePlatformStorage']);
  });

  it('an account names itself as the owner', async () => {
    const { render } = harness(() => ({ data: { config } }));
    const { result } = render({ locationType: 'account', accountId: 'account-1' });
    await waitFor(() => expect(result.current.storageConfig).toBeDefined());
    expect(result.current.storageConfig).toMatchObject({ nativeOwner: 'account-1' });
  });

  it('a storage read the server does not serve yet stays visible as its refusal, with no upload made up', async () => {
    const { render } = harness(() => ({ errors: [notServed] }));
    const { result } = render({ locationType: 'organization', organizationId: 'owner-1' });
    await waitFor(() => expect(result.current.storageConfig?.unavailable).toBeDefined());
    expect(result.current.storageConfig).toMatchObject({ canUpload: false, maxFileSize: 0, allowedMimeTypes: [] });
  });
});
