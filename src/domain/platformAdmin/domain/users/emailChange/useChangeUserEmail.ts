import { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNativeAdminChangeEmailMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { AdminEmailChangeStatus } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { EMAIL_CHANGE_GENERIC_ERROR_KEY, mapEmailChangeErrorCode } from './emailChangeErrorMapping';

export type ChangeUserEmailRequest = {
  newEmail: string;
  reason: string;
  approver: {
    name: string;
    role: string;
    organization: string;
  };
};

export type UseChangeUserEmailProvided = {
  changeEmail: (request: ChangeUserEmailRequest) => Promise<boolean>;
  loading: boolean;
  errorMessage: string | undefined;
  clearError: () => void;
};

const useChangeUserEmail = (userId: string): UseChangeUserEmailProvided => {
  const { t } = useTranslation();
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const [errorMessage, setErrorMessage] = useState<string>();

  const [changeEmailMutation, { loading }] = useNativeAdminChangeEmailMutation({
    // Every failure is shown inline in the dialog.
    context: OWN_ERROR_HANDLING,
    refetchQueries: ['NativeAdminUsers', 'AdminUserEmailHistory'],
    awaitRefetchQueries: true,
  });

  const changeEmail = async ({ newEmail, reason, approver }: ChangeUserEmailRequest): Promise<boolean> => {
    setErrorMessage(undefined);
    try {
      const { data } = await changeEmailMutation({
        variables: {
          user: userId,
          email: newEmail,
          reason: reason.trim(),
          approver: {
            name: approver.name.trim(),
            role: approver.role.trim(),
            organization: approver.organization.trim() || undefined,
          },
        },
      });
      const result = data?.adminChangeEmail;
      // PENDING: the change waits for the identity provider to confirm it (FC-I2, signed: the provider is the email's one
      // authority, no drift resolution); the email history records it as pending.
      if (result?.status === AdminEmailChangeStatus.Pending) {
        notify(t('pages.admin.users.emailChange.pending'), 'info');
        return true;
      }
      const email = result?.user?.email;
      if (result?.status !== AdminEmailChangeStatus.Completed || !email) {
        setErrorMessage(t(EMAIL_CHANGE_GENERIC_ERROR_KEY));
        return false;
      }
      notify(t('pages.admin.users.emailChange.success', { email }), 'success');
      return true;
    } catch (error) {
      const code =
        error instanceof ApolloError ? (error.graphQLErrors[0]?.extensions?.code as string | undefined) : undefined;
      const key = mapEmailChangeErrorCode(code);
      setErrorMessage(key === EMAIL_CHANGE_GENERIC_ERROR_KEY ? serverErrorMessage(error, t(key)) : t(key));
      return false;
    }
  };

  return {
    changeEmail,
    loading,
    errorMessage,
    clearError: () => setErrorMessage(undefined),
  };
};

export default useChangeUserEmail;
