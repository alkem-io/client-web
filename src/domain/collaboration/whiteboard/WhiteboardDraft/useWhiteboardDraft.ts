import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useWhiteboardCreateDraftMutation,
  useWhiteboardDeleteDocumentMutation,
  useWhiteboardDraftSourceDefaultLazyQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { DocDraftPurpose, DocRole, DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { useNotification } from '@/core/ui/notifications/useNotification';

export type WhiteboardDraftScope = { type: 'calloutsSet'; id?: string } | { type: 'templatesSet'; id?: string };

export type WhiteboardDraftSource = {
  sourceWhiteboardID?: string;
  sourceCalloutID?: string;
};

export type WhiteboardDraftHandle = {
  whiteboardID: string;
  sourceKey: string;
};

export type WhiteboardDraftLifecycle = {
  handle?: WhiteboardDraftHandle;
  loading: boolean;
  materialize: (source?: WhiteboardDraftSource) => Promise<WhiteboardDraftHandle | undefined>;
  discard: () => Promise<boolean>;
  consumed: () => void;
};

type UseWhiteboardDraftOptions = {
  scope: WhiteboardDraftScope;
  handle?: WhiteboardDraftHandle;
  onHandleChange: (handle: WhiteboardDraftHandle | undefined) => void;
  source?: WhiteboardDraftSource;
};

const sourceKey = (source?: WhiteboardDraftSource) =>
  `${source?.sourceWhiteboardID ?? ''}:${source?.sourceCalloutID ?? ''}`;

/** The name the draft is created with, as the legacy draft service named it (whiteboard.draft.service.ts:63). */
const DRAFT_DISPLAY_NAME = 'Whiteboard draft';

const sameHandle = (first?: WhiteboardDraftHandle, second?: WhiteboardDraftHandle) =>
  first?.whiteboardID === second?.whiteboardID && first?.sourceKey === second?.sourceKey;

/**
 * Owns the GraphQL-only lifecycle for a persisted live Whiteboard draft. The
 * collaborative content itself never crosses GraphQL: callers receive only the
 * real Whiteboard id used by the existing WebSocket editor.
 */
export const useWhiteboardDraft = ({
  scope,
  handle,
  onHandleChange,
  source: defaultSource,
}: UseWhiteboardDraftOptions): WhiteboardDraftLifecycle => {
  const inFlightRef = useRef<Promise<WhiteboardDraftHandle | undefined> | null>(null);
  const handleRef = useRef(handle);
  const lastPropHandleRef = useRef(handle);
  useEffect(() => {
    if (sameHandle(handle, lastPropHandleRef.current)) return;
    lastPropHandleRef.current = handle;
    handleRef.current = handle;
  }, [handle]);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const notify = useNotification();
  const [createDraft] = useWhiteboardCreateDraftMutation();
  const [deleteDraft] = useWhiteboardDeleteDocumentMutation();
  const [readSourceDefault] = useWhiteboardDraftSourceDefaultLazyQuery();

  /**
   * The document a draft copies: the source whiteboard, or a source callout's whiteboard default, its post's
   * RESPONSE_DEFAULT whiteboard document. Legacy copied that default after a READ on the source callout and started
   * blank when it had none (callout.contribution.default.source.service.ts:50-72). A failed read throws: the error link
   * has surfaced a GraphQL error, and a source post the viewer cannot read shows legacy's refusal.
   */
  const draftSourceDocument = async (source?: WhiteboardDraftSource): Promise<string | undefined> => {
    if (!source?.sourceCalloutID) return source?.sourceWhiteboardID;
    const { data, error } = await readSourceDefault({ variables: { post: source.sourceCalloutID } });
    if (error) throw error;
    if (!data?.subtree) {
      notify(t('apollo.errors.userMessages.authorization.forbiddenPolicy'), 'error');
      throw new Error('The source callout is not readable');
    }
    return data.subtree.edges.find(
      ({ node }) => 'role' in node && node.role === DocRole.ResponseDefault && node.docType === DocType.Excalidraw
    )?.node.id;
  };

  const discard = async (): Promise<boolean> => {
    if (inFlightRef.current) {
      await inFlightRef.current;
    }
    const currentHandle = handleRef.current;
    if (!currentHandle) return true;
    setLoading(true);
    try {
      await deleteDraft({ variables: { id: currentHandle.whiteboardID } });
      handleRef.current = undefined;
      onHandleChange(undefined);
      return true;
    } catch {
      // Keep the handle so the user can retry; the server can still select this
      // Whiteboard by its non-NULL expiry marker later.
      return false;
    } finally {
      setLoading(false);
    }
  };

  const materialize = async (source?: WhiteboardDraftSource): Promise<WhiteboardDraftHandle | undefined> => {
    const resolvedSource = source ?? defaultSource;
    const nextSourceKey = sourceKey(resolvedSource);
    const currentHandle = handleRef.current;
    if (currentHandle?.sourceKey === nextSourceKey) return currentHandle;
    if (inFlightRef.current) return inFlightRef.current;

    const promise = (async () => {
      setLoading(true);
      try {
        if (currentHandle) {
          const discarded = await discard();
          if (!discarded) return undefined;
        }

        // A draft is a native draft Document under its container (S20-WHITEBOARD-DRAFT-CONTEXTS): a callouts set's under
        // its space (the callouts set id is the space id), a template form's under the template owner, the top-level
        // space or innovation pack whose templates it edits. It copies its source document.
        const draft = scope.id
          ? (
              await createDraft({
                variables: {
                  parent: scope.id,
                  displayName: DRAFT_DISPLAY_NAME,
                  draftPurpose:
                    scope.type === 'templatesSet' ? DocDraftPurpose.TemplateDraft : DocDraftPurpose.CalloutDraft,
                  sourceDocument: await draftSourceDocument(resolvedSource),
                },
              })
            ).data?.createDocument.node.id
          : undefined;
        if (!draft) return undefined;
        const next: WhiteboardDraftHandle = {
          whiteboardID: draft,
          sourceKey: nextSourceKey,
        };
        handleRef.current = next;
        onHandleChange(next);
        return next;
      } catch {
        // Apollo's global error link surfaces the failure. Returning undefined
        // keeps the form open and avoids an unhandled promise rejection from a
        // button click; any existing handle was deliberately retained above.
        return undefined;
      } finally {
        setLoading(false);
        inFlightRef.current = null;
      }
    })();
    inFlightRef.current = promise;
    return promise;
  };

  return {
    handle,
    loading,
    materialize,
    discard,
    consumed: () => {
      handleRef.current = undefined;
      onHandleChange(undefined);
    },
  };
};
