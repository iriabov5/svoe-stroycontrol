import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";

const root = "https://svoe-selo.ru";

const navigation = [
  ["Сельская ипотека", "/rural-mortgage"],
  ["Ипотечные программы", "/mortgage/programs"],
  ["Построить дом", "/build-house"],
  ["Проекты домов", "/house-projects"],
  ["Калькулятор", "/mortgage/calculator"],
  ["Журнал", "/news"],
] as const;

function ExternalLink({
  href,
  children,
}: Readonly<{
  href: string;
  children: ReactNode;
}>) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function EcosystemNavigation() {
  return (
    <div className="ecosystem-nav-wrap">
      <div className="ecosystem-nav-inner">
        <div className="local-service-nav">
          <a className="construction-home" href="#/projects">
            СтройКонтроль
          </a>
          <a className="construction-nav-link" href="#/contractors">
            Реестр подрядчиков
          </a>
        </div>
        <nav
          className="ecosystem-desktop-nav"
          aria-label="Разделы портала Своё Село"
        >
          {navigation.map(([name, path]) => (
            <ExternalLink key={path} href={root + path}>
              {name}
            </ExternalLink>
          ))}
        </nav>
        <details className="ecosystem-menu">
          <summary>Разделы Своё Село</summary>
          <nav aria-label="Мобильное меню Своё Село">
            {navigation.map(([name, path]) => (
              <ExternalLink key={path} href={root + path}>
                {name}
              </ExternalLink>
            ))}
          </nav>
        </details>
        <a
          className="ecosystem-location"
          href="tel:88001000100"
          aria-label="Бесплатная горячая линия 8 800 100-0-100"
        >
          8 (800) 100-0-100
        </a>
      </div>
    </div>
  );
}

const columns = [
  {
    title: "Пользователям",
    links: [
      ["Подобрать недвижимость", root + "/choose"],
      ["Ипотечные программы", root + "/mortgage/programs"],
      ["Сельская ипотека", root + "/rural-mortgage"],
      ["Построить дом", root + "/build-house"],
      ["Проекты", root + "/house-projects"],
      ["Банковские карты", root + "/cards"],
      ["Потребительские кредиты", root + "/credits"],
      ["Страхование", root + "/services/category/insurance"],
    ],
  },
  {
    title: "Сервисы и контент",
    links: [
      ["Оценка недвижимости", root + "/services"],
      ["Архитектурные проекты", root + "/house-projects"],
      ["Блог о загородной жизни и ипотеке", root + "/news"],
      ["Меры поддержки", root + "/support-measures"],
      ["Рекомендации по строительству", root + "/news"],
    ],
  },
  {
    title: "О нас",
    links: [
      ["Россельхозбанк", "https://www.rshb.ru/"],
      ["Своё Жильё", "https://svoedom.ru/"],
      ["О проекте", root + "/about"],
      ["Журнал", root + "/news"],
      ["Частые вопросы", root + "/faq"],
    ],
  },
  {
    title: "Сотрудничество",
    links: [
      ["Стать партнёром", root + "/partners"],
      ["Инструкция по взаимодействию", root + "/partners#guide"],
      ["С нами сотрудничают", root + "/partners#list"],
      ["Каталог подрядчиков", root + "/partners/category/houses"],
    ],
  },
];

export function SiteFooter({ inert }: Readonly<{ inert?: boolean }>) {
  return (
    <footer className="ecosystem-footer" inert={inert}>
      <div className="ecosystem-footer-inner">
        <div className="ecosystem-footer-top svoe-selo-footer-top">
          <div>
            <BrandMark />
            <p className="selo-footer-tagline">
              Сервисы для строительства, ремонта и загородной жизни
            </p>
          </div>
          <div className="selo-footer-contacts">
            <div>
              <span className="selo-contact-label">
                По всем вопросам обращаться
              </span>
              <a className="selo-contact-phone" href="tel:88001000100">
                8 (800) 100-0-100
              </a>
              <small>7787 (МТС, Мегафон, Билайн и Tele2)</small>
            </div>
            <div>
              <span className="selo-contact-label">
                По техническим вопросам
              </span>
              <a
                className="selo-contact-mail"
                href="mailto:svoeselo_help@rshb.ru"
              >
                svoeselo_help@rshb.ru
              </a>
              <div className="selo-social-links">
                <ExternalLink href="https://vk.com/svoeselo">
                  vk.com/svoeselo
                </ExternalLink>
                <ExternalLink href="https://t.me/svoe_selo">
                  t.me/svoe_selo
                </ExternalLink>
                <ExternalLink href="https://dzen.ru/svoeselo">
                  dzen.ru/svoeselo
                </ExternalLink>
              </div>
            </div>
          </div>
        </div>
        <nav
          className="ecosystem-footer-columns"
          aria-label="Разделы портала Своё Село в подвале"
        >
          {columns.map((column) => (
            <div key={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map(([name, href]) => (
                  <li key={href + name}>
                    <ExternalLink href={href}>{name}</ExternalLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="ecosystem-footer-bottom">
          <p>
            © 2000–{new Date().getFullYear()} АО «Россельхозбанк»
            <br />
            Генеральная лицензия Банка России № 3349 от 12 августа 2015
          </p>
          <div className="selo-legal-links">
            <ExternalLink href="https://www.rshb.ru/pd-policy/">
              Политика обработки персональных данных
            </ExternalLink>
            <ExternalLink
              href={
                root +
                "/mortgage-portal/v2/public-data/file?uuid=a060ad5b-d70e-405b-aba1-3718bdeffaa7"
              }
            >
              Пользовательское соглашение
            </ExternalLink>
            <ExternalLink
              href={
                root +
                "/mortgage-portal/v2/public-data/file?uuid=3704a332-651a-4e03-b77c-251a1972c3dc"
              }
            >
              Памятка по цифровой безопасности
            </ExternalLink>
            <ExternalLink
              href={
                root +
                "/mortgage-portal/v2/public-data/file?uuid=b78f48ce-bf3b-4fdf-b160-c8da8b4d6bc6"
              }
            >
              Правила применения рекомендательных технологий
            </ExternalLink>
          </div>
          <p>
            119034, г. Москва, Гагаринский пер., д. 3
            <br />
            E-mail: <a href="mailto:office@rshb.ru">office@rshb.ru</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
