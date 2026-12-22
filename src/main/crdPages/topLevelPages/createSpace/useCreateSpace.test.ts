import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NAMEID_MAX_LENGTH } from '@/core/ui/forms/validator/nameIdValidator';
import createNameId from '@/core/utils/nameId/createNameId';

// The Create Space slug field auto-derives its `nameID` with the canonical
// `createNameId` helper (the same routine the server uses), replicating the MUI
// `NameIdField`. These cases pin the behavior the dialog relies on.
describe('Create Space slug derivation (createNameId)', () => {
  it('lowercases and strips spaces (no hyphenation between words)', () => {
    expect(createNameId('Climate Innovation Hub')).toBe('climateinnovationhub');
  });

  it('folds accented characters to their base letters', () => {
    expect(createNameId('Café Münch')).toBe('cafemunch');
  });

  it('keeps existing hyphens and digits', () => {
    expect(createNameId('my-space-2026')).toBe('my-space-2026');
  });

  it('removes punctuation and other disallowed characters', () => {
    expect(createNameId('Hello, World! & Co.')).toBe('helloworldco');
  });

  it('is always lowercase', () => {
    expect(createNameId('UPPER Case Name')).toBe(createNameId('UPPER Case Name').toLowerCase());
  });

  it('produces output matching the nameId format rule [a-z0-9-]', () => {
    expect(createNameId('My Awesome Space!')).toMatch(/^[a-z0-9-]*$/);
  });

  it(`caps the slug at NAMEID_MAX_LENGTH (${NAMEID_MAX_LENGTH}) characters`, () => {
    expect(createNameId('a'.repeat(NAMEID_MAX_LENGTH + 20)).length).toBeLessThanOrEqual(NAMEID_MAX_LENGTH);
  });

  it('returns an empty string when no allowed characters remain', () => {
    expect(createNameId('!!!   ')).toBe('');
  });
});

// ---- useCreateSpace hook ----
// The hook is the only GraphQL<->props seam; its domain/Apollo dependencies are
// mocked so the tests exercise the hook's own logic (slug lock, plan gating,
// crop alt-text capture, submit mapping) in isolation.

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const CONSTRAINTS = {
  aspectRatio: 3,
  maxWidth: 1920,
  maxHeight: 640,
  minWidth: 384,
  minHeight: 128,
  allowedTypes: ['image/png'],
};
vi.mock('@/domain/common/visual/v2/useVisualConstraints', () => ({
  useVisualConstraints: () => ({ constraintsFor: () => CONSTRAINTS }),
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));

const navigateMock = vi.fn();
vi.mock('@/core/routing/useNavigate', () => ({ default: () => navigateMock }));

const notifyMock = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notifyMock }));

const infoMock = vi.fn();
vi.mock('@/core/logging/sentry/log', () => ({
  error: vi.fn(),
  info: (...args: unknown[]) => infoMock(...args),
  TagCategoryValues: { SPACE_CREATION: 'SPACE_CREATION' },
}));

const addSpaceWelcomeCacheMock = vi.fn();
vi.mock('@/domain/space/components/CreateSpace/utils', () => ({
  addSpaceWelcomeCache: (id: string) => addSpaceWelcomeCacheMock(id),
}));

const createSpaceMock = vi.fn();
vi.mock('@/domain/space/components/CreateSpace/hooks/useSpaceCreation/useSpaceCreation', async importOriginal => ({
  ...(await importOriginal<object>()),
  useSpaceCreation: () => ({ createSpace: createSpaceMock, loading: false }),
}));

let availablePlans: { id: string }[] = [{ id: 'plan-1' }];
vi.mock('@/domain/space/components/CreateSpace/hooks/spacePlans/useSpacePlans', () => ({
  useSpacePlans: () => ({ availablePlans, loading: false }),
}));

let pickerSelectedId: string | null = null;
const clearSelectionMock = vi.fn();
const fetchSpaceTemplateMock = vi.fn();
const pickerArgs: unknown[] = [];
vi.mock('@/main/crdPages/templates/spaceTemplates/useSpaceTemplatePicker', () => ({
  useSpaceTemplatePicker: (args: unknown) => {
    pickerArgs.push(args);
    return {
      selectedTemplateId: pickerSelectedId,
      pickerProps: {},
      openPicker: vi.fn(),
      clearSelection: clearSelectionMock,
      fetchSpaceTemplate: fetchSpaceTemplateMock,
    };
  },
}));

import { useCreateSpace } from './useCreateSpace';

const ACCOUNT_ID = 'account-1';

