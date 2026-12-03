import { useTranslation } from 'react-i18next';
import { useSettingsUpdateTemplatePostMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { isChoiceKind } from '@/crd/forms/callout/formValues';
import type { CalloutFormDetailsModel } from '@/domain/collaboration/callout-form/models/CalloutFormModels';
import type { CalloutFormErrorCodeValue } from '@/domain/collaboration/callout-form/utils/calloutFormErrors';
import type { FormDefinitionValue } from './calloutFormDefinitionMapper';

export type FormDefinitionSaveResult =
  | { ok: true; form: CalloutFormDetailsModel | undefined }
  | { ok: false; code: CalloutFormErrorCodeValue | undefined; error: unknown; message: string };

/**
 * Saves a Form's title, description, questions and settings on its post (the form id is the post id) through updatePost
 * (posts.graphql:81). responseDefaults replaces the whole definition (schema post_kind form_response_defaults,
 * kind.NormalizePostResponseDefaults), so `initial` is not needed; responsePolicy merges read / max_per_contributor /
 * accept_new into the stored policy (entity_type post.response_policy). The server mints no question or option ids, so
 * a new one gets a UUID here. Failures are returned, not thrown, so the caller keeps its dialog open and shows `message`.
 */
export const useCalloutFormDefinitionSave = () => {
  const { t } = useTranslation('crd-space');
  const serverErrorMessage = useServerErrorMessage();
  const [updatePost] = useSettingsUpdateTemplatePostMutation();

  const save = async (
    formId: string,
    { title, description, questions, settings }: FormDefinitionValue
  ): Promise<FormDefinitionSaveResult> => {
    try {
      await updatePost({
        variables: {
          id: formId,
          responseDefaults: {
            title: title.trim(),
            description: description.trim(),
            default_collapsed: settings.defaultCollapsed,
            questions: questions.map(question => ({
              id: question.id ?? crypto.randomUUID(),
              prompt: question.prompt.trim(),
              explanation: question.explanation.trim() || undefined,
              type: question.type.toLowerCase(),
              required: question.required,
              // Text kinds carry no options even if the author switched the kind after adding some.
              options: isChoiceKind(question.type)
                ? question.options.map(option => ({ id: option.id ?? crypto.randomUUID(), label: option.label.trim() }))
                : undefined,
            })),
          },
          responsePolicy: {
            read: settings.visibility === 'MEMBERS' ? 'all' : 'admins',
            max_per_contributor: settings.responseMode === 'SINGLE' ? 1 : null,
            accept_new: settings.state === 'OPEN',
          },
        },
        context: OWN_ERROR_HANDLING,
      });
      return { ok: true, form: undefined };
    } catch (error) {
      return { ok: false, code: undefined, error, message: serverErrorMessage(error, t('formForm.errors.saveFailed')) };
    }
  };

  return { save };
};
