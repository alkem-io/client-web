import { expect, type Page, test } from '@playwright/test';
import { LoginPage } from '../fixtures/loginPage';

const fixture = process.env.E2E_ACTOR_PARKING_FIXTURE;
const contexts = fixture
  ? (JSON.parse(fixture) as {
      hosted: { url: string; id: string; name: string }[];
      self: { email: string; id: string; name: string };
    })
  : undefined;

test.skip(!contexts, 'Requires the disposable WP-W7C account fixture');

function parkResponse(page: Page) {
  return page.waitForResponse(response => {
    const request = response.request();
    return request.method() === 'POST' && request.postData()?.includes('"operationName":"V2ParkActor"') === true;
  });
}

test('both account settings tabs park the selected hosted contributor and refresh the list', async ({ page }) => {
  if (!contexts) throw new Error('Missing actor-parking fixture');
  await new LoginPage(page).login();
  expect(contexts.hosted).toHaveLength(2);
  for (const resource of contexts.hosted) {
    await page.goto(resource.url);
    await page.getByRole('button', { name: /^Virtual Contributors/ }).click();
    const card = page.locator('[data-slot="card"]').filter({
      has: page.getByRole('link', { name: resource.name, exact: true }),
    });
    await card.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Delete this resource?' });
    await expect(dialog.getByText(resource.name, { exact: false })).toBeVisible();
    const parked = parkResponse(page);
    await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
    const response = await parked;
    expect(await response.json()).toMatchObject({ data: { parkActor: { id: resource.id, mode: 'KEPT' } } });
    await expect(card).toHaveCount(0);
  }
});

test('self-service KEPT parking returns the same actor ID and signs out', async ({ page }) => {
  if (!contexts) throw new Error('Missing actor-parking fixture');
  await new LoginPage(page).login(contexts.self.email);
  await page.goto('/user/me/settings/account');
  await page.getByRole('button', { name: 'Danger Zone' }).click();
  await page.getByRole('button', { name: 'Delete account', exact: true }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Delete your account?' });
  await expect(dialog.getByText('Data removal is temporarily disabled and will return in about a week.')).toBeVisible();
  await dialog.getByPlaceholder('Type your name to confirm').fill(contexts.self.name);
  const parked = parkResponse(page);
  const logout = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/oidc/logout');
  await dialog.getByRole('button', { name: 'Delete my account', exact: true }).click();
  const response = await parked;
  expect(await response.json()).toMatchObject({ data: { parkActor: { id: contexts.self.id, mode: 'KEPT' } } });
  expect((await logout).status()).toBe(204);
  expect((await page.request.get('/api/auth/oidc/id-token-hint')).status()).toBe(401);
});
