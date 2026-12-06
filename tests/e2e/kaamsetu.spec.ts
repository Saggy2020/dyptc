import { expect, test } from '@playwright/test';

test.describe('KAAM-SETU Critical Flows', () => {
  test('Worker signup -> profile -> public card -> discover search -> job post -> apply -> hire -> review', async ({
    page,
  }) => {
    // 1. Landing page & language switch (EN -> HI -> EN)
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'हिन्दी' }).first().click();
    await expect(page.getByText('काम-सेतु').first()).toBeVisible();
    await page.getByRole('button', { name: 'English' }).first().click();

    // 2. Worker OTP signup (123456) -> Worker ID generated
    await page.goto('/auth?role=worker');
    await page.getByLabel(/Full Name/i).fill('Prashant Sawant');
    await page.getByLabel(/Mobile Number/i).fill('9823099112');
    await page.getByRole('button', { name: /Send OTP/i }).click();
    await page.getByRole('button', { name: /Verify & Continue/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(page.getByRole('main').getByText(/KS-MH-26-/)).toBeVisible();

    // 3. Edit worker profile
    await page.goto('/onboarding/profile');
    await page.getByLabel(/Years of Experience/i).fill('7');
    await page.getByRole('button', { name: /Save Digital Worker Profile/i }).click();
    await expect(page.getByText(/Digital profile saved/i)).toBeVisible();

    // 4. Customer discovery & 2-worker compare
    await page.goto('/discover');
    await expect(page.getByText('Ramesh Kamble').first()).toBeVisible();
    await page.getByRole('button', { name: 'Compare', exact: true }).first().click();
    await page.getByRole('button', { name: 'Compare', exact: true }).first().click();
    await page.getByRole('button', { name: /Compare Now/i }).click();
    await expect(page.getByText('Side-by-Side Worker Comparison')).toBeVisible();
    await page.getByRole('button', { name: /Close modal/i }).click();

    // 5. Public Worker Digital Card & QR
    await page.goto('/worker/KS-MH-26-A7K2P9');
    await expect(page.getByText(/Bharosa Score Breakdown/).first()).toBeVisible();

    // 6. Customer posts job, worker applies, customer hires
    await page.goto('/auth');
    await page.getByRole('button', { name: /Customer: Ananya Deshmukh/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    await page.goto('/jobs/new');
    await page.getByLabel(/Job Title/i).fill('E2E Test Inverter Wiring');
    await page
      .getByLabel(/Site Scope/i)
      .fill('Install inverter changeover switch cleanly in Kothrud flat.');
    await page.getByRole('button', { name: /Publish Job/i }).click();
    await expect(page).toHaveURL(/\/jobs\/job-/);
    const jobUrl = page.url();

    // Switch to Demo Worker & apply
    await page.goto('/auth');
    await page.getByRole('button', { name: /Worker: Ramesh Kamble/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto(jobUrl);
    await page.getByRole('button', { name: /Apply Now/i }).click();
    await expect(page.getByText('Your Application Pipeline')).toBeVisible();

    // Switch back to Customer & hire
    await page.goto('/auth');
    await page.getByRole('button', { name: /Customer: Ananya Deshmukh/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto(jobUrl);
    await page.getByRole('button', { name: /Hire Worker/i }).click();
    await expect(page.getByText('HIRED').first()).toBeVisible();

    // 7. Dual Completion Confirmation & Verified Review
    await page.goto('/auth');
    await page.getByRole('button', { name: /Worker: Ramesh Kamble/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto('/reviews');
    await page.getByRole('button', { name: /Confirm Completed/i }).first().click();
    await expect(page.getByRole('status')).toBeVisible();

    await page.goto('/auth');
    await page.getByRole('button', { name: /Customer: Ananya Deshmukh/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto('/reviews');
    await page.getByRole('button', { name: /Confirm Completed/i }).first().click();
    await expect(page.getByRole('status')).toBeVisible();
    const feedbackInput = page.getByLabel(/Written Feedback/i);
    if (!(await feedbackInput.isVisible())) {
      await page.getByRole('button', { name: /Write Review/i }).first().click();
    }
    await feedbackInput.fill('Punctual, clean wiring, and tested RCCB safety thoroughly.');
    await page.getByRole('button', { name: /Submit Verified Review/i }).click();
    await expect(
      page.getByText('Punctual, clean wiring, and tested RCCB safety thoroughly.')
    ).toBeVisible();

    // 8. Impact & Safety pages
    await page.goto('/impact');
    await expect(page.getByText('KAAM-SETU Ecosystem Impact Dashboard')).toBeVisible();
    await page.goto('/safety');
    await expect(page.getByText('Fair Wage Benchmark Checker')).toBeVisible();
  });
});
