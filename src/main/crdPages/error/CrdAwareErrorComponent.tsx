import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { error as sentryError, TagCategoryValues } from '@/core/logging/sentry/log';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { CrdGenericErrorContent } from '@/main/crdPages/error/CrdGenericErrorContent';
import { CrdNotFoundBranch } from '@/main/crdPages/error/CrdNotFoundBranch';
import { CrdRouteStatusView } from '@/main/crdPages/error/CrdNotFoundView';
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

  usePageTitle(t('genericError.title'));

  // Safety net mirroring the MUI ErrorPage: ensure every render is tracked in
  // Sentry. Sentry deduplicates if the error was already captured upstream.
  useEffect(() => {
    sentryError(error, { category: TagCategoryValues.UI, label: 'CrdErrorPage' });
  }, [error]);

  return (
    <CrdLayoutWrapper>
      <CrdGenericErrorContent error={error} />
    </CrdLayoutWrapper>
  );
}
