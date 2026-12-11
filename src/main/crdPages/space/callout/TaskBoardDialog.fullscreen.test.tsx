/**
 * @vitest-environment jsdom
 *
 * In fullscreen the board has to reach the bottom edge. The base dialog keeps a
 * margin below itself through a height cap, so the fullscreen shell must drop
 * that cap or a strip of the page shows under the board.
 */
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskBoardDialog } from './TaskBoardDialog';

const fullscreenState = vi.hoisted(() => ({ fullscreen: false }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/fullscreen/useFullscreen', () => ({
  useFullscreen: () => ({ fullscreen: fullscreenState.fullscreen, setFullscreen: vi.fn() }),
}));
vi.mock('@/crd/components/common/CrdFullscreenButton', () => ({ CrdFullscreenButton: () => null }));
vi.mock('./TaskBoardConnector', () => ({ TaskBoardConnector: () => null }));
vi.mock('./TaskBoardManageColumnsButton', () => ({ TaskBoardManageColumnsButton: () => null }));

const BASE_HEIGHT_CAP = 'max-h-[calc(100dvh-2rem)]';

describe('TaskBoardDialog height', () => {
  afterEach(() => {
    fullscreenState.fullscreen = false;
  });

  it('drops the base height cap in fullscreen', () => {
    fullscreenState.fullscreen = true;
    render(<TaskBoardDialog calloutId="c1" title="Sprint board" open={true} onOpenChange={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('inset-0', 'h-screen', 'max-h-none');
    expect(dialog).not.toHaveClass(BASE_HEIGHT_CAP);
  });

  it('keeps the base height cap as a centered box', () => {
    render(<TaskBoardDialog calloutId="c1" title="Sprint board" open={true} onOpenChange={vi.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('h-[85vh]', BASE_HEIGHT_CAP);
    expect(dialog).not.toHaveClass('inset-0', 'max-h-none');
  });
});
