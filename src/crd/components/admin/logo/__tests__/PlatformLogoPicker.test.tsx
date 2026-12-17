import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { PlatformLogoPicker } from '../PlatformLogoPicker';

const ids = [
  'standard',
  'lunar-new-year',
  'valentine',
  'easter',
  'kings-day',
  'pride',
  'halloween',
  'sinterklaas',
  'christmas',
];
const options = ids.map(id => ({
  id,
  label: `Label ${id}`,
  src: id === 'standard' ? undefined : `/logo-seasonal/${id}.svg`,
}));

const renderPicker = (props: Partial<Parameters<typeof PlatformLogoPicker>[0]> = {}) =>
  render(
    <PlatformLogoPicker
      title="Top bar logo"
      description="Choose the logo"
      saveLabel="Save"
      options={options}
      value="standard"
      onChange={vi.fn()}
      onSave={vi.fn()}
      saveDisabled={false}
      {...props}
    />
  );

describe('PlatformLogoPicker', () => {
  test('offers every option as a labelled radio with its preview', () => {
    renderPicker();
    expect(screen.getAllByRole('radio')).toHaveLength(9);
    for (const option of options) {
      const radio = screen.getByRole('radio', { name: option.label });
      const card = radio.closest('[data-logo-option]');
      if (option.src) {
        expect(card?.querySelector('img')).toHaveAttribute('src', option.src);
      } else {
        expect(card?.querySelector('img')).toBeNull();
        expect(card?.querySelector('[data-name="alkemio-logo"] svg path')).toHaveAttribute('fill', '#09BCD4');
      }
    }
    expect(screen.getByRole('radio', { name: 'Label standard' })).toBeChecked();
  });

  test('choosing an option reports it', async () => {
    const onChange = vi.fn();
    renderPicker({ onChange });
    await userEvent.click(screen.getByRole('radio', { name: 'Label halloween' }));
    expect(onChange).toHaveBeenCalledWith('halloween');
  });

  test('save is disabled when told so and calls onSave otherwise', async () => {
    const onSave = vi.fn();
    const { unmount } = renderPicker({ onSave, saveDisabled: true });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    unmount();

    renderPicker({ onSave });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
