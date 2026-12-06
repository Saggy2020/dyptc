import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Minimal valid 1x1 PNG buffer for real portfolio file upload testing without committing binary fixtures
const ONE_PX_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64'
);

test.describe('KAAM-SETU End-to-End & Accessibility Journeys', () => {
  test('Worker signup -> profile -> portfolio upload -> QR card + language switch', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Language switch roundtrip (EN -> HI -> MR -> EN) using main hero picker cleanly
    const heroLangGroup = page.getByRole('main').getByRole('group', { name: 'Language selection' });
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/locale') && r.status() === 200),
      heroLangGroup.getByRole('button', { name: 'हिन्दी' }).click(),
    ]);
    await expect(page.getByText('काम-सेतु').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/locale') && r.status() === 200),
      heroLangGroup.getByRole('button', { name: 'मराठी' }).click(),
    ]);
    await expect(page.getByRole('heading', { level: 1, name: /प्रत्येक कौशल्याला/i })).toBeVisible();

    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/locale') && r.status() === 200),
      heroLangGroup.getByRole('button', { name: 'English' }).click(),
    ]);
    await expect(page.getByRole('heading', { level: 1, name: /Every Skill Deserves/i })).toBeVisible();

    // Worker OTP signup (demo OTP 123456)
    await page.goto('/auth?role=worker');
    await page.getByLabel(/Full Name/i).fill('Prashant Sawant');
    await page.getByLabel(/Mobile Number/i).fill('9823099112');
    await page.getByRole('button', { name: /Send OTP/i }).click();
    await page.getByRole('button', { name: /Verify & Continue/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    const idText = (await page.getByRole('main').innerText()).match(/KS-[A-Z]{2}-\d{2}-[A-Z0-9]{6}/)?.[0];
    expect(idText).toBeTruthy();

    // Profile edit
    await page.goto('/onboarding/profile');
    await page.getByLabel(/Years of Experience/i).fill('7');
    await page.getByRole('button', { name: /Save Digital Worker Profile/i }).click();
    await expect(page.getByText(/Digital profile saved/i)).toBeVisible();

    // Portfolio photo upload
    await page.goto('/portfolio');
    await page.getByRole('button', { name: /Add Work Project/i }).click();
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: 'site-after.png',
      mimeType: 'image/png',
      buffer: ONE_PX_PNG,
    });
    await page.getByLabel(/Project Title/i).fill('3BHK Distribution Board Wiring');
    await page
      .getByLabel(/Work Description/i)
      .fill('Installed concealed RCCB, MCB isolation box, and clean copper earthing.');
    await page.getByRole('button', { name: /Publish Work Project/i }).click();
    await expect(page.getByText('3BHK Distribution Board Wiring')).toBeVisible();

    // QR Card page
    await page.goto(`/worker/${idText}`);
    await expect(page.getByText(/Bharosa Score Breakdown/).first()).toBeVisible();
    await expect(page.getByRole('img', { name: new RegExp(`QR code for ${idText}`, 'i') })).toBeVisible();
  });

  test('Discovery compare -> view profile -> QR scan -> job pipeline (apply, shortlist, hire, complete, review) -> admin approval', async ({
    page,
  }) => {
    // 1. Customer discovery & 2-worker compare -> profile view
    await page.goto('/discover');
    await expect(page.getByText('Ramesh Kamble').first()).toBeVisible();
    await page.getByRole('button', { name: 'Compare', exact: true }).first().click();
    await page.getByRole('button', { name: 'Compare', exact: true }).first().click();
    await page.getByRole('button', { name: /Compare Now/i }).click();
    await expect(page.getByText('Side-by-Side Worker Comparison')).toBeVisible();
    await page.getByRole('button', { name: /Close modal/i }).click();

    await page.goto('/worker/KS-MH-26-A7K2P9');
    await expect(page.getByText(/Bharosa Score Breakdown/).first()).toBeVisible();

    // 2. Live QR scan lookup
    await page.goto('/scan');
    await page.getByPlaceholder('KS-MH-26-A7K2P9').fill('KS-MH-26-A7K2P9');
    await page.getByRole('button', { name: 'Verify', exact: true }).click();
    await expect(page.getByText('Ramesh Kamble').first()).toBeVisible();

    // 3. Customer posts job -> Worker applies -> Customer shortlists & hires -> Dual completion + review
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

    // Worker applies
    await page.goto('/auth');
    await page.getByRole('button', { name: /Worker: Ramesh Kamble/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto(jobUrl);
    await page.getByRole('button', { name: /Apply Now/i }).click();
    await expect(page.getByText('Your Application Pipeline')).toBeVisible();

    // Customer shortlists & hires
    await page.goto('/auth');
    await page.getByRole('button', { name: /Customer: Ananya Deshmukh/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto(jobUrl);
    await page.getByRole('button', { name: 'Shortlist', exact: true }).click();
    await expect(page.getByText('SHORTLISTED').first()).toBeVisible();
    await page.getByRole('button', { name: /Hire Worker/i }).click();
    await expect(page.getByText('HIRED').first()).toBeVisible();

    // Dual completion confirm & verified review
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

    // 4. Admin verification queue approval
    await page.goto('/auth');
    await page.getByRole('button', { name: /Admin \/ Verifier/i }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin Trust/i })).toBeVisible();
    const approveButtons = page.getByRole('button', { name: 'Approve' });
    if ((await approveButtons.count()) > 0) {
      await approveButtons.first().click();
      await expect(page.getByText('APPROVED').first()).toBeVisible();
    }
  });

  test('Low-data / offline fallback & mobile viewport responsiveness (390px)', async ({ page }) => {
    await page.goto('/settings');
    await page.getByRole('main').getByRole('button', { name: 'Low-Data Mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-low-bandwidth', 'true');

    await page.goto('/offline');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of ['/', '/discover', '/jobs', '/impact', '/safety', '/privacy']) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, `Horizontal overflow at ${width}px for ${path}`).toBeLessThanOrEqual(2);
      }
    }
  });

  test('WCAG Accessibility check (@axe-core/playwright) across main pages, 320px reflow, and High Contrast has zero violations', async ({
    page,
  }) => {
    const publicPages = [
      '/',
      '/auth',
      '/discover',
      '/jobs',
      '/scan',
      '/worker/KS-MH-26-A7K2P9',
      '/impact',
      '/safety',
      '/settings',
      '/privacy',
      '/team-builder',
      '/offline',
    ];

    const allViolations: Array<{ path: string; id: string; impact: string | null | undefined; nodes: number; help: string }> = [];
    for (const path of publicPages) {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      for (const v of results.violations) {
        allViolations.push({
          path,
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          help: v.help,
        });
      }
    }

    // Verify Skip to main content link works via keyboard Tab and scan High Contrast + Large Text mode
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeFocused();

    await page.getByRole('banner').getByRole('button', { name: 'High Contrast' }).click();
    await page.getByRole('banner').getByRole('button', { name: 'Large Text' }).click();
    await expect(page.locator('html')).toHaveClass(/high-contrast/);
    for (const hcPath of ['/', '/discover']) {
      await page.goto(hcPath);
      await expect(page.locator('html')).toHaveClass(/high-contrast/);
      const hcResults = await new AxeBuilder({ page }).analyze();
      for (const v of hcResults.violations) {
        allViolations.push({
          path: `${hcPath} [high-contrast+large-text]`,
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          help: v.help,
        });
      }
    }

    expect(allViolations, JSON.stringify(allViolations, null, 2)).toEqual([]);
  });
});
