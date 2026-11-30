import { Modal } from "./Modal";
import { contractorMatches } from "./contractor-match";
import { useEffect, useState, type SubmitEvent } from "react";
import { api, errorMessage, request, type Project } from "./api/client";
import type { components } from "./api/schema";
import { Field, Notice, PageTitle } from "./components";
import { ActorLabel } from "./Participants";

export type CompletedObject = {
  id: string;
  title: string;
  location: string;
  areaM2: number;
  technology: string;
  year: number;
  costRub: number;
  photoUrl: string;
};

export type ContractorReview = {
  id: string;
  author: string;
  date: string;
  rating: number;
  projectTitle: string;
  text: string;
};

export type ContractorRegistryItem = {
  id: string;
  name: string;
  legalName: string;
  inn: string;
  contactFullName: string;
  contactPosition: string;
  email: string;
  phone: string;
  region: string;
  city: string;
  rating: number;
  reviewCount: number;
  completedCount: number;
  technologies: string[];
  description: string;
  completedObjects: CompletedObject[];
  reviews: ContractorReview[];
};

export const initialContractors: ContractorRegistryItem[] = [
  {
    id: "selstroydom",
    name: "СельСтройДом",
    legalName: "ООО «СельСтройДом»",
    inn: "7707083893",
    contactFullName: "Ахметов Рустам Ильдарович",
    contactPosition: "Генеральный директор",
    email: "builder@example.test",
    phone: "+7 (843) 210-45-67",
    region: "Республика Татарстан",
    city: "Казань",
    rating: 4.9,
    reviewCount: 28,
    completedCount: 42,
    technologies: [
      "Каменный или блочный дом (газобетон, кирпич, керамоблок)",
      "Каркасная или панельная технология (каркас, СИП-панели)",
    ],
    description:
      "Строительство индивидуальных жилых домов под ключ по программе «Сельская ипотека РСХБ». Поэтапная фотофиксация и прозрачная смета.",
    completedObjects: [
      {
        id: "obj-1",
        title: "Дом в Сокурах",
        location: "Лаишевский р-н, с. Сокуры",
        areaM2: 142,
        technology: "Газобетон и облицовочный кирпич",
        year: 2025,
        costRub: 6400000,
        photoUrl: "/images/houses/house-1.jpg",
      },
      {
        id: "obj-2",
        title: "Усадьба у леса",
        location: "Пестречинский р-н, с. Кощаково",
        areaM2: 168,
        technology: "Керамический блок",
        year: 2025,
        costRub: 7800000,
        photoUrl: "/images/houses/house-2.jpg",
      },
      {
        id: "obj-3",
        title: "Семейный дом в Столбище",
        location: "Лаишевский р-н, с. Столбище",
        areaM2: 118,
        technology: "Газобетонные блоки",
        year: 2024,
        costRub: 5200000,
        photoUrl: "/images/houses/house-3.jpg",
      },
    ],
    reviews: [
      {
        id: "rev-1",
        author: "Марат Г.",
        date: "15 октября 2026",
        rating: 5,
        projectTitle: "Дом в Сокурах",
        text: "Строили дом по сельской ипотеке РСХБ под 3%. Все этапы сдавали вовремя с фотоотчётами в СтройКонтроле, смета не выросла ни на рубль.",
      },
      {
        id: "rev-2",
        author: "Елена К.",
        date: "2 сентября 2026",
        rating: 5,
        projectTitle: "Семейный дом в Столбище",
        text: "Аккуратная бригада, помогли с документами для банка по каждому траншу и паспортам материалов.",
      },
    ],
  },
  {
    id: "agrokamenstroy",
    name: "АгроКаменьСтрой",
    legalName: "ООО «АгроКаменьСтрой»",
    inn: "7736207543",
    contactFullName: "Волков Алексей Николаевич",
    contactPosition: "Руководитель проектов",
    email: "kamen-dom@example.test",
    phone: "+7 (4722) 34-12-90",
    region: "Белгородская область",
    city: "Белгород",
    rating: 4.8,
    reviewCount: 19,
    completedCount: 31,
    technologies: ["Каменный или блочный дом (газобетон, кирпич, керамоблок)"],
    description:
      "Каменные и кирпичные дома на сельских территориях и в опорных населённых пунктах. Полное сопровождение сделок по ставке от 0,1%.",
    completedObjects: [
      {
        id: "obj-4",
        title: "Каменный дом в Стрелецком",
        location: "Белгородский р-н, с. Стрелецкое",
        areaM2: 135,
        technology: "Кирпич и газоблок",
        year: 2025,
        costRub: 5900000,
        photoUrl: "/images/houses/house-4.jpg",
      },
      {
        id: "obj-5",
        title: "Коттедж в Дубовом",
        location: "Белгородский р-н, п. Дубовое",
        areaM2: 154,
        technology: "Керамоблок",
        year: 2024,
        costRub: 6800000,
        photoUrl: "/images/houses/house-5.jpg",
      },
    ],
    reviews: [
      {
        id: "rev-3",
        author: "Андрей П.",
        date: "20 октября 2026",
        rating: 5,
        projectTitle: "Каменный дом в Стрелецком",
        text: "Оформили льготную сельскую ипотеку 0,1%. Подрядчик чётко отчитывался по фундаменту, коробке и кровле.",
      },
      {
        id: "rev-4",
        author: "Ольга В.",
        date: "11 августа 2026",
        rating: 5,
        projectTitle: "Коттедж в Дубовом",
        text: "Качественная кладка и тёплый контур, приёмка прошла с первого раза.",
      },
    ],
  },
  {
    id: "usadbabrus",
    name: "УсадьбаБрус",
    legalName: "ООО «УсадьбаБрус»",
    inn: "7702070139",
    contactFullName: "Морозов Сергей Викторович",
    contactPosition: "Главный инженер",
    email: "brus-master@example.test",
    phone: "+7 (861) 245-88-10",
    region: "Краснодарский край",
    city: "Краснодар",
    rating: 4.9,
    reviewCount: 24,
    completedCount: 37,
    technologies: [
      "Деревянное домостроение (клееный или профилированный брус)",
      "Каркасная или панельная технология (каркас, СИП-панели)",
    ],
    description:
      "Производство и монтаж домов из клееного бруса и энергоэффективных домокомплектов за 4–6 месяцев.",
    completedObjects: [
      {
        id: "obj-6",
        title: "Дом из клееного бруса в Динской",
        location: "Динской р-н, ст. Динская",
        areaM2: 128,
        technology: "Клееный брус камерной сушки",
        year: 2025,
        costRub: 5600000,
        photoUrl: "/images/houses/house-6.jpg",
      },
      {
        id: "obj-7",
        title: "Эко-дом в Новотитаровской",
        location: "Динской р-н, ст. Новотитаровская",
        areaM2: 110,
        technology: "Каркасный домокомплект",
        year: 2025,
        costRub: 4400000,
        photoUrl: "/images/houses/house-7.jpg",
      },
    ],
    reviews: [
      {
        id: "rev-5",
        author: "Дмитрий С.",
        date: "5 ноября 2026",
        rating: 5,
        projectTitle: "Дом из клееного бруса в Динской",
        text: "Собрали домокомплект за 4 месяца, все паспорта материалов прикладывали в журнал этапов.",
      },
    ],
  },
  {
    id: "chernozemstroy",
    name: "ЧернозёмСтройПроект",
    legalName: "ООО «ЧернозёмСтройПроект»",
    inn: "7707083893",
    contactFullName: "Ковалёв Игорь Анатольевич",
    contactPosition: "Директор по строительству",
    email: "builder@example.test",
    phone: "+7 (473) 260-18-44",
    region: "Воронежская область",
    city: "Воронеж",
    rating: 4.7,
    reviewCount: 15,
    completedCount: 26,
    technologies: [
      "Каменный или блочный дом (газобетон, кирпич, керамоблок)",
      "Каркасная или панельная технология (каркас, СИП-панели)",
    ],
    description:
      "Проектирование и строительство загородных домов в Воронежской области с фиксированной сметой и гарантией 5 лет.",
    completedObjects: [
      {
        id: "obj-8",
        title: "Дом в Новой Усмани",
        location: "Новоусманский р-н, с. Новая Усмань",
        areaM2: 125,
        technology: "Газобетон",
        year: 2025,
        costRub: 5300000,
        photoUrl: "/images/houses/house-8.jpg",
      },
      {
        id: "obj-9",
        title: "Дом в Отрадном",
        location: "Новоусманский р-н, п. Отрадное",
        areaM2: 148,
        technology: "Кирпич",
        year: 2024,
        costRub: 6500000,
        photoUrl: "/images/houses/house-9.jpg",
      },
    ],
    reviews: [
      {
        id: "rev-6",
        author: "Наталья М.",
        date: "19 сентября 2026",
        rating: 5,
        projectTitle: "Дом в Новой Усмани",
        text: "Построили дом за один сезон, помогли уложиться в лимит сельской ипотеки 6 млн ₽.",
      },
    ],
  },
];

