import { ApolloError } from '@apollo/client';
import { Library, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isNotServedYet, NOT_AVAILABLE_YET_KEY } from '@/core/apollo/hooks/nativeErrorWording';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { usePageTitle } from '@/core/routing/usePageTitle';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { InnovationPackProfileView } from '@/crd/components/innovationPack/InnovationPackProfileView';
import { TemplatePreviewDialog } from '@/crd/components/templates/TemplatePreviewDialog';
import { CrdNotFoundView } from '@/main/crdPages/error/CrdNotFoundView';
import { TopLevelRoutePath } from '@/main/routing/TopLevelRoutePath';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { useInnovationPackProfile } from './useInnovationPackProfile';

export const CrdInnovationPackProfilePage = () => {
  const { t } = useTranslation();
  const { t: tTemplates } = useTranslation('crd-templates');
  const profile = useInnovationPackProfile();
  const { pack, preview } = profile;
  const serverErrorMessage = useServerErrorMessage();
  const message = (error: unknown) =>
    isNotServedYet(error instanceof ApolloError ? error : undefined)
      ? t(NOT_AVAILABLE_YET_KEY)
      : serverErrorMessage(error, t('apollo.errors.generic'));
  // "[Pack Name] | Template Library | Alkemio" — mirrors the MUI InnovationPackProfileLayout.
  const pageTitle = pack?.name
    ? `${pack.name}${t('pages.titles.separator')}${t('pages.titles.templateLibrary')}`
    : undefined;
  usePageTitle(pageTitle);

  const breadcrumbItems: BreadcrumbTrailItem[] = pack
    ? [
        { label: tTemplates('library.title'), href: `/${TopLevelRoutePath.InnovationLibrary}`, icon: Library },
        { label: pack.name, icon: Package },
      ]
    : [];
  useSetBreadcrumbs(breadcrumbItems);

  if (profile.error) {
    return (
      <p role="alert" className="crd-root container mx-auto px-4 py-6 text-destructive">
        {message(profile.error)}
      </p>
    );
  }
  if (profile.notFound) {
    return <CrdNotFoundView />;
  }

  // Until the pack resolves we render a minimal placeholder rather than mounting the View
  // with a half-formed prop shape. The Suspense fallback above this page renders the loader.
  if (!pack) {
    return <div className="crd-root container mx-auto px-4 md:px-8 py-6" aria-busy={true} />;
  }

  return (
    <>
      <div className="crd-root container mx-auto px-4 md:px-8 py-6">
        <InnovationPackProfileView
          pack={{
            ...pack,
            url: pack.url ?? '',
            references: profile.references,
          }}
          referencesUnavailable={!profile.references}
          templates={profile.categories}
          templatesLoading={profile.templatesLoading}
          templatesError={profile.templatesError ? message(profile.templatesError) : undefined}
          canManage={profile.canManage}
          manageError={profile.manageError ? message(profile.manageError) : undefined}
          adminHref={profile.adminHref}
          onTemplatePreview={profile.onTemplatePreview}
          shareUrl={pack.url ?? ''}
        />
      </div>

      {preview && (
        <TemplatePreviewDialog
          open={true}
          onClose={profile.closePreview}
          header={preview.template}
          content={preview.content}
          contentLoading={preview.loading}
          contentError={
            preview.error
              ? message(preview.error)
              : !preview.loading && !preview.content
                ? t(NOT_AVAILABLE_YET_KEY)
                : undefined
          }
        />
      )}
    </>
  );
};

export default CrdInnovationPackProfilePage;
