import { MockedProvider } from '@apollo/client/testing';
import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import whiteboardEn from '@/crd/i18n/whiteboard/whiteboard.en.json';
import type { CollaborationState } from '@/domain/collaboration/realTimeCollaboration/unifiedCollabProvider';
import { setGuestName } from '@/domain/collaboration/whiteboard/guestAccess/utils/sessionStorage';
import CrdPublicWhiteboardPage from './CrdPublicWhiteboardPage';
import CrdWhiteboardDialog, { type WhiteboardDetails } from './CrdWhiteboardDialog';

const BOARD = '019a0000-0000-7000-8000-0000000000b1';

// The real dialog, shell and footer render; only the canvas is replaced, by one whose connection state the test moves.
let setLifecycle: (state: CollaborationState) => void;
vi.mock('@/domain/common/whiteboard/excalidraw/CollaborativeExcalidrawWrapper', async () => {
  const { useState } = await import('react');
  return {
    default: ({ children }: { children: (props: object) => ReactNode }) => {
      const [lifecycle, set] = useState<CollaborationState>({ kind: 'loading' });
      setLifecycle = set;
      return children({ children: <p>loaded board content</p>, lifecycle, readOnlyReason: undefined });
    },
  };
});
vi.mock('./WhiteboardAssistantRailConnector', () => ({ WhiteboardAssistantRailConnector: () => null }));
vi.mock('./WhiteboardTemplatePickerButton', () => ({ WhiteboardTemplatePickerButton: () => null }));
vi.mock('@/main/crdPages/memo/useDocumentSigning', () => ({
  useDocumentSigning: () => ({ actions: {}, signingDialog: {}, signedCopiesDialog: undefined }),
}));
vi.mock('@/crd/components/memo/DocumentSigningActions', () => ({ DocumentSigningActions: () => null }));
vi.mock('@/crd/components/memo/MemoSigningDialog', () => ({ MemoSigningDialog: () => null }));
vi.mock('@/crd/components/common/ShareButton', () => ({ ShareButton: () => null }));
vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ isAuthenticated: false }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({ default: () => ({}) }));
vi.mock('@/domain/collaboration/whiteboard/guestAccess/exchangeOffer', () => ({
  exchangeOffer: async () => ({ actorId: 'guest', targetId: BOARD }),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<object>()),
  usePublicWhiteboardDocumentQuery: () => ({
    data: {
      node: {
        __typename: 'Document',
        id: BOARD,
        url: '/space/board',
        preview: null,
        about: { __typename: 'About', displayName: 'Board' },
        can: { __typename: 'DocumentCan', edit: true, share: false },
      },
    },
    refetch: vi.fn(),
  }),
}));

const i18n = i18next.createInstance();
void i18n.use(initReactI18next).init({
  lng: 'en',
  ns: ['crd-common', 'crd-whiteboard'],
  defaultNS: 'crd-common',
  resources: { en: { 'crd-common': {}, 'crd-whiteboard': whiteboardEn } },
});

const renderWith = (children: ReactNode) =>
  render(
    <I18nextProvider i18n={i18n}>
      <MockedProvider>
        <NativeFoundationContext
          value={{ data: foundationTestData(), loading: false, error: undefined, refetch: async () => ({}) as never }}
        >
          {children}
        </NativeFoundationContext>
      </MockedProvider>
    </I18nextProvider>
  );

const openAsGuest = async () => {
  const url = `/public/whiteboard/${BOARD}`;
  window.history.replaceState(null, '', url);
  renderWith(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/public/whiteboard/:whiteboardId" element={<CrdPublicWhiteboardPage />} />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByText('loaded board content');
};

const openAsMember = async () => {
  const noop = vi.fn();
  const whiteboard = {
    id: BOARD,
    nameID: 'board',
    profile: {
      id: 'profile',
      displayName: 'Board',
      storageBucket: { id: 'bucket', allowedMimeTypes: [], maxFileSize: 0 },
    },
    previewSettings: { mode: 'AUTO' },
  } as unknown as WhiteboardDetails;
  renderWith(
    <MemoryRouter>
      <CrdWhiteboardDialog
        entities={{ whiteboard }}
        lastSuccessfulSavedDate={undefined}
        actions={{
          onCancel: noop,
          onChangeDisplayName: noop,
          onDelete: noop,
          setLastSuccessfulSavedDate: noop,
          setConsecutiveSaveErrors: noop,
        }}
        options={{ show: true, canEdit: true, dialogTitle: 'Board' }}
      />
    </MemoryRouter>
  );
  await screen.findByText('loaded board content');
};

const ended = (reason: string, recovery: 'none' | 'reload' = 'none'): CollaborationState => ({
  kind: 'ended',
  reason,
  recovery,
});
const active = (save: 'saved' | 'saving' | 'offline'): CollaborationState => ({
  kind: 'active',
  access: 'write',
  save,
});

beforeEach(() => {
  sessionStorage.clear();
  setGuestName('Ada');
});

describe('a guest whose access to the open whiteboard ends', () => {
  it.each(['forbidden', 'document-deleted'])(
    'is told once, above the board that stays on screen (%s)',
    async reason => {
      await openAsGuest();
      act(() => setLifecycle(active('saved')));
      act(() => setLifecycle(ended(reason)));

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Your access to this whiteboard has ended.What you see may be out of date.'
      );
      expect(screen.getByText('loaded board content')).toBeInTheDocument();
      // The footer's assertive status would announce the same end a second time.
      expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
    }
  );

  it.each([
    ['connecting', { kind: 'loading' } as CollaborationState],
    ['connected', active('saved')],
    ['saving', active('saving')],
    ['offline', active('offline')],
  ])('sees no notice while %s', async (_name, state) => {
    await openAsGuest();
    act(() => setLifecycle(state));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['collaboration-unavailable', 'edits-not-saved', 'content-refused'])(
    'is not told that access ended when the session ends for another reason (%s)',
    async reason => {
      await openAsGuest();
      act(() => setLifecycle(ended(reason, 'reload')));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByText('Unavailable')).toBeInTheDocument();
    }
  );
});

it("keeps a member's whiteboard on the footer status alone", async () => {
  await openAsMember();
  act(() => setLifecycle(ended('forbidden')));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText('Unavailable')).toHaveAttribute('aria-live', 'assertive');
});