const STORAGE_KEY = "stroycontrol:contractors-registry:v2";

function loadContractors(): ContractorRegistryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialContractors;
    const parsed = JSON.parse(raw) as ContractorRegistryItem[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : initialContractors;
  } catch {
    return initialContractors;
  }
}

function saveContractors(list: ContractorRegistryItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    throw new Error(
      "Не удалось сохранить демо-отзыв в браузере. Проверьте доступ к хранилищу и повторите действие.",
    );
  }
}

const rub = (n: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(n);

export function ContractorRegistry({
  embedded = false,
  onSelectContractor,
}: Readonly<{
  embedded?: boolean;
  onSelectContractor?: (contractor: ContractorRegistryItem) => void;
}>) {
  const [contractors] = useState<ContractorRegistryItem[]>(() =>
    loadContractors(),
  );
  const [regionFilter, setRegionFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [techFilter, setTechFilter] = useState("");
  const [search, setSearch] = useState("");
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const activeFiltersCount = [
    search.trim(),
    regionFilter,
    cityFilter,
    techFilter,
  ].filter(Boolean).length;

  const regions = Array.from(new Set(contractors.map((c) => c.region)));
  const cities = Array.from(
    new Set(
      contractors
        .filter((c) => !regionFilter || c.region === regionFilter)
        .map((c) => c.city),
    ),
  );

  const filtered = contractors.filter((c) => {
    if (regionFilter && c.region !== regionFilter) return false;
    if (cityFilter && c.city !== cityFilter) return false;
    if (techFilter && !c.technologies.some((t) => t.includes(techFilter)))
      return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.legalName.toLowerCase().includes(q) ||
        c.inn.includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function resetFilters() {
    setSearch("");
    setRegionFilter("");
    setCityFilter("");
    setTechFilter("");
  }

  return (
    <section
      className={embedded ? "contractor-registry-embedded" : undefined}
      aria-label="Реестр подрядчиков"
    >
      {!embedded && (
        <>
          <a className="back-link" href="#/projects">
            ← Мои объекты
          </a>
          <PageTitle
            eyebrow="Демо-реестр · СВОЁ СтройКонтроль"
            description="Посмотрите пример каталога компаний, фильтров, карточки, портфолио и отзывов."
          >
            Реестр подрядчиков
          </PageTitle>
        </>
      )}

      <Notice>
        Демонстрационные данные: компании, оценки, отзывы, объекты и контакты
        синтетические. Аккредитация не проверяется; используйте список только
        для знакомства с интерфейсом.
      </Notice>

      <div className="registry-toolbar">
        <span className="hint">
          Найдено подрядчиков: <strong>{filtered.length}</strong>
        </span>
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => setFilterModalOpen(true)}
          >
            Фильтры{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
          </button>
          {activeFiltersCount > 0 && (
            <button
              type="button"
              className="text-button"
              onClick={resetFilters}
            >
              Сбросить
            </button>
          )}
        </div>
      </div>

      {filterModalOpen && (
        <Modal
          onClose={() => setFilterModalOpen(false)}
          className="profile-gate registry-filter-dialog"
          label="Фильтры поиска подрядчиков"
        >
          <div className="profile-gate-content registry-filter-modal-box">
            <div className="section-heading">
              <h3>Фильтры поиска подрядчиков</h3>
              <button
                type="button"
                className="text-button"
                onClick={() => setFilterModalOpen(false)}
              >
                Закрыть
              </button>
            </div>
            <div className="field">
              <label htmlFor="registry-search">Поиск</label>
              <input
                id="registry-search"
                placeholder="Название компании, город или ИНН"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="registry-region">Регион</label>
              <select
                id="registry-region"
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setCityFilter("");
                }}
              >
                <option value="">Все регионы</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="registry-city">Город</label>
              <select
                id="registry-city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              >
                <option value="">Все города</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="registry-tech">Технология строительства</label>
              <select
                id="registry-tech"
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
              >
                <option value="">Все технологии</option>
                <option value="Каменный">Каменный / блочный дом</option>
                <option value="Каркасная">Каркасная / СИП-панели</option>
                <option value="Деревянное">Деревянный брус</option>
              </select>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="button primary"
                onClick={() => setFilterModalOpen(false)}
              >
                Показать ({filtered.length})
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            </div>
          </div>
        </Modal>
      )}

      <div className="registry-compact-list">
        {filtered.length === 0 ? (
          <Notice>
            По выбранным фильтрам подрядчики не найдены. Сбросьте фильтры или
            пригласите подрядчика по email.
          </Notice>
        ) : (
          filtered.map((item) => (
            <article
              key={item.id}
              className="panel registry-compact-row"
              aria-label={item.name}
            >
              <div className="registry-row-main">
                <a
                  className="registry-row-title"
                  href={`#/contractors/${item.id}`}
                >
                  {item.name}
                </a>
                <span className="badge">Демо-профиль</span>
              </div>

              <div className="registry-row-metrics">
                <div className="registry-metric">
                  <span className="hint">Регион</span>
                  <strong>{item.region}</strong>
                </div>
                <div className="registry-metric">
                  <span className="hint">Отзывы</span>
                  <strong className="registry-rating-inline">
                    ★ {item.rating.toFixed(1)}{" "}
                    <span>({item.reviewCount} отзывов)</span>
                  </strong>
                </div>
                <div className="registry-metric">
                  <span className="hint">Выполнено объектов</span>
                  <strong>{item.completedCount} домов</strong>
                </div>
              </div>

              <div className="registry-row-actions">
                {onSelectContractor && (
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => onSelectContractor(item)}
                  >
                    Выбрать
                  </button>
                )}
                <a
                  className="button secondary"
                  href={`#/contractors/${item.id}`}
                >
                  Подробнее
                </a>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export function ContractorDetailPage({
  contractorId,
  authenticated = false,
  canAssign = false,
}: Readonly<{
  contractorId: string;
  authenticated?: boolean;
  canAssign?: boolean;
}>) {
  const [contractors, setContractors] = useState<ContractorRegistryItem[]>(() =>
    loadContractors(),
  );
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewProject, setReviewProject] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [notice, setNotice] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [assignPreview, setAssignPreview] = useState<
    components["schemas"]["ContractorPreview"] | null
  >(null);

  useEffect(() => {
    if (!canAssign) return;
    let active = true;
    api
      .list()
      .then((list) => {
        if (!active) return;
        const available = list.filter((p) => !p.contractorId);
        setProjects(available);
        if (available[0]) setSelectedProjectId(available[0].id);
      })
      .catch((e) => {
        if (active) setAssignError(errorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [canAssign]);

  const item = contractors.find((c) => c.id === contractorId);

  if (!item) {
    return (
      <>
        <a className="back-link" href="#/contractors">
          ← Реестр подрядчиков
        </a>
        <PageTitle
          eyebrow="Реестр подрядчиков"
          description="Проверьте ссылку или вернитесь к демонстрационному списку подрядчиков."
        >
          Подрядчик не найден
        </PageTitle>
      </>
    );
  }

  function assignmentLabel() {
    if (assignBusy) return "Назначаем…";
    if (assignPreview) return "Подтвердить назначение";
    return `Назначить ${item?.name} в выбранный объект`;
  }
  function assignmentControls() {
    if (!canAssign)
      return (
        <Notice>
          {authenticated
            ? "Назначить подрядчика в карточку дома может заказчик."
            : "Чтобы назначить подрядчика, войдите как заказчик."}
        </Notice>
      );
    return (
      <div className="form-actions">
        <a className="button primary" href="#/projects">
          Перейти к моим объектам
        </a>
      </div>
    );
  }

  function submitReview(event: SubmitEvent) {
    event.preventDefault();
    if (!reviewAuthor.trim() || !reviewText.trim()) return;
    const updated = contractors.map((c) => {
      if (c.id !== contractorId) return c;
      const nextReview: ContractorReview = {
        id: `rev-${Date.now()}`,
        author: reviewAuthor.trim(),
        date: new Date().toLocaleDateString("ru-RU", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        rating: reviewRating,
        projectTitle: reviewProject.trim() || "Индивидуальный жилой дом",
        text: reviewText.trim(),
      };
      const nextCount = c.reviewCount + 1;
      const nextRating = Number(
        ((c.rating * c.reviewCount + reviewRating) / nextCount).toFixed(1),
      );
      return {
        ...c,
        rating: nextRating,
        reviewCount: nextCount,
        reviews: [nextReview, ...c.reviews],
      };
    });
    try {
      saveContractors(updated);
    } catch (e) {
      setNotice(errorMessage(e));
      return;
    }
    setContractors(updated);
    setShowReviewForm(false);
    setReviewAuthor("");
    setReviewProject("");
    setReviewText("");
    setReviewRating(5);
    setNotice(
      "Демо-отзыв сохранён только в этом браузере и не отправлен в сервис.",
    );
  }

  return (
    <section
      className="contractor-detail-page"
      aria-label={`Карточка подрядчика ${item.name}`}
    >
      <a className="back-link" href="#/contractors">
        ← Реестр подрядчиков
      </a>
      <PageTitle
        eyebrow={`${item.region} · г. ${item.city}`}
        description={item.description}
      >
        {item.name}
      </PageTitle>

      {notice && <Notice>{notice}</Notice>}
      <Notice>
        Демо-профиль: компания, отзывы, оценки, контакты и объекты являются
        синтетическими примерами. Аккредитация не проверяется.
      </Notice>

      <div className="detail-grid">
        <section className="panel">
          <div className="section-heading">
            <h2>О подрядчике и контакты</h2>
            <span className="badge">Демо-профиль</span>
          </div>
          <dl>
            <div>
              <dt>Контактное лицо (ФИО)</dt>
              <dd>
                <strong>{item.contactFullName}</strong> · {item.contactPosition}
              </dd>
            </div>
            <div>
              <dt>Контактный телефон</dt>
              <dd>
                <a href={`tel:${item.phone}`}>{item.phone}</a>
              </dd>
            </div>
            <div>
              <dt>Email для приглашения в проект</dt>
              <dd>{item.email}</dd>
            </div>
            <div>
              <dt>Юридическое лицо и ИНН</dt>
              <dd>
                {item.legalName} · ИНН {item.inn}
              </dd>
            </div>
            <div>
              <dt>Регион и город</dt>
              <dd>
                {item.region}, г. {item.city}
              </dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <h2>Показатели и специализация</h2>
          <div className="rural-highlights">
            <div className="rural-highlight-card">
              <span className="hint">Средняя оценка</span>
              <strong>★ {item.rating.toFixed(1)}</strong>
              <small>{item.reviewCount} отзывов заказчиков</small>
            </div>
            <div className="rural-highlight-card">
              <span className="hint">Выполнено объектов</span>
              <strong>{item.completedCount} домов</strong>
              <small>демонстрационные данные</small>
            </div>
          </div>
          <h4>Технологии строительства</h4>
          <div className="registry-tags">
            {item.technologies.map((t) => (
              <span key={t} className="chip-button">
                {t}
              </span>
            ))}
          </div>
          {assignError && <Notice error>{assignError}</Notice>}
          {canAssign && projects.length > 0 ? (
            <div className="direct-assign-box">
              <div className="field">
                <label htmlFor="assign-project-select">
                  Выберите ваш объект для назначения подрядчика
                </label>
                <select
                  id="assign-project-select"
                  value={selectedProjectId}
                  disabled={assignBusy}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value);
                    setAssignPreview(null);
                    setAssignError("");
                  }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.address})
                    </option>
                  ))}
                </select>
              </div>
              {assignPreview && (
                <Notice>
                  Открыть доступ для{" "}
                  <strong>{assignPreview.organization.displayName}</strong>?{" "}
                  <span>ИНН {assignPreview.organization.inn}</span>
                  <ActorLabel snapshot={assignPreview.primaryContact} />
                  Основной контакт: {item.email}. Проверьте реквизиты: заменить
                  подрядчика в этой карточке нельзя.
                </Notice>
              )}
              <div className="form-actions">
                <button
                  type="button"
                  className="button primary"
                  disabled={assignBusy || !selectedProjectId}
                  onClick={async () => {
                    setAssignBusy(true);
                    setAssignError("");
                    try {
                      if (!assignPreview) {
                        const actual = await request<
                          components["schemas"]["ContractorPreview"]
                        >(
                          `/projects/${selectedProjectId}/contractor-preview?email=${encodeURIComponent(item.email)}`,
                        );
                        if (!contractorMatches(item, actual.organization))
                          throw new Error(
                            "Демо-профиль не соответствует зарегистрированной организации. Выберите действительного подрядчика по email в карточке объекта.",
                          );
                        setAssignPreview(actual);
                        return;
                      }
                      await api.assign(selectedProjectId, {
                        email: item.email,
                      });
                      window.location.hash = `/projects/${selectedProjectId}`;
                    } catch (e) {
                      setAssignError(errorMessage(e));
                      setAssignPreview(null);
                    } finally {
                      setAssignBusy(false);
                    }
                  }}
                >
                  {assignmentLabel()}
                </button>
                {assignPreview && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={assignBusy}
                    onClick={() => setAssignPreview(null)}
                  >
                    Отмена
                  </button>
                )}
              </div>
            </div>
          ) : (
            assignmentControls()
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Выполненные объекты ({item.completedObjects.length})</h2>
        <div className="completed-objects-grid">
          {item.completedObjects.map((obj) => (
            <article key={obj.id} className="completed-object-card">
              <div className="completed-object-photo">
                <img
                  src={obj.photoUrl || "/images/houses/house-1.jpg"}
                  alt={`Фото объекта: ${obj.title}`}
                  loading="lazy"
                />
              </div>
              <div className="completed-object-body">
                <strong>{obj.title}</strong>
                <span className="hint">{obj.location}</span>
                <dl className="financing-details">
                  <div>
                    <dt>Площадь</dt>
                    <dd>{obj.areaM2} м²</dd>
                  </div>
                  <div>
                    <dt>Год сдачи</dt>
                    <dd>{obj.year} г.</dd>
                  </div>
                  <div>
                    <dt>Стоимость</dt>
                    <dd>{rub(obj.costRub)}</dd>
                  </div>
                </dl>
                <small className="hint">Технология: {obj.technology}</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>
            Отзывы заказчиков ({item.reviews.length}) · ★{" "}
            {item.rating.toFixed(1)}
          </h2>
          <button
            type="button"
            className="button secondary"
            onClick={() => setShowReviewForm((v) => !v)}
          >
            {showReviewForm ? "Скрыть форму" : "Оставить отзыв"}
          </button>
        </div>

        {showReviewForm && (
          <Notice>
            Демо-отзыв сохранится только в этом браузере и не будет отправлен в
            сервис.
          </Notice>
        )}

        {showReviewForm && (
          <form className="review-form" onSubmit={submitReview}>
            <div className="detail-grid">
              <Field
                id="review-author"
                label="Ваше имя и фамилия"
                required
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
              />
              <Field
                id="review-project"
                label="Построенный объект"
                value={reviewProject}
                onChange={(e) => setReviewProject(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="review-rating">Оценка подрядчика</label>
              <select
                id="review-rating"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
              >
                <option value={5}>5 ★ — Отлично</option>
                <option value={4}>4 ★ — Хорошо</option>
                <option value={3}>3 ★ — Удовлетворительно</option>
                <option value={2}>2 ★ — Есть замечания</option>
                <option value={1}>1 ★ — Не рекомендую</option>
              </select>
            </div>
            <Field
              id="review-text"
              label="Текст отзыва"
              required
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
            />
            <div className="form-actions">
              <button type="submit" className="button primary">
                Опубликовать отзыв
              </button>
            </div>
          </form>
        )}

        <div className="reviews-list">
          {item.reviews.map((rev) => (
            <article key={rev.id} className="review-card">
              <div className="section-heading">
                <strong>{rev.author}</strong>
                <span className="badge registry-rating">
                  {"★".repeat(rev.rating)} {rev.rating}.0
                </span>
              </div>
              <p className="hint">
                Объект: {rev.projectTitle} · {rev.date}
              </p>
              <p>{rev.text}</p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
