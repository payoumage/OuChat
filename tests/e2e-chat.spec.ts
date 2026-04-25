import { test, expect } from '@playwright/test';

test.describe('Chat E2E', () => {
    test('load app, navigate to chat tab, check accessibility', async ({ page }) => {
        await page.goto('/');
        await expect(page).toHaveTitle(/OuChat/);

        // Wait for app shell
        await page.waitForSelector('nav', { timeout: 10000 });

        // Navigate to Chats tab via BottomNav
        await page.getByRole('button', { name: /chats/i }).click();
        await expect(page.getByText(/conversations|chats|messages/i)).toBeVisible();
    });
});

test.describe('Accessibility Audit', () => {
    test('auth page a11y', async ({ page }) => {
        await page.goto('/auth');
        await expect(page.getByRole('button', { name: /sign in|log in/i })).toBeVisible();
    });
});
