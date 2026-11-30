import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { App } from "./App";
import { api, ApiError } from "./api/client";
vi.mock("./api/client", async (original) => ({
  ...(await original<typeof import("./api/client")>()),
  api: { me: vi.fn() },
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
it("гость доходит до серверной формы входа из нового хедера; оболочка имеет доступную структуру", async () => {
  document.title = "СВОЁ СтройКонтроль";
  document.documentElement.lang = "ru";
  vi.mocked(api.me).mockRejectedValue(
    new ApiError(401, "AUTH_REQUIRED", "Войдите"),
  );
  window.history.replaceState(null, "", "/#/projects");
  render(<App />);
  await screen.findByRole("heading", { name: "С возвращением" });
  expect(
    screen
      .getAllByRole("link", {
        name: "Своё Село от Россельхозбанка — внешний сайт",
      })
      .map((link) => link.getAttribute("href")),
  ).toEqual(["https://svoe-selo.ru/", "https://svoe-selo.ru/"]);
  expect(
    document.querySelector(".ecosystem-catalog")?.getAttribute("href"),
  ).toBe("https://svoe-selo.ru/rural-mortgage");
  expect(
    screen.getByRole("navigation", {
      name: "Разделы портала Своё Село",
    }),
  ).toBeTruthy();
  await userEvent
    .setup()
    .click(screen.getByRole("link", { name: "Личный кабинет" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  expect(
    screen.getByRole("link", { name: "СтройКонтроль" }).getAttribute("href"),
  ).toBe("#/projects");
  const audit = await axe.run(document.documentElement, {
    rules: { "color-contrast": { enabled: false } },
  });
  expect(
    audit.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
});
