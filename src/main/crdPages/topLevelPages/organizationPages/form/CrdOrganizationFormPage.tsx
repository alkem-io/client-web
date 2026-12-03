import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import {
  useNativeCreateOrganizationMutation,
  useNativeOrganizationEditQuery,
  useV2UpdateUserProfileMutation,
  useV2UserProfileUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import Loading from '@/core/ui/loading/Loading';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { OrganizationForm } from '@/crd/components/admin/organizations/OrganizationForm';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import type { ReferenceRow } from '@/crd/forms/references/ReferencesEditor';
import { toRoutePath } from '@/crd/lib/toRoutePath';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { COUNTRIES } from '@/domain/common/location/countries.constants';
import { useCityOptions } from '@/main/crdPages/utils/useCityOptions';
import { useSeededFormState } from '@/main/crdPages/utils/useSeededFormState';
import { EMPTY_ORG_FORM, mapOrgToFormValues, toCreateOrganizationVariables, toOrganizationEdit } from './orgFormMapper';

type CrdOrganizationFormPageProps = {
  /** Where Cancel / discard / a completed edit returns to (the admin list). */
  returnUrl: string;
};

/**
 * Platform-admin organization create / edit page (`/admin/organizations/new` +
 * `/:orgId/edit`). Builds the single-submit input via the mapper; a successful
 * create lands on the new organization's profile, an edit returns to `returnUrl`
 * (the admin list). A discard guard confirms before leaving with unsaved
 * changes. Non-admin creation uses `CreateOrganizationDialog` instead.
 */
const CrdOrganizationFormPage = ({ returnUrl }: CrdOrganizationFormPageProps) => {
  const cities = useCityOptions();
  const { t } = useTranslation('crd-admin');
  const navigate = useNavigate();
  const notify = useNotification();
  const reportError = useApolloErrorHandler();
  const { orgId } = useParams<{ orgId: string }>();
  const mode = orgId ? 'edit' : 'create';

  const {
    data,
    loading: loadingEdit,
    error: editReadError,
  } = useNativeOrganizationEditQuery({
    variables: { id: orgId ?? '' },
    skip: !orgId,
    fetchPolicy: 'cache-and-network',
    context: OWN_ERROR_HANDLING,
  });
  const node = data?.node;
  const org = node?.__typename === 'Organization' && node.id === orgId ? node : undefined;

  // Seeds the form from the loaded org and re-seeds if the route target changes
  // (the page instance is reused across `:orgId`), so we never edit/save the
  // wrong organization's data.
  const { values, setValues, isDirty, seeded } = useSeededFormState({
    seedKey: orgId ?? 'new',
    ready: mode === 'create' || Boolean(org),
    computeSeed: () => (org ? mapOrgToFormValues(org) : EMPTY_ORG_FORM),
    empty: EMPTY_ORG_FORM,
  });

  const [createOrg, { loading: creating }] = useNativeCreateOrganizationMutation({
    update: cache => {
      cache.evict({
        id: 'ROOT_QUERY',
        fieldName: 'actors',
        args: { filter: { admin: true, types: ['organization'] }, first: 10 },
      });
    },
  });
  const [updateOrg] = useV2UpdateUserProfileMutation({ context: OWN_ERROR_HANDLING });
  const [upsertLink] = useV2UserProfileUpsertLinkMutation({ context: OWN_ERROR_HANDLING });
  const [updating, setUpdating] = useState(false);
  const submitting = creating || updating;

  const goBack = () => navigate(returnUrl);

  const handleSubmit = () => {
    if (mode === 'create') {
      void createOrg({ variables: toCreateOrganizationVariables(values) })
        .then(({ data: created }) => {
          notify(t('orgForm.created'), 'success');
          const node = created?.createOrganization.node;
          if (node?.__typename === 'Organization' && node.url) {
            navigate(toRoutePath(node.url));
          } else {
            goBack();
          }
        })
        .catch((error: ApolloError) => reportError(error));
      return;
    }
    void saveEdit();
  };

  const saveEdit = async () => {
    if (!org?.can.privileges.includes('UPDATE')) return;
    setUpdating(true);
    try {
      const variables = toOrganizationEdit(org, values);
      if (variables.about || variables.fields) await updateOrg({ variables });
      for (const ref of values.references) {
        const saved = org.links.find(link => link.id === ref.id);
        if (
          !saved ||
          (ref.name === (saved.title ?? '') &&
            ref.uri === saved.uri &&
            (ref.description ?? '') === (saved.description ?? ''))
        )
          continue;
        await upsertLink({
          variables: {
            owner: org.id,
            id: saved.id,
            role: saved.role,
            uri: ref.uri,
            title: ref.name,
            description: ref.description,
            file: ref.uri === saved.uri ? saved.file?.id : fileIdFromUrl(ref.uri),
          },
        });
      }
      notify(t('orgForm.updated'), 'success');
      goBack();
    } catch (error) {
      reportError(error as ApolloError);
    } finally {
      setUpdating(false);
    }
  };

  const [discardOpen, setDiscardOpen] = useState(false);
  const handleCancel = () => {
    if (isDirty) setDiscardOpen(true);
    else goBack();
  };

  if (mode === 'edit' && (editReadError || (!loadingEdit && !org?.can.privileges.includes('UPDATE')))) {
    return <ContentUnavailable />;
  }
  if (mode === 'edit' && !seeded) {
    return <Loading />;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-page-title">{mode === 'create' ? t('orgForm.createTitle') : t('orgForm.editTitle')}</h1>

      <OrganizationForm
        mode={mode}
        values={values}
        onChange={patch => setValues(prev => ({ ...prev, ...patch }))}
        onReferencesChange={(rows: ReferenceRow[]) => setValues(prev => ({ ...prev, references: rows }))}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        submitting={submitting}
        countries={COUNTRIES}
        cityOptions={cities.options}
        onCityFocus={cities.onRequest}
      />

      <ConfirmationDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        variant="destructive"
        title={t('orgForm.discardTitle')}
        description={t('orgForm.discardDescription')}
        confirmLabel={t('orgForm.discard')}
        onConfirm={goBack}
      />
    </div>
  );
};

export default CrdOrganizationFormPage;
