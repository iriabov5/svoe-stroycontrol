import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ContractorRegistry,
  ContractorDetailPage,
  initialContractors,
} from "./ContractorRegistry";
import { contractorMatches } from "./contractor-match";
import { buildYearlySchedule, previewPayment } from "./FinancingPlanning";
import { Auth } from "./Auth";
import { api, request } from "./api/client";
import { RuralEligibility, regions } from "./RuralEligibility";
import { ConstructionProfile } from "./ConstructionGuide";

vi.mock("./api/client", async (original) => ({
  ...(await original<typeof import("./api/client")>()),
  request: vi.fn(),
  api: { list: vi.fn(), assign: vi.fn(), login: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  localStorage.clear();
});

it("фильтры совместно ограничивают список и сбрасывают несовместимый город", async () => {
  if (!HTMLDialogElement.prototype.showModal)
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = true;
      },
    });
  if (!HTMLDialogElement.prototype.close)
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false;
      },
    });
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(
    function (this: HTMLDialogElement) {
      this.open = true;
    },
  );
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (
    this: HTMLDialogElement,
  ) {
    this.open = false;
  });
  const user = userEvent.setup();
  render(<ContractorRegistry />);
  await user.click(screen.getByRole("button", { name: "Фильтры" }));
  await user.selectOptions(
    screen.getByLabelText("Регион"),
    "Республика Татарстан",
  );
  await user.selectOptions(screen.getByLabelText("Город"), "Казань");
  await user.selectOptions(
    screen.getByLabelText("Регион"),
    "Воронежская область",
  );
  expect((screen.getByLabelText("Город") as HTMLSelectElement).value).toBe("");
  await user.type(screen.getByLabelText("Поиск"), "нет такой компании");
  expect(
    screen.getByText(/По выбранным фильтрам подрядчики не найдены/),
  ).toBeTruthy();
});

it("совпадение email демокомпании не разрешает назначить другую организацию", async () => {
  vi.mocked(api.list).mockResolvedValue([
    { id: "house", name: "Дом", address: "Участок", contractorId: null },
  ] as never);
  vi.mocked(request).mockResolvedValue({
    organization: {
      id: "org",
      displayName: "Другая компания",
      inn: initialContractors[0].inn,
    },
    primaryContact: { displayName: "Контакт" },
  });
  const user = userEvent.setup();
  render(
    <ContractorDetailPage contractorId="selstroydom" authenticated canAssign />,
  );
  await user.click(
    await screen.findByRole("button", { name: /Назначить СельСтройДом/ }),
  );
  expect(
    await screen.findByText(/не соответствует зарегистрированной организации/),
  ).toBeTruthy();
  expect(api.assign).not.toHaveBeenCalled();
  expect(
    contractorMatches(initialContractors[0], {
      id: "org",
      displayName: initialContractors[0].legalName,
      inn: initialContractors[0].inn,
    }),
  ).toBe(true);
});

it("ошибка хранилища не выдаётся за сохранение демо-отзыва и не очищает текст", async () => {
  const user = userEvent.setup();
  render(<ContractorDetailPage contractorId="selstroydom" />);
  await user.click(screen.getByRole("button", { name: "Оставить отзыв" }));
  await user.type(screen.getByLabelText("Ваше имя и фамилия"), "Анна");
  await user.type(screen.getByLabelText("Текст отзыва"), "Синтетический отзыв");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  await user.click(screen.getByRole("button", { name: "Опубликовать отзыв" }));
  expect(screen.getByText(/Не удалось сохранить демо-отзыв/)).toBeTruthy();
  expect(
    (screen.getByLabelText("Текст отзыва") as HTMLInputElement).value,
  ).toBe("Синтетический отзыв");
});

