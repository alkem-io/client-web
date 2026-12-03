import { ApolloError } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { usePollOptionManagement } from '@/domain/collaboration/poll/hooks/usePollOptionManagement';
import { formDefinitionChanged } from '@/main/crdPages/space/callout/calloutFormDefinitionMapper';
import { useCalloutFormDefinitionSave } from '@/main/crdPages/space/callout/useCalloutFormDefinitionSave';
import type { UseCrdCalloutFormResult } from '@/main/crdPages/space/hooks/useCrdCalloutForm';
import { applyPollOptionDiff } from '@/main/crdPages/space/hooks/useCrdCalloutPollOptionDiff';

/**
 * The parts of an edited Poll or Form callout template that `updateCallout` does not carry:
 * the Form definition (saved through `updateCalloutForm`) and the poll options (saved through
 * `updatePollOptions`; `updateCallout` only takes the poll title). Same paths as the live
 * Post editor. Each step rethrows on failure, so the template dialog stays open; the one message
 * is the Form's localized reason, or for the poll options the Apollo error handler's (the native
 * client has no global error link).
 */
export const useCalloutTemplateFramingSave = (form: UseCrdCalloutFormResult) => {
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  const { save } = useCalloutFormDefinitionSave();
  // A failed option save reports one message with the server's reason (savePollOptions).
  const pollMgmt = usePollOptionManagement({ pollId: form.values.editMeta?.pollId ?? '' });

  /** Run before `updateCallout`, so a rejected definition leaves the template untouched. */
  const saveFormDefinition = async () => {
    const { values, initialValues } = form;
    const formId = values.editMeta?.formId;
    if (values.framingChip !== 'form' || !formId || !formDefinitionChanged(values, initialValues)) return;
    const outcome = await save(formId, {
      title: values.formTitle,
      description: values.formDescription,
      questions: values.formQuestions,
      settings: values.formSettings,
    });
    if (!outcome.ok) {
      logError(new Error('Callout template form definition save failed', { cause: outcome.error as Error }));
      notify(outcome.message, 'error');
      throw outcome.error;
    }
  };

  const savePollOptions = async () => {
    const { values, initialValues } = form;
    if (values.framingChip !== 'poll' || !values.editMeta?.pollId) return;
    const before = initialValues.pollOptions.flatMap(option =>
      option.id ? [{ id: option.id, text: option.text }] : []
    );
    try {
      await applyPollOptionDiff(pollMgmt, before, values.pollOptions);
    } catch (err) {
      logError(new Error('Callout template poll option save failed', { cause: err as Error }));
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has
      // no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
      throw err;
    }
  };

  return { saveFormDefinition, savePollOptions };
};
