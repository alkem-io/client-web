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
    } catch {
      setStage('prepare-error');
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
