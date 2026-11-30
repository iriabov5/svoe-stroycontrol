import { useEffect, useRef, useState } from "react";
import { ApiError, errorMessage, request } from "./api/client";
import type { components } from "./api/schema";
import { Field, Notice } from "./components";

type Plan = components["schemas"]["FinancingPlanningView"];
type Calculation = components["schemas"]["ProjectMortgageCalculation"];

const regionOptions = [
  {
    id: "tatarstan",
    label: "Республика Татарстан",
    district: "Лаишевский муниципальный район",
    settlement: "село Сокуры",
    cadastre: "16:24:070801:412",
    rate: 3,
    eligible: true,
  },
  {
    id: "belgorod",
    label: "Белгородская область (приграничная территория)",
    district: "Белгородский муниципальный район",
    settlement: "село Стрелецкое",
    cadastre: "31:15:1203001:88",
    rate: 0.1,
    eligible: true,
  },
  {
    id: "krasnodar",
    label: "Краснодарский край",
    district: "Динской район",
    settlement: "станица Динская",
    cadastre: "16:24:070801:412",
    rate: 3,
    eligible: true,
  },
  {
    id: "voronezh",
    label: "Воронежская область",
    district: "Новоусманский район",
    settlement: "село Новая Усмань",
    cadastre: "16:24:070801:412",
    rate: 3,
    eligible: true,
  },
  {
    id: "moscow_region",
    label: "Московская область (регион-исключение)",
    district: "Ленинский городской округ",
    settlement: "деревня Горки",
    cadastre: "50:21:0040112:105",
    rate: null,
    eligible: false,
  },
] as const;

const employerCategories = [
  {
    id: "apk",
    label: "Агропромышленный комплекс (АПК)",
    eligible: true,
  },
  {
    id: "social",
    label: "Социальная сфера на селе (образование, здравоохранение, культура)",
    eligible: true,
  },
  {
    id: "vet",
    label: "Государственная ветеринарная служба / подведомственные организации Минсельхоза",
    eligible: true,
  },
  {
    id: "agro_ip",
    label: "Индивидуальный предприниматель в сфере АПК",
    eligible: true,
  },
  {
    id: "svo",
    label: "Участник СВО или супруг(а) участника СВО",
    eligible: true,
  },
  {
    id: "other",
    label: "Иная сфера деятельности (не входит в льготный перечень)",
    eligible: false,
  },
] as const;

const termQuickYears = [7, 10, 15, 20, 25] as const;

const rub = (n: number, cents = false) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: cents ? 2 : 0,
    minimumFractionDigits: cents ? 2 : 0,
  }).format(n);

const date = (s: string) => new Date(s).toLocaleString("ru-RU");

export function previewPayment(principal: number, rate: number, years: number) {
  const r = rate / 1200;
  return r === 0
    ? principal / (years * 12)
    : (principal * r) / (1 - (1 + r) ** (-years * 12));
}

function buildYearlySchedule(principal: number, rate: number, years: number) {
  const months = years * 12;
  const monthlyRate = rate / 1200;
  const monthly = previewPayment(principal, rate, years);
  let balance = principal;
  const rows: Array<{
    year: number;
    principalPaid: number;
    interestPaid: number;
    remainingBalance: number;
  }> = [];
  for (let y = 1; y <= years; y++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    for (let m = 1; m <= 12 && (y - 1) * 12 + m <= months; m++) {
      const interest = monthlyRate === 0 ? 0 : balance * monthlyRate;
      const principalPart = Math.min(balance, monthly - interest);
      yearInterest += interest;
      yearPrincipal += principalPart;
      balance = Math.max(0, balance - principalPart);
    }
    rows.push({
      year: y,
      principalPaid: yearPrincipal,
      interestPaid: yearInterest,
      remainingBalance: balance,
    });
  }
  return rows;
}

type Props = {
  projectId: string;
  requestVersion: number;
  cadastralNumber: string | null | undefined;
  dirty: boolean;
  editable: boolean;
  onExample: (number: string) => void;
  onSaveDraft: () => Promise<boolean>;
  onFieldErrors: (fields: Record<string, string>) => void;
};

