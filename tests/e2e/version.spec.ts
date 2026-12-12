import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openApp } from "./helpers/fixtures";

const { version } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

test("the window title and status bar show the app version", async ({ page }) => {
  await openApp(page);
  // Local and release builds have no build name; CI adds "(dev-<sha>)" for dev builds.
  await expect(page).toHaveTitle(`MemeForge ${version}`);
  const label = page.getByTestId("app-version");
  await expect(label).toHaveText(`v${version}`);
  await expect(label).toHaveAttribute("title", `MemeForge ${version}`);
  // It sits at the right end of the status bar, clear of the document info.
  const bar = (await page.getByTestId("status").boundingBox())!;
  const box = (await label.boundingBox())!;
  expect(bar.x + bar.width - (box.x + box.width)).toBeLessThan(16);
});
