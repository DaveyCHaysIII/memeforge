import { expect, test } from "@playwright/test";

test("app boots with a WebGL2 working surface", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await expect(page.getByTestId("status")).toHaveAttribute("data-gl", "ok");
  await expect(page.getByTestId("status")).toContainText("WebGL2 ready");

  const box = await page.getByTestId("canvas").boundingBox();
  expect(box?.width).toBeGreaterThan(100);
  expect(box?.height).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test("empty surface is cleared to the neutral surround grey", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("status")).toHaveAttribute("data-gl", "ok");
  // Sample the middle of the canvas as rendered on screen.
  const shot = await page.getByTestId("canvas").screenshot();
  const { width, height, pixel } = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = new OffscreenCanvas(img.width, img.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(Math.floor(img.width / 2), Math.floor(img.height / 2), 1, 1).data;
    return { width: img.width, height: img.height, pixel: [d[0], d[1], d[2]] };
  }, shot.toString("base64"));
  expect(width).toBeGreaterThan(0);
  expect(height).toBeGreaterThan(0);
  expect(pixel).toEqual([0x3a, 0x3c, 0x41]);
});
