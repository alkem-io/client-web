import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { compile } from 'tailwindcss';
import { afterEach, beforeAll, describe, expect, test } from 'vitest';
import { Toaster } from './sonner';

// sonner injects its real stylesheet when it is imported. The utilities the toast carries are compiled with
// the real theme, so these tests see which of the two wins, as the browser does.

const readCss = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const showToast = async () => {
  render(<Toaster />);
  act(() => {
    toast.error('Not saved', { description: 'Try again' });
  });
  const title = await screen.findByText('Not saved');
  const card = title.closest<HTMLElement>('[data-sonner-toast]')!;
  const description = screen.getByText('Try again');
  const closeButton = card.querySelector<HTMLElement>('[data-close-button]')!;

  const compiler = await compile(`${readCss('src/crd/styles/theme.css')}\n@layer utilities { @tailwind utilities; }`);
  const classes = [...document.querySelectorAll('[data-sonner-toaster], [data-sonner-toaster] *')].flatMap(element => [
    ...element.classList,
  ]);
  const style = document.createElement('style');
  style.textContent = compiler.build(classes);
  document.head.append(style);

  return {
    card: getComputedStyle(card),
    title: getComputedStyle(title),
    description: getComputedStyle(description),
    closeButton: getComputedStyle(closeButton),
  };
};

const NAVY_CARD = 'rgb(30, 41, 59)';
const WHITE = 'rgb(255, 255, 255)';

describe('Toaster', () => {
  beforeAll(() => {
    expect(document.head.textContent).toContain('[data-sonner-toast]');
  });

  afterEach(() => {
    document.documentElement.classList.remove('dark');
    act(() => {
      toast.dismiss();
    });
  });

  test('a dark toast takes the popover colours', async () => {
    document.documentElement.classList.add('dark');
    const { card, title, description, closeButton } = await showToast();

    expect(card.backgroundColor).toBe(NAVY_CARD);
    expect(card.borderTopColor).toBe('rgb(71, 85, 105)');
    expect(title.color).toBe(WHITE);
    expect(description.color).toBe(WHITE);
    expect(closeButton.backgroundColor).toBe(NAVY_CARD);
    expect(closeButton.color).toBe(WHITE);
  });

  test("a light toast keeps sonner's own colours", async () => {
    const { card, title, description, closeButton } = await showToast();

    expect(card.backgroundColor).toBe(WHITE);
    expect(title.color).toBe('rgb(23, 23, 23)');
    expect(description.color).toBe('rgb(63, 63, 63)');
    expect(closeButton.backgroundColor).toBe(WHITE);
  });
});
