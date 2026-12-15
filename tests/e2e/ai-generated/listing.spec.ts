// spec: specs/issues.md
// seed: tests/e2e/seed.spec.ts

import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Listing and Display', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });

  test('HTML in a title is rendered as plain text', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const prefix = '<b>bold</b> & "q" ';
    const title = `${prefix}${uniqueTitle('html')}`;

    // 1. Create an issue titled `<b>bold</b> & "q"` followed by a unique suffix from `uniqueTitle('html')`.
    await issuesPage.createIssue(title);

    await expect(issuesPage.notice).toHaveText('Issue created.');
    const row = issuesPage.row(title);
    await expect(row).toBeVisible();
    await expect(row).toContainText(title);
    await expect(row).toContainText('<b>bold</b>');
    await expect(row.locator('b')).toHaveCount(0);
  });
});
