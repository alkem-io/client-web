import { describe, expect, test } from 'vitest';
import type { CalloutFormValues } from '../hooks/useCrdCalloutForm';
import {
  clampFormValuesToRestrictions,
  restrictionsForPickedTemplate,
  VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS,
} from './calloutRestrictions';

describe('clampFormValuesToRestrictions', () => {
  test('returns values unchanged when no restrictions are supplied', () => {
    const values: Partial<CalloutFormValues> = { framingChip: 'whiteboard' as const, responseTypes: ['memo'] };
    expect(clampFormValuesToRestrictions(values, undefined)).toEqual(values);
  });

  test('VC preset: a disallowed template framing (whiteboard) is clamped to none', () => {
    const result = clampFormValuesToRestrictions({ framingChip: 'whiteboard' }, VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS);
    expect(result.framingChip).toBe('none');
  });

  test('VC preset: a disallowed template response type (memo/whiteboard) is clamped to none', () => {
    expect(
      clampFormValuesToRestrictions({ responseTypes: ['memo'] }, VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS)
        .responseTypes?.[0]
    ).toBeUndefined();
    expect(
      clampFormValuesToRestrictions({ responseTypes: ['whiteboard'] }, VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS)
        .responseTypes?.[0]
    ).toBeUndefined();
  });

  test('VC preset: an allowed response type (post / link) is preserved', () => {
    expect(
      clampFormValuesToRestrictions({ responseTypes: ['post'] }, VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS)
        .responseTypes?.[0]
    ).toBe('post');
    expect(
      clampFormValuesToRestrictions({ responseTypes: ['link'] }, VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS)
        .responseTypes?.[0]
    ).toBe('link');
  });

  test('VC preset: template comment flags are forced off', () => {
    const result = clampFormValuesToRestrictions(
      { framingCommentsEnabled: true, contributionCommentsEnabled: true },
      VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS
    );
    expect(result.framingCommentsEnabled).toBe(false);
    expect(result.contributionCommentsEnabled).toBe(false);
  });

  test('only the configured dimensions are clamped (partial restriction leaves others intact)', () => {
    const result = clampFormValuesToRestrictions(
      { framingChip: 'whiteboard', responseTypes: ['memo'], framingCommentsEnabled: true },
      { allowedResponseChips: ['post', 'link'] }
    );
    // framing + comments untouched; only the response type is clamped.
    expect(result.framingChip).toBe('whiteboard');
    expect(result.framingCommentsEnabled).toBe(true);
    expect(result.responseTypes?.[0]).toBeUndefined();
  });

  test('a restricted response subset keeps a masked source available for server-side copy', () => {
    const sourceTemplate = {
      id: 'template',
      maskedFraming: true,
      responseTypes: ['post', 'whiteboard'] as const,
    };
    const original = { ...sourceTemplate, responseTypes: [...sourceTemplate.responseTypes] };
    const clamped = clampFormValuesToRestrictions(
      { responseTypes: original.responseTypes, sourceTemplate: original },
      { allowedResponseChips: ['post'] }
    );
    expect(clamped.responseTypes).toEqual(['post']);
    expect(clamped.sourceTemplate).toEqual(original);
  });
});

describe('restrictionsForPickedTemplate', () => {
  // What the create dialog offers a non-admin in the default collaboration flow.
  const NON_ADMIN_FRAMINGS = ['whiteboard', 'memo', 'document', 'cta', 'image', 'poll'] as const;

  test('a non-admin picking a Form template never gets the Form framing', () => {
    const clamped = clampFormValuesToRestrictions(
      { framingChip: 'form', responseTypes: [] },
      restrictionsForPickedTemplate(undefined, [...NON_ADMIN_FRAMINGS])
    );
    expect(clamped.framingChip).toBe('none');
  });

  test('a non-admin keeps a Poll template framing', () => {
    const clamped = clampFormValuesToRestrictions(
      { framingChip: 'poll' },
      restrictionsForPickedTemplate(undefined, [...NON_ADMIN_FRAMINGS])
    );
    expect(clamped.framingChip).toBe('poll');
  });

  test('an admin keeps the Form framing', () => {
    const clamped = clampFormValuesToRestrictions(
      { framingChip: 'form' },
      restrictionsForPickedTemplate(undefined, [...NON_ADMIN_FRAMINGS, 'contributors', 'spaces', 'form'])
    );
    expect(clamped.framingChip).toBe('form');
  });

  test('keeps the caller restrictions and only replaces the framing allow-list', () => {
    expect(restrictionsForPickedTemplate(VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS, [])).toEqual(
      VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS
    );
    expect(restrictionsForPickedTemplate({ disableRichMedia: true }, ['poll'])).toEqual({
      disableRichMedia: true,
      allowedFramingChips: ['poll'],
    });
  });

  test('without an allow-list (edit mode) the restrictions pass through unchanged', () => {
    expect(restrictionsForPickedTemplate(undefined, undefined)).toBeUndefined();
    expect(restrictionsForPickedTemplate(VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS, undefined)).toBe(
      VC_KNOWLEDGE_BASE_CALLOUT_RESTRICTIONS
    );
  });
});
