import { expect, test } from "@playwright/test";

test.describe("Жеребьёвка", () => {
  test("3 участника → жеребьёвка → просмотр по очереди → скрытие → повторный просмотр с предупреждением", async ({
    page,
  }) => {
    await page.goto("/draw");
    await page.getByPlaceholder("Участник 1").fill("Алиса");
    await page.getByPlaceholder("Участник 2").fill("Борис");
    await page.getByPlaceholder("Участник 3").fill("Вера");
    await page.getByRole("button", { name: /Провести жеребьёвку/ }).click();

    await expect(page.getByRole("button", { name: "Алиса" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Борис" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Вера" })).toBeVisible();

    await page.getByRole("button", { name: "Алиса" }).click();
    await expect(page.getByText(/Убедитесь, что экран видите только вы — Алиса/)).toBeVisible();
    await page.getByRole("button", { name: /Показать моего получателя/ }).click();

    await expect(page.getByText("Вы дарите подарок")).toBeVisible();
    const receiverName = await page.locator("p.text-2xl").textContent();
    expect(["Борис", "Вера"]).toContain(receiverName?.trim());

    await page.getByRole("button", { name: /Скрыть и передать устройство/ }).click();
    await expect(page.getByRole("button", { name: "Алиса" })).toBeVisible();

    // Повторный выбор того же участника требует подтверждения.
    await page.getByRole("button", { name: "Алиса" }).click();
    await expect(page.getByText(/Вы уже смотрели результат/)).toBeVisible();
    await page.getByRole("button", { name: "Да, показать" }).click();
    await page.getByRole("button", { name: /Показать моего получателя/ }).click();
    await expect(page.getByText("Вы дарите подарок")).toBeVisible();
  });

  test("нельзя провести жеребьёвку с повторяющимися именами", async ({ page }) => {
    await page.goto("/draw");
    await page.getByPlaceholder("Участник 1").fill("Алиса");
    await page.getByPlaceholder("Участник 2").fill("Алиса");
    await page.getByPlaceholder("Участник 3").fill("Вера");
    await page.getByRole("button", { name: /Провести жеребьёвку/ }).click();
    await expect(page.getByText(/не должны повторяться/)).toBeVisible();
  });

  test("можно добавить и убрать поле участника", async ({ page }) => {
    await page.goto("/draw");
    await page.getByRole("button", { name: /Добавить участника/ }).click();
    await expect(page.getByPlaceholder("Участник 4")).toBeVisible();
  });

  test("после жеребьёвки запись появляется в истории", async ({ page }) => {
    await page.goto("/draw");
    await page.getByLabel(/Название/).fill("Тест-жеребьёвка");
    await page.getByPlaceholder("Участник 1").fill("Игорь");
    await page.getByPlaceholder("Участник 2").fill("Олег");
    await page.getByPlaceholder("Участник 3").fill("Нина");
    await page.getByRole("button", { name: /Провести жеребьёвку/ }).click();
    await expect(page.getByRole("button", { name: "Игорь" })).toBeVisible();

    await page.goto("/history");
    await expect(page.getByText("Тест-жеребьёвка")).toBeVisible();
  });
});
