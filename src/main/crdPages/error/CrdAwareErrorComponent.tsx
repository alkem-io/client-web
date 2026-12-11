import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { error as sentryError, TagCategoryValues } from '@/core/logging/sentry/log';
import useNavigate from '@/core/routing/useNavigate';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { CrdGenericErrorContent } from '@/main/crdPages/error/CrdGenericErrorContent';
import { CrdNotFoundBranch } from '@/main/crdPages/error/CrdNotFoundBranch';
import { CrdRouteStatusView } from '@/main/crdPages/error/CrdNotFoundView';
import { hasInAppHistory } from '@/main/crdPages/error/hasInAppHistory';
import { CrdLayoutWrapper } from '@/main/ui/layout/CrdLayoutWrapper';

export type CrdAwareErrorComponentProps = {
  hasError?: boolean;
  error?: Error;
  isNotFound?: boolean;
  isNotAuthorized?: boolean;
  pathname?: string;
};

export function CrdAwareErrorComponent(props: CrdAwareErrorComponentProps) {
  if (props.isNotAuthorized === true) {
    return (
      <CrdLayoutWrapper>
        <CrdRouteStatusView status="forbidden" />
      </CrdLayoutWrapper>
    );
  }

  if (props.isNotFound === true) {
    return <CrdNotFoundBranch />;
  }

  if (props.error) {
    return <CrdGenericErrorBranch error={props.error} />;
  }

  return <CrdNotFoundBranch />;
}

function CrdGenericErrorBranch({ error }: { error: Error }) {
  const { t } = useTranslation('crd-error');
  const navigate = useNavigate();
  // As on the 404 and 403 pages: offered only when the tab has an earlier entry to return to. The route boundary
  // clears its error when the path changes, so the previous page renders again.
  const showGoBack = hasInAppHistory();

  usePageTitle(t('genericError.title'));

  // Safety net mirroring the MUI ErrorPage: ensure every render is tracked in
  // Sentry. Sentry deduplicates if the error was already captured upstream.
  useEffect(() => {
    sentryError(error, { category: TagCategoryValues.UI, label: 'CrdErrorPage' });
  }, [error]);

  return (
    <CrdLayoutWrapper>
      <CrdGenericErrorContent error={error} onGoBack={showGoBack ? () => navigate(-1) : undefined} />
    </CrdLayoutWrapper>
  );
}
