import { ApolloLink, type FetchResult, Observable, type ObservableSubscription } from '@apollo/client';
import { createOperation } from '@apollo/client/link/utils';

type TreePage = { edges: readonly unknown[]; pageInfo: { hasNextPage: boolean; endCursor?: string | null } };
type Outcome = { answer: FetchResult } | { error: unknown };
type Read = { outcome?: Outcome; settle: (outcome: Outcome) => void };
type TreeReads = { started: number; inFlight: Map<number, Read>; newest?: { read: number; answer: FetchResult } };

/** Per Apollo cache (one client) and tree: the reads started, those not answered yet, and the newest whole answer. */
const reads = new WeakMap<object, Map<string, TreeReads>>();

const readsOf = (cache: object, key: string) => {
  const trees = reads.get(cache) ?? new Map<string, TreeReads>();
  reads.set(cache, trees);
  const tree = trees.get(key) ?? { started: 0, inFlight: new Map<number, Read>() };
  trees.set(key, tree);
  return tree;
};

/** Answer what can be answered: an older read with the newest whole tree, a read with its own outcome once no read
 * started after it is still waiting for the server (a later read that already has its outcome never holds it). */
const settle = (tree: TreeReads) => {
  const onServer = [...tree.inFlight].filter(([, pending]) => !pending.outcome).map(([read]) => read);
  for (const [read, pending] of [...tree.inFlight]) {
    if (tree.newest && tree.newest.read > read) pending.settle({ answer: tree.newest.answer });
    else if (pending.outcome && !onServer.some(later => later > read)) pending.settle(pending.outcome);
  }
};

/**
 * The space tree's one writer. A SpaceTree read of page one is continued here with the same read and `after` while
 * the server has more, and answered once, with the whole tree (S23-LIST-PAGE-500); each page passes the request
 * context link on its own. The newest wins: once a read has the whole tree, every read of the same tree started
 * before it answers with that tree at once, and a read never answers while one started after it is in flight. No
 * answer older than another reaches the cache after it, whatever Apollo joins or supersedes. An answer with errors is
 * passed on as it is unless something newer has answered; a tree that vanishes between pages, or a cursor that does
 * not advance, fails the read.
 */
export const spaceTreeLink = new ApolloLink((operation, forward) => {
  if (operation.operationName !== 'SpaceTree' || operation.variables.after) return forward(operation);
  const tree = readsOf(
    operation.getContext().cache as object,
    JSON.stringify([operation.variables.space, operation.variables.treeFirst])
  );
  return new Observable<FetchResult>(observer => {
    const read = ++tree.started;
    let subscription: ObservableSubscription | undefined;
    let whole: FetchResult | undefined;
    const pending: Read = {
      settle: outcome => {
        tree.inFlight.delete(read);
        subscription?.unsubscribe();
        if ('error' in outcome) return observer.error(outcome.error);
        observer.next(outcome.answer);
        observer.complete();
      },
    };
    tree.inFlight.set(read, pending);
    const finish = (outcome: Outcome) => {
      pending.outcome = outcome;
      if (
        'answer' in outcome &&
        outcome.answer.data &&
        !outcome.answer.errors?.length &&
        (tree.newest?.read ?? 0) < read
      )
        tree.newest = { read, answer: outcome.answer };
      settle(tree);
    };
    const page = (after?: string) => {
      const next = after
        ? createOperation(operation.getContext(), {
            query: operation.query,
            operationName: operation.operationName,
            extensions: operation.extensions,
            variables: { ...operation.variables, after },
          })
        : operation;
      let answer: FetchResult | undefined;
      subscription = forward(next).subscribe({
        next: result => {
          answer = result;
        },
        error: error => finish({ error }),
        complete: () => {
          const rows = answer?.data?.tree as TreePage | null | undefined;
          if (!answer || answer.errors?.length || (!whole && !rows)) return finish({ answer: answer ?? {} });
          if (!rows) return finish({ error: new Error('The space tree changed while it was read') });
          const previous = whole?.data?.tree as TreePage | undefined;
          whole = previous
            ? { ...whole, data: { ...whole?.data, tree: { ...rows, edges: [...previous.edges, ...rows.edges] } } }
            : answer;
          const { hasNextPage, endCursor } = rows.pageInfo;
          if (!hasNextPage) finish({ answer: whole });
          else if (!endCursor || endCursor === after)
            finish({ error: new Error('The space tree cursor did not advance') });
          else page(endCursor);
        },
      });
    };
    page();
    return () => {
      subscription?.unsubscribe();
      if (tree.inFlight.delete(read)) settle(tree);
    };
  });
});
