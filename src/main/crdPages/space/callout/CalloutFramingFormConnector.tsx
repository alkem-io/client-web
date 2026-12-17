import { ApolloError, useApolloClient } from '@apollo/client';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AuthorizationPrivilege,
  CalloutFormResponseVisibility,
  CalloutFormState,
} from '@/core/apollo/generated/graphql-schema';
import {
  PostDetailDocument,
  useCalloutDeletePostMutation,
  useCalloutFormResponsePageQuery,
  useCalloutFormSubmitResponseMutation,
  useCalloutFormSummaryQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { PostOrder, PostResponseChannel } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { CalloutFormBox } from '@/crd/components/callout/CalloutFormBox';
import { CalloutFormFillIn } from '@/crd/components/callout/CalloutFormFillIn';
import { CalloutFormOwnResponses, type OwnFormResponseView } from '@/crd/components/callout/CalloutFormOwnResponses';
import { CalloutFormResponseDialog } from '@/crd/components/callout/CalloutFormResponseDialog';
import { CalloutFormResponsesTable } from '@/crd/components/callout/CalloutFormResponsesTable';
import { deriveFormColumns } from '@/crd/components/callout/calloutFormColumns';
import type { FormAnswerInput } from '@/crd/components/callout/calloutFormTypes';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogTitle } from '@/crd/primitives/dialog';
import { Separator } from '@/crd/primitives/separator';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import type {
  CalloutFormDetailsModel,
  CalloutFormResponseModel,
} from '@/domain/collaboration/callout-form/models/CalloutFormModels';
import { CalloutFormErrorCode, getCalloutFormError } from '@/domain/collaboration/callout-form/utils/calloutFormErrors';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { useSpace } from '@/domain/space/context/useSpace';
import { usePostResponses } from '@/domain/space/hooks/useSpacePage';
import { useSubSpace } from '@/domain/space/hooks/useSubSpace';
import { mapFormQuestionsToViews, mapFormResponseToView, toFormResponse } from './calloutFormResponseMapper';
import { translateFormSubmitError } from './translateFormSubmitError';
import { useFormResponsesCsvExport } from './useFormResponsesCsvExport';

/** Rows per page of the review table (upstream :42). */
const RESPONSES_PAGE_SIZE = 50;

type CalloutFramingFormConnectorProps = {
  callout: CalloutDetailsModelExtended;
  className?: string;
};

/**
 * Renders a Form callout: the fill-in (or the viewer's own responses), and — for viewers who may read
 * every response — the review entry point. The definition arrives with the callout; responses are read
 * only through the dedicated root lookup, never from the callout data.
 */
export function CalloutFramingFormConnector({ callout, className }: CalloutFramingFormConnectorProps) {
  const form = callout.framing.form;
  if (!form) return null;
  return <CalloutFramingFormConnectorInner callout={callout} form={form} className={className} />;
}

const toVisibilityValue = (visibility: CalloutFormResponseVisibility) =>
  visibility === CalloutFormResponseVisibility.Members ? 'MEMBERS' : 'ADMINS';

