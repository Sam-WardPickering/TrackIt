import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';
import { uniqueTitle } from '../../helpers/issues';

test.describe('Session', () => {

    test.describe('when logged in', () => {

        test.beforeEach(async ({ page }) => {
            const loginPage = new LoginPage(page);
            await loginPage.goto();
            await loginPage.login(users.admin.email, users.admin.password);

            await expect(page).toHaveURL(/\/issues$/);
        });

        test('Logging out returns to the login page', async ({ page }) => {
            const issuesPage = new IssuesPage(page);
            const loginPage = new LoginPage(page);

            await issuesPage.logout();

            await expect(loginPage.heading).toBeVisible();
            await expect(page).toHaveURL(/\/login$/);
        });

        test('Refreshing the page keeps the user logged in', async ({ page }) => {            
            const issuesPage = new IssuesPage(page);
            const title = uniqueTitle('refresh');

            await issuesPage.createIssue(title);
            await expect(issuesPage.row(title)).toBeVisible();

            await page.reload();

            await expect(issuesPage.row(title)).toBeVisible();
            await expect(page).toHaveURL(/\/issues$/);
        });

        test('Logging out after a page refresh returns to the login page', async ({ page }) => {
            const issuesPage = new IssuesPage(page);
            const loginPage = new LoginPage(page);

            await page.reload();
            await issuesPage.logout();

            await expect(loginPage.heading).toBeVisible();
            await expect(page).toHaveURL(/\/login$/);
        });
    });

    test('A bad saved token sends the user to the login page', async ({ page }) => {
        const loginPage = new LoginPage(page);

        await loginPage.goto();
        await page.evaluate(() => localStorage.setItem('trackit_token', 'not-a-real-token'));

        await page.goto('/issues');

        await expect(page).toHaveURL(/\/login$/);
        await expect(loginPage.heading).toBeVisible();
    });
});