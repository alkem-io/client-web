import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { type ResponseTypeChipId, ResponseTypeChipStrip } from './ResponseTypeChipStrip';

/** Opens the More menu and returns its items. */
const openMore = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'contributionSettings.moreTypesHeading' }));
  return screen.findAllByRole('menuitem');
};
const labels = (els: HTMLElement[]) => els.map(el => el.getAttribute('aria-label') ?? el.textContent);

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

/** Holds the selection, as the consumer does, so a clear actually re-renders the row. */
const Controlled = () => {
  const [values, setValue] = useState<ResponseTypeChipId[]>([]);
  return <ResponseTypeChipStrip values={values} onChange={setValue} showTasksChip={true} tasksLabel="Tasks" />;
};

describe('ResponseTypeChipStrip', () => {
  test('renders as a radiogroup with an accessible label', () => {
    render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} />);
    const group = screen.getByRole('group', { name: /contributionSettings.heading/i });
    expect(group).toBeInTheDocument();
  });

  test('without Tasks every type is on the row, with no More menu', () => {
    // A row of three would leave two types behind More, and selecting one of
    // them would leave a menu of one.
    render(<ResponseTypeChipStrip values={['memo']} onChange={vi.fn()} />);
    expect(labels(screen.getAllByRole('button').filter(chip => chip.hasAttribute('aria-pressed')))).toEqual([
      'contributionSettings.types.link',
      'contributionSettings.types.post',
      'contributionSettings.types.memo',
      'contributionSettings.types.whiteboard',
      'contributionSettings.types.document',
    ]);
    expect(screen.queryByRole('button', { name: 'contributionSettings.moreTypesHeading' })).toBeNull();
  });

  test('with Tasks enabled it takes the third slot and Whiteboards moves to the menu', async () => {
    render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} showTasksChip={true} tasksLabel="Tasks" />);
    expect(labels(screen.getAllByRole('button').filter(chip => chip.hasAttribute('aria-pressed')))).toEqual([
      'contributionSettings.types.link',
      'contributionSettings.types.post',
      'Tasks',
    ]);
    const items = await openMore();
    expect(items.map(item => item.textContent)).toEqual([
      'contributionSettings.types.memo',
      'contributionSettings.types.whiteboard',
      'contributionSettings.types.document',
    ]);
  });

  test('the More trigger is not one of the radio options', () => {
    render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} showTasksChip={true} tasksLabel="Tasks" />);
    const more = screen.getByRole('button', { name: 'contributionSettings.moreTypesHeading' });
    expect(screen.getByRole('group')).not.toContainElement(more);
  });

  test('choosing Documents from the menu selects it', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={[]} onChange={onChange} showTasksChip={true} tasksLabel="Tasks" />);
    const items = await openMore();
    await userEvent.click(items.find(i => i.textContent === 'contributionSettings.types.document') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(['document']);
  });

  test('keyboard selection returns focus to More or the last promoted chip', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    const more = screen.getByRole('button', { name: 'contributionSettings.moreTypesHeading' });
    more.focus();
    for (const type of ['memo', 'whiteboard', 'document']) {
      await user.keyboard('{Enter}');
      const item = await screen.findByRole('menuitem', { name: `contributionSettings.types.${type}` });
      await waitFor(() => expect(item).toHaveFocus());
      await user.keyboard('{Enter}');
      const chip = screen.getByRole('button', { name: `contributionSettings.types.${type}`, pressed: true });
      await waitFor(() => expect(type === 'document' ? chip : more).toHaveFocus());
    }
  });

  test('shows multiple selected types and appends another choice in order', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={['document', 'post']} onChange={onChange} />);
    expect(screen.getByRole('button', { name: /types.document/i, pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /types.post/i, pressed: true })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /types.link/i, pressed: false }));
    expect(onChange).toHaveBeenCalledWith(['document', 'post', 'link']);
  });

  test('with only two types for the menu there is no More — selecting one would leave a menu of one', () => {
    render(
      <ResponseTypeChipStrip
        values={[]}
        onChange={vi.fn()}
        allowedChips={['link', 'post', 'memo', 'document']}
        showTasksChip={true}
        tasksLabel="Tasks"
      />
    );
    expect(screen.getAllByRole('button').filter(chip => chip.hasAttribute('aria-pressed'))).toHaveLength(5);
    expect(screen.queryByRole('button', { name: 'contributionSettings.moreTypesHeading' })).toBeNull();
  });

  test('clearing a type picked from the menu keeps it in the row, so focus stays on it', async () => {
    render(<Controlled />);
    const items = await openMore();
    await userEvent.click(items.find(i => i.textContent === 'contributionSettings.types.memo') as HTMLElement);
    const memo = screen.getByRole('button', { name: 'contributionSettings.types.memo', pressed: true });
    await userEvent.click(memo);
    expect(memo).toBeInTheDocument();
    expect(memo).toHaveAttribute('aria-pressed', 'false');
    expect(memo).toHaveFocus();
  });

  test('a cleared type goes back into the menu once another type is chosen', async () => {
    render(<Controlled />);
    const items = await openMore();
    await userEvent.click(items.find(i => i.textContent === 'contributionSettings.types.memo') as HTMLElement);
    await userEvent.click(screen.getByRole('button', { name: 'contributionSettings.types.memo' }));
    await userEvent.click(screen.getByRole('button', { name: 'contributionSettings.types.post' }));
    expect(screen.queryByRole('button', { name: 'contributionSettings.types.memo' })).toBeNull();
  });

  test('locked mode: the More trigger stays focusable but inert, and describes the lock', async () => {
    render(
      <ResponseTypeChipStrip
        values={['post']}
        onChange={vi.fn()}
        locked={true}
        showTasksChip={true}
        tasksLabel="Tasks"
      />
    );
    const more = screen.getByRole('button', { name: 'contributionSettings.moreTypesHeading' });
    expect(more).not.toBeDisabled();
    expect(more).toHaveAttribute('aria-disabled', 'true');
    expect(more).not.toHaveAttribute('aria-haspopup');
    expect(more).toHaveAttribute('title', 'contributionSettings.typeLockedHint');
    expect(more).toHaveAccessibleDescription('contributionSettings.typeLockedHint');
    await userEvent.click(more);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('a menu that is open when the strip locks closes', async () => {
    const props = { values: [], onChange: vi.fn(), showTasksChip: true, tasksLabel: 'Tasks' };
    const { rerender } = render(<ResponseTypeChipStrip {...props} />);
    await openMore();
    rerender(<ResponseTypeChipStrip {...props} locked={true} />);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('Documents chip is not disabled and is excludable via allowedChips like any other chip', () => {
    render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} allowedChips={['post', 'link']} />);
    expect(screen.queryByRole('button', { name: /contributionSettings.types.document/i })).toBeNull();
  });

  test('disabledChips: the Documents menu item is aria-disabled, keeps its reason, and cannot be selected', async () => {
    const onChange = vi.fn();
    render(
      <ResponseTypeChipStrip
        values={[]}
        onChange={onChange}
        disabledChips={{ document: { tooltip: 'framing.officeDocumentsNotEnabled' } }}
        showTasksChip={true}
        tasksLabel="Tasks"
      />
    );
    const items = await openMore();
    // The reason describes the item; it is not glued onto its name.
    const document = screen.getByRole('menuitem', { name: 'contributionSettings.types.document' });
    expect(items).toContain(document);
    expect(document).toHaveAttribute('aria-disabled', 'true');
    expect(document).toHaveTextContent('framing.officeDocumentsNotEnabled');
    expect(document).toHaveAccessibleDescription('framing.officeDocumentsNotEnabled');
    expect(document).not.toHaveAttribute('data-disabled');
    await userEvent.click(document);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('disabledChips gates only the named chip — the other response chips stay interactive', async () => {
    const onChange = vi.fn();
    render(
      <ResponseTypeChipStrip
        values={[]}
        onChange={onChange}
        disabledChips={{ document: { tooltip: 'framing.officeDocumentsNotEnabled' } }}
      />
    );
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i });
    expect(post).not.toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(post);
    expect(onChange).toHaveBeenCalledWith(['post']);
  });

  test('disabledChips: a disabled chip in the row is described by its reason', () => {
    render(
      <ResponseTypeChipStrip
        values={[]}
        onChange={vi.fn()}
        disabledChips={{ document: { tooltip: 'framing.officeDocumentsNotEnabled' } }}
      />
    );
    const document = screen.getByRole('button', { name: 'contributionSettings.types.document' });
    expect(document).toHaveAccessibleDescription('framing.officeDocumentsNotEnabled');
  });

  test('locked mode: an active type that would sit in the menu is inert in the row', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={['document']} onChange={onChange} locked={true} />);
    const document = screen.getByRole('button', { name: /contributionSettings.types.document/i, pressed: true });
    expect(document).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(document);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('clicking an inactive chip selects it', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={[]} onChange={onChange} />);
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i });
    await userEvent.click(post);
    expect(onChange).toHaveBeenCalledWith(['post']);
  });

  test('clicking the active chip deselects (emits "none")', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={['post']} onChange={onChange} />);
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i });
    await userEvent.click(post);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  test('locked mode: every chip click is a no-op — the response type cannot be changed or cleared', async () => {
    const onChange = vi.fn();
    render(<ResponseTypeChipStrip values={['post']} onChange={onChange} locked={true} />);
    const whiteboard = screen.getByRole('button', { name: /contributionSettings.types.whiteboard/i });
    await userEvent.click(whiteboard);
    expect(onChange).not.toHaveBeenCalled();
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i });
    await userEvent.click(post);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('locked mode: the active chip is also aria-disabled and shows the lock hint', () => {
    render(<ResponseTypeChipStrip values={['post']} onChange={vi.fn()} locked={true} />);
    // The active chip can't be cleared either, so it must read as disabled to AT
    // (not as a live control that silently no-ops) and explain why on hover.
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i });
    expect(post).toHaveAttribute('aria-disabled', 'true');
    expect(post).toHaveAttribute('title', 'contributionSettings.typeLockedHint');
    // Inactive chips stay disabled with the same hint.
    const whiteboard = screen.getByRole('button', { name: /contributionSettings.types.whiteboard/i });
    expect(whiteboard).toHaveAttribute('aria-disabled', 'true');
    expect(whiteboard).toHaveAttribute('title', 'contributionSettings.typeLockedHint');
  });

  test('allowedChips limits the strip to the listed response types (VC KB: post + link)', () => {
    render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} allowedChips={['post', 'link']} />);
    const chips = screen.getAllByRole('button').filter(chip => chip.hasAttribute('aria-pressed'));
    expect(chips).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'contributionSettings.moreTypesHeading' })).toBeNull();
    expect(screen.getByRole('button', { name: /contributionSettings.types.post/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /contributionSettings.types.link/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /contributionSettings.types.memo/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /contributionSettings.types.whiteboard/i })).toBeNull();
  });

  test('selected chip is aria-pressed', () => {
    render(<ResponseTypeChipStrip values={['whiteboard']} onChange={vi.fn()} />);
    const wb = screen.getByRole('button', { name: /contributionSettings.types.whiteboard/i, pressed: true });
    expect(wb).toBeInTheDocument();
    const post = screen.getByRole('button', { name: /contributionSettings.types.post/i, pressed: false });
    expect(post).toBeInTheDocument();
  });

  test('the Tasks chip is absent by default and joins the row when enabled', () => {
    const { rerender } = render(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Tasks' })).toBeNull();

    rerender(<ResponseTypeChipStrip values={[]} onChange={vi.fn()} showTasksChip={true} tasksLabel="Tasks" />);
    expect(screen.getByRole('button', { name: 'Tasks' })).toBeInTheDocument();
  });

  test('clicking the Tasks chip fires onSelectTasks', async () => {
    const onSelectTasks = vi.fn();
    render(
      <ResponseTypeChipStrip
        values={[]}
        onChange={vi.fn()}
        showTasksChip={true}
        tasksLabel="Tasks"
        onSelectTasks={onSelectTasks}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Tasks' }));
    expect(onSelectTasks).toHaveBeenCalledTimes(1);
  });

  test('when Tasks is active no response chip reads as selected and clicking one switches away', async () => {
    const onChange = vi.fn();
    render(
      <ResponseTypeChipStrip
        values={['post']}
        onChange={onChange}
        showTasksChip={true}
        tasksActive={true}
        tasksLabel="Tasks"
        onSelectTasks={vi.fn()}
      />
    );
    // The Tasks chip owns the selection; the (seeded) Post chip must not read checked.
    expect(screen.getByRole('button', { name: 'Tasks', pressed: true })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /contributionSettings.types.post/i, pressed: false })
    ).toBeInTheDocument();
    // Clicking a real chip selects that response type (the consumer clears the board).
    await userEvent.click(screen.getByRole('button', { name: /contributionSettings.types.link/i }));
    expect(onChange).toHaveBeenCalledWith(['link']);
  });
});
