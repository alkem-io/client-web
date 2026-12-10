import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuthCard } from '@/crd/components/auth/AuthCard';
import { AuthCardHeader } from '@/crd/components/auth/AuthCardHeader';
import { CrdKratosFlow } from '@/crd/components/auth/CrdKratosFlow';
import type { KratosFlowDescriptor } from '@/crd/components/auth/flowDescriptor';
import { Skeleton } from '@/crd/primitives/skeleton';

export type VerificationCardProps = {
  /** The adapted verification flow. While `undefined` (or `isLoading`), a skeleton renders. */
  descriptor?: KratosFlowDescriptor;
  signInHref: string;
  isLoading?: boolean;
};

export function VerificationCard({ descriptor, signInHref, isLoading }: VerificationCardProps) {
  const { t } = useTranslation('crd-auth');

  return (
    <AuthCard
      title={t('verification.title')}
      header={
        <AuthCardHeader
          contextLabel={t('signUp.haveAccount')}
          contextLinkLabel={t('signUp.signIn')}
          contextLinkHref={signInHref}
        />
      }
    >
      {isLoading || !descriptor ? (
        <output aria-label={t('loading')} className="flex w-full flex-col gap-5">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-12 w-full" />
        </output>
      ) : (
        <CrdKratosFlow
          descriptor={descriptor}
          beforeInputs={
            // The email-entry stage needs the "check your inbox" intro. A
            // sign-in with an unverified address lands here already in
            // `sent_email` with no flow message at all (Kratos sent a new email
            // on the redirect), so say why the person is here. After a resend
            // Kratos's own message carries the copy.
            descriptor.state === 'choose_method' ? (
              <p className="text-body text-muted-foreground">{t('verification.intro')}</p>
            ) : descriptor.state === 'sent_email' && descriptor.messages.length === 0 ? (
              <output className="flex items-start gap-3 rounded-md border border-primary/15 bg-primary/5 px-3 py-2.5 text-body text-primary">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{t('verification.unverifiedNotice')}</span>
              </output>
            ) : undefined
          }
        />
      )}
    </AuthCard>
  );
}
