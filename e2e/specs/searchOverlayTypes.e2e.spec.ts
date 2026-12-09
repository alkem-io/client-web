import { expect, test } from '../fixtures/authFixture';
import type { Request } from '@playwright/test';

function searchInput(request: Request) {
  if (request.method() !== 'POST' || !request.url().endsWith('/graphql')) return;
  const payload = request.postDataJSON();
  if (payload.operationName !== 'SearchOverlay') return;
  return payload.variables.input as {
    categories: string[];
    types?: string[];
    cursors?: Record<string, string>;
  };
}

// The fixture's indexed term occurs in at least five framings of type Whiteboard and one text response.
test('overlay narrows and continues posts independently of responses', async ({ authedPage: page }) => {
  const term = process.env.E2E_SEARCH_OVERLAY_TERM ?? 'wave4searchoverlay';
  await page.goto('/home');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Platform Search' });
  await expect(dialog).toBeVisible();
  const field = dialog.getByRole('textbox', { name: 'Search input' });
  await field.fill(term);
  await field.press('Enter');

  const posts = dialog.getByRole('region', { name: 'Posts results' });
  const responses = dialog.getByRole('region', { name: 'Responses results' });
  await expect(posts.getByRole('button', { name: 'Filter Posts' })).toBeVisible();
  await expect(responses.getByRole('button', { name: 'Filter Responses' })).toBeVisible();

  const boards = page.waitForRequest(request => {
    const input = searchInput(request);
    return input?.categories.join() === 'FRAMINGS' && input.types?.join() === 'WHITEBOARD' && !input.cursors;
  });
  const nextBoards = page.waitForRequest(request => {
    const input = searchInput(request);
    return input?.categories.join() === 'FRAMINGS' && input.types?.join() === 'WHITEBOARD' && !!input.cursors?.FRAMINGS;
  });
  await posts.getByRole('button', { name: 'Filter Posts' }).click();
  await page.getByRole('menuitem', { name: 'Whiteboards', exact: true }).click();
  await boards;
  await expect(posts.getByRole('button', { name: 'Filter Posts' })).toHaveText('Whiteboards');
  await posts.evaluate(element => element.scrollIntoView({ block: 'end' }));
  await nextBoards;
  await expect.poll(() => posts.getByRole('listitem').count()).toBeGreaterThan(4);

  const textResponses = page.waitForRequest(request => {
    const input = searchInput(request);
    return input?.categories.join() === 'CONTRIBUTIONS' && input.types?.join() === 'POST' && !input.cursors;
  });
  await responses.getByRole('button', { name: 'Filter Responses' }).click();
  await page.getByRole('menuitem', { name: 'Posts', exact: true }).click();
  await textResponses;
  await expect(responses.getByRole('button', { name: 'Filter Responses' })).toHaveText('Posts');
  await expect(posts.getByRole('button', { name: 'Filter Posts' })).toHaveText('Whiteboards');
  await expect.poll(() => posts.getByRole('listitem').count()).toBeGreaterThan(4);
});
