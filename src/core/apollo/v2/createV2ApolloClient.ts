import { ApolloClient, ApolloLink, HttpLink, InMemoryCache, Observable } from '@apollo/client';
import type { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import fragmentMatcher from '@/core/apollo/generated-v2/possible-types';
import { createWsLink, splitSubscriptions } from '@/core/apollo/graphqlLinks/httpLink';
import { retryLink } from '@/core/apollo/graphqlLinks/retryLink';
import { createRequestContextLink } from './requestContextLink';
import { spaceTreeLink } from './spaceTreeLink';
import { v2TypePolicies } from './v2TypePolicies';

export const createV2Cache = () =>
  new InMemoryCache({ possibleTypes: fragmentMatcher.possibleTypes, typePolicies: v2TypePolicies });

/** The v2 chain. The space tree's reads come first, so each of their pages passes the request context link on its own. */
export const v2Link = (contextLink: ApolloLink, terminating: ApolloLink) =>
  ApolloLink.from([spaceTreeLink, contextLink, retryLink, terminating]);

/**
 * A request may ask for its own time limit through `fetchOptions.timeoutMs` (the startup configuration read, as legacy's
 * ConfigProvider: 8 s). Each attempt gets its own limit; every other request is untouched.
 */
export const timedFetch: typeof fetch = (input, init) => {
  const { timeoutMs, ...rest } = (init ?? {}) as RequestInit & { timeoutMs?: number };
  if (!timeoutMs) return globalThis.fetch(input, init);
  const timeout = AbortSignal.timeout(timeoutMs);
  return globalThis.fetch(input, { ...rest, signal: rest.signal ? AbortSignal.any([rest.signal, timeout]) : timeout });
};

// server-go has no Upload scalar: a plain HttpLink, no multipart link. Subscriptions go over the lazy socket, so the
// split is built whatever the Subscriptions flag says; the flag gates subscribing (useSubscribeToMore).
export const createV2ApolloClient = (uri: string, contextLink: ApolloLink, wsLink: GraphQLWsLink = createWsLink()) =>
  new ApolloClient({
    link: v2Link(
      contextLink,
      splitSubscriptions(wsLink, new HttpLink({ uri, credentials: 'include', fetch: timedFetch }))
    ),
    cache: createV2Cache(),
  });

export const createV2ApolloLifetime = (uri: string) => {
  const listeners = new Set<() => void>();
  let owners = 0;
  const make = (revision: number, error?: Error) => {
    const scope = createRequestContextLink(error => replace(error));
    const wsLink = createWsLink();
    const client = createV2ApolloClient(
      uri,
      error ? new ApolloLink(() => new Observable(o => o.error(error))) : scope.link,
      wsLink
    );
    return { client, scope, revision, wsLink };
  };
  let snapshot = make(0);
  const retire = (previous: typeof snapshot) => {
    previous.scope.stop();
    previous.client.stop();
    // A retired lifetime's socket would keep the subscriptions of the session it was opened with.
    void previous.wsLink.client.dispose();
    return previous.client.clearStore().then(() => undefined);
  };
  const replace = (error?: Error): Promise<void> => {
    const previous = snapshot;
    snapshot = make(previous.revision + 1, error);
    listeners.forEach(notify => {
      notify();
    });
    return retire(previous);
  };
  return {
    getSnapshot: () => snapshot,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    invalidate: () => replace(),
    retireForNavigation: () => retire(snapshot),
    retain: () => {
      owners++;
      return () => {
        owners--;
        queueMicrotask(() => {
          if (owners === 0) void retire(snapshot);
        });
      };
    },
  };
};
