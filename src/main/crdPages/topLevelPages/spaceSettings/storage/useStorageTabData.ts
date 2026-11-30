import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDeleteSpaceStorageFileMutation, useSpaceStorageFilesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import type { DocumentNode } from '@/crd/components/space/settings/SpaceSettingsStorageView';
import { useNativeSubspaces } from '@/domain/space/hooks/useNativeSubspaces';
import { appendPage } from '@/domain/space/hooks/useSpacePage';
import { mapStorageFilesToTree } from './storageMapper';

export type UseStorageTabDataResult = {
  tree: DocumentNode[];
  expandedFolderIds: ReadonlySet<string>;
  loading: boolean;
  onToggleFolder: (id: string) => void;
  onDelete: (id: string, name: string) => void;
  pendingDelete: { id: string; name: string } | null;
  confirmDelete: () => void;
  cancelDelete: () => void;
};

export function useStorageTabData(spaceId: string): UseStorageTabDataResult {
  const { t } = useTranslation('crd-spaceSettings');
  const handleError = useApolloErrorHandler();
  const { data, loading, error, fetchMore } = useSpaceStorageFilesQuery({
    variables: { space: spaceId },
    skip: !spaceId,
    notifyOnNetworkStatusChange: true,
  });
  const {
    subspaces,
    hasMore,
    loading: subspacesLoading,
    loadMore,
  } = useNativeSubspaces(spaceId || undefined, !spaceId);
  const pageInfo = data?.files.pageInfo;
  const after = pageInfo?.hasNextPage ? pageInfo.endCursor : undefined;
  const fetching = useRef(new Set<string>());
  const [pageError, setPageError] = useState<{ space: string; error: Error }>();

  useEffect(() => {
    if (hasMore && !subspacesLoading) void loadMore();
  }, [hasMore, subspacesLoading, loadMore]);

  useEffect(() => {
    if (!spaceId || !after || loading || fetching.current.has(spaceId)) return;
    fetching.current.add(spaceId);
    void fetchMore({
      variables: { space: spaceId, after },
      updateQuery: (previous, { fetchMoreResult }) => ({
        files: appendPage(previous.files, fetchMoreResult.files),
      }),
    })
      .then(({ data }) => {
        if (data.files.pageInfo.hasNextPage && data.files.pageInfo.endCursor === after) {
          throw new Error('Storage file continuation did not advance its opaque cursor');
        }
      })
      .catch((error: Error) => setPageError({ space: spaceId, error }))
      .finally(() => fetching.current.delete(spaceId));
  }, [spaceId, after, loading, fetchMore]);

  const tree = mapStorageFilesToTree(
    data?.files.edges.map(({ node }) => node) ?? [],
    subspaces ?? [],
    t('storage.sections.documents')
  );

  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  const [deleteFile] = useDeleteSpaceStorageFileMutation({
    refetchQueries: ['SpaceStorageFiles'],
    awaitRefetchQueries: true,
    onError: handleError,
  });
  if (spaceId && error) throw error;
  if (spaceId && pageError?.space === spaceId) throw pageError.error;
  if (spaceId && pageInfo?.hasNextPage && !after) {
    throw new Error('Storage file continuation is missing its opaque cursor');
  }

  const onToggleFolder = (id: string) => {
    setExpandedFolderIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const onDelete = (id: string, name: string) => {
    setPendingDelete({ id, name });
  };

  const confirmDelete = () => {
    if (pendingDelete) {
      void deleteFile({ variables: { id: pendingDelete.id } });
      setPendingDelete(null);
    }
  };

  const cancelDelete = () => {
    setPendingDelete(null);
  };

  return {
    tree,
    expandedFolderIds,
    loading: loading || !!after || subspacesLoading || hasMore,
    onToggleFolder,
    onDelete,
    pendingDelete,
    confirmDelete,
    cancelDelete,
  };
}
