import { test, expect } from "@playwright/test";
import { accessible, register, login } from "./support";

test("Гость находит каталог, использует фильтры с клавиатуры и изучает демо-профиль", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Принимайте работы по дому/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Заказчик (демо)" }),
  ).toHaveCount(0);
  await accessible(page);
  await page.screenshot({
    path: `../docs/screenshots/experience-home-${info.project.name}.png`,
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "Реестр подрядчиков", exact: true })
    .click();
  await page.getByRole("button", { name: "Фильтры", exact: true }).click();
  const dialog = page.getByRole("dialog", {
    name: "Фильтры поиска подрядчиков",
  });
  await expect(dialog).toBeVisible();
  await page
    .getByLabel("Регион", { exact: true })
    .selectOption("Республика Татарстан");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Фильтры (1)" })).toBeFocused();
  await expect(page.getByRole("article")).toHaveCount(1);
  await accessible(page);
  await page.screenshot({
    path: `../docs/screenshots/experience-registry-${info.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("link", { name: "Подробнее", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "СельСтройДом", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/Чтобы назначить подрядчика, войдите как заказчик/),
  ).toBeVisible();
  await accessible(page);
  await page.screenshot({
    path: `../docs/screenshots/experience-contractor-${info.project.name}.png`,
    fullPage: true,
  });
});

test("Заказчик открывает полный паспорт и возвращается к подготовке с клавиатуры", async ({
  page,
  request,
}, info) => {
  const email = `passport-${info.project.name}-${Date.now()}@example.test`;
  await register(request, email, "CUSTOMER");
  await page.goto("/");
  await login(page, email);
  await page.getByRole("link", { name: "Создать первую карточку" }).click();
  await page.getByLabel("Название дома").fill("Дом с паспортом");
  await page.getByLabel("Адрес дома").fill("Синтетический участок в Сокурах");
  await page
    .getByRole("button", { name: "Создать карточку", exact: true })
    .click();
  await page.getByLabel("Площадь, м²", { exact: true }).fill("120");
  await page.getByLabel("Этажность", { exact: true }).fill("1");
  await page
    .getByRole("button", { name: "Сохранить черновик", exact: true })
    .click();
  await expect(
    page.getByText("Черновик заявки сохранён", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Все характеристики" }).click();
  const dialog = page.getByRole("dialog", { name: "Все характеристики" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/120 м²/)).toBeVisible();
  await expect(dialog.getByText("Не указано").first()).toBeVisible();
  await accessible(page);
  await page.screenshot({
    path: `../docs/screenshots/experience-passport-${info.project.name}.png`,
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Все характеристики" }),
  ).toBeFocused();
  await page.screenshot({
    path: `../docs/screenshots/experience-project-${info.project.name}.png`,
    fullPage: true,
  });
  const link = page
    .getByRole("link", { name: "Посмотреть сведения", exact: true })
    .first();
  {
    await link.click();
    await expect(
      page.getByRole("region", {
        name: "Подготовка строительства",
        exact: true,
      }),
    ).toBeFocused();
    await link.click();
    await expect(
      page.getByRole("region", {
        name: "Подготовка строительства",
        exact: true,
      }),
    ).toBeFocused();
  }
});