it("график погашает основной долг без накопления округлений", () => {
  for (const rate of [0, 0.1, 3]) {
    const rows = buildYearlySchedule(4000000, rate, 20);
    expect(rows).toHaveLength(20);
    expect(rows.reduce((sum, r) => sum + r.principalPaid, 0)).toBeCloseTo(
      4000000,
      2,
    );
    expect(rows.at(-1)!.remainingBalance).toBeCloseTo(0, 2);
    expect(
      rows.reduce((sum, r) => sum + r.interestPaid + r.principalPaid, 0),
    ).toBeCloseTo(previewPayment(4000000, rate, 20) * 240, 2);
  }
});

it("обычный вход скрывает демо-аккаунты, включённый деморежим использует штатный login", async () => {
  const user = userEvent.setup(),
    onLogin = vi.fn();
  const view = render(<Auth onLogin={onLogin} expired={false} />);
  expect(screen.queryByRole("button", { name: "Заказчик (демо)" })).toBeNull();
  vi.stubEnv("VITE_DEMO_MODE", "true");
  vi.stubEnv("VITE_DEMO_PASSWORD", "demo-only");
  vi.stubEnv("VITE_DEMO_OWNER_EMAIL", "demo@example.test");
  vi.mocked(api.login).mockResolvedValue({
    id: "demo",
    role: "CUSTOMER",
    email: "demo@example.test",
  } as never);
  view.rerender(<Auth onLogin={onLogin} expired={false} />);
  await user.click(screen.getByRole("button", { name: "Заказчик (демо)" }));
  expect(api.login).toHaveBeenCalledWith({
    email: "demo@example.test",
    password: "demo-only",
  });
  expect(onLogin).toHaveBeenCalledOnce();
});

it("назначение требует подтверждения и позволяет восстановиться после конфликта", async () => {
  const user = userEvent.setup();
  vi.mocked(api.list).mockResolvedValue([
    {
      id: "one",
      name: "Первый дом",
      address: "Первый участок",
      contractorId: null,
    },
    {
      id: "two",
      name: "Второй дом",
      address: "Второй участок",
      contractorId: null,
    },
  ] as never);
  vi.mocked(request).mockResolvedValue({
    organization: {
      id: "org",
      displayName: initialContractors[0].legalName,
      inn: initialContractors[0].inn,
    },
    primaryContact: { displayName: "Руководитель" },
  });
  vi.mocked(api.assign)
    .mockRejectedValueOnce(new Error("Назначение изменилось в другой вкладке"))
    .mockResolvedValueOnce({ id: "two" } as never);
  render(
    <ContractorDetailPage contractorId="selstroydom" authenticated canAssign />,
  );
  await user.click(
    await screen.findByRole("button", { name: /Назначить СельСтройДом/ }),
  );
  expect(api.assign).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Отмена" }));
  expect(
    screen.queryByRole("button", { name: "Подтвердить назначение" }),
  ).toBeNull();
  await user.selectOptions(
    screen.getByLabelText("Выберите ваш объект для назначения подрядчика"),
    "two",
  );
  await user.click(
    screen.getByRole("button", { name: /Назначить СельСтройДом/ }),
  );
  await user.click(
    screen.getByRole("button", { name: "Подтвердить назначение" }),
  );
  expect(
    await screen.findByText("Назначение изменилось в другой вкладке"),
  ).toBeTruthy();
  await user.click(
    screen.getByRole("button", { name: /Назначить СельСтройДом/ }),
  );
  await user.click(
    screen.getByRole("button", { name: "Подтвердить назначение" }),
  );
  expect(api.assign).toHaveBeenLastCalledWith("two", {
    email: initialContractors[0].email,
  });
  expect(window.location.hash).toBe("#/projects/two");
  window.location.hash = "";
});

