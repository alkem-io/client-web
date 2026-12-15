import { ApolloError } from '@apollo/client/errors';
import { useRef, useState } from 'react';
import type { MemoSigningStage } from '@/crd/components/memo/MemoSigningDialog';
import { type MemoSigningOrigin, writeMemoSigningReturnRecord } from '@/main/ui/layout/memoSigningReturnStorage';

type RequestedSignature = { attemptId: string; previewUrl: string; redirectUrl?: string | null };

type UseMemoSigningFlowOptions = {
  documentId: string;
  /** A collaborative document's live content is saved before its PDF is rendered; Office and PDF sign what is saved. */
  requestDurability?: () => Promise<void>;
  requestSignature: (documentId: string) => Promise<RequestedSignature>;
  navigate: (url: string) => void;
  returnContext?: MemoSigningOrigin;
};

function preparationErrorStage(error: unknown): MemoSigningStage {
  if (error instanceof ApolloError) {
    for (const { extensions } of error.graphQLErrors) {
      if (extensions?.code === 'PDF_COSIGNING_NOT_AVAILABLE') return 'pdf-cosigning-not-available';
      const details = extensions?.details;
      if (
        extensions?.code === 'VALIDATION' &&
        typeof details === 'object' &&
        details !== null &&
        'code' in details &&
        details.code === 'PDF_CERTIFIED_NO_CHANGES'
      ) {
        return 'pdf-certified-no-changes';
      }
    }
  }
  return 'prepare-error';
}

export function useMemoSigningFlow({
  documentId,
  requestDurability,
  requestSignature,
  navigate,
  returnContext,
}: UseMemoSigningFlowOptions) {
  const [stage, setStage] = useState<MemoSigningStage>('idle');
  const [attempt, setAttempt] = useState<RequestedSignature>();
  const preparing = useRef(false);

  const prepare = async () => {
    if (preparing.current) return;
    preparing.current = true;
    setStage('preparing');
    setAttempt(undefined);
    try {
      await requestDurability?.();
      setAttempt(await requestSignature(documentId));
      setStage('preview');
    } catch (error) {
      setStage(preparationErrorStage(error));
    } finally {
      preparing.current = false;
    }
  };

  const continueSigning = () => {
    if (!attempt) return;
    if (!attempt.redirectUrl) {
      setStage('continue-error');
      return;
    }
    setStage('continuing');
    if (returnContext) {
      writeMemoSigningReturnRecord(attempt.attemptId, returnContext);
    }
    navigate(attempt.redirectUrl);
  };

  return { stage, attempt, prepare, continueSigning };
}
