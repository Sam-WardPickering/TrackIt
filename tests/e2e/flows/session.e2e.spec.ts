import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { users } from '../../test-data/users';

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

            await expect(page).toHaveURL(/\/login$/);
            await expect(loginPage.heading).toBeVisible();
        });
    });
});