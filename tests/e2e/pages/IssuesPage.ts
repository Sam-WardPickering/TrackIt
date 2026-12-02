import { type Page, type Locator } from '@playwright/test';

export class IssuesPage {
    readonly page: Page;
    readonly titleInput: Locator;
    readonly addButton: Locator;
    readonly issuesList: Locator;
    readonly notice: Locator;
    readonly statusFilter: Locator;
    readonly logoutButton: Locator;
    readonly heading: Locator;

    constructor(page: Page) {
        this.page = page;
        this.titleInput = page.getByTestId('new-issue-title');
        this.addButton = page.getByTestId('create-issue-submit');
        this.issuesList = page.getByTestId('issues-list');
        this.notice = page.getByTestId('issues-notice');
        this.statusFilter = page.getByTestId('status-filter');
        this.logoutButton = page.getByTestId('logout');
        this.heading = page.getByRole('heading', { name: 'Issues', exact: true });
    }

    async goto() {
        await this.page.goto('/issues');
    }

    async createIssue(title: string) {
        await this.titleInput.fill(title);
        await this.addButton.click();
    }

    row(title: string): Locator {
        return this.issuesList.getByRole('listitem').filter({ hasText: title });
    }

    async changeStatus(title: string, status: string) {
        await this.page
        .getByRole('combobox', { name: `Change status for: ${title}` })
        .selectOption(status);
    }

    async filterByStatus(status: string) {
        await this.statusFilter.selectOption(status);
    }

    async deleteIssue(title: string) {
        await this.page.getByRole('button', { name: `Delete issue: ${ title }`}).click();
    }

    async logout() {
        await this.logoutButton.click();
    }
}