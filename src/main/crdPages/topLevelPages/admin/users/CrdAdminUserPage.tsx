import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import {
  useNativeAdminUserQuery,
  useV2UpdateUserProfileMutation,
  useV2UserProfileUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import useNavigate from '@/core/routing/useNavigate';
import Loading from '@/core/ui/loading/Loading';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { UserEditForm } from '@/crd/components/admin/users/UserEditForm';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import type { ReferenceRow } from '@/crd/forms/references/ReferencesEditor';
import { COUNTRIES } from '@/domain/common/location/countries.constants';
import { useCityOptions } from '@/main/crdPages/utils/useCityOptions';
import { useSeededFormState } from '@/main/crdPages/utils/useSeededFormState';
import { EMPTY_USER_FORM, mapUserToFormValues, toAdminUserSave } from './userDetailMapper';

/**
 * Platform-admin user detail/edit page on server-go: reads the native User face (NativeAdminUser) and saves the
 * changed values through updateActor (about and the identity fields) and upsertLink for edited links, then
 * returns to the list on success. Email is read-only (changed via the
 * change-email dialog). A discard guard confirms before leaving with unsaved
 * changes (Cancel).
 */
const CrdAdminUserPage = () => {
  const cities = useCityOptions();
  const { t } = useTranslation('crd-admin');
  const navigate = useNavigate();
  const notify = useNotification();
  const { userId } = useParams<{ userId: string }>();

  const { data } = useNativeAdminUserQuery({
    variables: { id: userId ?? '' },
    skip: !userId,
    fetchPolicy: 'cache-and-network',
  });
  const user = data?.node?.__typename === 'User' ? data.node : undefined;

  // 027: the admin area admits roles that may READ a user record without being
  // able to UPDATE it — Platform Users Admin holds READ + PII read for the
  // account lifecycle and no user-record CRUD (FR-003). Read the server's own
  // verdict rather than guessing from the viewer's role: this page must reflect
  // what the API will accept, and `updateUser` is gated on UPDATE of THIS user.
  // Affordance only, never a permission check — the server stays the authority.
  const canUpdate = user?.can.update ?? false;

  // Seeds the form from the loaded user and re-seeds if the route target changes
  // (the page instance is reused across `:userId`), so we never edit/save the
  // wrong user's data.
  const { values, setValues, isDirty, seeded } = useSeededFormState({
    seedKey: userId ?? '',
    ready: Boolean(user),
    computeSeed: () => (user ? mapUserToFormValues(user) : EMPTY_USER_FORM),
    empty: EMPTY_USER_FORM,
  });

  const [updateProfile, { loading: updatingProfile }] = useV2UpdateUserProfileMutation();
  const [upsertLink, { loading: updatingLink }] = useV2UserProfileUpsertLinkMutation();
  const updating = updatingProfile || updatingLink;
  // The native client has no global error link: a refused save reports the server's reason here.
  const handleError = useApolloErrorHandler();

  const goToList = () => navigate('/admin/users');

  const handleSubmit = () => {
    if (!userId || !user) return;
    const { about, fields, links } = toAdminUserSave(user, mapUserToFormValues(user), values);
    // Navigate/notify only on success; a failure is reported with the server's reason and the form stays.
    void (async () => {
      if (about || fields) await updateProfile({ variables: { id: userId, about, fields } });
      for (const link of links) {
        await upsertLink({ variables: { owner: userId, ...link } });
      }
      notify(t('userForm.updated'), 'success');
      goToList();
    })().catch(handleError);
  };

  const [discardOpen, setDiscardOpen] = useState(false);
  const handleCancel = () => {
    if (isDirty) setDiscardOpen(true);
    else goToList();
  };

  if (!seeded) {
    return <Loading />;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-page-title">
        {canUpdate
          ? t('userForm.editTitle', { name: values.displayName })
          : t('userForm.viewTitle', { name: values.displayName })}
      </h1>

      <UserEditForm
        values={values}
        onChange={patch => setValues(prev => ({ ...prev, ...patch }))}
        onReferencesChange={(rows: ReferenceRow[]) => setValues(prev => ({ ...prev, references: rows }))}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        submitting={updating}
        countries={COUNTRIES}
        cityOptions={cities.options}
        onCityFocus={cities.onRequest}
        readOnly={!canUpdate}
        readOnlyNotice={t('userForm.readOnlyNotice')}
      />

      <ConfirmationDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        variant="destructive"
        title={t('userForm.discardTitle')}
        description={t('userForm.discardDescription')}
        confirmLabel={t('userForm.discard')}
        onConfirm={goToList}
      />
    </div>
  );
};

export default CrdAdminUserPage;
