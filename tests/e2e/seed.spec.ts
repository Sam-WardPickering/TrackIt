import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';
import { IssuesPage } from './pages/IssuesPage';
import { users } from '../test-data/users';

test.describe('Seed', () => {
  test('seed', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });
});
