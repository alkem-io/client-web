import { describe, expect, it } from 'vitest';
import { computeEngineCardVisibility, modelIdFor, modelSelectionFor, OPENAI_MODEL_OPTIONS } from '../vcSettingsMapper';

/**
 * Decision #17 truth table — the orchestrator MUST emit each card
 * conditionally on the engine + BoK type.
 */
describe('computeEngineCardVisibility (Decision #17 engine truth table)', () => {
  it('always shows Visibility (no condition — verified by integration)', () => {
    // Visibility is always rendered by the orchestrator; this function only
    // governs the conditional cards. Sentinel test for the contract.
    const res = computeEngineCardVisibility({ engine: 'alkemio', bodyOfKnowledgeType: undefined });
    expect(res).toEqual({
      showBodyOfKnowledge: false,
      showPrompt: false,
      showExternalConfig: false,
    });
  });

  it('shows BoK card when bodyOfKnowledgeType is AlkemioSpace', () => {
    expect(
      computeEngineCardVisibility({ engine: 'expert', bodyOfKnowledgeType: 'alkemioSpace' }).showBodyOfKnowledge
    ).toBe(true);
  });

  it('shows BoK card when bodyOfKnowledgeType is AlkemioKnowledgeBase', () => {
    expect(
      computeEngineCardVisibility({
        engine: 'expert',
        bodyOfKnowledgeType: 'alkemioKnowledgeBase',
      }).showBodyOfKnowledge
    ).toBe(true);
  });

  it('shows BoK card when engine is Guidance even with no BoK type', () => {
    expect(
      computeEngineCardVisibility({ engine: 'guidance', bodyOfKnowledgeType: undefined }).showBodyOfKnowledge
    ).toBe(true);
  });

  it('shows Prompt card for GenericOpenai and LibraFlow', () => {
    expect(computeEngineCardVisibility({ engine: 'genericOpenai', bodyOfKnowledgeType: undefined }).showPrompt).toBe(
      true
    );
    expect(computeEngineCardVisibility({ engine: 'libraFlow', bodyOfKnowledgeType: undefined }).showPrompt).toBe(true);
  });

  it('shows assistant instructions and hides Prompt for expert', () => {
    expect(computeEngineCardVisibility({ engine: 'expert', bodyOfKnowledgeType: undefined }).showPrompt).toBe(false);
    expect(computeEngineCardVisibility({ engine: 'openaiAssistant', bodyOfKnowledgeType: undefined }).showPrompt).toBe(
      true
    );
  });

  it('shows ExternalConfig for LibraFlow, OpenaiAssistant, GenericOpenai', () => {
    for (const engine of ['libraFlow', 'openaiAssistant', 'genericOpenai'] as const) {
      expect(computeEngineCardVisibility({ engine, bodyOfKnowledgeType: undefined }).showExternalConfig).toBe(true);
    }
  });

  it('hides ExternalConfig for engines without external config', () => {
    for (const engine of ['alkemio', 'expert', 'guidance'] as const) {
      expect(computeEngineCardVisibility({ engine, bodyOfKnowledgeType: undefined }).showExternalConfig).toBe(false);
    }
  });

  it('engine undefined → all conditional cards hidden', () => {
    expect(
      computeEngineCardVisibility({
        engine: undefined,
        bodyOfKnowledgeType: undefined,
      })
    ).toEqual({
      showBodyOfKnowledge: false,
      showPrompt: false,
      showExternalConfig: false,
    });
  });
});

it('offers provider API identifiers instead of legacy enum names', () => {
  expect(OPENAI_MODEL_OPTIONS).toContain('gpt-5.4-mini');
  expect(OPENAI_MODEL_OPTIONS.every(option => !option.includes('_'))).toBe(true);
});

it('offers the current models, newest first', () => {
  expect(OPENAI_MODEL_OPTIONS).toEqual([
    'gpt-6.3-astra',
    'gpt-6.2-sol',
    'gpt-6.1-terra',
    'gpt-6-luna',
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.4-nano',
  ]);
});

describe('model selection', () => {
  it('selects an offered model by its id', () => {
    expect(modelSelectionFor('gpt-6.2-sol')).toEqual({ choice: 'gpt-6.2-sol', customModel: '' });
    expect(modelIdFor({ choice: 'gpt-6.2-sol', customModel: '' })).toBe('gpt-6.2-sol');
  });

  it('shows a stored id that is not offered in the Other field, and stores it unchanged', () => {
    expect(modelSelectionFor('ft:gpt-4o:acme_v2')).toEqual({ choice: 'other', customModel: 'ft:gpt-4o:acme_v2' });
    expect(modelIdFor({ choice: 'other', customModel: '  ft:gpt-4o:acme_v2 ' })).toBe('ft:gpt-4o:acme_v2');
  });

  it('shows a stored legacy enum name as its provider id', () => {
    expect(modelSelectionFor('GPT_5_4_MINI')).toEqual({ choice: 'gpt-5.4-mini', customModel: '' });
    expect(modelSelectionFor('O3_MINI')).toEqual({ choice: 'other', customModel: 'o3-mini' });
  });

  it('stores no model for the provider default', () => {
    expect(modelSelectionFor(null)).toEqual({ choice: 'provider-default', customModel: '' });
    expect(modelSelectionFor(undefined)).toEqual({ choice: 'provider-default', customModel: '' });
    expect(modelIdFor({ choice: 'provider-default', customModel: 'ignored' })).toBeNull();
  });

  it.each(['', '   ', 'gpt 5', 'gpt/5', 'gpt-5?', 'é-model', 'x'.repeat(65)])('refuses the typed id %j', typed => {
    expect(modelIdFor({ choice: 'other', customModel: typed })).toBeUndefined();
  });

  it('accepts a typed id of 64 characters', () => {
    expect(modelIdFor({ choice: 'other', customModel: 'm'.repeat(64) })).toBe('m'.repeat(64));
  });
});
