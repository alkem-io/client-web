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
const CATEGORIES = ['SPACES', 'COLLABORATION_TOOLS', 'FRAMINGS', 'CONTRIBUTIONS', 'CONTRIBUTORS'] as const;
type Category = (typeof CATEGORIES)[number];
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
  const forgetNarrowedFailures = (category: Category) => {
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
  const baseSearch = useSearchOverlayQuery({
    variables: searchInput([...CATEGORIES]),
    fetchPolicy: 'no-cache',
    skip,
  });
  const { data, loading, networkStatus, error } = baseSearch;
  const sectionFilter = (category: Category) => {
    if (category === 'FRAMINGS') return postFilter;
    if (category === 'CONTRIBUTIONS') return responseFilter;
    return 'all';
  };
  const searchFor = (category: Category) => {
    if (sectionFilter(category) === 'all') return baseSearch;
    return category === 'FRAMINGS' ? filteredPosts : filteredResponses;
  };
  const bucket = (category: Category) => {
    if (category === 'COLLABORATION_TOOLS' && postFilter !== 'all') return;
    const source = searchFor(category);
    if ((source.loading || source.error) && source.networkStatus !== NetworkStatus.fetchMore) return;
    return source.data?.search.find(found => found.category === category);
  };
  const pageKey = (category: Category, cursor: string) => JSON.stringify([category, sectionFilter(category), cursor]);
  const hitsOf = (category: Category) => bucket(category)?.hits ?? [];
  const cursorOf = (category: Category) => {
    const cursor = bucket(category)?.cursor;
    return cursor && !failedCursors.includes(pageKey(category, cursor)) ? cursor : undefined;
  };
  const countOf = (category: Category) => bucket(category)?.total ?? hitsOf(category).length;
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

  const loadMore = (category: Category) => {
    const cursor = cursorOf(category);
    if (!cursor) return;
    const page = pageKey(category, cursor);
    const filter = sectionFilter(category);
    const slot = filter === 'all' ? 'base' : category === 'FRAMINGS' ? 'posts' : 'responses';
    const execution = requestedPages.current[slot];
    if (execution.has(page)) return;
    execution.add(page);
    searchFor(category)
      .fetchMore({
        variables: searchInput([category], { [category]: cursor }, filter === 'all' ? types : [contentTypes[filter]]),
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
      });
  };

  const spaces = mapSpaceHits(hitsOf('SPACES'));
  const posts = mapPostHits(hitsOf('COLLABORATION_TOOLS'), hitsOf('FRAMINGS'));
  const responses = mapResponseHits(hitsOf('CONTRIBUTIONS'));
  const users = mapUserHits(hitsOf('CONTRIBUTORS'));
  const organizations = mapOrgHits(hitsOf('CONTRIBUTORS'), { organization: t('search.fallback.organization') });

  const handleCardClick = (href: string) => {
    closeSearch();
    navigate(href);
  };
  const noFilter = { activeFilter: 'all', onFilterChange: () => {} };
  const options = (values: ContentFilter[]) => values.map(value => ({ value, label: t(`search.filters.${value}`) }));

  // Users and organizations share one bucket, whose total cannot be split: they count what is loaded.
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
      count: users.length,
      ...noFilter,
      hasMore: !!cursorOf('CONTRIBUTORS'),
      onLoadMore: () => loadMore('CONTRIBUTORS'),
      shown: users.length > 0 || !!cursorOf('CONTRIBUTORS'),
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
      count: organizations.length,
      ...noFilter,
      hasMore: !!cursorOf('CONTRIBUTORS'),
      onLoadMore: () => loadMore('CONTRIBUTORS'),
      shown: organizations.length > 0 || !!cursorOf('CONTRIBUTORS'),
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
    const failure = scopePending ? preparedRoute?.error : error;
    if (failure) {
      state = 'unavailable';
      unavailableMessage = errorMessage(failure);
    } else if (scopePending || !data || (loading && networkStatus !== NetworkStatus.fetchMore)) {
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
      totalResults={CATEGORIES.reduce((sum, category) => sum + countOf(category), 0)}
      disclaimer={t('search.disclaimer')}
      noResultsTerms={tags.join(', ')}
      unavailableMessage={unavailableMessage}
    />
  );
}

export default CrdSearchOverlay;
