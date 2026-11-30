import { FileSignature } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CalloutMemoPreview } from '@/crd/components/callout/CalloutMemoPreview';
import { Button } from '@/crd/primitives/button';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { useMemoPreviewMarkdown } from '@/main/crdPages/memo/memoPreview';

type MemoFramingConnectorProps = {
  callout: CalloutDetailsModelExtended;
  onOpen: () => void;
  onOpenSignedCopies?: (memoId: string) => void;
};

/**
 * Renders the inline memo framing preview inside a PostCard / CalloutDetailDialog.
 * Reads the memo snapshot supplied by the post. The memo dialog itself
 * is rendered as a sibling of CalloutDetailDialog by CalloutDetailDialogConnector
 * — keeping both Radix dialogs' FocusScopes independent avoids the nested-dialog
 * pointer-events / focus-trap issue.
 */
export function MemoFramingConnector({ callout, onOpen, onOpenSignedCopies }: MemoFramingConnectorProps) {
  const { t } = useTranslation('crd-space');
  const memoId = callout.framing.memo?.id;
  // The memo's text is its preview file, or what its editor just left (021 F087); its attestations are not served yet.
  const content =
    useMemoPreviewMarkdown(memoId, callout.framing.memo?.previewUrl, callout.framing.memo?.markdown) ?? '';

  if (!callout.framing.memo) {
    return null;
  }

  const signatures = callout.framing.memo.signatures ?? [];
  const signedCopiesCount = signatures.filter(signature => signature.document).length;

  return (
    <div className="space-y-2">
      <CalloutMemoPreview content={content} onOpen={onOpen} />
      {signedCopiesCount > 0 && onOpenSignedCopies && memoId && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => onOpenSignedCopies(memoId)}
          >
            <FileSignature aria-hidden="true" />
            {t('memo.signing.signedCopiesCount', { count: signedCopiesCount })}
          </Button>
        </div>
      )}
    </div>
  );
}
