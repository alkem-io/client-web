import { type ApolloError, NetworkStatus } from '@apollo/client';
import { useEffect, useRef, useState } from 'react';
import {
  useNativeLibraryClassificationTemplatesQuery,
  useNativeSpaceClassificationTemplatesQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { ClassificationPickerTemplateFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useReportedQueryError } from '@/core/apollo/hooks/useReportedQueryError';
import type { ClassificationPickerSource } from '@/crd/components/classification/ClassificationPickerDialog';
import type { ClassificationTemplateOptionData } from '@/crd/components/classification/types';

function toOption(template: ClassificationPickerTemplateFragment): ClassificationTemplateOptionData[] {
  const body = template.body;
  if (body?.__typename !== 'Classification') return [];
  const settings = body.settings as { selection?: string } | null;
  return [
    {
      id: template.id,
      displayLabel: template.about.displayName ?? '',
      description: template.about.description ?? '',
      cardinality: settings?.selection === 'one' ? 'SINGLE_SELECT' : 'MULTI_SELECT',
      values: body.values.map(choice => ({ id: choice.id, label: choice.value })),
    },
  ];
}

export type UseClassificationPickerResult = {
  open: boolean;
  openPicker: () => void;
  closePicker: () => void;
  sources: ClassificationPickerSource[];
};

/** FR-007: the root Space library and the publicly listed catalogue, loaded on open. */
export function useClassificationPicker(levelZeroSpaceId: string | undefined): UseClassificationPickerResult {
  const [open, setOpen] = useState(false);
  const [pageError, setPageError] = useState<ApolloError>();
  const requestedCursor = useRef<string>(undefined);
  const platform = useNativeLibraryClassificationTemplatesQuery({
    skip: !open,
    notifyOnNetworkStatusChange: true,
  });
  const space = useNativeSpaceClassificationTemplatesQuery({
    variables: { space: levelZeroSpaceId ?? '' },
    skip: !open || !levelZeroSpaceId,
  });
  useReportedQueryError(platform.error ?? pageError);
  useReportedQueryError(space.error);

  const page = platform.data?.library;
  const after = page?.pageInfo.hasNextPage ? page.pageInfo.endCursor : undefined;
  const { fetchMore } = platform;
  useEffect(() => {
    if (!open || !after || requestedCursor.current === after) return;
    requestedCursor.current = after;
    void fetchMore({ variables: { after } }).catch((error: ApolloError) => setPageError(error));
  }, [open, after, fetchMore]);

  return {
    open,
    openPicker: () => {
      requestedCursor.current = undefined;
      setPageError(undefined);
      setOpen(true);
    },
    closePicker: () => setOpen(false),
    sources: [
      {
        key: 'platform',
        templates: (page?.edges ?? []).flatMap(({ node }) => (node.__typename === 'Template' ? toOption(node) : [])),
        loading: platform.loading || (Boolean(after) && !pageError && platform.networkStatus !== NetworkStatus.error),
      },
      { key: 'space', templates: (space.data?.templates ?? []).flatMap(toOption), loading: space.loading },
    ],
  };
}
