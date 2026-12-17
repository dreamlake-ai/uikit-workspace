import { expect, test } from '@playwright/test'

test('component sections remember folds and open the current page on a direct visit', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/components/button')
  await expect(page.locator('.doc-reading-footer')).toHaveAttribute('data-pinned', /true|false/, {
    timeout: 30000,
  })
  const sidebar = page.getByRole('complementary', { name: 'Sections' })
  const chat = sidebar.getByRole('button', { name: /^Chat\s/i })
  const lists = sidebar.getByRole('button', { name: /Lists & search/i })
  const composer = sidebar.getByRole('link', { name: 'ChatComposer', exact: true })
  await expect(chat).toHaveCount(0)
  await lists.click()
  await expect(lists).toHaveAttribute('aria-expanded', 'false')
  await page.locator('a[href="/chat"]').first().click()
  await expect(composer).toHaveCount(1)
  await expect(lists).toHaveCount(0)
  await page.goto('/chat/chat-composer')
  await expect(composer).toHaveAttribute('aria-current', 'page')
  await page.goto('/components/button')
  await expect(lists).toHaveAttribute('aria-expanded', 'false')
  await lists.press('Tab')
  await expect(sidebar.getByRole('button', { name: /Navigation/i })).toBeFocused()
  expect(errors).toEqual([])
})
