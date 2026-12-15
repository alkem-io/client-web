import { describe, expect, it } from 'vitest';
import { computeEngineCardVisibility, OPENAI_MODEL_OPTIONS } from '../vcSettingsMapper';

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
  expect(OPENAI_MODEL_OPTIONS).toContainEqual({ value: 'gpt-5.4-mini', label: 'gpt-5.4-mini' });
  expect(OPENAI_MODEL_OPTIONS.every(option => !option.value.includes('_'))).toBe(true);
});

it('offers only current models for new selections', () => {
  expect(OPENAI_MODEL_OPTIONS.map(option => option.value)).toEqual(['gpt-5.4-mini', 'gpt-5.4', 'gpt-5.4-nano']);
});
