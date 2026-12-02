import { test, expect } from '@playwright/test'

// Locks the entry points that exist on main. /login redirects to /, where the
// sign-in card lives. proxy.ts still gates volunteer, org, and admin routes
// on the kindly_role cookie.

test.describe('public entry', () => {
  test('the homepage still has its headline and sign-in card', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Make a difference/ })).toBeVisible()
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('/login and /signup both reach the sign-in card', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()

    await page.goto('/signup')
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to a volunteer page reaches the sign-in card', async ({ page }) => {
    await page.goto('/home')
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to an organisation page reaches the sign-in card', async ({ page }) => {
    await page.goto('/org-home')
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('a signed-out visit to admin reaches the sign-in card', async ({ page }) => {
    await page.goto('/admin')
    await expect(page.getByPlaceholder('name@example.com')).toBeVisible()
  })

  test('an organisation cookie cannot open the volunteer home', async ({ page, context }) => {
    await context.addCookies([
      { name: 'kindly_role', value: 'org', url: 'http://localhost:3000' },
    ])
    const response = await page.goto('/home')
    expect(response?.url()).toMatch(/\/org-home/)
  })

  test('a volunteer cookie cannot open the organisation home', async ({ page, context }) => {
    await context.addCookies([
      { name: 'kindly_role', value: 'volunteer', url: 'http://localhost:3000' },
    ])
    const response = await page.goto('/org-home')
    expect(response?.url()).toMatch(/\/home/)
  })

  test('events stay open without signing in', async ({ page }) => {
    await page.goto('/events')
    await expect(page).toHaveURL(/\/events/)
  })
})
