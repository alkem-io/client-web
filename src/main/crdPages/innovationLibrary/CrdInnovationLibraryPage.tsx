import { ApolloError } from '@apollo/client';
import { Library } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isNotServedYet, NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { InnovationLibraryView } from '@/crd/components/innovationLibrary/InnovationLibraryView';
import { TemplatePreviewDialog } from '@/crd/components/templates/TemplatePreviewDialog';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { useInnovationLibrary } from './useInnovationLibrary';

/**
 * `/innovation-library` — CRD-native Innovation Library page. Anonymous access
 * (the route is not behind an identity gate; FR-050). Loads each collection a
 * cursor-paginated page at a time (templates + packs), filters templates by type
 * on the server, and offers per-section "Load More"; selecting a card opens the
 * shared `TemplatePreviewDialog`.
 */
export const CrdInnovationLibraryPage = () => {
  const { t } = useTranslation('crd-templates');
  const { t: tCommon } = useTranslation();
  const serverErrorMessage = useServerErrorMessage();
  const lib = useInnovationLibrary();
  usePageTitle(t('library.pageTitle'));
  useSetBreadcrumbs([{ label: t('library.title'), icon: Library }]);

  const message = (error: unknown) =>
    isNotServedYet(error instanceof ApolloError ? error : undefined)
      ? tCommon(NOT_AVAILABLE_YET_KEY)
      : serverErrorMessage(error, tCommon('apollo.errors.generic'));
  const { preview } = lib;

  return (
    <div className="crd-root mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
      <header className="space-y-1">
        <h1 className="text-page-title">{t('library.title')}</h1>
        <p className="text-body text-muted-foreground">{t('library.subtitle')}</p>
      </header>

      <InnovationLibraryView
        packs={lib.packs}
        packsLoading={lib.packPage.loading}
        packsError={lib.packPage.error ? message(lib.packPage.error) : undefined}
        packsTotal={lib.packPage.total}
        hasMorePacks={lib.packPage.hasMore}
        loadingMorePacks={lib.packPage.loadingMore}
        onLoadMorePacks={lib.packPage.onLoadMore}
        packsSearch={lib.packsSearch}
        onChangePacksSearch={lib.onChangePacksSearch}
        templates={lib.templates}
        templatesLoading={lib.templatePage.loading}
        templatesError={lib.templatePage.error ? message(lib.templatePage.error) : undefined}
        templatesTotal={lib.templatePage.total}
        hasMoreTemplates={lib.templatePage.hasMore}
        loadingMoreTemplates={lib.templatePage.loadingMore}
        onLoadMoreTemplates={lib.templatePage.onLoadMore}
        activeTypeFilter={lib.activeTypeFilter}
        onChangeTypeFilter={lib.onChangeTypeFilter}
        templatesSearch={lib.templatesSearch}
        onChangeTemplatesSearch={lib.onChangeTemplatesSearch}
        onTemplatePreview={lib.onTemplatePreview}
      />

      {preview && (
        <TemplatePreviewDialog
          open={true}
          onClose={lib.closePreview}
          header={preview.template}
          content={preview.content}
          contentLoading={preview.loading}
          contentError={
            preview.error
              ? message(preview.error)
              : !preview.loading && !preview.content
                ? tCommon(NOT_AVAILABLE_YET_KEY)
                : undefined
          }
        />
      )}
    </div>
  );
};

export default CrdInnovationLibraryPage;
