type Intrinsic<T> = T extends { __typename?: 'TaskBoardContent' }
  ? T extends { framing?: infer Framing }
    ? Framing
    : never
  : T;

export function postFraming<T extends { __typename?: string }>(content: T | null | undefined) {
  return (
    content?.__typename === 'TaskBoardContent' ? ('framing' in content ? content.framing : undefined) : content
  ) as Intrinsic<T> | null | undefined;
}
