// spec: specs/issues.md
// seed: tests/e2e/seed.spec.ts

import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Create Issue', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });

  test('Create issue with all fields', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const title = uniqueTitle('create');

    // 1. Enter a title from `uniqueTitle('create')`, set Priority to Critical, set Assignee to Moe Member, click Add issue.
    await issuesPage.titleInput.fill(title);
    await page.getByTestId('new-issue-priority').selectOption('Critical');
    await page.getByTestId('new-issue-assignee').selectOption('Moe Member');
    await issuesPage.addButton.click();

    await expect(issuesPage.notice).toHaveText('Issue created.');
    const row = issuesPage.row(title);
    await expect(row).toBeVisible();
    // Badges are uppercased with CSS (DOM text is 'Critical'/'Open'), and the row's
    // selects contain the same words as options, so assert on the specific elements.
    await expect(row.locator('[data-test$="-assignee"]')).toHaveText('Moe Member');
    await expect(row.getByTestId('priority-badge-critical')).toHaveText('Critical');
    await expect(row.getByTestId('status-badge-open')).toHaveText('Open');
    await expect(issuesPage.titleInput).toHaveValue('');
    await expect(page.getByTestId('new-issue-priority')).toHaveValue('medium');
  });

  test('Whitespace-only title is rejected (known defect, finding #11)', async ({ page }) => {
    // Known defect, finding #11: the server does not trim titles, so a whitespace-only
    // title is currently accepted. The assertions describe the correct behaviour,
    // so test.fail() makes this test pass while the defect exists.
    test.fail();

    const issuesPage = new IssuesPage(page);

    // 1. Enter three spaces as the title and click Add issue.
    await issuesPage.createIssue('   ');

    await expect(page.getByTestId('issues-error')).toHaveText('Validation failed');
    await expect(issuesPage.notice).toHaveCount(0);
  });
});