describe('useCreateSpace', () => {
  beforeEach(() => {
    availablePlans = [{ id: 'plan-1' }];
    createSpaceMock.mockReset();
    navigateMock.mockReset();
    notifyMock.mockReset();
    infoMock.mockReset();
    addSpaceWelcomeCacheMock.mockReset();
    clearSelectionMock.mockReset();
    fetchSpaceTemplateMock.mockReset();
    pickerArgs.length = 0;
    pickerSelectedId = null;
  });

  afterEach(() => vi.clearAllMocks());

  const setup = (onClose = vi.fn(), onSpaceCreated?: (s: unknown) => void) =>
    renderHook(() =>
      useCreateSpace({ open: true, account: { id: ACCOUNT_ID, canCreate: [] }, onClose, onSpaceCreated } as never)
    );

  it('auto-derives the slug from the name until the user edits it', () => {
    const { result } = setup();
    act(() => result.current.onChange({ displayName: 'Climate Innovation Hub' }));
    expect(result.current.values.nameId).toBe('climateinnovationhub');
  });

  it('locks the slug once the user edits it, so later name changes leave it alone', () => {
    const { result } = setup();
    act(() => result.current.onChange({ nameId: 'my-custom-slug' }));
    act(() => result.current.onChange({ displayName: 'A Totally Different Name' }));
    expect(result.current.values.nameId).toBe('my-custom-slug');
  });

  it('blocks submission and reports no available plan when the account has none', () => {
    availablePlans = [];
    const { result } = setup();
    act(() => result.current.onChange({ displayName: 'Valid Name', acceptedTerms: true }));
    expect(result.current.noPlanAvailable).toBe(true);
    expect(result.current.canSubmit).toBe(false);
  });

  it('enables submit only for a valid, terms-accepted form with an available plan', () => {
    const { result } = setup();
    expect(result.current.canSubmit).toBe(false); // empty form
    act(() => result.current.onChange({ displayName: 'Valid Name' }));
    expect(result.current.canSubmit).toBe(false); // terms not accepted
    act(() => result.current.onChange({ acceptedTerms: true }));
    expect(result.current.canSubmit).toBe(true);
  });

  it('routes a freshly picked banner image through the crop dialog and captures its alt text', () => {
    const { result } = setup();
    const picked = new File(['x'], 'banner.png', { type: 'image/png' });
    act(() => result.current.onChange({ bannerFile: picked }));
    // The raw pick does not land in form state — it opens the crop dialog instead.
    expect(result.current.values.bannerFile).toBeNull();
    expect(result.current.pendingCrop?.key).toBe('bannerFile');

    const cropped = new File(['y'], 'banner-cropped.png', { type: 'image/png' });
    act(() => result.current.onCropComplete(cropped, 'A blue banner'));
    expect(result.current.values.bannerFile).toBe(cropped);
    expect(result.current.pendingCrop).toBeNull();
  });

  it('maps trimmed values, the license plan, and cropped visual alt text into createSpace, then navigates', async () => {
    createSpaceMock.mockResolvedValue({ id: 'space-1', url: '/space/climate', omissions: [] });
    const onClose = vi.fn();
    const { result } = setup(onClose);

    act(() => result.current.onChange({ displayName: '  Climate Hub  ', tagline: '  Tagline  ', acceptedTerms: true }));
    const picked = new File(['x'], 'banner.png', { type: 'image/png' });
    act(() => result.current.onChange({ bannerFile: picked }));
    const cropped = new File(['y'], 'banner-cropped.png', { type: 'image/png' });
    act(() => result.current.onCropComplete(cropped, 'A blue banner'));

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(createSpaceMock).toHaveBeenCalledTimes(1);
    const arg = createSpaceMock.mock.calls[0][0];
    expect(arg.accountId).toBe(ACCOUNT_ID);
    expect(arg.planId).toBe('plan-1');
    expect(arg.nameId).toBe('climatehub');
    expect(arg.profile.displayName).toBe('Climate Hub');
    expect(arg.profile.tagline).toBe('Tagline');
    expect(arg.addTutorialCallouts).toBe(false);
    expect(arg.spaceTemplateId).toBeUndefined();
    expect(arg.visuals).toEqual({ banner: { file: cropped, altText: 'A blue banner' }, card: undefined });
    expect(addSpaceWelcomeCacheMock).toHaveBeenCalledWith('space-1');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith('/space/climate');
  });

  // Regression: Space templates were rejected unless their innovation flow had
  // exactly four phases, so a template with more phases could not seed a Space
  // at all. Any phase count must now be applied, matching subspace creation.
  describe('applying a Space template', () => {
    const TEMPLATE_ID = 'template-1';

    const phases = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Phase ${i + 1}` }));

    const fetched = (phaseCount: number) => ({
      content: { type: 'space', phases: phases(phaseCount) },
      prefill: {
        templateName: 'Six Phase Template',
        displayName: 'Climate Journey',
        tagline: 'From idea to impact',
        description: 'A six-phase journey.',
        tags: ['climate'],
      },
    });

    /** Opens the dialog, then picks a template whose flow has `phaseCount` phases. */
    const pickTemplate = async (phaseCount: number) => {
      fetchSpaceTemplateMock.mockResolvedValue(fetched(phaseCount));
      const rendered = setup();
      // The open transition resets the form (and invalidates in-flight fetches),
      // so the selection is made on the already-open dialog, as a user would.
      clearSelectionMock.mockReset();

      pickerSelectedId = TEMPLATE_ID;
      await act(async () => {
        rendered.rerender();
        await Promise.resolve();
      });
      return rendered;
    };

    it.each([1, 4, 6, 9])('applies a template whose innovation flow has %i phases', async phaseCount => {
      const { result } = await pickTemplate(phaseCount);

      expect(result.current.values.spaceTemplateId).toBe(TEMPLATE_ID);
      expect(result.current.selectedTemplateName).toBe('Six Phase Template');
      expect(result.current.selectedTemplateContent).toEqual({ type: 'space', phases: phases(phaseCount) });
      // The pick is neither rejected nor warned about, whatever the flow length.
      expect(clearSelectionMock).not.toHaveBeenCalled();
      expect(notifyMock).not.toHaveBeenCalled();
    });

    it('pre-fills the form from a template with more than four phases', async () => {
      const { result } = await pickTemplate(6);

      expect(result.current.values.displayName).toBe('Climate Journey');
      expect(result.current.values.nameId).toBe('climatejourney');
      expect(result.current.values.tagline).toBe('From idea to impact');
      expect(result.current.values.description).toBe('A six-phase journey.');
      expect(result.current.values.tags).toEqual(['climate']);
    });
  });

  it('asks the picker for the account and platform sources only (item9: no L0 space source)', () => {
    setup();
    expect(pickerArgs[0]).toEqual({ accountId: ACCOUNT_ID });
  });

  it('holds no template when the template read fails, so nothing unpreviewed is submitted', async () => {
    fetchSpaceTemplateMock.mockRejectedValue(new Error('read failed'));
    // The real picker's clearSelection empties its selection.
    clearSelectionMock.mockImplementation(() => {
      pickerSelectedId = null;
    });
    const rendered = setup();
    pickerSelectedId = 'template-1';
    await act(async () => {
      rendered.rerender();
      await Promise.resolve();
    });
    expect(rendered.result.current.values.spaceTemplateId).toBe('');
    expect(rendered.result.current.selectedTemplateName).toBeUndefined();
    expect(clearSelectionMock).toHaveBeenCalled();
  });

  it('keeps the dialog open (no navigation) when the create mutation rejects', async () => {
    createSpaceMock.mockRejectedValue(new Error('server boom'));
    const onClose = vi.fn();
    const { result } = setup(onClose);

    act(() => result.current.onChange({ displayName: 'Climate Hub', acceptedTerms: true }));
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  const refusal = (code: string) =>
    new ApolloError({ graphQLErrors: [{ message: 'conflict', path: ['createSpace'], extensions: { code } }] });

  it('shows a taken URL on the URL field, keeping the dialog open and the input intact', async () => {
    createSpaceMock.mockRejectedValue(refusal('HANDLE_TAKEN'));
    const onClose = vi.fn();
    const { result } = setup(onClose);

    act(() => result.current.onChange({ displayName: 'Climate Hub', acceptedTerms: true }));
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.errors.nameId).toBe('apollo.errors.userMessages.validation.handleTaken');
    expect(result.current.values.displayName).toBe('Climate Hub');
    expect(result.current.values.nameId).toBe('climatehub');
    expect(onClose).not.toHaveBeenCalled();
    expect(notifyMock).not.toHaveBeenCalled();

    // Editing the URL clears the message, as for any other field error.
    act(() => result.current.onChange({ nameId: 'climatehub-2' }));
    expect(result.current.errors.nameId).toBeUndefined();
  });

  it('clears the taken-URL message when a name edit writes a different URL, and keeps it when the URL stays', async () => {
    createSpaceMock.mockRejectedValue(refusal('HANDLE_TAKEN'));
    const { result } = setup();

    act(() => result.current.onChange({ displayName: 'Climate Hub', acceptedTerms: true }));
    await act(async () => {
      await result.current.onSubmit();
    });

    act(() => result.current.onChange({ displayName: 'CLIMATE HUB' }));
    expect(result.current.values.nameId).toBe('climatehub');
    expect(result.current.errors.nameId).toBe('apollo.errors.userMessages.validation.handleTaken');

    act(() => result.current.onChange({ displayName: 'Ocean Hub' }));
    expect(result.current.values.nameId).toBe('oceanhub');
    expect(result.current.errors.nameId).toBeUndefined();
  });

  it('puts nothing on the URL field for any other conflict', async () => {
    createSpaceMock.mockRejectedValue(refusal('CONFLICT'));
    const { result } = setup();

    act(() => result.current.onChange({ displayName: 'Climate Hub', acceptedTerms: true }));
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.errors.nameId).toBeUndefined();
  });
});
