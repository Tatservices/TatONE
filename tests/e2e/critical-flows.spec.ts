import { test, expect } from '@playwright/test';

const USER = process.env.ADMIN_USER || 'admin';
const PASS = process.env.ADMIN_PASS || 'TATAdmin@2025!';

test.describe('Critical Business Flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(process.env.E2E_BASE_URL || 'http://localhost:5173');
    
    // Login
    await page.fill('input[name="username"], #username', USER);
    await page.fill('input[name="password"], #password', PASS);
    await page.click('button:has-text("Login"), [data-testid="login-submit"]');
    
    // Wait for dashboard to load
    await expect(page.getByText(/dashboard/i)).toBeVisible({ timeout: 10000 });
  });

  test('Complete Enquiry to Client Conversion Flow', async ({ page }) => {
    // Navigate to Enquiries
    await page.getByRole('link', { name: /enquir/i }).click();
    await expect(page.getByText(/client enquiries/i)).toBeVisible();

    // Create New Enquiry
    await page.click('[data-testid="button-create-enquiry"]');
    
    // Fill enquiry form
    await page.fill('input[name="companyName"]', 'Test Company Ltd');
    await page.fill('input[name="contactPerson"]', 'John Doe');
    await page.fill('input[name="phone"]', '9876543210');
    await page.fill('input[name="email"]', 'john@testcompany.com');
    
    // Select enquiry mode
    await page.selectOption('select[name="enquiryMode"]', 'phone');
    
    // Add service categories (this might need adjustment based on actual UI)
    await page.click('button:has-text("Add Service")');
    await page.selectOption('select[name="category"]', 'Cleaning');
    
    // Submit enquiry
    await page.click('button[type="submit"]');
    
    // Verify enquiry was created
    await expect(page.getByText('Test Company Ltd')).toBeVisible();
    
    // Convert to Active Client
    await page.getByRole('link', { name: /clients/i }).click();
    await expect(page.getByText(/active clients/i)).toBeVisible();
    
    // Add new client (converted from enquiry)
    await page.click('[data-testid="button-create-client"]');
    await page.fill('input[name="companyName"]', 'Test Company Ltd');
    await page.fill('input[name="contactPerson"]', 'John Doe');
    await page.fill('input[name="phone"]', '9876543210');
    
    // Set billing configuration
    await page.selectOption('select[name="billingType"]', 'contract');
    await page.selectOption('select[name="billingCycle"]', 'monthly');
    
    await page.click('button[type="submit"]');
    
    // Verify client was created
    await expect(page.getByText('Test Company Ltd')).toBeVisible();
  });

  test('Service Ticket Creation and Assignment Flow', async ({ page }) => {
    // Navigate to Service Tickets
    await page.getByRole('link', { name: /ticket/i }).click();
    await expect(page.getByText(/service tickets/i)).toBeVisible();

    // Create New Ticket
    await page.click('[data-testid="button-create-ticket"]');
    
    // Fill ticket form
    await page.fill('input[name="clientId"]', 'client-123');
    await page.fill('input[name="serviceType"]', 'HVAC Maintenance');
    await page.selectOption('select[name="priority"]', 'high');
    await page.fill('textarea[name="description"]', 'Air conditioning not working in conference room');
    await page.fill('input[name="slaHours"]', '24');
    
    await page.click('button[type="submit"]');
    
    // Verify ticket was created
    await expect(page.getByText('HVAC Maintenance')).toBeVisible();
    await expect(page.getByText('High')).toBeVisible();
  });

  test('Car Rental Booking Flow', async ({ page }) => {
    // Navigate to Car Rentals
    await page.getByRole('link', { name: /car rental/i }).click();
    await expect(page.getByText(/car rentals/i)).toBeVisible();

    // Create New Booking
    await page.click('[data-testid="button-create-booking"]');
    
    // Fill booking form
    await page.fill('input[name="customerName"]', 'Alice Smith');
    await page.fill('input[name="customerPhone"]', '9876543210');
    await page.fill('input[name="pickupLocation"]', 'Electronic City');
    await page.fill('input[name="dropLocation"]', 'Airport');
    
    // Set pickup date/time (adjust based on actual date picker implementation)
    await page.fill('input[name="pickupDateTime"]', '2025-12-25T09:00');
    
    // Select vehicle type
    await page.selectOption('select[name="vehicleType"]', 'sedan');
    
    await page.click('button[type="submit"]');
    
    // Verify booking was created
    await expect(page.getByText('Alice Smith')).toBeVisible();
    await expect(page.getByText('Electronic City')).toBeVisible();
  });

  test('Billing and Invoice Generation Flow', async ({ page }) => {
    // Navigate to Billing
    await page.getByRole('link', { name: /billing/i }).click();
    await expect(page.getByText(/billing management/i)).toBeVisible();

    // Switch to Client Billing tab
    await page.click('button:has-text("Client Billing")');
    
    // Create New Invoice
    await page.click('[data-testid="button-create-invoice"]');
    
    // Fill invoice form
    await page.selectOption('select[name="clientId"]', { index: 1 }); // Select first available client
    await page.fill('input[name="amount"]', '15000');
    await page.fill('input[name="description"]', 'Monthly facility management services');
    
    await page.click('button[type="submit"]');
    
    // Verify invoice was created
    await expect(page.getByText('15000')).toBeVisible();
  });

  test('Admin User Management Flow', async ({ page }) => {
    // Navigate to Admin
    await page.getByRole('link', { name: /admin/i }).click();
    await expect(page.getByText(/admin management/i)).toBeVisible();

    // Create New User
    await page.click('[data-testid="button-create-user"]');
    
    // Fill user form
    await page.fill('input[name="username"]', 'testuser123');
    await page.fill('input[name="password"]', 'TATTest@2025!');
    await page.selectOption('select[name="role"]', 'user');
    
    await page.click('button[type="submit"]');
    
    // Verify user was created
    await expect(page.getByText('testuser123')).toBeVisible();
    
    // Test user deletion
    await page.click(`[data-testid="button-delete-testuser123"]`);
    await page.click('button:has-text("Yes")'); // Confirm deletion
    
    // Verify user was deleted
    await expect(page.getByText('testuser123')).not.toBeVisible();
  });

  test('Global Search Functionality', async ({ page }) => {
    // Test command palette
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/search/i)).toBeVisible();
    
    // Search for something
    await page.fill('[placeholder*="search"]', 'test company');
    
    // Should show search results
    await expect(page.getByText(/results/i)).toBeVisible({ timeout: 5000 });
    
    // Close search
    await page.keyboard.press('Escape');
  });

  test('Data Export/Import Functionality', async ({ page }) => {
    // Navigate to Service Partners
    await page.getByRole('link', { name: /partner/i }).click();
    
    // Test export functionality
    await page.click('[data-testid="button-export"]');
    
    // Should trigger download (we can't verify the actual file in E2E tests)
    // but we can verify the button works without errors
    
    // Test import functionality
    await page.click('[data-testid="button-import"]');
    await expect(page.getByText(/import/i)).toBeVisible();
  });
});

