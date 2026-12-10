import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { MyTasksBlock } from './MyTasksBlock';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('MyTasksBlock', () => {
  test('renders each task with its space, linked to the task, in the given order', () => {
    render(
      <MyTasksBlock
        tasks={[
          { id: 'a', name: 'Write report', spaceName: 'Green', href: '/a' },
          { id: 'b', name: 'Review', href: '/b' },
        ]}
        hasMore={false}
        onShowMore={vi.fn()}
      />
    );
    expect(screen.getByRole('heading', { name: 'myTasks.title' })).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.map(link => link.getAttribute('href'))).toEqual(['/a', '/b']);
    expect(screen.getByText('Green')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('is hidden when there are no tasks', () => {
    const { container } = render(<MyTasksBlock tasks={[]} hasMore={true} onShowMore={vi.fn()} />);
    expect(container.innerHTML).toBe('');
  });

  test.each([undefined, ''])('a task with name %s is labelled as untitled', name => {
    render(<MyTasksBlock tasks={[{ id: 'c', name, href: '/c' }]} hasMore={false} onShowMore={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'myTasks.untitled' }).getAttribute('href')).toBe('/c');
  });

  // An anchor without an href looks clickable but cannot be focused or followed.
  test('a task without a url is listed as text, not as an anchor', () => {
    const { container } = render(
      <MyTasksBlock tasks={[{ id: 'd', name: 'Unrouted', spaceName: 'Green' }]} hasMore={false} onShowMore={vi.fn()} />
    );
    expect(screen.getByText('Unrouted')).toBeTruthy();
    expect(screen.getByText('Green')).toBeTruthy();
    expect(container.querySelector('a')).toBeNull();
  });

  test('show more calls back, and is busy and disabled while the next page loads', () => {
    const onShowMore = vi.fn();
    const tasks = [{ id: 'a', name: 'Write report', href: '/a' }];
    const { rerender } = render(<MyTasksBlock tasks={tasks} hasMore={true} onShowMore={onShowMore} />);
    fireEvent.click(screen.getByRole('button', { name: 'activity.showMore' }));
    expect(onShowMore).toHaveBeenCalledTimes(1);
    rerender(<MyTasksBlock tasks={tasks} hasMore={true} loadingMore={true} onShowMore={onShowMore} />);
    const button = screen.getByRole('button', { name: 'activity.showMore' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
});
