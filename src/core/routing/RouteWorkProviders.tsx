import { type ComponentType, type PropsWithChildren, useLayoutEffect, useState } from 'react';
import { matchRoutes, type RouteObject, useLocation } from 'react-router-dom';

type Read = ComponentType<PropsWithChildren<{ pathname?: string }>>;
export type PreparedRoute = RouteObject & {
  load?: () => Promise<unknown>;
  reads?: readonly Read[];
  children?: PreparedRoute[];
};

function preparedBranch(route: RouteObject): PreparedRoute | undefined {
  return route.handle?.preparation;
}

// A route hosting nested <Routes> can expose those declarations in its handle before its module loads.
export function preparedMatches(routes: RouteObject[], pathname: string): PreparedRoute[] {
  return (matchRoutes(routes, pathname) ?? []).flatMap(({ route }) => {
    const branch = preparedBranch(route);
    return branch ? (matchRoutes([branch], pathname) ?? []).map(({ route }) => route) : [];
  });
}

export function preloadRouteModules(routes: RouteObject[], pathname: string) {
  for (const route of preparedMatches(routes, pathname)) {
    // The lazy component remains responsible for displaying chunk load failures.
    void route.load?.().catch(() => undefined);
  }
}

function collectReads(routes: PreparedRoute[]): Read[] {
  return routes.flatMap(route => {
    const branch = preparedBranch(route);
    return [...(route.reads ?? []), ...collectReads(route.children ?? []), ...collectReads(branch ? [branch] : [])];
  });
}

export function RouteWorkProviders({ children, routes }: PropsWithChildren<{ routes: RouteObject[] }>) {
  const { pathname } = useLocation();
  const [readers] = useState(() => Array.from(new Set(collectReads(routes))));
  const matched = new Set(preparedMatches(routes, pathname).flatMap(route => route.reads ?? []));
  useLayoutEffect(() => preloadRouteModules(routes, pathname), [routes, pathname]);
  let content = children;
  // A dependent reader sees the earlier declarations' results. The provider tree stays stable on navigation.
  for (let index = readers.length - 1; index >= 0; index--) {
    const Reader = readers[index];
    content = <Reader pathname={matched.has(Reader) ? pathname : undefined}>{content}</Reader>;
  }
  return content;
}
