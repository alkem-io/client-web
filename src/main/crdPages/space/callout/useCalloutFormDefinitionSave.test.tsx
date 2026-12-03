import { ApolloError } from '@apollo/client';
import { renderHook } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFormOption, createFormQuestion, DEFAULT_FORM_SETTINGS } from '@/crd/forms/callout/formValues';
import { useCalloutFormDefinitionSave } from './useCalloutFormDefinitionSave';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

const updatePost = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useSettingsUpdateTemplatePostMutation: () => [updatePost],
}));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

beforeEach(() => {
  updatePost.mockReset();
});

describe('useCalloutFormDefinitionSave', () => {
  it('replaces the definition through updatePost responseDefaults and merges the settings into responsePolicy', async () => {
    updatePost.mockResolvedValue({ data: { updatePost: { node: { id: 'form-1' } } } });
    const { result } = renderHook(() => useCalloutFormDefinitionSave());

    const outcome = await result.current.save('form-1', {
      title: ' Survey ',
      description: '',
      questions: [
        createFormQuestion({
          id: 'q1',
          prompt: ' Pick ',
          type: 'SINGLE_CHOICE',
          options: [createFormOption('A', 'o1'), createFormOption(' B ')],
        }),
        createFormQuestion({ prompt: 'Why?', explanation: ' ', type: 'LONG_TEXT', options: [createFormOption('x')] }),
      ],
      settings: { visibility: 'MEMBERS', responseMode: 'SINGLE', state: 'CLOSED', defaultCollapsed: true },
    });

    expect(outcome).toEqual({ ok: true, form: undefined });
    const call = updatePost.mock.calls[0][0];
    expect(call.context).toEqual({ skipGlobalErrorHandler: true });
    const { id, responseDefaults, responsePolicy } = call.variables;
    expect(id).toBe('form-1');
    expect(responsePolicy).toEqual({ read: 'all', max_per_contributor: 1, accept_new: false });
    expect(responseDefaults).toMatchObject({ title: 'Survey', description: '', default_collapsed: true });
    const [choice, text] = responseDefaults.questions;
    expect(choice).toMatchObject({ id: 'q1', prompt: 'Pick', type: 'single_choice', required: false });
    expect(choice.options[0]).toEqual({ id: 'o1', label: 'A' });
    expect(choice.options[1].label).toBe('B');
    expect(choice.options[1].id).toMatch(UUID);
    expect(text.id).toMatch(UUID);
    expect(text).toMatchObject({ type: 'long_text', explanation: undefined, options: undefined });
  });

  it('maps admin visibility, multiple responses and an open form', async () => {
    updatePost.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useCalloutFormDefinitionSave());

    await result.current.save('form-1', {
      title: '',
      description: '',
      questions: [createFormQuestion({ prompt: 'x' })],
      settings: { ...DEFAULT_FORM_SETTINGS, visibility: 'ADMINS', responseMode: 'MULTIPLE', state: 'OPEN' },
    });

    expect(updatePost.mock.calls[0][0].variables.responsePolicy).toEqual({
      read: 'admins',
      max_per_contributor: null,
      accept_new: true,
    });
  });

  it("returns a rejection with the server's reason instead of throwing", async () => {
    updatePost.mockRejectedValue(
      new ApolloError({ graphQLErrors: [new GraphQLError('The form is archived', { extensions: { code: 'X' } })] })
    );
    const { result } = renderHook(() => useCalloutFormDefinitionSave());

    const outcome = await result.current.save('form-1', {
      title: '',
      description: '',
      questions: [createFormQuestion({ prompt: 'x' })],
      settings: DEFAULT_FORM_SETTINGS,
    });

    expect(outcome).toMatchObject({ ok: false, code: undefined });
    expect(outcome.ok === false && outcome.message).toContain('The form is archived');
  });

  it('a network error falls back to the generic message', async () => {
    updatePost.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useCalloutFormDefinitionSave());

    const outcome = await result.current.save('form-1', {
      title: '',
      description: '',
      questions: [createFormQuestion({ prompt: 'x' })],
      settings: DEFAULT_FORM_SETTINGS,
    });

    expect(outcome).toMatchObject({ ok: false, code: undefined, message: 'formForm.errors.saveFailed' });
  });
});
