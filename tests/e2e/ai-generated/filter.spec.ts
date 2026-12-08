// spec: specs/issues.md
// seed: tests/e2e/seed.spec.ts

import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Filtering by Status', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const issuesPage = new IssuesPage(page);

    await loginPage.goto();
    await loginPage.login(users.admin.email, users.admin.password);

    await expect(page).toHaveURL(/\/issues$/);
    await expect(issuesPage.issuesList).toBeVisible();
  });

  test('Filter by each status', async ({ page }) => {
    const issuesPage = new IssuesPage(page);

    const openTitle = uniqueTitle('filter-open');
    const inProgressTitle = uniqueTitle('filter-progress');
    const resolvedTitle = uniqueTitle('filter-resolved');
    const closedTitle = uniqueTitle('filter-closed');
    const allTitles = [openTitle, inProgressTitle, resolvedTitle, closedTitle];

    // 1. Create four issues with unique titles. Leave one Open, change one to In Progress,
    //    change one to In Progress then Resolved, and change one to Closed.
    for (const title of allTitles) {
      await issuesPage.createIssue(title);
      await expect(issuesPage.row(title)).toBeVisible();
      await expect(issuesPage.row(title).getByTestId('status-badge-open')).toBeVisible();
    }

    // Wait for each badge to update before the next action so the test does not race the PATCH.
    await issuesPage.changeStatus(inProgressTitle, 'In Progress');
    await expect(issuesPage.row(inProgressTitle).getByTestId('status-badge-in_progress')).toBeVisible();

    await issuesPage.changeStatus(resolvedTitle, 'In Progress');
    await expect(issuesPage.row(resolvedTitle).getByTestId('status-badge-in_progress')).toBeVisible();
    await issuesPage.changeStatus(resolvedTitle, 'Resolved');
    await expect(issuesPage.row(resolvedTitle).getByTestId('status-badge-resolved')).toBeVisible();

    // Open -> Closed is offered directly.
    await issuesPage.changeStatus(closedTitle, 'Closed');
    await expect(issuesPage.row(closedTitle).getByTestId('status-badge-closed')).toBeVisible();

    const cases = [
      { filter: 'Open', visible: openTitle },
      { filter: 'In Progress', visible: inProgressTitle },
      { filter: 'Resolved', visible: resolvedTitle },
      { filter: 'Closed', visible: closedTitle },
    ];

    // 2. Filter by Open, then In Progress, then Resolved, then Closed.
    for (const { filter, visible } of cases) {
      await issuesPage.filterByStatus(filter);
      await expect(issuesPage.row(visible)).toBeVisible();
      for (const title of allTitles.filter((t) => t !== visible)) {
        await expect(issuesPage.row(title)).toHaveCount(0);
      }
    }

    // 3. Filter by All.
    await issuesPage.filterByStatus('All');
    for (const title of allTitles) {
      await expect(issuesPage.row(title)).toBeVisible();
    }
  });
});
