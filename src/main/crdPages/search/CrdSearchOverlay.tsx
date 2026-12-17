import { ApolloError, NetworkStatus } from '@apollo/client';
import { Building2, FileText, Globe, MessageSquare, Users } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { useSearchOverlayQuery, useSpacePageShellQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { ResolveState, SearchResultType } from '@/core/apollo/generated-v2/graphql-schema';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { routeResolutionQuery, routeResolutionVariables } from '@/core/routing/routeResolutionQuery';
import useNavigate from '@/core/routing/useNavigate';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { OrgResultCard } from '@/crd/components/search/OrgResultCard';
import { PostResultCard } from '@/crd/components/search/PostResultCard';
import { ResponseResultCard } from '@/crd/components/search/ResponseResultCard';
import type { SidebarCategory } from '@/crd/components/search/SearchCategorySidebar';
import {
  SearchOverlay,
  type SearchOverlayCategory,
  type SearchOverlayState,
} from '@/crd/components/search/SearchOverlay';
import { UserResultCard } from '@/crd/components/search/UserResultCard';
import { SpaceCard } from '@/crd/components/space/SpaceCard';
import { shellSpace } from '@/domain/space/context/spacePageShellMapper';
import { nativeRouteData } from '@/main/routing/urlResolver/native/nativeRouteDataMapper';
import { useSearch } from '../../search/SearchContext';
import { classifySearchErrors } from './isSearchRefused';
import { mapOrgHits, mapPostHits, mapResponseHits, mapSpaceHits, mapUserHits } from './searchDataMapper';
import { toSearchTerm } from './searchTerm';

const MAX_TAGS = 5;
const PAGE_SIZE = 4;
// Pages a section loads by itself on scroll after its first one; then a Load more button asks for the next.
const AUTO_PAGES = 3;
const CATEGORIES = ['SPACES', 'COLLABORATION_TOOLS', 'FRAMINGS', 'CONTRIBUTIONS'] as const;
type Category = (typeof CATEGORIES)[number] | 'CONTRIBUTORS';
// Users and organizations are each one type of the server's CONTRIBUTORS category, asked in their own search.
const contributorTypes = { USERS: SearchResultType.User, ORGANIZATIONS: SearchResultType.Organization };
type Contributor = keyof typeof contributorTypes;
type BucketKey = (typeof CATEGORIES)[number] | Contributor;
const isContributor = (key: BucketKey): key is Contributor => key in contributorTypes;
const serverCategory = (key: BucketKey): Category => (isContributor(key) ? 'CONTRIBUTORS' : key);
type SpaceFilter = 'all' | 'space' | 'subspace';

const contentTypes = {
  whiteboards: SearchResultType.Whiteboard,
  memos: SearchResultType.Memo,
  documents: SearchResultType.CollaboraDocument,
  posts: SearchResultType.Post,
};
type ContentFilter = 'all' | keyof typeof contentTypes;
const postFilters: ContentFilter[] = ['all', 'whiteboards', 'memos', 'documents'];
const responseFilters: ContentFilter[] = ['all', 'posts', 'whiteboards', 'memos', 'documents'];

const toTerms = (tags: string[]) => tags.map(toSearchTerm).filter(Boolean).slice(0, MAX_TAGS);

const spaceTypes = (filter: SpaceFilter): SearchResultType[] | undefined =>
  filter === 'space' ? [SearchResultType.Space] : filter === 'subspace' ? [SearchResultType.Subspace] : undefined;

export function CrdSearchOverlay() {
  const { t } = useTranslation('crd-search');
  const { t: tCommon } = useTranslation('crd-common');
  const { t: tErrors } = useTranslation();
  const { isOpen, closeSearch, initialQuery, clearInitialQuery } = useSearch();
  const navigate = useNavigate();
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  // The overlay is mounted by the layout, above the route's UrlResolverProvider, so it reads the route resolution the
  // space route prepares at the root: the same result that provider adopts, with no request of its own.
  const { pathname } = useLocation();
  const preparedRoute = routeResolutionQuery.useResult(routeResolutionVariables(pathname));
  const resolution = preparedRoute?.data?.resolve;
  const levelZeroSpaceId =
    resolution?.state === ResolveState.Ok ? nativeRouteData(resolution).levelZeroSpaceId : undefined;
  const { data: shell, loading: shellLoading } = useSpacePageShellQuery({
    variables: { id: levelZeroSpaceId ?? '' },
    skip: !isOpen || !levelZeroSpaceId,
  });
  const spaceName = shellSpace(shell?.node, levelZeroSpaceId)?.about.displayName;
  // Undefined until the user picks a scope: the current space when there is one, else everywhere.
  const [chosenScope, setScope] = useState<'space' | 'all'>();
  const scope = chosenScope ?? (levelZeroSpaceId ? 'space' : 'all');
  // The cold route's cache-only watch can also lack data while Foundation prepares it.
  const scopePending = chosenScope !== 'all' && !!preparedRoute && (preparedRoute.loading || !resolution);
  const [tags, setTags] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [spaceFilter, setSpaceFilter] = useState<SpaceFilter>('all');
  const [postFilter, setPostFilter] = useState<ContentFilter>('all');
  const [responseFilter, setResponseFilter] = useState<ContentFilter>('all');
  // A page that failed is not asked again for this search; a page is asked once while it is in flight.
  const [failedCursors, setFailedCursors] = useState<string[]>([]);
  // The pages in flight, so a section's Load more button can say it is busy.
  const [pendingPages, setPendingPages] = useState<string[]>([]);
  const requestedPages = useRef({ base: new Set<string>(), posts: new Set<string>(), responses: new Set<string>() });

  useEffect(() => {
    if (isOpen && initialQuery) {
      setTags([initialQuery]);
      clearInitialQuery();
    }
  }, [isOpen, initialQuery, clearInitialQuery]);

  useEffect(() => {
    if (!isOpen) {
      setTags([]);
      setInput('');
      setScope(undefined);
      setSpaceFilter('all');
      setPostFilter('all');
      setResponseFilter('all');
    }
  }, [isOpen]);

  const terms = toTerms(tags);
  const scopeId = scope === 'space' ? levelZeroSpaceId : undefined;
  const types = spaceTypes(spaceFilter);
  const searchInput = (categories: Category[], cursors?: Partial<Record<Category, string>>, selectedTypes = types) => ({
    input: { terms, scope: scopeId, categories, types: selectedTypes, size: PAGE_SIZE, cursors },
  });

  // Each execution owns its page keys. Returning to the same terms is a new execution.
  const searchKey = JSON.stringify([isOpen, terms, scopeId ?? null, types ?? null]);
  useLayoutEffect(() => {
    requestedPages.current = { base: new Set<string>(), posts: new Set<string>(), responses: new Set<string>() };
    setFailedCursors([]);
  }, [searchKey]);

  // A section filter restarts only its narrowed pages. The unfiltered results stay, and so does their failed page,
  // which `requestedPages.base` still holds as asked.
  const forgetNarrowedFailures = (category: BucketKey) => {
    const section = `["${category}",`;
    setFailedCursors(current => current.filter(key => !key.startsWith(section) || key.startsWith(`${section}"all",`)));
  };
  useLayoutEffect(() => {
    requestedPages.current.posts = new Set<string>();
    forgetNarrowedFailures('FRAMINGS');
  }, [postFilter]);
  useLayoutEffect(() => {
    requestedPages.current.responses = new Set<string>();
    forgetNarrowedFailures('CONTRIBUTIONS');
  }, [responseFilter]);

  const skip = !isOpen || terms.length === 0 || scopePending;
  const filteredPosts = useSearchOverlayQuery({
    variables: searchInput(['FRAMINGS'], undefined, postFilter === 'all' ? undefined : [contentTypes[postFilter]]),
    fetchPolicy: 'no-cache',
    skip: skip || postFilter === 'all',
  });
  const filteredResponses = useSearchOverlayQuery({
    variables: searchInput(
      ['CONTRIBUTIONS'],
      undefined,
      responseFilter === 'all' ? undefined : [contentTypes[responseFilter]]
    ),
    fetchPolicy: 'no-cache',
    skip: skip || responseFilter === 'all',
  });
  // Declared before the base search, which stays the last search of a render.
  const usersSearch = useSearchOverlayQuery({
    variables: searchInput(['CONTRIBUTORS'], undefined, [contributorTypes.USERS]),
    fetchPolicy: 'no-cache',
    skip,
  });
  const organizationsSearch = useSearchOverlayQuery({
    variables: searchInput(['CONTRIBUTORS'], undefined, [contributorTypes.ORGANIZATIONS]),
    fetchPolicy: 'no-cache',
    skip,
  });
  const baseSearch = useSearchOverlayQuery({
    variables: searchInput([...CATEGORIES]),
    fetchPolicy: 'no-cache',
    skip,
  });
  const sectionFilter = (key: BucketKey) => {
    if (key === 'FRAMINGS') return postFilter;
    if (key === 'CONTRIBUTIONS') return responseFilter;
    return 'all';
  };
  const searchFor = (key: BucketKey) => {
    if (key === 'USERS') return usersSearch;
    if (key === 'ORGANIZATIONS') return organizationsSearch;
    if (sectionFilter(key) === 'all') return baseSearch;
    return key === 'FRAMINGS' ? filteredPosts : filteredResponses;
  };
  const bucket = (key: BucketKey) => {
    if (key === 'COLLABORATION_TOOLS' && postFilter !== 'all') return;
    const source = searchFor(key);
    if ((source.loading || source.error) && source.networkStatus !== NetworkStatus.fetchMore) return;
    return source.data?.search.find(found => found.category === serverCategory(key));
  };
  const pageKey = (key: BucketKey, cursor: string) => JSON.stringify([key, sectionFilter(key), cursor]);
  const hitsOf = (key: BucketKey) => bucket(key)?.hits ?? [];
  const cursorOf = (key: BucketKey) => {
    const cursor = bucket(key)?.cursor;
    return cursor && !failedCursors.includes(pageKey(key, cursor)) ? cursor : undefined;
  };
  const countOf = (key: BucketKey) => bucket(key)?.total ?? hitsOf(key).length;
  const autoLoadOf = (...keys: BucketKey[]) =>
    keys.every(key => !cursorOf(key) || hitsOf(key).length < PAGE_SIZE * (1 + AUTO_PAGES));
  const loadingMoreOf = (...keys: BucketKey[]) =>
    keys.some(key => {
      const cursor = cursorOf(key);
      return !!cursor && pendingPages.includes(pageKey(key, cursor));
    });
  const errorMessage = (cause: unknown) => {
    const fallback = tErrors('apollo.errors.generic');
    const { refused, unexpected } = classifySearchErrors(cause instanceof ApolloError ? cause : undefined);
    if (refused) return tCommon(NOT_AVAILABLE_YET_KEY);
    return unexpected.length ? serverErrorMessage(new ApolloError({ graphQLErrors: unexpected }), fallback) : fallback;
  };
  const filterStatus = (source: typeof baseSearch) => {
    if (source.networkStatus === NetworkStatus.fetchMore || (!source.loading && !source.error)) return;
    return (
      <li className="col-span-full text-body text-muted-foreground">
        {source.loading ? <output>{t('search.loading')}</output> : <p role="alert">{errorMessage(source.error)}</p>}
      </li>
    );
  };

  const loadMore = (key: BucketKey) => {
    const cursor = cursorOf(key);
    if (!cursor) return;
    const page = pageKey(key, cursor);
    const filter = sectionFilter(key);
    const slot = filter === 'all' ? 'base' : key === 'FRAMINGS' ? 'posts' : 'responses';
    const execution = requestedPages.current[slot];
    if (execution.has(page)) return;
    execution.add(page);
    setPendingPages(current => [...current, page]);
    const category = serverCategory(key);
    const pageTypes = isContributor(key) ? [contributorTypes[key]] : filter === 'all' ? types : [contentTypes[filter]];
    searchFor(key)
      .fetchMore({
        variables: searchInput([category], { [category]: cursor }, pageTypes),
        updateQuery: (previous, { fetchMoreResult }) => {
          const next = fetchMoreResult.search.find(found => found.category === category);
          if (!next || execution !== requestedPages.current[slot]) return previous;
          return {
            search: previous.search.map(found =>
              found.category === category
                ? { ...found, cursor: next.cursor, hits: [...found.hits, ...next.hits] }
                : found
            ),
          };
        },
      })
      .catch((cause: unknown) => {
        if (execution !== requestedPages.current[slot]) return;
        setFailedCursors(current => [...current, page]);
        notify(errorMessage(cause), 'error');
      })
      .finally(() => setPendingPages(current => current.filter(pending => pending !== page)));
  };

  const spaces = mapSpaceHits(hitsOf('SPACES'));
  const posts = mapPostHits(hitsOf('COLLABORATION_TOOLS'), hitsOf('FRAMINGS'));
  const responses = mapResponseHits(hitsOf('CONTRIBUTIONS'));
  const users = mapUserHits(hitsOf('USERS'));
  const organizations = mapOrgHits(hitsOf('ORGANIZATIONS'), { organization: t('search.fallback.organization') });

  const handleCardClick = (href: string) => {
    closeSearch();
    navigate(href);
  };
  const noFilter = { activeFilter: 'all', onFilterChange: () => {} };
  const options = (values: ContentFilter[]) => values.map(value => ({ value, label: t(`search.filters.${value}`) }));

  const sections: (SearchOverlayCategory & { shown: boolean })[] = [
    {
      id: 'spaces',
      label: t('search.categories.spaces'),
      icon: Globe,
      count: countOf('SPACES'),
      filterOptions: [
        { value: 'all', label: t('search.filters.all') },
        { value: 'space', label: t('search.filters.spacesOnly') },
        { value: 'subspace', label: t('search.filters.subspacesOnly') },
      ],
      activeFilter: spaceFilter,
      onFilterChange: value => setSpaceFilter(value as SpaceFilter),
      hasMore: !!cursorOf('SPACES'),
      autoLoad: autoLoadOf('SPACES'),
      loadingMore: loadingMoreOf('SPACES'),
      onLoadMore: () => loadMore('SPACES'),
      shown: spaces.length > 0 || spaceFilter !== 'all' || !!cursorOf('SPACES'),
      children: spaces.map(space => (
        <li key={space.id}>
          <SpaceCard space={space} onClick={() => handleCardClick(space.href)} />
        </li>
      )),
    },
    {
      id: 'posts',
      label: t('search.categories.posts'),
      icon: FileText,
      count: countOf('COLLABORATION_TOOLS') + countOf('FRAMINGS'),
      filterOptions: options(postFilters),
      activeFilter: postFilter,
      onFilterChange: value => setPostFilter(value as ContentFilter),
      hasMore: !!cursorOf('COLLABORATION_TOOLS') || !!cursorOf('FRAMINGS'),
      autoLoad: autoLoadOf('COLLABORATION_TOOLS', 'FRAMINGS'),
      loadingMore: loadingMoreOf('COLLABORATION_TOOLS', 'FRAMINGS'),
      onLoadMore: () => {
        loadMore('COLLABORATION_TOOLS');
        loadMore('FRAMINGS');
      },
      shown: posts.length > 0 || postFilter !== 'all' || !!cursorOf('COLLABORATION_TOOLS') || !!cursorOf('FRAMINGS'),
      children:
        (postFilter === 'all' ? undefined : filterStatus(filteredPosts)) ??
        posts.map(post => (
          <li key={post.id}>
            <PostResultCard post={post} onClick={() => handleCardClick(post.href)} />
          </li>
        )),
    },
    {
      id: 'responses',
      label: t('search.categories.responses'),
      icon: MessageSquare,
      count: countOf('CONTRIBUTIONS'),
      filterOptions: options(responseFilters),
      activeFilter: responseFilter,
      onFilterChange: value => setResponseFilter(value as ContentFilter),
      hasMore: !!cursorOf('CONTRIBUTIONS'),
      autoLoad: autoLoadOf('CONTRIBUTIONS'),
      loadingMore: loadingMoreOf('CONTRIBUTIONS'),
      onLoadMore: () => loadMore('CONTRIBUTIONS'),
      shown: responses.length > 0 || responseFilter !== 'all' || !!cursorOf('CONTRIBUTIONS'),
      children:
        (responseFilter === 'all' ? undefined : filterStatus(filteredResponses)) ??
        responses.map(response => (
          <li key={response.id}>
            <ResponseResultCard response={response} onClick={() => handleCardClick(response.href)} />
          </li>
        )),
    },
    {
      id: 'users',
      label: t('search.categories.users'),
      icon: Users,
      count: countOf('USERS'),
      ...noFilter,
      hasMore: !!cursorOf('USERS'),
      autoLoad: autoLoadOf('USERS'),
      loadingMore: loadingMoreOf('USERS'),
      onLoadMore: () => loadMore('USERS'),
      shown: users.length > 0 || !!cursorOf('USERS'),
      children: users.map(user => (
        <li key={user.id}>
          <UserResultCard user={user} onClick={() => handleCardClick(user.href)} />
        </li>
      )),
    },
    {
      id: 'organizations',
      label: t('search.categories.organizations'),
      icon: Building2,
      count: countOf('ORGANIZATIONS'),
      ...noFilter,
      hasMore: !!cursorOf('ORGANIZATIONS'),
      autoLoad: autoLoadOf('ORGANIZATIONS'),
      loadingMore: loadingMoreOf('ORGANIZATIONS'),
      onLoadMore: () => loadMore('ORGANIZATIONS'),
      shown: organizations.length > 0 || !!cursorOf('ORGANIZATIONS'),
      children: organizations.map(organization => (
        <li key={organization.id}>
          <OrgResultCard org={organization} onClick={() => handleCardClick(organization.href)} />
        </li>
      )),
    },
  ];
  const categories = sections.filter(section => section.shown).map(({ shown: _shown, ...section }) => section);
  const allSidebarCategories: SidebarCategory[] = sections.map(({ id, label, icon, count }) => ({
    id,
    label,
    icon,
    count,
  }));

  let state: SearchOverlayState = 'empty';
  let unavailableMessage: string | undefined;
  if (terms.length > 0) {
    const firstPages = [baseSearch, usersSearch, organizationsSearch];
    const failure = scopePending ? preparedRoute?.error : firstPages.find(source => source.error)?.error;
    if (failure) {
      state = 'unavailable';
      unavailableMessage = errorMessage(failure);
    } else if (
      scopePending ||
      firstPages.some(source => !source.data || (source.loading && source.networkStatus !== NetworkStatus.fetchMore))
    ) {
      // A next page never hides the results. Apollo leaves the status at fetchMore after a page fails, so a later
      // page that succeeds still reports loading.
      state = 'loading';
    } else {
      // The Spaces section stays while its Type filter is narrowed, so the filter can be widened again.
      state = categories.length > 0 ? 'results' : 'no-results';
    }
  }

  return (
    <SearchOverlay
      isOpen={isOpen}
      onClose={closeSearch}
      state={state}
      tags={tags}
      inputValue={input}
      onInputChange={setInput}
      onTagAdd={term => setTags(current => [...current, term])}
      onTagRemove={index => setTags(current => current.filter((_, position) => position !== index))}
      maxTags={MAX_TAGS}
      scope={
        spaceName && !shellLoading
          ? { currentSpaceName: spaceName, activeScope: scope === 'all' ? 'all' : spaceName }
          : undefined
      }
      onScopeChange={next => setScope(next === 'all' ? 'all' : 'space')}
      onSearchAll={levelZeroSpaceId && scope === 'space' ? () => setScope('all') : undefined}
      categories={categories}
      allSidebarCategories={allSidebarCategories}
      disclaimer={t('search.disclaimer')}
      noResultsTerms={tags.join(', ')}
      unavailableMessage={unavailableMessage}
    />
  );
}

export default CrdSearchOverlay;
