import { ApolloClient, ApolloLink, Observable } from '@apollo/client';
import { describe, expect, test } from 'vitest';
import { SpaceTreeDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { SpaceTreeQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { spaceTreeVariables } from '@/domain/space/hooks/spacePageQueries';
import { treePosts } from '@/domain/space/hooks/useSpacePage';
import { nativePost, treeOf } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';
import { createV2Cache, v2Link } from './createV2ApolloClient';
import { createRequestContextLink } from './requestContextLink';
import { spaceTreeLink } from './spaceTreeLink';

const variables = spaceTreeVariables('space-link');
const fresh = { fetchPolicy: 'network-only', context: { queryDeduplication: false } } as const;
const tree = (id: string) => ({ tree: treeOf([nativePost(id, { sortOrder: 0 })]) });
const ids = (data: SpaceTreeQuery | undefined) => treePosts(data?.tree ?? undefined).map(post => post.id);
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function heldClient() {
  const held: { answer: (data: unknown) => void; fail: (error: Error) => void }[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: ApolloLink.from([
      spaceTreeLink,
      new ApolloLink(
        () =>
          new Observable(observer => {
            held.push({
              answer: data => {
                observer.next({ data: data as Record<string, unknown> });
                observer.complete();
              },
              fail: error => observer.error(error),
            });
          })
      ),
    ]),
  });
  return { client, held };
}

describe('spaceTreeLink: the newest read of a tree wins', () => {
  test.each(['older', 'newer'] as const)(
    'whichever lands first (%s), both reads answer the newer tree',
    async first => {
      const { client, held } = heldClient();
      const older = client.query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh });
      const newer = client.query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh });
      await tick();
      expect(held).toHaveLength(2);
      if (first === 'older') {
        held[0]?.answer(tree('p-older'));
        let answered = false;
        void older.then(() => {
          answered = true;
        });
        await tick();
        // A read started after it is still in flight: the older read waits for it.
        expect(answered).toBe(false);
        held[1]?.answer(tree('p-newer'));
      } else {
        held[1]?.answer(tree('p-newer'));
        // The older read answers the newer tree at once, before its own answer lands.
        expect(ids((await older).data)).toEqual(['p-newer']);
        held[0]?.answer(tree('p-older'));
      }
      expect(ids((await older).data)).toEqual(['p-newer']);
      expect(ids((await newer).data)).toEqual(['p-newer']);
      expect(ids(client.readQuery<SpaceTreeQuery>({ query: SpaceTreeDocument, variables }) ?? undefined)).toEqual([
        'p-newer',
      ]);
    }
  );

  test.each(['before', 'after'] as const)(
    "a newer read that fails (%s the older answers) never holds the older read's answer",
    async order => {
      const { client, held } = heldClient();
      const older = client.query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh });
      const newer = client
        .query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh })
        .catch((error: Error) => error.message);
      await tick();
      if (order === 'before') held[1]?.fail(new Error('Refresh failed'));
      held[0]?.answer(tree('p-older'));
      if (order === 'after') held[1]?.fail(new Error('Refresh failed'));
      expect(ids((await older).data)).toEqual(['p-older']);
      expect(await newer).toBe('Refresh failed');
    }
  );

  test("an older read's failure after a newer read has answered is dropped", async () => {
    const { client, held } = heldClient();
    const older = client.query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh });
    const newer = client.query<SpaceTreeQuery>({ query: SpaceTreeDocument, variables, ...fresh });
    await tick();
    held[0]?.fail(new Error('Old read failed'));
    held[1]?.answer(tree('p-newer'));
    expect(ids((await older).data)).toEqual(['p-newer']);
    expect(ids((await newer).data)).toEqual(['p-newer']);
  });
});

describe('the v2 chain: each tree page passes the request context link', () => {
  test('a continuation answered for another authorization context fails the read and retires the client', async () => {
    let retired = 0;
    const scope = createRequestContextLink(() => {
      retired += 1;
    });
    const admitted = (requester: string) => ({ requestContext: { requester, effective: requester, anonymous: false } });
    const server = new ApolloLink(
      operation =>
        new Observable(observer => {
          observer.next(
            operation.variables.after
              ? { data: tree('p-other-viewer'), extensions: admitted('other-viewer') }
              : {
                  data: { tree: treeOf([nativePost('p-viewer', { sortOrder: 0 })], true, 'cursor-p1') },
                  extensions: admitted('viewer'),
                }
          );
          observer.complete();
        })
    );
    const client = new ApolloClient({ cache: createV2Cache(), link: v2Link(scope.link, server) });
    await expect(client.query({ query: SpaceTreeDocument, variables })).rejects.toThrow(
      'Authorization context changed while the operation was in flight'
    );
    expect(retired).toBe(1);
    expect(client.readQuery({ query: SpaceTreeDocument, variables })).toBeNull();
  });
});
