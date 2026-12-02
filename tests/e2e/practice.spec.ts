import { expect, test } from '@playwright/test';

test('practice: answer, see rationale, attempt is logged, summary appears', async ({ page }) => {
  await page.goto('practice/?mode=weighted&n=5');
  for (let i = 0; i < 5; i++) {
    await page.locator('.q-opt-main').first().click();
    const q = page.locator('.q');
    if ((await q.getAttribute('class'))?.includes('multi')) await page.locator('.q-opt-main').nth(1).click();
    const check = page.getByRole('button', { name: /Check/ });
    if (await check.isDisabled()) await page.locator('.q-opt-main').nth(1).click();
    await check.click();
    await expect(page.locator('.q-explain')).toBeVisible();
    await page.getByRole('button', { name: /Next|Finish/ }).click();
  }
  await expect(page.getByText('Accuracy')).toBeVisible();
  const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem('ccdvf:v2:attempts') || '[]').length);
  expect(attempts).toBe(5);
});

test('lesson page reads top to bottom, embeds practice, and can be marked complete', async ({ page }) => {
  await page.goto('objective/claude-application-design/#practice');
  await expect(page.locator('#practice')).toBeVisible();
  await expect(page.locator('article.lesson-body')).toBeVisible();
  await expect(page.getByRole('heading', { name: "What you'll learn" })).toBeVisible();
  await page.getByRole('button', { name: 'Mark lesson complete' }).click();
  await expect(page.getByRole('button', { name: /Completed/ })).toBeVisible();
  const done = await page.evaluate(() => JSON.parse(localStorage.getItem('ccdvf:v2:lessons') || '{}'));
  expect(Object.keys(done)).toContain('claude-application-design');
  await page.goto('learn/');
  await expect(page.locator('a.lesson-row[data-lesson="claude-application-design"][data-done]')).toBeVisible();
});