it("демо-отзыв сохраняется локально с оценкой и восстанавливается при новом открытии", async () => {
  const user = userEvent.setup();
  const view = render(<ContractorDetailPage contractorId="selstroydom" />);
  await user.click(screen.getByRole("button", { name: "Оставить отзыв" }));
  await user.type(screen.getByLabelText("Ваше имя и фамилия"), "Анна Тестовая");
  await user.type(screen.getByLabelText("Построенный объект"), "Дом Анны");
  await user.selectOptions(screen.getByLabelText("Оценка подрядчика"), "4");
  await user.type(
    screen.getByLabelText("Текст отзыва"),
    "Проверочный демо-отзыв",
  );
  await user.click(screen.getByRole("button", { name: "Опубликовать отзыв" }));
  expect(
    screen.getByText(/Демо-отзыв сохранён только в этом браузере/),
  ).toBeTruthy();
  expect(screen.queryByLabelText("Текст отзыва")).toBeNull();
  view.unmount();
  render(<ContractorDetailPage contractorId="selstroydom" />);
  expect(screen.getByText("Анна Тестовая")).toBeTruthy();
  expect(screen.getByText(/Объект: Дом Анны/)).toBeTruthy();
  expect(screen.getByText("Проверочный демо-отзыв")).toBeTruthy();
});

it("неизвестный подрядчик и ошибка списка объектов имеют понятный результат", async () => {
  const view = render(<ContractorDetailPage contractorId="unknown" />);
  expect(
    screen.getByRole("heading", { name: "Подрядчик не найден" }),
  ).toBeTruthy();
  view.unmount();
  vi.mocked(api.list).mockRejectedValue(
    new Error("Список объектов недоступен"),
  );
  render(
    <ContractorDetailPage contractorId="selstroydom" authenticated canAssign />,
  );
  expect(await screen.findByText("Список объектов недоступен")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Перейти к моим объектам" }),
  ).toBeTruthy();
});

it("самопроверка перечисляет ограничения и пересчитывается после исправления сведений", async () => {
  const user = userEvent.setup();
  render(
    <RuralEligibility
      region={regions[0]}
      onRegion={vi.fn()}
      onExample={vi.fn()}
      disabled={false}
    />,
  );
  await user.selectOptions(
    screen.getByLabelText("Сфера деятельности / категория заёмщика"),
    "other",
  );
  await user.clear(screen.getByLabelText("Район"));
  await user.type(screen.getByLabelText("Район"), "Тестовый район");
  await user.clear(screen.getByLabelText("Населённый пункт"));
  await user.type(screen.getByLabelText("Населённый пункт"), "Тестовое село");
  await user.selectOptions(
    screen.getByLabelText("Статус населённого пункта"),
    "city",
  );
  await user.selectOptions(
    screen.getByLabelText("Категория земель и ВРИ"),
    "other",
  );
  await user.click(
    screen.getByRole("button", { name: "Проверить соответствие условиям" }),
  );
  expect(
    screen.getByText("Обнаружены ограничения по введённым сведениям"),
  ).toBeTruthy();
  expect(
    screen.getByText(/назначение не соответствует демосценарию/),
  ).toBeTruthy();
  await user.selectOptions(
    screen.getByLabelText("Сфера деятельности / категория заёмщика"),
    "svo",
  );
  await user.selectOptions(
    screen.getByLabelText("Статус населённого пункта"),
    "anchor",
  );
  await user.selectOptions(
    screen.getByLabelText("Категория земель и ВРИ"),
    "izhs",
  );
  await user.click(
    screen.getByRole("button", { name: "Проверить соответствие условиям" }),
  );
  expect(
    screen.getByText("По введённым сведениям ограничений не обнаружено"),
  ).toBeTruthy();
});

it("ошибка демовхода не открывает аккаунт и позволяет повторить вход подрядчиком", async () => {
  vi.stubEnv("VITE_DEMO_MODE", "true");
  vi.stubEnv("VITE_DEMO_PASSWORD", "demo-only");
  vi.stubEnv("VITE_DEMO_BUILDER_EMAIL", "builder@example.test");
  const user = userEvent.setup(),
    onLogin = vi.fn();
  vi.mocked(api.login)
    .mockRejectedValueOnce(new Error("Демонстрационный аккаунт недоступен"))
    .mockResolvedValueOnce({ id: "builder", role: "CONTRACTOR" } as never);
  render(<Auth expired={false} onLogin={onLogin} />);
  await user.click(screen.getByRole("button", { name: "Подрядчик (демо)" }));
  expect(
    await screen.findByText("Демонстрационный аккаунт недоступен"),
  ).toBeTruthy();
  expect(onLogin).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Подрядчик (демо)" }));
  expect(onLogin).toHaveBeenCalledOnce();
});