function CalloutFramingFormConnectorInner({
  callout,
  form,
  className,
}: {
  callout: CalloutDetailsModelExtended;
  form: CalloutFormDetailsModel;
  className?: string;
}) {
  const { t } = useTranslation('crd-space');
  const notify = useNotification();
  const serverErrorMessage = useServerErrorMessage();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  const client = useApolloClient();
  const { space } = useSpace();
  const { subspace } = useSubSpace();
  // The notice names the space that reads the responses: the exact (sub)space the callout lives in.
  const spaceName = subspace.about.profile.displayName || space.about.profile.displayName;

  const visibility = toVisibilityValue(form.settings.visibility);
  const isOpen = form.settings.state === CalloutFormState.Open;
  const isSingle = form.settings.responseMode === 'SINGLE';
  const published = !callout.draft;
  const hasContribute = callout.authorization?.myPrivileges?.includes(AuthorizationPrivilege.Contribute) ?? false;
  const canSubmit = hasContribute && published && isOpen;

  // The card reads the viewer's newest response and the summary. Review/export page the full visible set.
  const framing = postFraming(useCachedPost(callout.id)?.content);
  const content = framing?.__typename === 'FormContent' ? framing : undefined;
  const ownPage = usePostResponses(callout.calloutsSetId, callout.id, {
    mine: true,
    channel: PostResponseChannel.Submissions,
    limit: 1,
    order: PostOrder.Newest,
    // A failed read stays in this card; thrown, it would replace the whole Space with the error page.
    ownError: true,
  });
  const {
    data: summaryData,
    error: summaryError,
    refetch: refetchSummary,
  } = useCalloutFormSummaryQuery({
    variables: { id: form.id },
    fetchPolicy: 'cache-and-network',
  });
  const summary = summaryData?.post?.can;
  const responses = content && {
    mine: [...(ownPage.responses ?? [])].reverse().map(toFormResponse),
    canReadAll: summary?.readAllResponses ?? false,
    canModerate: summary?.moderateResponses ?? false,
    all: { total: summary?.readAllResponses ? content.responseCount : content.myResponseCount },
  };

  const [submitResponse, { loading: submitting }] = useCalloutFormSubmitResponseMutation();
  const [deleteResponse, { loading: deleting }] = useCalloutDeletePostMutation();
  const [fillInKey, setFillInKey] = useState(0);
  // A submission has succeeded but `mine` has not been reloaded yet: the fill-in stays locked until it has,
  // so a single-response form cannot be submitted a second time in that window.
  const [settling, setSettling] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRefreshKey, setReviewRefreshKey] = useState(0);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [retryingOwn, setRetryingOwn] = useState(false);

  const questions = mapFormQuestionsToViews(form);
  const mine = responses?.mine ?? [];
  const ownScoped = responses ? !responses.canReadAll : false;
  const ownTotal = ownScoped ? (responses?.all.total ?? 0) : mine.length;
  // The page starts with the newest response; earlier pages grow the range toward response one.
  const mineOffset = Math.max(ownTotal - mine.length, 0);
  const ownResponses: OwnFormResponseView[] = mine.map((response, index) => ({
    ...mapFormResponseToView(response),
    number: mineOffset + index + 1,
  }));

  const earlierCursor = ownPage.data?.post?.responses.pageInfo.endCursor;
  const loadEarlier = async () => {
    if (!earlierCursor || loadingEarlier) return;
    setLoadingEarlier(true);
    try {
      await ownPage.fetchNextPage(earlierCursor, RESPONSES_PAGE_SIZE);
    } catch (error) {
      notify(t('formResponses.loadFailed'), 'error');
      logError(new Error('Own form responses page load failed', { cause: error }));
    } finally {
      setLoadingEarlier(false);
    }
  };

  const retryOwn = async () => {
    setRetryingOwn(true);
    // A second failure is the same state: the hook returns the error and the notice stays.
    await Promise.allSettled([ownPage.refetch()]);
    setRetryingOwn(false);
  };

  // Reload the visible rows after a submission or withdrawal and restart the review.
  const refreshResponses = async () => {
    setReviewRefreshKey(key => key + 1);
    await Promise.allSettled([ownPage.refetch(), refetchSummary()]);
  };

  /**
   * The definition and settings live on the callout post; re-read that post so the rendered notice is current. Only
   * this callout is re-read — not every callout on the page.
   */
  const refreshDefinition = async () => {
    await client.query({ query: PostDetailDocument, variables: { id: callout.id }, fetchPolicy: 'network-only' });
  };

  const handleSubmit = async (answers: FormAnswerInput[]) => {
    setServerErrors({});
    try {
      // A response is a form_response post under the form (server-go internal/kind/form_submission.go); the server
      // names it and snapshots the answers against the form's questions.
      await submitResponse({
        variables: {
          input: {
            parent: form.id,
            publish: true,
            blueprint: {
              v: 1,
              root: 'response',
              nodes: [
                {
                  key: 'response',
                  parent: null,
                  type: 'post',
                  data: {
                    content_kind: 'form_response',
                    settings: {},
                    response_policy: {},
                    // Exactly the visibility the notice on screen names: the server rejects the submission when
                    // the form has since been opened to a wider audience than the respondent saw.
                    acknowledged_visibility: visibility === 'MEMBERS' ? 'members' : 'admins',
                  },
                  attributes: [
                    {
                      type: 'core.form_answers',
                      value: answers.map(answer => ({
                        questionID: answer.questionID,
                        text: answer.text,
                        selectedOptionIDs: answer.selectedOptionIDs,
                      })),
                    },
                  ],
                },
              ],
              choiceSets: [],
              labels: [],
              references: [],
              links: [],
              defaults: [],
              files: [],
              assets: {},
              artifacts: {},
              bindings: { assets: {}, documents: {} },
            },
          },
        },
        context: OWN_ERROR_HANDLING,
      });
    } catch (err) {
      const rejection = getCalloutFormError(err);
      logError(new Error('Form response submission failed', { cause: err as Error }));
      // Whatever the reason, the form may have changed under the respondent: reload the definition and
      // the viewer's responses so the notice and the branch shown are current. The draft answers stay,
      // because the fill-in keeps its own state across these refetches.
      await Promise.allSettled([refreshDefinition(), refreshResponses()]);
      notify(
        rejection
          ? translateFormSubmitError(rejection.code, t)
          : serverErrorMessage(err, t('formFillIn.errors.generic')),
        rejection?.code === CalloutFormErrorCode.FORM_VISIBILITY_CHANGED ? 'warning' : 'error'
      );
      if (rejection?.questionIDs.length) {
        const message = translateFormSubmitError(rejection.code, t);
        setServerErrors(Object.fromEntries(rejection.questionIDs.map(id => [id, message])));
      }
      return;
    }
    notify(t('formFillIn.success'), 'success');
    setSettling(true);
    // Reload `mine` before the fill-in is reset: in single-response mode it then gives way to the response,
    // instead of remounting empty and submittable for a second, rejected attempt.
    await Promise.allSettled([refreshResponses()]);
    setFillInKey(key => key + 1);
    setSettling(false);
  };

  const handleDelete = async (responseId: string, ownership: 'own' | 'moderated') => {
    try {
      // a form response is a post under the form: withdrawing or moderating it deletes that post
      await deleteResponse({ variables: { id: responseId } });
      if (ownership === 'own') notify(t('formFillIn.withdrawn'), 'success');
      await refreshResponses();
    } catch (err) {
      logError(new Error('Form response deletion failed', { cause: err as Error }));
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has
      // no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
    }
  };

  if (!responses) {
    return null;
  }

  const showOwnResponses = ownResponses.length > 0;
  const ownUnavailable = ownPage.notServed && (content?.myResponseCount ?? 0) > 0;
  // One response per person: once the viewer holds any response, the fill-in gives way to every one of them
  // (a member may hold several after a switch from multiple responses); it returns once they hold none.
  // A failed lookup is not "no response yet": until it resolves, a single-response form offers no fill-in.
  const ownFailed = Boolean(ownPage.error);
  const showFillIn = !(isSingle && (showOwnResponses || ownFailed));
  const formTitle = form.title?.trim() || t('formFillIn.untitled');

  return (
    <CalloutFormBox
      className={className}
      title={form.title ?? undefined}
      description={form.description ?? undefined}
      questionCount={questions.length}
      status={!published ? 'DRAFT' : isOpen ? undefined : 'CLOSED'}
      defaultCollapsed={form.settings.defaultCollapsed}
      onViewResponses={responses.canReadAll ? () => setReviewOpen(true) : undefined}
      responseCount={responses.all.total}
    >
      {ownUnavailable && <p className="text-body text-muted-foreground py-6 text-center">{t('tabs.unavailable')}</p>}
      {ownFailed && (
        <div className="flex flex-col items-center gap-3 py-6" role="alert">
          <p className="text-body text-muted-foreground text-center">{t('formResponses.ownLoadFailed')}</p>
          <Button
            variant="outline"
            size="sm"
            disabled={retryingOwn}
            aria-busy={retryingOwn || undefined}
            onClick={() => void retryOwn()}
          >
            {t('formResponses.retry')}
          </Button>
        </div>
      )}
      {showOwnResponses && (
        <CalloutFormOwnResponses
          responses={ownResponses}
          questions={questions}
          onWithdraw={id => void handleDelete(id, 'own')}
          withdrawing={deleting}
          onLoadEarlier={ownScoped && !ownPage.complete && earlierCursor ? () => void loadEarlier() : undefined}
          loadingEarlier={loadingEarlier}
          status={showFillIn ? undefined : !published ? 'DRAFT' : isOpen ? undefined : 'CLOSED'}
        />
      )}
      {showOwnResponses && showFillIn && <Separator />}
      {showFillIn && (
        <CalloutFormFillIn
          key={`fill-in-${fillInKey}`}
          questions={questions}
          visibility={visibility}
          spaceName={spaceName}
          state={isOpen ? 'OPEN' : 'CLOSED'}
          published={published}
          canSubmit={canSubmit}
          submitting={submitting || settling}
          errors={serverErrors}
          onSubmit={answers => void handleSubmit(answers)}
        />
      )}

      {/* The summary read (read-all, moderation, total) was refused: the form stays usable, the failure shows in place
          (upstream :225-228 shows formResponses.loadFailed for a failed responses read). */}
      {summaryError && <p className="text-caption text-muted-foreground">{t('formResponses.loadFailed')}</p>}
      {responses.canReadAll && (
        <FormResponsesReviewDialog
          // A change to the responses (a submission, a deletion) remounts the dialog so it reloads from page one.
          key={`review-${reviewRefreshKey}`}
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          formId={form.id}
          formTitle={formTitle}
          questions={questions}
          canModerate={responses.canModerate}
          onDelete={id => handleDelete(id, 'moderated')}
          deletedUserLabel={t('formResponses.deletedUser')}
        />
      )}
    </CalloutFormBox>
  );
}

type FormResponsesReviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formId: string;
  /** The Form title (or the generic "Form"), shown as the heading context of the review. */
  formTitle: string;
  questions: ReturnType<typeof mapFormQuestionsToViews>;
  canModerate: boolean;
  onDelete: (responseId: string) => Promise<void>;
  deletedUserLabel: string;
};

type LoadedPage = {
  responses: CalloutFormResponseModel[];
  hasNextPage: boolean;
  endCursor: string | undefined;
};

function FormResponsesReviewDialog({
  open,
  onOpenChange,
  formId,
  formTitle,
  questions,
  canModerate,
  onDelete,
  deletedUserLabel,
}: FormResponsesReviewDialogProps) {
  const { t } = useTranslation('crd-space');
  const [openResponseId, setOpenResponseId] = useState<string | null>(null);
  const [extraPages, setExtraPages] = useState<LoadedPage[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const { exportCsv, exporting } = useFormResponsesCsvExport({ formId, formTitle, questions });

  const { data, loading, error, fetchMore } = useCalloutFormResponsePageQuery({
    variables: { id: formId, first: RESPONSES_PAGE_SIZE },
    skip: !open,
    fetchPolicy: 'network-only',
  });

  const firstPage = data?.post?.responses;
  const loadedResponses: CalloutFormResponseModel[] = [
    ...(firstPage?.edges.map(edge => toFormResponse(edge.node)) ?? []),
    ...extraPages.flatMap(page => page.responses),
  ];
  const lastExtra = extraPages.length > 0 ? extraPages[extraPages.length - 1] : undefined;
  const hasMore = lastExtra ? lastExtra.hasNextPage : Boolean(firstPage?.pageInfo.hasNextPage);
  const cursor = lastExtra ? lastExtra.endCursor : (firstPage?.pageInfo.endCursor ?? undefined);

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await fetchMore({ variables: { id: formId, first: RESPONSES_PAGE_SIZE, after: cursor } });
      const page = result.data.post?.responses;
      if (!page) throw new Error('Form responses page returned no data');
      setExtraPages(pages => [
        ...pages,
        {
          responses: page.edges.map(edge => toFormResponse(edge.node)),
          hasNextPage: page.pageInfo.hasNextPage,
          endCursor: page.pageInfo.endCursor ?? undefined,
        },
      ]);
    } catch (err) {
      logError(new Error('Form responses page load failed', { cause: err as Error }));
    } finally {
      setLoadingMore(false);
    }
  };

  const responseViews = loadedResponses.map(mapFormResponseToView);
  const columns = deriveFormColumns(questions, responseViews);
  const openResponse = responseViews.find(response => response.id === openResponseId) ?? null;
  const total = firstPage?.totalCount ?? 0;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
          <div className="shrink-0 space-y-0.5">
            <p className="text-caption text-muted-foreground break-words">{formTitle}</p>
            <DialogTitle className="text-subsection-title">{t('formResponses.dialogTitle')}</DialogTitle>
          </div>
          <Separator className="shrink-0" />
          <div className="flex-1 min-h-0 overflow-y-auto">
            {error && !firstPage ? (
              <p className="text-body text-muted-foreground">{t('formResponses.loadFailed')}</p>
            ) : loading && !firstPage ? null : (
              <CalloutFormResponsesTable
                columns={columns}
                responses={responseViews}
                total={total}
                hasMore={hasMore}
                loadingMore={loadingMore}
                onLoadMore={() => void handleLoadMore()}
                canModerate={canModerate}
                onDelete={id => void onDelete(id)}
                onOpen={setOpenResponseId}
                deletedUserLabel={deletedUserLabel}
              />
            )}
          </div>
          {firstPage && (
            <div className="shrink-0 flex justify-end border-t pt-4">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={exporting || total === 0}
                aria-busy={exporting || undefined}
                onClick={() => void exportCsv()}
              >
                <Download className="size-4" aria-hidden="true" />
                {exporting ? t('formResponses.exporting') : t('formResponses.exportCsv')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <CalloutFormResponseDialog
        open={openResponse !== null}
        onOpenChange={next => {
          if (!next) setOpenResponseId(null);
        }}
        response={openResponse}
        formTitle={formTitle}
        columns={columns}
        canModerate={canModerate}
        onDelete={id => void onDelete(id)}
        deletedUserLabel={deletedUserLabel}
      />
    </>
  );
}
