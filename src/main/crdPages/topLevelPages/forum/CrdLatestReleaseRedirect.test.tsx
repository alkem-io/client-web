import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import CrdLatestReleaseRedirect from './CrdLatestReleaseRedirect';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/main/crdPages/error/CrdGenericErrorContent', () => ({
  CrdGenericErrorContent: ({ error }: { error: Error }) => <div>error page {error.message}</div>,
}));

const releases = {
  id: 'category-releases',
  category: ForumDiscussionCategory.Releases,
  archived: false,
  canCreate: false,
};
const help = { id: 'category-help', category: ForumDiscussionCategory.Help, archived: false, canCreate: true };
const post = (id: string, category: ForumDiscussionCategory, createdAt: string, url: string | null) => ({
  id,
  handle: id,
  url,
  createdAt,
  about: { displayName: id },
  category,
});

let discussions: ReturnType<typeof post>[] = [];
vi.mock('@/main/crdPages/topLevelPages/forum/useNativeForum', () => ({
  useNativeForum: () => ({
    categories: [releases, help],
    discussions,
    releasesCategoryId: 'category-releases',
    loading: false,
    unavailable: false,
  }),
}));

// The opened discussion names its handle, so a test can tell which release the redirect chose.
const OpenedDiscussion = () => <div>opened discussion {useParams().nameId}</div>;

const renderRedirect = () =>
  render(
    <MemoryRouter initialEntries={['/forum/releases/latest']}>
      <Routes>
        <Route path="/forum/releases/latest" element={<CrdLatestReleaseRedirect />} />
        <Route path="/forum/discussion/:nameId" element={<OpenedDiscussion />} />
      </Routes>
    </MemoryRouter>
  );

describe('CrdLatestReleaseRedirect', () => {
  beforeEach(() => {
    discussions = [];
  });

  test('opens the newest readable release, not a newer post of another category', () => {
    discussions = [
      post('old-release', ForumDiscussionCategory.Releases, '2026-01-01T00:00:00Z', '/forum/discussion/old-release'),
      post('new-release', ForumDiscussionCategory.Releases, '2026-06-01T00:00:00Z', '/forum/discussion/new-release'),
      post('help-post', ForumDiscussionCategory.Help, '2026-09-01T00:00:00Z', '/forum/discussion/help-post'),
    ];
    renderRedirect();
    expect(screen.getByText('opened discussion new-release')).toBeInTheDocument();
  });

  // Legacy reached its error page by throwing; rendering it directly logs no console error.
  test('with no release it shows the no-release error page without throwing', () => {
    const consoleError = vi.spyOn(console, 'error');
    try {
      renderRedirect();
      expect(screen.getByText('error page No release discussions found')).toBeInTheDocument();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});
