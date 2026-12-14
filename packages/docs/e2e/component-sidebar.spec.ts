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
  const chat = sidebar.getByRole('button', { name: /Chat \/ Composer and controls/i })
  const lists = sidebar.getByRole('button', { name: /Lists & search/i })
  const composer = sidebar.getByRole('link', { name: 'ChatComposer', exact: true })
  await expect(chat).toHaveAttribute('aria-expanded', 'true')
  await expect(composer).toHaveCount(1)
  await lists.click()
  await expect(lists).toHaveAttribute('aria-expanded', 'false')
  await chat.click()
  await expect(chat).toHaveAttribute('aria-expanded', 'false')
  await chat.press('Tab')
  await expect(lists).toBeFocused()

  await page.goto('/components/chat/chat-composer')
  await expect(lists).toHaveAttribute('aria-expanded', 'false')
  await expect(chat).toHaveAttribute('aria-expanded', 'true')
  await expect(composer).toHaveAttribute('aria-current', 'page')
  expect(errors).toEqual([])
})
