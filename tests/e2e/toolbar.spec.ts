import { expect, test, type Page } from "@playwright/test";
import { openApp, openWithDialog, pngFile } from "./helpers/fixtures";

/** Tool bar controls that wrap onto extra lines, poke out of the bar, or are cut off. */
async function misfits(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>("[data-testid=toolbar]")!;
    const b = bar.getBoundingClientRect();
    const out: string[] = [];
    for (const el of bar.querySelectorAll<HTMLElement>("button, label")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const name = el.textContent?.trim() || el.title;
      if (r.height > 34) out.push(`${name}: wraps`);
      if (r.top < b.top || r.bottom > b.bottom || r.left < b.left || r.right > b.right) out.push(`${name}: clipped`);
    }
    if (bar.scrollWidth > bar.clientWidth) out.push("tool bar overflows");
    const opts = document.querySelector<HTMLElement>("[data-testid=tool-options]")!;
    if (opts.scrollWidth > opts.clientWidth) out.push("tool options overflow");
    return out;
  });
}

test.describe("tool bar fits on one line", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await openWithDialog(page, [await pngFile(page, "photo.png", 200, 150)]);
  });

  // 800 px is the desktop window's minimum width (src-tauri/tauri.conf.json).
  for (const width of [1400, 1100, 960, 800]) {
    for (const tool of ["move", "scissors"] as const) {
      test(`${tool} options at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 700 });
        await page.getByTestId(`tool-${tool}`).click();
        await expect(page.getByTestId(`tool-${tool}`)).toHaveAttribute("aria-pressed", "true");
        expect(await misfits(page)).toEqual([]);
      });
    }
  }

  test("narrow windows show tool buttons as icons, and each keeps its name as a tooltip", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    const scissors = page.getByTestId("tool-scissors");
    await expect(scissors.locator(".tool-label")).toBeHidden();
    await expect(scissors).toHaveAttribute("title", "Scissors (S)");
    await page.setViewportSize({ width: 1400, height: 700 });
    await expect(scissors.locator(".tool-label")).toBeVisible();
  });
});
