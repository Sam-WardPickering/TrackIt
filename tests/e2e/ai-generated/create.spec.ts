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

  test('Title length boundaries (3 to 120 characters)', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const error = page.getByTestId('issues-error');

    // Notice handling: the app shows either the success notice or the error,
    // never both (a failed submit removes the notice, a successful one removes the error).
    // Step 2 follows a failed submit, so 'Issue created.' there cannot be stale.
    // Step 3 follows a successful submit, so the page is reloaded first to clear the old notice.

    // 1. Submit a 2-character title 'ab'.
    await issuesPage.createIssue('ab');
    await expect(error).toHaveText('Validation failed');
    await expect(issuesPage.notice).toHaveCount(0);

    // 2. Submit a 3-character title 'abc'.
    // 'abc' is not unique, so only the notice is asserted (not a row).
    await issuesPage.createIssue('abc');
    await expect(issuesPage.notice).toHaveText('Issue created.');
    await expect(error).toHaveCount(0);

    // Reload so the 'Issue created.' notice from step 2 can't satisfy step 3.
    await issuesPage.goto();
    await expect(issuesPage.issuesList).toBeVisible();
    await expect(issuesPage.notice).toHaveCount(0);

    // 3. Submit a 120-character title made by padding `uniqueTitle('max')` to exactly 120 characters.
    const maxTitle = `${uniqueTitle('max')} `.padEnd(120, 'x');
    expect(maxTitle).toHaveLength(120);
    await issuesPage.createIssue(maxTitle);
    await expect(issuesPage.notice).toHaveText('Issue created.');
    await expect(issuesPage.row(maxTitle)).toBeVisible();

    // 4. Submit a 121-character title made by padding `uniqueTitle('over')` to exactly 121 characters.
    const overTitle = `${uniqueTitle('over')} `.padEnd(121, 'x');
    expect(overTitle).toHaveLength(121);
    await issuesPage.createIssue(overTitle);
    await expect(error).toHaveText('Validation failed');
    await expect(issuesPage.notice).toHaveCount(0);
    await expect(issuesPage.row(overTitle)).toHaveCount(0);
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
