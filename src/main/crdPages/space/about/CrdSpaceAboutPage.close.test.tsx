import { act, render } from '@testing-library/react';
import { createMemoryRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { NavigationHistoryTracker } from '@/core/routing/NavigationHistory';
import CrdSpaceAboutPage from './CrdSpaceAboutPage';

let canRead = false;
let onClose: (() => void) | undefined;
let router: ReturnType<typeof createMemoryRouter>;

vi.mock('./CrdSpaceAbout', () => ({
  CrdSpaceAbout: (props: { onClose: () => void }) => {
    onClose = props.onClose;
    return null;
  },
}));
vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { id: 'space', about: { profile: { url: '/space' } } }, permissions: { canRead } }),
}));
vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// The application's routes in small: the About route, and the space address that sends a visitor who cannot read the
// space on to it, replacing itself, as the space's read guard does.
const openAt = (start: string) => {
  router = createMemoryRouter(
    [
      {
        element: (
          <>
            <NavigationHistoryTracker />
            <Outlet />
          </>
        ),
        children: [
          { path: '/space/about', element: <CrdSpaceAboutPage /> },
          { path: '/space', element: canRead ? null : <Navigate to="/space/about" replace={true} /> },
          { path: '*', element: null },
        ],
      },
    ],
    { initialEntries: [start] }
  );
  render(<RouterProvider router={router} />);
};
const visit = async (...addresses: string[]) => {
  for (const to of addresses) await act(() => router.navigate(to));
};
const back = () => act(() => router.navigate(-1));
const close = () => act(async () => onClose?.());
const address = () => router.state.location.pathname + router.state.location.search;
// The record of visited addresses is kept for the whole test file and holds five. Five visits inside the space leave
// it with no address outside the space, as for a visitor who opened the About address directly.
const ONLY_THE_SPACE = [2, 3, 4, 5].map(visitNumber => `/space/about?visit=${visitNumber}`);

describe('closing the About page of a space', () => {
  beforeEach(() => {
    canRead = false;
  });

  describe('that the visitor cannot read', () => {
    test('returns to the page the visitor came from, and Back does not reopen it', async () => {
      openAt('/spaces');
      await visit('/space');
      expect(address()).toBe('/space/about');
      await close();
      expect(address()).toBe('/spaces');
      await back();
      expect(address()).toBe('/spaces');
    });

    test('leaves it when the visitor closed it, came Back to it and closes it again', async () => {
      openAt('/space/about');
      await visit('/home');
      await back();
      expect(address()).toBe('/space/about');
      await close();
      expect(address()).toBe('/home');
    });

    test('goes home when no page outside the space is known', async () => {
      openAt('/space/about?visit=1');
      await visit(...ONLY_THE_SPACE);
      await close();
      expect(address()).toBe('/home');
    });
  });

  describe('that the visitor can read', () => {
    beforeEach(() => {
      canRead = true;
    });

    test('returns to the page the visitor came from', async () => {
      openAt('/elsewhere');
      await visit('/space/about');
      await close();
      expect(address()).toBe('/elsewhere');
    });

    test('goes to the space when no other page is known', async () => {
      openAt('/space/about?visit=1');
      await visit(...ONLY_THE_SPACE);
      await close();
      expect(address()).toBe('/space');
    });
  });
});
