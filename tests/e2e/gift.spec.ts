import { expect, test } from "@playwright/test";

test.describe("Подбор подарка (LLM_MOCK=1)", () => {
  test("короткое описание → уточняющий вопрос → ответ → идеи → сохранение", async ({ page }) => {
    await page.goto("/gift");
    await page.getByPlaceholder("150000").fill("150000");
    await page.getByPlaceholder(/Коллега, любит кофе/).fill("коллега");
    await page.getByRole("button", { name: /Подобрать идеи/ }).click();

    // Mock-ответчик при коротком описании без истории задаёт уточняющий вопрос.
    await expect(page.getByText(/мужчина или женщина/i)).toBeVisible({ timeout: 10_000 });
    await page.getByPlaceholder("Ваш ответ").fill("мужчина");
    await page.getByRole("button", { name: "Ответить" }).click();

    await expect(page.getByText(/увлечения или хобби/i)).toBeVisible({ timeout: 10_000 });
    await page.getByPlaceholder("Ваш ответ").fill("настольные игры");
    await page.getByRole("button", { name: "Ответить" }).click();

    // После двух ответов mock-провайдер возвращает идеи.
    await expect(page.getByText("Термокружка с гравировкой")).toBeVisible({ timeout: 10_000 });
    const ideaCards = page.locator("text=Термокружка с гравировкой").locator("..");
    await expect(ideaCards.first()).toBeVisible();

    await page.getByRole("button", { name: "Сохранить в историю" }).first().click();
    await expect(page.getByRole("button", { name: "Сохранено" }).first()).toBeVisible();

    await page.goto("/history");
    await expect(page.getByText("коллега")).toBeVisible();
  });

  test("подробное описание сразу даёт идеи без уточнений", async ({ page }) => {
    await page.goto("/gift");
    await page.getByPlaceholder("150000").fill("200000");
    await page
      .getByPlaceholder(/Коллега, любит кофе/)
      .fill("коллега мужчина любит кофе и настольные игры");
    await page.getByRole("button", { name: /Подобрать идеи/ }).click();
    await expect(page.getByText("Термокружка с гравировкой")).toBeVisible({ timeout: 10_000 });
  });

  test("валидация: нельзя отправить форму без бюджета или описания", async ({ page }) => {
    await page.goto("/gift");
    await page.getByPlaceholder(/Коллега, любит кофе/).fill("коллега");
    await page.getByPlaceholder("150000").fill("");
    await page.getByRole("button", { name: /Подобрать идеи/ }).click();
    await expect(page.getByText(/Укажите бюджет и хотя бы короткое описание/)).toBeVisible();
  });
});
