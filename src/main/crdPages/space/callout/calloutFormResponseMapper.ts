import type { CalloutFormQuestionType } from '@/core/apollo/generated/graphql-schema';
import type { ActorIdentityFragment } from '@/core/apollo/generated-v2/graphql-schema';
import type { FormQuestionView, FormResponseView } from '@/crd/components/callout/calloutFormTypes';
import type { FormQuestionKind } from '@/crd/forms/callout/types';
import type {
  CalloutFormAnswerModel,
  CalloutFormDetailsModel,
  CalloutFormResponseModel,
} from '@/domain/collaboration/callout-form/models/CalloutFormModels';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

/** Pure mappers from the Form models to the plain view types of the CRD response surfaces. */

/** A form response row: a child post of the form, from the page's space tree or a CalloutFormResponsePage. */
type FormResponseRow = {
  id: string;
  createdAt: string;
  author?: ActorIdentityFragment | null;
  content?: object | null;
};

/** 021 D11: one submitted response (its immutable answers snapshot) in the legacy response model. */
export const toFormResponse = ({ id, createdAt, author, content }: FormResponseRow): CalloutFormResponseModel => ({
  id,
  createdDate: new Date(createdAt),
  createdBy: author && {
    id: author.id,
    profile: author.about && {
      id: author.id,
      displayName: author.about.displayName ?? '',
      url: author.url ?? '',
      avatar: aboutImage(author.about, 'avatar'),
    },
  },
  answers: ((content && 'answers' in content ? content.answers : []) as CalloutFormAnswerModel[]).map(answer => ({
    ...answer,
    type: answer.type.toUpperCase() as CalloutFormQuestionType,
  })),
});

export const mapFormQuestionsToViews = (form: CalloutFormDetailsModel): FormQuestionView[] =>
  form.questions.map(question => ({
    id: question.id,
    prompt: question.prompt,
    explanation: question.explanation ?? undefined,
    type: question.type as FormQuestionKind,
    required: question.required,
    options: (question.options ?? []).map(option => ({ id: option.id, label: option.label })),
  }));

export const mapFormResponseToView = (response: CalloutFormResponseModel): FormResponseView => {
  const profile = response.createdBy?.profile;
  return {
    id: response.id,
    createdDate: response.createdDate,
    respondent: response.createdBy
      ? {
          id: response.createdBy.id,
          name: profile?.displayName ?? '',
          avatarUrl: profile?.avatar?.uri,
          profileUrl: profile?.url,
        }
      : null,
    answers: response.answers.map(answer => ({
      questionID: answer.questionID,
      prompt: answer.prompt,
      type: answer.type as FormQuestionKind,
      text: answer.text ?? undefined,
      selectedLabels: (answer.selectedOptions ?? []).map(option => option.label),
    })),
  };
};
