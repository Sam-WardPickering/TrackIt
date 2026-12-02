import { type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export async function runAxeScan(page: Page, disableRules: string[] = []) {
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .disableRules(disableRules)
        .analyze();

    return results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious'
    );
}