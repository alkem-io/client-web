import { expect, type Locator, type Page } from '@playwright/test';

/** The button that opens the menu of one of the reader's own chat messages; nobody else's message has one. */
export const messageMenuButton = (row: Locator): Locator =>
  row.getByRole('button', { name: 'Message options', exact: true });

/** An item of the open message menu, which renders outside the message's row. */
export const messageMenuItem = (row: Locator, name: 'Reply' | 'Edit' | 'Delete'): Locator =>
  row.page().getByRole('menuitem', { name, exact: true });

/** Closes the open message menu. It takes Escape once it has the focus: a key pressed as it mounts can miss it. */
export async function closeMessageMenu(page: Page): Promise<void> {
  const menu = page.getByRole('menu');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}

/** Opens the menu of an own message, already hovered or tapped open, and picks an item. */
export async function pickFromMessageMenu(row: Locator, name: 'Reply' | 'Edit' | 'Delete'): Promise<void> {
  await messageMenuButton(row).click();
  await messageMenuItem(row, name).click();
}
