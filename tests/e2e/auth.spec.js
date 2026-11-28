import { expect, test } from '@playwright/test'

test.beforeEach(async ({ context, baseURL }) => {
  // All non-app traffic is intercepted, including unexpected API calls. These tests
  // must never reach the development backend or an external service.
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== baseURL) return route.abort()
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/oauth2/')) {
      return route.fulfill({ status: 503, json: { message: 'Unexpected test API request' } })
    }
    return route.continue()
  })
})

test('a protected page redirects guests and a failed login can be retried', async ({ page }) => {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 403,
      json: { message: 'Invalid test credentials' },
    }),
  )
  await page.goto('/mypage')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.getByRole('textbox', { name: 'EMAIL', exact: true }).fill('test@example.com')
  await page.locator('input[type="password"]').fill('wrong-password')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page.locator('.form-error')).toHaveText('Invalid test credentials')
  await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeEnabled()
  expect(await page.evaluate(() => localStorage.getItem('agenthubToken'))).toBeNull()
})

test('an expired stored session is removed and redirects to login', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('agenthubToken', 'expired-test-token')
    localStorage.setItem('agenthubUser', '{"id":7,"nickname":"Test"}')
  })
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 401, json: { code: 'EXPIRED' } }),
  )
  await page.goto('/mypage')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  expect(
    await page.evaluate(() => [
      localStorage.getItem('agenthubToken'),
      localStorage.getItem('agenthubUser'),
    ]),
  ).toEqual([null, null])
})

test('analysis Markdown still renders Mermaid diagrams after the security upgrade', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('agenthubToken', 'test-token')
    localStorage.setItem('agenthubUser', '{"id":7,"nickname":"Test"}')
  })
  await page.route('**/api/repositories/7', (route) =>
    route.fulfill({
      json: {
        id: 7,
        fullName: 'test/agent',
        description: 'Test repository',
        language: 'JavaScript',
        topics: ['agent'],
        stars: 12,
        forks: 2,
        agentScore: 50,
        htmlUrl: 'https://example.com/test/agent',
        analysisId: 3,
        analysisStatus: 'COMPLETED',
      },
    }),
  )
  await page.route('**/api/repositories/7/analysis', (route) =>
    route.fulfill({
      json: {
        analysisId: 3,
        repositoryId: 7,
        status: 'COMPLETED',
        reportTitle: 'Test report',
        reportBodyMarkdown:
          '# Architecture\n\n```mermaid\nflowchart LR\n  A[Browser] --> B[API]\n```',
      },
    }),
  )
  await page.route('**/api/repositories/7/bookmark', (route) =>
    route.fulfill({ json: { bookmarked: false } }),
  )
  await page.goto('/repositories/7')
  await expect(page.getByRole('heading', { name: 'test/agent' })).toBeVisible()
  const diagram = page.locator('.analysis-markdown .mermaid svg')
  await expect(diagram).toBeVisible({ timeout: 20_000 })
  await expect(diagram).toContainText('Browser')
  await expect(diagram).toContainText('API')
})
