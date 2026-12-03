import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import {
  EmailChangeHistoryDialog,
  type EmailHistoryEntry,
} from '@/crd/components/admin/users/EmailChangeHistoryDialog';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import type { EmailChangeOutcomeClass } from '@/domain/platformAdmin/domain/users/emailChange/emailChangeOutcome';
import useUserEmailChangeHistory from '@/domain/platformAdmin/domain/users/emailChange/useUserEmailChangeHistory';

type UserEmailHistoryDialogProps = {
  userId: string;
  subjectName: string;
  onClose: () => void;
};

const TONE: Record<EmailChangeOutcomeClass, EmailHistoryEntry['outcomeTone']> = {
  success: 'success',
  'success-with-warning': 'warning',
  failure: 'failure',
};

/**
 * Integration connector for the email-change history dialog. Reuses the
 * MUI-free `useUserEmailChangeHistory` hook and maps audit entries to plain-TS
 * view props (translating the outcome label and formatting the timestamp with
 * date-fns). There is no drift resolution: the identity provider is the email's
 * one authority and a change reports pending until it confirms (FC-I2, signed),
 * so a past drift entry is shown as history only.
 */
export function UserEmailHistoryDialog({ userId, subjectName, onClose }: UserEmailHistoryDialogProps) {
  const { t, i18n } = useTranslation();
  const serverErrorMessage = useServerErrorMessage();
  const history = useUserEmailChangeHistory(userId);
  const locale = resolveDateFnsLocale(i18n.language);

  const entries: EmailHistoryEntry[] = history.entries.map(entry => ({
    id: entry.id,
    timestamp: format(new Date(entry.timestamp), 'PPpp', { locale }),
    outcomeLabel: t(entry.outcome.labelKey),
    outcomeTone: TONE[entry.outcome.class],
    initiatorName: entry.initiatorName,
    oldEmail: entry.oldEmail,
    newEmail: entry.newEmail,
    reason: entry.reason,
    approver: entry.approver,
    failureReason: entry.failureReason,
  }));

  return (
    <EmailChangeHistoryDialog
      open={true}
      onOpenChange={open => {
        if (!open) onClose();
      }}
      subjectName={subjectName}
      entries={entries}
      total={history.total}
      hasMore={history.hasMore}
      loading={history.loading}
      errorMessage={
        history.error
          ? serverErrorMessage(history.error, t('apollo.errors.userMessages.operations.notAvailableYet'))
          : undefined
      }
      onLoadMore={history.onLoadMore}
    />
  );
}
