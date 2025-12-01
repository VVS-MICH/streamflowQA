// tests/example.spec.ts

import { test, expect } from '@playwright/test'; 
// Import the centralized setup function
import { setupWalletMocks } from './setup';
// Import key data
import { payerPublicKey } from '../utils/keypair'; 

const RECIPIENT_ADDRESS = payerPublicKey;
const LOCK_AMOUNT = '0.01';

// --- Global Setup (Before Each Test) ---
test.beforeEach(async ({ page }) => {
    // Call the centralized setup function
    await setupWalletMocks(page); 
});

// --- Test: Create a time-based lock ---
test('Create a time-based token lock to self on Solana devnet', async ({ page }) => {
    
    // Connect Wallet
    await page.getByRole('button', { name: 'Connect' }).click();
    await page.getByText('Phantom').click(); 

    // Handle initial 'Maybe later' setup popup
    const maybeLaterBtn = page.getByRole('button', { name: 'Maybe later' });
    try {
        await maybeLaterBtn.waitFor({ state: 'visible', timeout: 5000 });
        await maybeLaterBtn.click();
    } catch (error) {
        // Pop-up not present, continue.
    }

    // Verify successful connection by checking the truncated address
    const addressFragment = RECIPIENT_ADDRESS.substring(0, 4);
    const walletMenuButton = page.locator('button[id^="headlessui-menu-button"]');
    await expect(walletMenuButton).toContainText(addressFragment, { timeout: 15000 });

    // Switch to Devnet environment
    await walletMenuButton.click(); 
    await page.locator('[id^="headlessui-switch"]').click(); 
    await expect(page.getByRole('button', { name: 'Exit Devnet' })).toBeVisible();

    // Navigate to the Locks creation flow
    await page.getByRole('link', { name: 'Locks' }).click();
    await page.getByRole('button', { name: 'Create New' }).click();
    
    // Select Time-based lock type
    await page.locator('label').filter({ hasText: 'Time-basedLock your tokens' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Select the Solana token (SOL)
    await page.getByRole('combobox', { name: 'Token *' }).click();
    await page.getByRole('option', { name: 'Solana (SOL)' }).click();

    // Set the unlock date/time (tomorrow at 12:00 PM)
    const now = new Date();
    now.setDate(now.getDate() + 1); 
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const yyyy = now.getFullYear();
    const formattedDate = `${mm}/${dd}/${yyyy}, 12:00 PM`; 

    const dateInput = page.getByRole('textbox', { name: 'Unlock Schedule * Select date' });
    await dateInput.click();
    await dateInput.fill(formattedDate);
    await page.getByRole('button', { name: 'Select date & time' }).click();
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(dateInput).toHaveValue(formattedDate);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Add the recipient and amount
    await page.getByRole('button', { name: 'Add manually' }).click();
    await page.getByRole('textbox', { name: 'Wallet address *' }).fill(RECIPIENT_ADDRESS); 
    await page.getByRole('textbox', { name: 'Amount * SOL' }).fill(LOCK_AMOUNT);
    await page.getByRole('button', { name: 'Confirm' }).click();

    // Proceed from Recipients page
    await expect(page.getByRole('heading', { name: 'Recipients' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    
    // Review and Initiate Lock Creation
    await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible();
    await page.getByRole('button', { name: 'Create Lock' }).click();

    // Handle the final verification modal
    await expect(page.locator('div').filter({ hasText: 'Verify Your AddressTo' }).nth(5)).toBeVisible({timeout: 10000});
    await page.locator('label').filter({ hasText: 'By checking this box, I' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    
    // Click the final confirmation (triggers the RPC mock)
    await page.getByRole('button', { name: /confirm|approve/i }).click(); 
    
    // Verify successful completion
    await expect(page.getByText('Token Lock Created Successfully')).toBeVisible({ timeout: 20000 });
    
    // Get and verify the Contract ID in the Locks list
    const contractIDLocator = page.locator('div:has-text("Contract ID") + div').first();
    await contractIDLocator.waitFor({ state: 'visible' });
    const contractID = await contractIDLocator.innerText();

    await page.getByRole('link', { name: 'Locks' }).click(); 
    await expect(page.getByText(contractID)).toBeVisible({ timeout: 25000 });
});