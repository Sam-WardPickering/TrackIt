// spec: specs/issues.md
// seed: tests/e2e/seed.spec.ts

import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Status Change and Reassignment', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });

  test('Change status of an issue', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const title = uniqueTitle('status');

    // 1. Create an issue with a unique title, then change its status to In Progress.
    await issuesPage.createIssue(title);
    await expect(issuesPage.row(title)).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-open')).toBeVisible();

    await issuesPage.changeStatus(title, 'In Progress');

    await expect(issuesPage.notice).toContainText('moved to In Progress');

    const badge = issuesPage.row(title).getByTestId('status-badge-in_progress');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('In Progress');
    // The first option is the "Change status…" placeholder, which has an empty value.
    await expect(
      issuesPage
        .row(title)
        .getByRole('combobox', { name: `Change status for: ${title}` })
        .locator('option:not([value=""])'),
    ).toHaveText(['Resolved', 'Open', 'Closed']);

    // 2. Reload the page.
    await page.reload();
    await expect(issuesPage.issuesList).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-in_progress')).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-open')).toHaveCount(0);
  });

  test('Reassign an issue', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const title = uniqueTitle('reassign');
    // The assignee element has a per-issue test id ("issue-<id>-assignee").
    const assignee = issuesPage.row(title).locator('[data-test$="-assignee"]');
    const reassign = page.getByRole('combobox', { name: `Reassign: ${title}` });

    // 1. Create an issue with a unique title, then reassign it to Moe Member.
    await issuesPage.createIssue(title);
    await expect(issuesPage.row(title)).toBeVisible();
    await expect(assignee).toHaveText('Unassigned');

    await reassign.selectOption('Moe Member');
    await expect(assignee).toHaveText('Moe Member');

    // 2. Reload the page.
    await page.reload();
    await expect(issuesPage.issuesList).toBeVisible();
    await expect(assignee).toHaveText('Moe Member');

    // 3. Reassign it to Unassigned.
    await reassign.selectOption('Unassigned');
    await expect(assignee).toHaveText('Unassigned');
  });

  test('Update failure is shown to the user', async ({ page }) => {
    const issuesPage = new IssuesPage(page);
    const title = uniqueTitle('update-fail');

    // 1. Create an issue with a unique title.
    await issuesPage.createIssue(title);
    await expect(issuesPage.row(title)).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-open')).toBeVisible();

    // 2. Block PATCH requests to /api/issues/*, then change its status to In Progress.
    await page.route('**/api/issues/*', async (route) => {
      if (route.request().method() === 'PATCH') {
        await route.abort();
      } else {
        await route.continue();
      }
    });

    await issuesPage.changeStatus(title, 'In Progress');

    // The exact error text was not asserted: it depends on how the browser reports the aborted request.
    await expect(page.getByTestId('issues-error')).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-open')).toBeVisible();
    await expect(issuesPage.row(title).getByTestId('status-badge-in_progress')).toHaveCount(0);
  });
});