it("каталог восстанавливается после повреждения хранилища и ищет по ИНН и городу", async () => {
  localStorage.setItem("stroycontrol:contractors-registry:v2", "invalid-json");
  const user = userEvent.setup();
  render(<ContractorRegistry />);
  await user.click(screen.getByRole("button", { name: "Фильтры" }));
  await user.type(screen.getByLabelText("Поиск"), "7707083893");
  expect(screen.getAllByRole("article")).toHaveLength(2);
  await user.clear(screen.getByLabelText("Поиск"));
  await user.type(screen.getByLabelText("Поиск"), "КАЗАНЬ");
  expect(screen.getAllByRole("article")).toHaveLength(1);
  await user.clear(screen.getByLabelText("Поиск"));
  await user.selectOptions(
    screen.getByLabelText("Технология строительства"),
    "Деревянное",
  );
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("article", { name: "УсадьбаБрус" })).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Показать (1)" }));
  await user.click(screen.getByRole("button", { name: "Сбросить" }));
  expect(screen.getAllByRole("article")).toHaveLength(4);
  await user.click(screen.getByRole("button", { name: "Фильтры" }));
  await user.type(screen.getByLabelText("Поиск"), "неизвестная компания");
  await user.click(screen.getByRole("button", { name: "Сбросить фильтры" }));
  expect((screen.getByLabelText("Поиск") as HTMLInputElement).value).toBe("");
  await user.click(screen.getByRole("button", { name: "Закрыть" }));
});

it("подрядчик читает демо-профиль без загрузки чужих объектов и назначения", () => {
  render(
    <ContractorDetailPage
      contractorId="selstroydom"
      authenticated
      canAssign={false}
    />,
  );
  expect(
    screen.getByText("Назначить подрядчика в карточку дома может заказчик."),
  ).toBeTruthy();
  expect(api.list).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("button", { name: /Назначить СельСтройДом/ }),
  ).toBeNull();
});

it("полный паспорт показывает источники и возвращает фокус после закрытия", async () => {
  vi.mocked(request).mockResolvedValue({
    projectId: "house",
    areaM2: 120,
    floors: 1,
    wallMaterial: "Газобетон",
    foundationType: null,
    roofType: null,
    plannedFinish: "2027-10-01",
    desiredFinish: null,
    sources: {
      areaM2: "REQUEST_DRAFT",
      floors: "REQUEST_DRAFT",
      wallMaterial: "PROFILE",
      foundationType: null,
      roofType: null,
      plannedFinish: "AGREED_PLAN",
      desiredFinish: null,
    },
  });
  const user = userEvent.setup();
  render(<ConstructionProfile projectId="house" />);
  const open = await screen.findByRole("button", {
    name: "Все характеристики",
  });
  await user.click(open);
  const dialog = screen.getByRole("dialog", { name: "Все характеристики" });
  expect(within(dialog).getByText("Согласованный план")).toBeTruthy();
  expect(within(dialog).getAllByText("Не указано")).toHaveLength(2);
  await user.click(
    within(dialog).getByRole("button", { name: "Закрыть паспорт дома" }),
  );
  fireEvent(dialog, new Event("close"));
  expect(document.activeElement).toBe(open);
  await user.click(open);
  await user.click(
    within(dialog).getByRole("button", {
      name: "Закрыть паспорт",
    }),
  );
  fireEvent(dialog, new Event("close"));
  expect(document.activeElement).toBe(open);
});
