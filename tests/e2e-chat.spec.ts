import { test, expect } from '@playwright/test';
import { axe } from '@axe-core/playwright';

test.describe('Chat E2E', () => {
    test('load chat page, send message, check accessibility', async ({ page }) => {
        await page.goto('http://localhost:8080/chat');
        await expect(page).toHaveTitle(/OuChat/);

        // Basic chat flow
        await page.fill('[data-testid="message-input"]', 'Hello from e2e!');
        await page.click('[data-testid="send-button"]');
        await expect(page.locator('[data-testid="message-bubble"]')).toBeVisible();

        // Accessibility
        await page.runAndWaitForAxeViolations(async () => {
            await axe.check(page);
        });
        expect(await axe.check(page)).toHaveLength(0);
    });
});

test.describe('Accessibility Audit', () => {
    test('profile page a11y', async ({ page }) => {
        await page.goto('http://localhost:8080/profile');
        const violations = await axe.check(page);
        expect(violations.violations).toHaveLength(0);
    });
});
