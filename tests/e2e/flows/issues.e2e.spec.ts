import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Issues', () => {
    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);
        await loginPage.goto();
        await loginPage.login(users.admin.email, users.admin.password);
        await expect(page).toHaveURL(/\/issues$/);
    });

    test('Filtering by Open shows only open issues', async ({ page }) => {
        const issuesPage = new IssuesPage(page);
        const titleOpen = uniqueTitle('filter-open');
        const titleClosed = uniqueTitle('filter-closed');

        await issuesPage.createIssue(titleOpen);
        await expect(issuesPage.row(titleOpen).getByTestId('status-badge-open')).toBeVisible();

        await issuesPage.createIssue(titleClosed);
        await issuesPage.changeStatus(titleClosed, 'closed');
        await expect(issuesPage.row(titleClosed).getByTestId('status-badge-closed')).toBeVisible();

        await issuesPage.filterByStatus('open');

        await expect(issuesPage.row(titleOpen).getByTestId('status-badge-open')).toBeVisible();
        await expect(issuesPage.row(titleClosed)).toHaveCount(0);
    });
});