import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { IssuesPage } from '../pages/IssuesPage';
import { RegisterPage } from '../pages/RegisterPage';
import { users } from '../../test-data/users';
import { runAxeScan } from '../../helpers/accessibility';

test.describe('Accessibility', () => {
    test('Login page has no accessibility violations', async ({ page }) => {
        const loginPage = new LoginPage(page);

        await loginPage.goto();

        await expect(loginPage.heading).toBeVisible();

        const violations = await runAxeScan(page);

        expect(violations).toEqual([]);
    });

    test('Register page has no accessibility violations', async ({ page }) => {
        const registerPage = new RegisterPage(page);

        await registerPage.goto();

        await expect(registerPage.heading).toBeVisible();

        const violations = await runAxeScan(page);

        expect(violations).toEqual([]);
    });
});