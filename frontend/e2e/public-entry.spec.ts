import { test, expect } from '@playwright/test'

// These guard the entry points the proxy and the old /login redirect depend on.
// No Supabase session is involved: proxy.ts only reads the kindly_role cookie.

test.describe('public entry', () => {
  test('the homepage still offers a way in', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Make a difference/ })).toBeVisible()
    const loginLink = page.getByRole('link', { name: 'Log in' })
    if (!(await loginLink.first().isVisible())) {
      await page.getByRole('button', { name: 'Open menu' }).click()
    }
    await loginLink.first().click()
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('/login and /signup both open the sign-in form', async ({ page }) => {
    await page.goto('/login')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()

    await page.goto('/signup')
    await expect(page).toHaveURL(/\/signup$/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to a volunteer page lands on the sign-in form', async ({ page }) => {
    await page.goto('/home')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to an organisation page lands on the sign-in form', async ({ page }) => {
    await page.goto('/org-home')
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to admin lands on the sign-in form', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('an organisation cookie cannot open the volunteer home', async ({ page, context }) => {
    await context.addCookies([
      { name: 'kindly_role', value: 'org', url: 'http://localhost:3000' },
    ])
    // The proxy redirects before the page loads. A later client redirect to
    // /login is the existing "cookie but no Supabase session" path.
    const response = await page.goto('/home')
    expect(response?.url()).toMatch(/\/org-home/)
  })

  test('a volunteer cookie cannot open the organisation home', async ({ page, context }) => {
    await context.addCookies([
      { name: 'kindly_role', value: 'volunteer', url: 'http://localhost:3000' },
    ])
    const response = await page.goto('/org-home')
    expect(response?.url()).toMatch(/\/home$/)
  })

  test('events stay open without signing in', async ({ page }) => {
    await page.goto('/events')
    await expect(page).toHaveURL(/\/events$/)
    const wayIn = page.getByRole('link', { name: 'Log in' }).or(page.getByRole('button', { name: 'Open menu' }))
    await expect(wayIn.first()).toBeVisible()
  })
})
