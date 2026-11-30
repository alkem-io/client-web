import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation } from '@apollo/client';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, test } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { useVisualConstraints } from './useVisualConstraints';

describe('platform visual roles', () => {
  test('skips a closed picker and shares the native config result across avatar and gallery roles', async () => {
    const requests: Operation[] = [];
    const gallery = {
      __typename: 'VisualConstraint',
      name: 'media_gallery_image',
      minWidth: 100,
      maxWidth: 1200,
      minHeight: 60,
      maxHeight: 800,
      aspectRatio: 1.5,
      minAspectRatio: 1,
      maxAspectRatio: 2,
      allowedTypes: ['image/png'],
    };
    const avatar = { ...gallery, name: 'avatar', minWidth: 190, aspectRatio: 1 };
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        request =>
          new Observable(observer => {
            requests.push(request);
            observer.next({ data: { config: { __typename: 'Config', visualConstraints: [avatar, gallery] } } });
            observer.complete();
          })
      ),
    });
    const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
    const { result, rerender } = renderHook(({ skip }) => useVisualConstraints({ skip }), {
      initialProps: { skip: true },
      wrapper,
    });
    expect(requests).toEqual([]);
    rerender({ skip: false });
    await waitFor(() =>
      expect(result.current.constraintsFor('avatar')).toMatchObject({ minWidth: 190, aspectRatio: 1 })
    );
    expect(result.current.constraintsFor('media_gallery_image')).toMatchObject({
      minWidth: 100,
      maxHeight: 800,
      allowedTypes: ['image/png'],
    });
    expect(result.current.constraintsFor('unconfigured-role')).toBeNull();
    expect(requests.map(request => request.operationName)).toEqual(['CreateSpaceVisualConstraints']);
    client.stop();
  });
});
