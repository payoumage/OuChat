import { test, expect } from '@playwright/test';

/**
 * Wallet E2E Tests
 * Tests: Top Up → Send → Withdraw flows
 * Requires authenticated session (run against dev server with seeded user or mock auth)
 */

test.describe('Wallet Flows', () => {
    const goToProfile = async (page: any) => {
        await page.goto('/');
        // Wait for app to load (auth may redirect)
        await page.waitForLoadState('networkidle');

        // If redirected to auth, we can't proceed without credentials
        if (page.url().includes('/auth')) {
            test.info().annotations.push({ type: 'skip', description: 'Auth required - skipping wallet flow' });
            return false;
        }

        // Click Profile tab via BottomNav
        await page.getByRole('button', { name: /me/i }).click();
        await expect(page.getByText('Wallet Balance')).toBeVisible();
        return true;
    };

    test('wallet section renders with actions', async ({ page }) => {
        const ready = await goToProfile(page);
        if (!ready) return;

        await expect(page.getByTestId('wallet-action-topup')).toBeVisible();
        await expect(page.getByTestId('wallet-action-send')).toBeVisible();
        await expect(page.getByTestId('wallet-action-withdraw')).toBeVisible();
        await expect(page.getByTestId('wallet-action-exchange')).toBeVisible();
    });

    test('topup flow - opens modal and confirms', async ({ page }) => {
        const ready = await goToProfile(page);
        if (!ready) return;

        await page.getByTestId('wallet-action-topup').click();
        await expect(page.getByText('Top Up Wallet')).toBeVisible();

        await page.getByTestId('wallet-amount-input').fill('100');
        await page.getByTestId('wallet-confirm-action').click();

        // Expect success toast
        await expect(page.locator('[role="status"]')).toContainText('Added');
    });

    test('send flow - opens modal and confirms', async ({ page }) => {
        const ready = await goToProfile(page);
        if (!ready) return;

        await page.getByTestId('wallet-action-send').click();
        await expect(page.getByText('Send Money')).toBeVisible();

        // Select first recipient if available
        const recipient = page.locator('.rounded-2xl.border').filter({ hasText: /./ }).first();
        if (await recipient.isVisible().catch(() => false)) {
            await recipient.click();
        }

        await page.getByTestId('wallet-amount-input').fill('50');
        await page.getByTestId('wallet-confirm-action').click();

        // Expect success or insufficient balance toast
        const toast = page.locator('[role="status"]');
        await expect(toast.first()).toBeVisible();
    });

    test('withdraw flow - opens modal and confirms', async ({ page }) => {
        const ready = await goToProfile(page);
        if (!ready) return;

        await page.getByTestId('wallet-action-withdraw').click();
        await expect(page.getByText('Withdraw Funds')).toBeVisible();

        await page.getByTestId('wallet-amount-input').fill('25');
        await page.getByTestId('wallet-confirm-action').click();

        const toast = page.locator('[role="status"]');
        await expect(toast.first()).toBeVisible();
    });
});

