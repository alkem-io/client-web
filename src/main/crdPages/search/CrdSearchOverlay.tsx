import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSpacePageShellQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { SearchOverlay } from '@/crd/components/search/SearchOverlay';
import { shellSpace } from '@/domain/space/context/spacePageShellMapper';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useSearch } from '../../search/SearchContext';

const MAX_TAGS = 5;

export function CrdSearchOverlay() {
  const { t } = useTranslation('crd-search');
  const { t: tCommon } = useTranslation('crd-common');
  const { isOpen, closeSearch, initialQuery, clearInitialQuery } = useSearch();
  const { levelZeroSpaceId } = useUrlResolver();
  const { data, loading } = useSpacePageShellQuery({
    variables: { id: levelZeroSpaceId ?? '' },
    skip: !isOpen || !levelZeroSpaceId,
  });
  const spaceName = shellSpace(data?.node, levelZeroSpaceId)?.about.displayName;
  const [scope, setScope] = useState<'space' | 'all'>(levelZeroSpaceId ? 'space' : 'all');
  const [tags, setTags] = useState<string[]>([]);
  const [input, setInput] = useState('');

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
      setScope(levelZeroSpaceId ? 'space' : 'all');
    }
  }, [isOpen, levelZeroSpaceId]);

  return (
    <SearchOverlay
      isOpen={isOpen}
      onClose={closeSearch}
      state="unavailable"
      tags={tags}
      inputValue={input}
      onInputChange={setInput}
      onTagAdd={term => setTags(current => [...current, term])}
      onTagRemove={index => setTags(current => current.filter((_, position) => position !== index))}
      maxTags={MAX_TAGS}
      scope={
        spaceName && !loading
          ? { currentSpaceName: spaceName, activeScope: scope === 'all' ? 'all' : spaceName }
          : undefined
      }
      onScopeChange={next => setScope(next === 'all' ? 'all' : 'space')}
      categories={[]}
      disclaimer={t('search.disclaimer')}
      noResultsTerms={tags.join(', ')}
      unavailableMessage={tCommon(NOT_AVAILABLE_YET_KEY)}
    />
  );
}

export default CrdSearchOverlay;
