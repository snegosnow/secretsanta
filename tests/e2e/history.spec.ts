import { expect, test } from "@playwright/test";

test.describe("История", () => {
  test("пустое состояние показывается, когда записей нет", async ({ page }) => {
    await page.goto("/history");
    await expect(page.getByText(/Пока нет сохранённых идей/)).toBeVisible();
    await expect(page.getByText(/Пока нет сохранённых жеребьёвок/)).toBeVisible();
  });

  test("сохранённая идея открывается и удаляется", async ({ page }) => {
    await page.goto("/gift");
    await page.getByPlaceholder("150000").fill("200000");
    await page
      .getByPlaceholder(/Коллега, любит кофе/)
      .fill("коллега мужчина любит кофе и настольные игры");
    await page.getByRole("button", { name: /Подобрать идеи/ }).click();
    await expect(page.getByText("Термокружка с гравировкой")).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Сохранить в историю" }).first().click();

    await page.goto("/history");
    const entryButton = page.getByRole("button", { name: /коллега мужчина/ });
    await entryButton.click();
    await expect(page.getByText("Термокружка с гравировкой")).toBeVisible();

    await page.getByRole("button", { name: /Удалить запись/ }).click();
    await expect(page.getByText(/Пока нет сохранённых идей/)).toBeVisible();
  });

  test("очистка всей истории жеребьёвок через диалог подтверждения", async ({ page }) => {
    await page.goto("/draw");
    await page.getByPlaceholder("Участник 1").fill("А");
    await page.getByPlaceholder("Участник 2").fill("Б");
    await page.getByPlaceholder("Участник 3").fill("В");
    await page.getByRole("button", { name: /Провести жеребьёвку/ }).click();
    await expect(page.getByRole("button", { name: "А" })).toBeVisible();

    await page.goto("/history");
    await page
      .getByRole("button", { name: /Очистить/ })
      .last()
      .click();
    await page.getByRole("button", { name: "Очистить" }).last().click();
    await expect(page.getByText(/Пока нет сохранённых жеребьёвок/)).toBeVisible();
  });
});
