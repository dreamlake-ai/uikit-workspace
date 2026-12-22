import { expect, test } from '@playwright/test'

test.describe('panel patterns', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/panel-patterns')
    // The docked example mounts after hydration, so it marks the page ready.
    await expect(page.getByRole('textbox', { name: 'Memo draft' })).toBeVisible({ timeout: 30_000 })
  })

  test('scene quick view: focus, Try and Stop, Escape returns to the card', async ({ page }) => {
    const card = page.getByRole('button', { name: /Paper lantern arm Scene/ })
    await card.click()
    const dialog = page.getByRole('dialog', { name: 'Paper lantern arm' })
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
    await expect(dialog.getByText('Still image. Press Try for the live view.')).toBeVisible()
    await dialog.getByRole('button', { name: 'Try' }).click()
    await expect(dialog.getByText('The app mounts the live 3D viewer here.')).toBeVisible()
    await dialog.getByRole('button', { name: 'Stop' }).click()
    await expect(dialog.getByText('Still image. Press Try for the live view.')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(card).toBeFocused()
  })

  test('bundle quick view shows failed, empty and loaded entries', async ({ page }) => {
    const state = page.getByLabel('Bundle entries')
    const card = page.getByRole('button', { name: /Kitchen shapes Bundle/ })
    const dialog = page.getByRole('dialog', { name: 'Kitchen shapes' })
    await state.selectOption('error')
    await card.click()
    await dialog.getByRole('button', { name: 'Retry' }).click()
    await expect(dialog.getByRole('list', { name: 'Entries' }).getByRole('listitem')).toHaveCount(12)
    await dialog.getByRole('button', { name: 'Close' }).click()
    await state.selectOption('empty')
    await card.click()
    await expect(dialog.getByText('This version has no entries.')).toBeVisible()
  })

  test('quick view stacks on a narrow screen and sits side by side when wide', async ({ page }) => {
    for (const [width, stacked] of [[390, true], [1280, false]] as const) {
      await page.setViewportSize({ width, height: 800 })
      await page.getByRole('button', { name: /Kitchen shapes Bundle/ }).click()
      const dialog = page.getByRole('dialog', { name: 'Kitchen shapes' })
      // Let the entrance animation finish before measuring.
      await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
      const stage = (await dialog.getByRole('region', { name: 'Bundle contents' }).boundingBox())!
      const open = (await dialog.getByRole('button', { name: 'Open' }).boundingBox())!
      expect(stacked ? open.y > stage.y + stage.height : open.x > stage.x + stage.width).toBe(true)
      const panel = (await dialog.boundingBox())!
      if (stacked) {
        // Close has its own strip, clear of the viewer.
        const close = (await dialog.getByRole('button', { name: 'Close' }).boundingBox())!
        expect(close.y + close.height).toBeLessThanOrEqual(stage.y)
      }
      expect(panel.x).toBeGreaterThanOrEqual(0)
      expect(panel.x + panel.width).toBeLessThanOrEqual(width)
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
    }
  })

  test('Open closes the quick view and jumps to the docked example', async ({ page }) => {
    await page.getByRole('button', { name: /Paper lantern arm Scene/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Open' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(
      page.getByRole('heading', { name: 'Full page with docked panels' }),
    ).toBeInViewport()
  })
})
