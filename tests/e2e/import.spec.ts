import { expect, test, type Page } from "@playwright/test";
import { gradient, hooks, openApp, solid, toPng } from "./helpers/fixtures";

async function pngFile(page: Page, name: string, w: number, h: number) {
  return { name, mimeType: "image/png", buffer: await toPng(page, gradient(w, h)) };
}

async function openWithDialog(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Control+o");
  await (await chooser).setFiles(files);
}

const status = (page: Page) => page.getByTestId("status");

test.beforeEach(async ({ page }) => openApp(page));

test("empty app shows the drop hint", async ({ page }) => {
  await expect(page.getByTestId("empty-hint")).toBeVisible();
  await expect(status(page)).toContainText("No image");
});

test("Ctrl+O imports images; the first sets the canvas size", async ({ page }) => {
  await openWithDialog(page, [await pngFile(page, "cat.png", 320, 200), await pngFile(page, "dog.png", 50, 40)]);
  await expect(status(page)).toHaveAttribute("data-layers", "2");
  await expect(status(page)).toContainText("320 × 200");
  await expect(page.getByTestId("empty-hint")).toBeHidden();
  expect(await hooks(page).layerNames()).toEqual(["cat", "dog"]);

  // A later import keeps the canvas size.
  await openWithDialog(page, [await pngFile(page, "big.png", 800, 600)]);
  await expect(status(page)).toHaveAttribute("data-layers", "3");
  await expect(status(page)).toContainText("320 × 200");
});

test("imported pixels reach the canvas", async ({ page }) => {
  const red = { name: "red.png", mimeType: "image/png", buffer: await toPng(page, solid(10, 10, [255, 0, 0, 255])) };
  await openWithDialog(page, [red]);
  await expect(status(page)).toHaveAttribute("data-layers", "1");
  const px = await hooks(page).readPixels();
  expect([px.width, px.height]).toEqual([10, 10]);
  expect(px.data.slice(0, 4)).toEqual([255, 0, 0, 255]);
});

test("drag and drop imports image files and ignores others", async ({ page }) => {
  const png = (await toPng(page, gradient(64, 48))).toString("base64");
  await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], "one.png", { type: "image/png" }));
    dt.items.add(new File([bytes], "two.png", { type: "image/png" }));
    dt.items.add(new File(["hello"], "notes.txt", { type: "text/plain" }));
    const target = document.querySelector('[data-testid="viewport"]')!;
    target.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true }));
    target.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, png);
  await expect(status(page)).toHaveAttribute("data-layers", "2");
  await expect(page.getByTestId("drop-overlay")).toBeHidden();
  expect(await hooks(page).layerNames()).toEqual(["one", "two"]);
  await expect(status(page)).toContainText("Couldn't open: notes.txt");
});

test("a broken image is reported and the rest still import", async ({ page }) => {
  await openWithDialog(page, [
    { name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a png") },
    await pngFile(page, "ok.png", 20, 20),
  ]);
  await expect(status(page)).toHaveAttribute("data-layers", "1");
  await expect(status(page)).toContainText("Couldn't open: broken.png");
});

test("Ctrl+Z undoes an import as one step, Ctrl+Y and Ctrl+Shift+Z redo", async ({ page }) => {
  await openWithDialog(page, [await pngFile(page, "a.png", 100, 80), await pngFile(page, "b.png", 30, 30)]);
  await expect(status(page)).toHaveAttribute("data-layers", "2");
  await expect(status(page)).toContainText("Ctrl+Z: undo import 2 images");

  await page.keyboard.press("Control+z");
  await expect(status(page)).toHaveAttribute("data-layers", "0");
  await expect(page.getByTestId("empty-hint")).toBeVisible();

  await page.keyboard.press("Control+y");
  await expect(status(page)).toHaveAttribute("data-layers", "2");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+Shift+z");
  await expect(status(page)).toHaveAttribute("data-layers", "2");
  await expect(status(page)).toContainText("100 × 80");
});
