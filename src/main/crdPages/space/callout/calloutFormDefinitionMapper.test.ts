import { describe, expect, it } from 'vitest';
import {
  CalloutFormQuestionType,
  CalloutFormResponseMode,
  CalloutFormResponseVisibility,
  CalloutFormState,
} from '@/core/apollo/generated/graphql-schema';
import type { FormQuestionValue, FormSettingsValue } from '@/crd/forms/callout/types';
import type { CalloutFormDetailsModel } from '@/domain/collaboration/callout-form/models/CalloutFormModels';
import {
  formHeaderFromServer,
  formQuestionsFromServer,
  formSettingsFromServer,
  mapFormValuesToCreateInput,
} from './calloutFormDefinitionMapper';

const form: CalloutFormDetailsModel = {
  id: 'form-1',
  title: 'Q4 planning',
  description: null,
  questions: [
    {
      id: 'q1',
      prompt: 'Pick',
      explanation: null,
      type: CalloutFormQuestionType.SingleChoice,
      required: true,
      options: [
        { id: 'o1', label: 'A' },
        { id: 'o2', label: 'B' },
      ],
    },
    { id: 'q2', prompt: 'Why', explanation: 'Tell us', type: CalloutFormQuestionType.LongText, required: false },
  ],
  settings: {
    visibility: CalloutFormResponseVisibility.Members,
    responseMode: CalloutFormResponseMode.Multiple,
    state: CalloutFormState.Closed,
    defaultCollapsed: true,
  },
};

const definition = (
  questions: FormQuestionValue[],
  settings: FormSettingsValue,
  header: { title?: string; description?: string } = {}
) => ({ title: header.title ?? '', description: header.description ?? '', questions, settings });

describe('calloutFormDefinitionMapper', () => {
  it('maps the server definition to builder values with ids preserved', () => {
    const questions = formQuestionsFromServer(form);
    const settings = formSettingsFromServer(form.settings);

    expect(settings).toEqual({
      visibility: 'MEMBERS',
      responseMode: 'MULTIPLE',
      state: 'CLOSED',
      defaultCollapsed: true,
    });
    expect(questions[0]).toMatchObject({ id: 'q1', key: 'q1', explanation: '', type: 'SINGLE_CHOICE', required: true });
    expect(questions[0].options.map(o => o.id)).toEqual(['o1', 'o2']);
  });

  it('maps the server title and description: null maps to an empty string', () => {
    const header = formHeaderFromServer(form);
    expect(header).toEqual({ formTitle: 'Q4 planning', formDescription: '' });
    expect(formHeaderFromServer({ title: undefined, description: 'Tell us' })).toEqual({
      formTitle: '',
      formDescription: 'Tell us',
    });
  });

  it('create sends the trimmed title and description and leaves out empty ones', () => {
    const settings = formSettingsFromServer(form.settings);
    const withHeader = mapFormValuesToCreateInput(
      definition(formQuestionsFromServer(form), settings, { title: '  Survey ', description: ' About us\n ' })
    );
    expect(withHeader).toMatchObject({
      title: 'Survey',
      description: 'About us',
      settings: { defaultCollapsed: true },
    });

    const without = mapFormValuesToCreateInput(definition(formQuestionsFromServer(form), settings, { title: '  ' }));
    expect(without.title).toBeUndefined();
    expect(without.description).toBeUndefined();
  });
});