test.describe('Error Handling and Edge Cases', () => {
  test('should handle network failures gracefully', async ({ page }) => {
    await page.goto(process.env.E2E_BASE_URL || 'http://localhost:5173');
    
    // Login
    await page.fill('input[name="username"], #username', USER);
    await page.fill('input[name="password"], #password', PASS);
    await page.click('button:has-text("Login"), [data-testid="login-submit"]');
    
    // Simulate network failure
    await page.route('**/api/**', route => route.abort());
    
    // Try to navigate somewhere that requires API call
    await page.getByRole('link', { name: /enquir/i }).click();
    
    // Should show error message or loading state, not crash
    await expect(page.getByText(/error|loading|failed/i)).toBeVisible({ timeout: 10000 });
  });

  test('should validate required fields', async ({ page }) => {
    await page.goto(process.env.E2E_BASE_URL || 'http://localhost:5173');
    
    // Login
    await page.fill('input[name="username"], #username', USER);
    await page.fill('input[name="password"], #password', PASS);
    await page.click('button:has-text("Login"), [data-testid="login-submit"]');
    
    // Navigate to enquiries and try to create invalid enquiry
    await page.getByRole('link', { name: /enquir/i }).click();
    await page.click('[data-testid="button-create-enquiry"]');
    
    // Try to submit without filling required fields
    await page.click('button[type="submit"]');
    
    // Should show validation errors
    await expect(page.getByText(/required|invalid/i)).toBeVisible();
  });
});