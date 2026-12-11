// spec: specs/issues.md
// seed: tests/e2e/seed.spec.ts

import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Delete Issue', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });

  test('Delete an issue', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const title = uniqueTitle('delete');

    // 1. Create an issue with a unique title, then click its Delete button.
    await issuesPage.createIssue(title);
    // Wait for the created row: the notice still shows 'Issue created.' until the delete completes.
    await expect(issuesPage.row(title)).toBeVisible();
    await expect(issuesPage.row(title)).toHaveAttribute('data-test', /^issue-\d+$/);
    // Each row is <li data-test="issue-<id>">; the delete notice reports the same id.
    const rowTestId = await issuesPage.row(title).getAttribute('data-test');
    const id = rowTestId!.replace('issue-', '');

    await issuesPage.deleteIssue(title);

    await expect(issuesPage.notice).toHaveText(`Issue #${id} deleted.`);
    await expect(issuesPage.row(title)).toHaveCount(0);

    // 2. Reload the page.
    await page.reload();
    await expect(issuesPage.issuesList).toBeVisible();
    await expect(issuesPage.row(title)).toHaveCount(0);
  });
});
