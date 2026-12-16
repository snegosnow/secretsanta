import { expect, test } from "@playwright/test";

const PAGES = ["/", "/gift", "/draw", "/history"];

for (const path of PAGES) {
  test(`страница ${path} открывается без ошибок консоли`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
    expect(errors, `Ошибки в консоли на ${path}: ${errors.join("; ")}`).toEqual([]);
  });
}

test("главная ведёт на /gift и /draw", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Подобрать подарок/ }).click();
  await expect(page).toHaveURL(/\/gift/);
  await page.goto("/");
  await page.getByRole("link", { name: /Провести жеребьёвку/ }).click();
  await expect(page).toHaveURL(/\/draw/);
});

for (const width of [360, 768, 1280]) {
  test(`адаптивность при ширине ${width}px: без горизонтального скролла`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const hasHorizontalScroll = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(hasHorizontalScroll, `Горизонтальный скролл на ${path} при ${width}px`).toBe(false);
    }
  });
}
