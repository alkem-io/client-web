import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { UrlResolverContext, type UrlResolverContextValue } from '../UrlResolverProvider';
import { useNativeRouteSpace } from './useNativeRouteSpace';

const space = { id: 'space-1', entityType: 'space', __typename: 'Space', depth: 0, kind: 'SPACE' };
const callout = {
  id: 'post-1',
  entityType: 'post',
  __typename: 'Post',
  url: '/space-1/collaboration/post-1',
  contentKind: 'document',
  parentPost: null,
};
const response = {
  id: 'post-2',
  entityType: 'post',
  __typename: 'Post',
  url: '/space-1/collaboration/post-1/posts/post-2',
  contentKind: 'document',
  parentPost: { id: 'post-1' },
};
const document = (id: string) => ({ id, entityType: 'document', __typename: 'Document' });

const routeOf = (node: object, ancestors: object[]) =>
  renderHook(() => useNativeRouteSpace(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <UrlResolverContext.Provider value={{ resolution: { node, ancestors } } as unknown as UrlResolverContextValue}>
        {children}
      </UrlResolverContext.Provider>
    ),
  }).result.current;

describe('useNativeRouteSpace', () => {
  it("names a document URL's nearest post, where a signing return reopens the document (spec 027 FR-045)", () => {
    expect(routeOf(document('memo-1'), [space, callout]).post).toBe(callout);
    expect(routeOf(document('memo-2'), [space, callout, response]).post).toBe(response);
    expect(routeOf(callout, [space]).post).toBe(callout);
    expect(routeOf(space, []).post).toBeUndefined();
  });
});
