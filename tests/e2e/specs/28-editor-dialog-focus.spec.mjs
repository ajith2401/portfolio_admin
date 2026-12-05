// The shared editor modal (src/components/ui/dialog.jsx) must keep keyboard focus inside itself and
// hand it back to the opener on close (WCAG 2.4.3). Before 2026-12-05 focus stayed on the page
// behind the modal and Tab walked through the hidden dashboard.
import { test, expect } from "@playwright/test";

test("editor dialog: named, focus moves in, Tab stays inside, Escape restores focus", async ({
  page,
}) => {
  await page.goto("/admin/tech-blog");
  const opener = page.getByRole("button", { name: "Add New" });
  await opener.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: /Create New/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");

  const focusInside = () =>
    page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  await expect.poll(focusInside).toBe(true);

  // Wait for the lazily loaded editor, then walk well past its last field in both directions.
  await expect(dialog.locator("input").first()).toBeVisible();
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press("Tab");
    expect(await focusInside(), `Tab #${i + 1} left the dialog`).toBe(true);
  }
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusInside(), `Shift+Tab #${i + 1} left the dialog`).toBe(
      true,
    );
  }

  // Nothing typed, so Escape closes without the unsaved-changes prompt.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});
