import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const sortOrderOptions = vi.fn();
const gate = vi.hoisted(() => ({ canSaveAsTemplate: true, entitledToSaveAsTemplate: true }));
const menuVisibility = vi.hoisted(() => vi.fn((_input: { canBeSavedAsTemplate: boolean }) => ({})));

vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useCalloutContentLazyQuery: () => [vi.fn()],
  useCalloutContributionsSortOrderQuery: () => ({ data: undefined, loading: false }),
  useCalloutFormResponsesQuery: () => ({ data: undefined }),
  useSpaceTemplatesManagerQuery: () => ({ data: undefined }),
  useUpdateContributionsSortOrderMutation: (options: unknown) => {
    sortOrderOptions(options);
    return [vi.fn(), { loading: false }];
  },
}));
vi.mock('@/domain/collaboration/callout/utils/useCalloutManager', () => ({
  useCalloutManager: () => ({ changeCalloutVisibility: vi.fn(), deleteCallout: vi.fn() }),
}));
vi.mock('@/domain/space/context/useSpace', () => ({ useSpace: () => ({ space: { levelZeroSpaceId: 'space-1' } }) }));
vi.mock('@/domain/space/hooks/useSpacePermissionsAndEntitlements', () => ({
  default: () => ({
    permissions: { canSaveAsTemplate: gate.canSaveAsTemplate },
    entitlements: { entitledToSaveAsTemplate: gate.entitledToSaveAsTemplate },
    loading: false,
  }),
}));
vi.mock('@/main/crdPages/templates/useSaveAsTemplate', () => ({
  useSaveAsTemplate: () => ({ openSaveAs: vi.fn(), form: {} }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/logging/sentry/log', () => ({ error: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./deriveCalloutMenuVisibility', () => ({ deriveCalloutMenuVisibility: menuVisibility }));
vi.mock('./dataMappers/mapCalloutToDeletionSummary', () => ({ mapCalloutToDeletionSummary: () => ({}) }));
vi.mock('@/crd/components/callout/CalloutContextMenu', () => ({ CalloutContextMenu: () => null }));
vi.mock('@/crd/components/callout/CalloutContributionsSortDialog', () => ({
  CalloutContributionsSortDialog: () => null,
}));
vi.mock('@/crd/components/callout/CalloutVisibilityChangeDialog', () => ({
  CalloutVisibilityChangeDialog: () => null,
}));
vi.mock('@/crd/components/dialogs/DeleteCalloutDialog', () => ({ DeleteCalloutDialog: () => null }));
vi.mock('@/crd/components/templates/TemplateFormDialog', () => ({ TemplateFormDialog: () => null }));
vi.mock('./CalloutEditConnector', () => ({ CalloutEditConnector: () => null }));
vi.mock('./CollaboraFramingReplaceConnector', () => ({ CollaboraFramingReplaceConnector: () => null }));
vi.mock('./TaskBoardColumnsConnector', () => ({ TaskBoardColumnsConnector: () => null }));

import { CalloutSettingsConnector } from './CalloutSettingsConnector';

describe('CalloutSettingsConnector', () => {
  it("leaves a refused contribution sort to the global error handler, which shows the server's reason", () => {
    const callout = {
      id: 'callout-1',
      framing: { profile: { displayName: 'Callout' } },
      settings: { visibility: 'PUBLISHED', contribution: { enabled: true } },
      contributions: [],
    };
    render(<CalloutSettingsConnector callout={callout as never} />);

    expect(sortOrderOptions.mock.calls[0][0]).toBeUndefined();
  });
});

// Upstream useCalloutDetails.test.ts:51-79, at the gate's new place: Save as template follows the space's permission
// and its entitlement, whatever the framing.
describe('CalloutSettingsConnector — save as template', () => {
  const renderWith = (framingType: string) => {
    menuVisibility.mockClear();
    render(
      <CalloutSettingsConnector
        callout={
          {
            id: 'callout-1',
            framing: { type: framingType, profile: { displayName: 'Callout' } },
            settings: { visibility: 'PUBLISHED', contribution: { enabled: true } },
            contributions: [],
          } as never
        }
      />
    );
    return menuVisibility.mock.calls.at(-1)?.[0].canBeSavedAsTemplate;
  };

  it.each(['POLL', 'FORM', 'NONE'])('offers it for a %s post when the space allows it', framingType => {
    gate.canSaveAsTemplate = true;
    gate.entitledToSaveAsTemplate = true;
    expect(renderWith(framingType)).toBe(true);
  });

  it.each(['POLL', 'FORM'])('follows the space permission for a %s post: no permission, no offer', framingType => {
    gate.canSaveAsTemplate = false;
    gate.entitledToSaveAsTemplate = true;
    expect(renderWith(framingType)).toBe(false);
  });

  it('follows the entitlement for a form post', () => {
    gate.canSaveAsTemplate = true;
    gate.entitledToSaveAsTemplate = false;
    expect(renderWith('FORM')).toBe(false);
  });
});