export function FinancingPlanning(props: Readonly<Props>) {
  const {
    projectId,
    requestVersion,
    cadastralNumber,
    dirty,
    editable,
    onExample,
    onSaveDraft,
    onFieldErrors,
  } = props;
  const [data, setData] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [savedNotice, setSavedNotice] = useState("");
  const [cost, setCost] = useState(5000000);
  const [deposit, setDeposit] = useState(20);
  const [years, setYears] = useState(20);
  const [joint, setJoint] = useState(false);
  const [selectedCadastre, setSelectedCadastre] = useState(
    cadastralNumber?.trim() ?? "",
  );

  // Поля формы «Проверьте соответствие требованиям сельской ипотеки» (Своё Село)
  const [employerCategory, setEmployerCategory] = useState<string>("apk");
  const [employerName, setEmployerName] = useState("АО «Агрофирма Сокуры»");
  const [employerInn, setEmployerInn] = useState("1624012345");
  const [regionId, setRegionId] = useState<string>(() => {
    const cad = cadastralNumber?.trim();
    if (cad === "31:15:1203001:88") return "belgorod";
    if (cad === "50:21:0040112:105") return "moscow_region";
    return "tatarstan";
  });
  const [district, setDistrict] = useState("Лаишевский муниципальный район");
  const [settlement, setSettlement] = useState("село Сокуры");
  const [settlementType, setSettlementType] = useState<"rural" | "anchor" | "city">("rural");
  const [landUseType, setLandUseType] = useState<"izhs_lph" | "ineligible">("izhs_lph");
  const [eligibilityChecked, setEligibilityChecked] = useState(false);

  // Параметры объекта в калькуляторе (Своё Село)
  const [objectReadiness, setObjectReadiness] = useState("construction_contract");
  const [objectType, setObjectType] = useState("house_with_plot");

  const pending = useRef<{ signature: string; key: string } | null>(null);
  const failed = useRef<"plot-checks" | "calculations" | null>(null);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    let current = true;
    request<Plan>(`/projects/${projectId}/financing-planning`)
      .then((value) => {
        if (current) {
          setData(value);
          if (!failed.current) setError("");
        }
      })
      .catch((e) => {
        if (current) setError(errorMessage(e));
      });
    return () => {
      current = false;
    };
  }, [projectId, requestVersion, attempt]);

  useEffect(() => {
    const trimmed = cadastralNumber?.trim() ?? "";
    setSelectedCadastre(trimmed);
    if (trimmed === "31:15:1203001:88") {
      setRegionId("belgorod");
    } else if (trimmed === "50:21:0040112:105") {
      setRegionId("moscow_region");
    } else if (trimmed === "16:24:070801:412") {
      setRegionId((prev) =>
        prev === "belgorod" || prev === "moscow_region" ? "tatarstan" : prev,
      );
    }
  }, [cadastralNumber]);

  const calculation = data?.calculation;
  useEffect(() => {
    if (!calculation) return;
    setCost(calculation.cost);
    setDeposit(calculation.depositPercent);
    setYears(calculation.years);
    setJoint(calculation.joint);
  }, [calculation?.id]);

  function applyRegionPreset(nextRegionId: string) {
    setRegionId(nextRegionId);
    const found = regionOptions.find((r) => r.id === nextRegionId);
    if (found) {
      setDistrict(found.district);
      setSettlement(found.settlement);
      setSelectedCadastre(found.cadastre);
      onExample(found.cadastre);
      setSavedNotice("");
      setError("");
    }
  }

  async function command(kind: "plot-checks" | "calculations") {
    if (!data) return;
    if (kind === "plot-checks" && !validCadastre(cadastralNumber)) {
      const message =
        "Введите номер в формате 16:24:070801:412 (6 или 7 цифр в квартале)";
      onFieldErrors({ cadastralNumber: message });
      setError(message);
      document.getElementById("cadastralNumber")?.focus();
      return;
    }
    failed.current = kind;
    setBusy(true);
    setError("");
    setFields({});
    setSavedNotice("");
    const body = {
      requestVersion,
      planningVersion: data.version,
      ...(kind === "calculations"
        ? {
            plotCheckId: data.plotCheck?.id,
            cost,
            depositPercent: deposit,
            years,
            joint,
          }
        : {}),
    };
    const signature = JSON.stringify([projectId, kind, body]);
    if (pending.current?.signature !== signature)
      pending.current = { signature, key: crypto.randomUUID() };
    try {
      const value = await request<Plan>(
        `/projects/${projectId}/financing-planning/${kind}`,
        "POST",
        { ...body, idempotencyKey: pending.current.key },
      );
      if (!active.current) return;
      setData(value);
      pending.current = null;
      failed.current = null;
      setSavedNotice(
        kind === "calculations"
          ? "Предварительный расчёт сохранён"
          : "Проверка участка сохранена",
      );
    } catch (e) {
      if (!active.current) return;
      setError(errorMessage(e));
      showCommandError(e);
    } finally {
      if (active.current) setBusy(false);
    }
  }

  function showCommandError(e: unknown) {
    if (!(e instanceof ApiError)) return;
    setFields(e.fieldErrors);
    onFieldErrors(e.fieldErrors);
    if (e.status === 409) {
      pending.current = null;
      setAttempt((v) => v + 1);
    }
  }

  const check = data?.plotCheck;
  const selectedRegion =
    regionOptions.find((r) => r.id === regionId) ?? regionOptions[0];
  const currentNumber = (selectedCadastre || cadastralNumber || "").trim();
  const checkCurrent =
    !!check &&
    !!data?.plotCheckCurrent &&
    check.cadastralNumber === currentNumber;
  const canEdit = editable && (data ? !!data.editable : true);
  const canCalculate = checkCurrent && check.status === "ELIGIBLE";

  const selectedEmployer =
    employerCategories.find((c) => c.id === employerCategory) ??
    employerCategories[0];
  const validInn =
    employerCategory === "svo" || /^\d{10}(\d{2})?$/.test(employerInn.trim());
  const territoryEligible =
    selectedRegion.eligible &&
    settlementType !== "city" &&
    district.trim().length > 0 &&
    settlement.trim().length > 0;
  const employerEligible =
    selectedEmployer.eligible &&
    (employerCategory === "svo" ||
      (employerName.trim().length > 1 && validInn));
  const landEligible = landUseType === "izhs_lph";
  const overallConditionsEligible =
    territoryEligible && employerEligible && landEligible;

  const rate =
    (checkCurrent ? check?.rate : null) ?? selectedRegion.rate ?? 3;
  const principal = cost * (1 - deposit / 100);
  const limit = joint ? 12000000 : 6000000;
  const minRshbDepositAmount = Math.ceil(cost * 0.3001);
  const monthlyPaymentValue = validInputs(cost, deposit, years)
    ? previewPayment(principal, rate, years)
    : 0;
  const totalPaymentValue = monthlyPaymentValue * years * 12;
  const totalInterestValue = Math.max(0, totalPaymentValue - principal);
  const matchesSaved =
    calculationMatches(calculation, cost, deposit, years, joint) &&
    data?.calculationCurrent &&
    checkCurrent;

  const showCalculator =
    canEdit && (!check || check.status === "ELIGIBLE");

  return (
    <section
      className="panel financing-planning"
      aria-labelledby="financing-title"
      aria-busy={busy}
    >
      <div className="section-heading">
        <div>
          <h2 id="financing-title" tabIndex={-1}>
            Участок и ипотека
          </h2>
        </div>
        <span className="badge">Сельская ипотека РСХБ · от 0,1%</span>
      </div>
      <p className="financing-intro">
        Льготная программа кредитования на строительство или покупку жилого дома
        на сельских территориях и в опорных населённых пунктах. Проверьте
        участок и соответствие условиям программы и рассчитайте ежемесячный
        платёж.
      </p>

      {/* Условия для Сельской ипотеки */}
      <div className="rural-conditions-block">
        <h3>Условия для Сельской ипотеки</h3>
        <div className="rural-conditions-grid">
          <article className="rural-condition-item">
            <span className="badge">Условие · Цель</span>
            <h4>Конкретная цель</h4>
            <p>
              Строительство жилого дома по договору подряда с подрядчиком (или
              из домокомплекта), покупка земельного участка под строительство
              либо покупка готового жилого дома в сельской местности.
            </p>
          </article>
          <article className="rural-condition-item">
            <span className="badge">Условие · Земля</span>
            <h4>Требования к участку</h4>
            <p>
              Категория земель — земли населённых пунктов (ИЖС или ЛПХ), право
              зарегистрировано в Росреестре. Территория — сельское поселение,
              рабочий посёлок или опорный населённый пункт (до 30 тыс. жителей).
            </p>
          </article>
          <article className="rural-condition-item">
            <span className="badge">Условие · Дом и сроки</span>
            <h4>Срок стройки и возраст дома</h4>
            <p>
              Завершение строительства дома по договору подряда — в течение 24
              месяцев. При покупке готового дома — не старше 5 лет у физлица и
              не старше 3 лет у юрлица.
            </p>
          </article>
          <article className="rural-condition-item">
            <span className="badge">Условие · Заёмщик</span>
            <h4>Занятость и прописка</h4>
            <p>
              Работа в сфере АПК, социальной сфере на селе, ветслужбе (или
              статус участника СВО) с подтверждением в течение 5 лет и регистрация
              по адресу дома в течение 180 дней после оформления собственности.
            </p>
          </article>
        </div>
      </div>

      {/* Форма проверки соответствия требованиям сельской ипотеки со страницы svoe-selo.ru/rural-mortgage */}
      <section
        className="rural-eligibility-box"
        aria-labelledby="rural-eligibility-title"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Проверка условий программы</p>
            <h3 id="rural-eligibility-title">
              Проверьте соответствие требованиям сельской ипотеки
            </h3>
          </div>
          <a
            className="text-button"
            href="https://svoe-selo.ru/rural-mortgage"
            target="_blank"
            rel="noreferrer"
          >
            Своё Село ↗
          </a>
        </div>

        <div className="rural-eligibility-grid">
          <div className="rural-eligibility-group">
            <h4>Ваш работодатель</h4>
            <div className="field">
              <label htmlFor="rural-employer-category">
                Сфера деятельности / категория заёмщика
              </label>
              <select
                id="rural-employer-category"
                value={employerCategory}
                onChange={(e) => setEmployerCategory(e.target.value)}
              >
                {employerCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <Field
              id="rural-employer-name"
              label="Наименование организации"
              hint="Работодатель в АПК, соцсфере на селе или ветслужбе"
              value={employerName}
              onChange={(e) => setEmployerName(e.target.value)}
            />
            <Field
              id="rural-employer-inn"
              label="ИНН работодателя"
              hint="10 цифр для юрлица или 12 цифр для ИП"
              maxLength={12}
              value={employerInn}
              onChange={(e) =>
                setEmployerInn(e.target.value.replace(/\D/g, "").slice(0, 12))
              }
            />
          </div>

          <div className="rural-eligibility-group">
            <h4>Территория действия и участок</h4>
            <div className="field">
              <label htmlFor="rural-territory-region">Регион</label>
              <select
                id="rural-territory-region"
                value={regionId}
                onChange={(e) => applyRegionPreset(e.target.value)}
              >
                {regionOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <Field
              id="rural-territory-district"
              label="Район"
              hint="Муниципальный район расположения участка"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
            <Field
              id="rural-territory-settlement"
              label="Населённый пункт"
              hint="Село, деревня, посёлок или опорный населённый пункт"
              value={settlement}
              onChange={(e) => setSettlement(e.target.value)}
            />
            <div className="detail-grid">
              <div className="field">
                <label htmlFor="rural-settlement-type">
                  Статус населённого пункта
                </label>
                <select
                  id="rural-settlement-type"
                  value={settlementType}
                  onChange={(e) =>
                    setSettlementType(
                      e.target.value as "rural" | "anchor" | "city",
                    )
                  }
                >
                  <option value="rural">
                    Сельское поселение / рабочий посёлок
                  </option>
                  <option value="anchor">
                    Опорный населённый пункт (до 30 000 чел.)
                  </option>
                  <option value="city">
                    Город свыше 30 000 чел. (не подходит)
                  </option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rural-land-use">
                  Категория земель и ВРИ
                </label>
                <select
                  id="rural-land-use"
                  value={landUseType}
                  onChange={(e) =>
                    setLandUseType(
                      e.target.value as "izhs_lph" | "ineligible",
                    )
                  }
                >
                  <option value="izhs_lph">
                    Земли населённых пунктов · ИЖС / ЛПХ
                  </option>
                  <option value="ineligible">
                    Сельхозугодья без ВРИ ИЖС (не подходит)
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="plot-check-start">
          <div>
            <span className="hint">Номер из заявки на строительство</span>
            <p className="plot-number">
              {currentNumber || "Кадастровый номер пока не указан"}
            </p>
          </div>
          <div className="form-actions">
            {canEdit && (
              <button
                type="button"
                className="button primary"
                disabled={busy || dirty}
                onClick={() => {
                  setEligibilityChecked(true);
                  void command("plot-checks");
                }}
              >
                {busy ? "Сохраняем…" : "Проверить участок"}
              </button>
            )}
            <button
              type="button"
              className="button secondary"
              onClick={() => setEligibilityChecked(true)}
            >
              Проверить соответствие условиям
            </button>
          </div>
        </div>
        {canEdit && dirty && (
          <Notice>
            В заявке есть несохранённые изменения. Сохраните черновик перед
            проверкой или расчётом.{" "}
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSaveDraft();
                } finally {
                  if (active.current) setBusy(false);
                }
              }}
            >
              Сохранить черновик для проверки
            </button>
          </Notice>
        )}

        {eligibilityChecked && (
          <div
            className={`plot-result ${overallConditionsEligible ? "plot-eligible" : ""}`}
            role="status"
          >
            <div className="section-heading">
              <h4>
                {overallConditionsEligible
                  ? "Предварительно соответствует условиям программы «Сельская ипотека»"
                  : "Обнаружены ограничения по условиям программы"}
              </h4>
              {overallConditionsEligible && selectedRegion.rate !== null && (
                <span className="badge">
                  Льготная ставка {String(selectedRegion.rate).replace(".", ",")}%
                </span>
              )}
            </div>
            <ul className="eligibility-checklist">
              <li>
                <strong>Работодатель и ИНН:</strong>{" "}
                {employerEligible
                  ? `${selectedEmployer.label}${employerCategory !== "svo" ? ` (${employerName}, ИНН ${employerInn})` : ""} — подходит`
                  : "требуется подтверждённый работодатель из перечня АПК / соцсферы на селе / ветслужбы и корректный ИНН (10 или 12 цифр)"}
              </li>
              <li>
                <strong>Территория действия:</strong>{" "}
                {territoryEligible
                  ? `${selectedRegion.label}, ${district}, ${settlement} — входит в перечень сельских территорий`
                  : !selectedRegion.eligible
                    ? `${selectedRegion.label} не входит в территорию действия программы «Сельская ипотека»`
                    : "укажите сельское поселение или опорный населённый пункт (до 30 тыс. жителей)"}
              </li>
              <li>
                <strong>Категория участка:</strong>{" "}
                {landEligible
                  ? "Земли населённых пунктов (ИЖС / ЛПХ) — подходит для строительства жилого дома"
                  : "требуется участок категории земель населённых пунктов с ВРИ ИЖС или ЛПХ"}
              </li>
            </ul>
          </div>
        )}

        <p className="hint">
          Проверка не гарантирует полное соответствие условиям. Для уточнения
          обратитесь к работодателю и в региональный Минсельхоз.
        </p>
      </section>

      <p className="hint">
        Используем синтетические сведения. Проверка не является заключением об
        участке, а расчёт — решением банка.
      </p>
      {error && (
        <Notice error>
          {error}{" "}
          <button
            type="button"
            className="text-button"
            onClick={() =>
              failed.current
                ? void command(failed.current)
                : setAttempt((v) => v + 1)
            }
            disabled={busy || (!!data && (!canEdit || dirty))}
          >
            Повторить действие
          </button>
        </Notice>
      )}
      {!data && !error && <Notice>Загружаем план участка и ипотеки…</Notice>}
      {savedNotice && <Notice>{savedNotice}</Notice>}
      {!canEdit && data && (
        <Notice>
          Планирование доступно только для чтения. Новые проверки и расчёты
          выполняются в открытом черновике заявки.
        </Notice>
      )}
      {check && (
        <section
          className={`plot-result ${check.status === "ELIGIBLE" ? "plot-eligible" : ""}`}
          aria-label="Результат проверки участка"
        >
          <div className="section-heading">
            <h3>{plotStatusLabel(check.status)}</h3>
            {check.rate !== null && (
              <span className="badge">Демоставка {check.rate}%</span>
            )}
          </div>
          <p>
            {check.address ??
              "Для этого номера нет синтетических сведений. Это не означает, что участок не подходит."}
          </p>
          <dl className="financing-details">
            <div>
              <dt>Кадастровый номер</dt>
              <dd>{check.cadastralNumber}</dd>
            </div>
            {check.landCategory && (
              <div>
                <dt>Категория земель</dt>
                <dd>{check.landCategory}</dd>
              </div>
            )}
            {check.permittedUse && (
              <div>
                <dt>Использование</dt>
                <dd>{check.permittedUse}</dd>
              </div>
            )}
          </dl>
          {check.reason && check.status === "INELIGIBLE" && (
            <Notice>
              {check.reason} Можно продолжить строительную заявку без этой
              проверки.
            </Notice>
          )}
          <p className="hint">Демоданные · Проверено {date(check.checkedAt)}</p>
          {!checkCurrent && (
            <Notice>
              Этот результат относится к прежнему номеру участка. Сохраните
              текущий номер и повторите проверку.
            </Notice>
          )}
        </section>
      )}
      {showCalculator && (
        <section
          className="mortgage-calculator"
          aria-labelledby="calculator-title"
        >
          <div>
            <p className="eyebrow">Калькулятор ипотеки · Сельская ипотека РСХБ</p>
            <h3 id="calculator-title">Рассчитайте платёж</h3>
            <p>
              Стоимость включает дом и участок. Она не заменяет желаемый бюджет
              стройки.
            </p>
          </div>
          <div className="calculator-layout">
            <div className="calculator-fields">
              <div className="detail-grid">
                <div className="field">
                  <label htmlFor="calc-object-readiness">
                    Степень готовности объекта
                  </label>
                  <select
                    id="calc-object-readiness"
                    value={objectReadiness}
                    onChange={(e) => setObjectReadiness(e.target.value)}
                  >
                    <option value="construction_contract">
                      Строительство дома по договору подряда
                    </option>
                    <option value="house_kit">
                      Строительство дома из домокомплекта
                    </option>
                    <option value="ready_house">
                      Готовый жилой дом (до 3–5 лет)
                    </option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="calc-object-type">Тип объекта</label>
                  <select
                    id="calc-object-type"
                    value={objectType}
                    onChange={(e) => setObjectType(e.target.value)}
                  >
                    <option value="house_with_plot">
                      Жилой дом с земельным участком
                    </option>
                    <option value="construction_on_plot">
                      Строительство жилого дома на своём участке
                    </option>
                    <option value="plot_and_construction">
                      Приобретение участка со строительством дома
                    </option>
                  </select>
                </div>
              </div>

              <Field
                id="mortgage-cost"
                label="Стоимость дома и участка, ₽"
                type="number"
                min={1000000}
                max={15000000}
                step={100000}
                value={cost}
                error={
                  fields.cost ||
                  (cost < 1000000 || cost > 15000000 || cost % 100000 !== 0
                    ? "Стоимость — от 1 до 15 млн ₽ с шагом 100 000 ₽"
                    : undefined)
                }
                onChange={(e) => {
                  setCost(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <input
                aria-label="Стоимость дома и участка — ползунок"
                type="range"
                min={1000000}
                max={15000000}
                step={100000}
                value={cost}
                onChange={(e) => {
                  setCost(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <Field
                id="mortgage-deposit"
                label="Первоначальный взнос, %"
                hint={`Сумма взноса: ${rub((cost * deposit) / 100)} · По правилам Своё Село минимум 30,01% (${rub(minRshbDepositAmount)})`}
                type="number"
                min={20}
                max={80}
                step={5}
                value={deposit}
                error={
                  fields.depositPercent ||
                  (!Number.isInteger(deposit) ||
                  deposit < 20 ||
                  deposit > 80 ||
                  deposit % 5 !== 0
                    ? "Взнос — от 20 до 80% с шагом 5%"
                    : undefined)
                }
                onChange={(e) => {
                  setDeposit(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <input
                aria-label="Первоначальный взнос — ползунок"
                type="range"
                min={20}
                max={80}
                step={5}
                value={deposit}
                onChange={(e) => {
                  setDeposit(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <div className="term-chips">
                {[30, 35, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`chip-button ${deposit === pct ? "active" : ""}`}
                    onClick={() => {
                      setDeposit(pct);
                      setSavedNotice("");
                    }}
                  >
                    {pct === 35 ? "35% (≥ 30,01% РСХБ)" : `${pct}%`}
                  </button>
                ))}
              </div>
              <Field
                id="mortgage-years"
                label="Срок кредита, лет"
                hint={`В месяцах: ${years * 12} мес. (до 300 месяцев)`}
                type="number"
                min={1}
                max={25}
                step={1}
                value={years}
                error={
                  fields.years ||
                  (!Number.isInteger(years) || years < 1 || years > 25
                    ? "Срок — от 1 до 25 целых лет"
                    : undefined)
                }
                onChange={(e) => {
                  setYears(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <input
                aria-label="Срок кредита — ползунок"
                type="range"
                min={1}
                max={25}
                step={1}
                value={years}
                onChange={(e) => {
                  setYears(Number(e.target.value));
                  setSavedNotice("");
                }}
              />
              <div className="term-chips">
                {termQuickYears.map((y) => (
                  <button
                    key={y}
                    type="button"
                    className={`chip-button ${years === y ? "active" : ""}`}
                    onClick={() => {
                      setYears(y);
                      setSavedNotice("");
                    }}
                  >
                    {y} лет
                  </button>
                ))}
              </div>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={joint}
                  onChange={(e) => {
                    setJoint(e.target.checked);
                    setSavedNotice("");
                  }}
                />{" "}
                Совместное оформление · демолимит до 12 млн ₽
              </label>
            </div>
            <div className="payment-panel">
              <span className="badge">Демоставка {rate}%</span>
              <p>Ежемесячный платёж (аннуитетный)</p>
              <strong className="payment-value">
                {validInputs(cost, deposit, years)
                  ? rub(previewPayment(principal, rate, years), true)
                  : "Проверьте параметры"}
              </strong>
              <dl className="financing-details">
                <div>
                  <dt>Ипотечная программа</dt>
                  <dd>Сельская ипотека</dd>
                </div>
                <div>
                  <dt>Первоначальный взнос</dt>
                  <dd>
                    {rub((cost * deposit) / 100)} ({deposit}%)
                  </dd>
                </div>
                <div>
                  <dt>Сумма кредита</dt>
                  <dd>{rub(principal)}</dd>
                </div>
                <div>
                  <dt>Срок кредита</dt>
                  <dd>
                    {years} лет ({years * 12} мес.)
                  </dd>
                </div>
                <div>
                  <dt>Демонстрационный лимит</dt>
                  <dd>{rub(limit)}</dd>
                </div>
                {validInputs(cost, deposit, years) && (
                  <div>
                    <dt>Проценты за весь срок</dt>
                    <dd>{rub(totalInterestValue)}</dd>
                  </div>
                )}
              </dl>
              {deposit < 30 && (
                <p className="hint">
                  На витрине Своё Село базовый первоначальный взнос составляет
                  от 30,01% ({rub(minRshbDepositAmount)}). Для деморасчёта
                  доступен диапазон от 20%.
                </p>
              )}
              <p className="hint">
                {matchesSaved
                  ? "Показан сохранённый расчёт"
                  : "Предварительный просмотр · не сохранён"}
              </p>
              {principal > limit && (
                <Notice>
                  Сумма кредита превышает демонстрационный лимит на{" "}
                  {rub(principal - limit)}. Уменьшите стоимость или увеличьте
                  взнос.
                </Notice>
              )}
              {validInputs(cost, deposit, years) && (
                <details className="schedule-details">
                  <summary>График платежей по годам</summary>
                  <div className="schedule-table-wrap">
                    <table className="schedule-table">
                      <thead>
                        <tr>
                          <th>Год</th>
                          <th>Основной долг</th>
                          <th>Проценты</th>
                          <th>Остаток</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buildYearlySchedule(principal, rate, years).map(
                          (row) => (
                            <tr key={row.year}>
                              <td>{row.year}</td>
                              <td>{rub(row.principalPaid)}</td>
                              <td>{rub(row.interestPaid)}</td>
                              <td>{rub(row.remainingBalance)}</td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
              {canCalculate && canEdit && (
                <button
                  type="button"
                  className="button primary"
                  disabled={
                    busy || dirty || !validInputs(cost, deposit, years)
                  }
                  onClick={() => void command("calculations")}
                >
                  Сохранить расчёт
                </button>
              )}
            </div>
          </div>
          <p className="hint">
            Расчёт параметров ипотечного кредита является предварительным.
            Ставки и лимиты — условия тестовых примеров, не предложение банка.
            Сохранение не оформляет кредит и не меняет заявку на строительство.
          </p>
        </section>
      )}
      {calculation && (
        <SavedCalculation
          calculation={calculation}
          current={!!data?.calculationCurrent && !!checkCurrent}
        />
      )}
    </section>
  );
}
function validInputs(cost: number, deposit: number, years: number) {
  return (
    Number.isFinite(cost) &&
    cost >= 1000000 &&
    cost <= 15000000 &&
    cost % 100000 === 0 &&
    Number.isInteger(deposit) &&
    deposit >= 20 &&
    deposit <= 80 &&
    deposit % 5 === 0 &&
    Number.isInteger(years) &&
    years >= 1 &&
    years <= 25
  );
}
function SavedCalculation({
  calculation: c,
  current,
}: Readonly<{ calculation: Calculation; current: boolean }>) {
  return (
    <section
      className="saved-calculation"
      aria-label="Сохранённый предварительный расчёт"
    >
      <h3>Сохранённый предварительный расчёт</h3>
      <p className="hint">
        Демоданные · Сохранено {date(c.calculatedAt)} · {c.termsVersion}
      </p>
      {!current && (
        <Notice>
          Расчёт сохранён ранее и не относится к текущей проверке или условиям.
          Для актуального результата повторите проверку и расчёт.
        </Notice>
      )}
      <dl className="financing-details">
        <div>
          <dt>Стоимость дома и участка</dt>
          <dd>{rub(c.cost)}</dd>
        </div>
        <div>
          <dt>Первоначальный взнос</dt>
          <dd>
            {c.depositPercent}% · {rub(c.depositAmount)}
          </dd>
        </div>
        <div>
          <dt>Сумма кредита</dt>
          <dd>{rub(c.principal)}</dd>
        </div>
        <div>
          <dt>Ставка и срок</dt>
          <dd>
            {c.rate}% · {c.years} лет
          </dd>
        </div>
        <div>
          <dt>Ежемесячный платёж</dt>
          <dd>{rub(c.monthlyPayment, true)}</dd>
        </div>
        <div>
          <dt>Демонстрационный лимит</dt>
          <dd>
            {rub(c.creditLimit)} ·{" "}
            {c.joint ? "совместное оформление" : "один заёмщик"}
          </dd>
        </div>
      </dl>
      {!c.withinLimit && (
        <Notice>Сохранённый расчёт превышает демонстрационный лимит.</Notice>
      )}
      <p className="hint">
        Это предварительная оценка, а не одобрение или выдача кредита.
      </p>
    </section>
  );
}

function validCadastre(value: string | null | undefined) {
  return /^\d{2}:\d{2}:\d{6,7}:\d{1,7}$/.test(value?.trim() ?? "");
}
function calculationMatches(
  c: Calculation | null | undefined,
  cost: number,
  deposit: number,
  years: number,
  joint: boolean,
) {
  return (
    !!c &&
    c.cost === cost &&
    c.depositPercent === deposit &&
    c.years === years &&
    c.joint === joint
  );
}
function plotStatusLabel(
  status: components["schemas"]["ProjectPlotCheck"]["status"],
) {
  switch (status) {
    case "ELIGIBLE":
      return "Подходит по демопроверке";
    case "INELIGIBLE":
      return "Не подходит по демопроверке";
    case "NOT_FOUND":
      return "Участок отсутствует в демобазе";
  }
}
