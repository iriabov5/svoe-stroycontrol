import { useState } from "react";
import { Field, Notice } from "./components";

export const regions = [
  {
    id: "tatarstan",
    label: "Республика Татарстан",
    district: "Лаишевский район",
    settlement: "село Сокуры",
    cadastre: "16:24:070801:412",
    rate: 3,
  },
  {
    id: "belgorod",
    label: "Белгородская область",
    district: "Белгородский район",
    settlement: "село Стрелецкое",
    cadastre: "31:15:1203001:88",
    rate: 0.1,
  },
  {
    id: "moscow",
    label: "Московская область — отрицательный демопример",
    district: "Ленинский округ",
    settlement: "деревня Горки",
    cadastre: "50:21:0040112:105",
    rate: null,
  },
  {
    id: "krasnodar",
    label: "Краснодарский край",
    district: "",
    settlement: "",
    cadastre: null,
    rate: null,
  },
  {
    id: "voronezh",
    label: "Воронежская область",
    district: "",
    settlement: "",
    cadastre: null,
    rate: null,
  },
  {
    id: "custom",
    label: "Другой участок",
    district: "",
    settlement: "",
    cadastre: null,
    rate: null,
  },
] as const;
export type DemoRegion = (typeof regions)[number];
export const regionFor = (number: string | null | undefined): DemoRegion =>
  regions.find((r) => r.cadastre && r.cadastre === number?.trim()) ??
  (number ? regions[5] : regions[0]);

export function RuralEligibility({
  region,
  onRegion,
  onExample,
  disabled,
}: Readonly<{
  region: DemoRegion;
  onRegion: (region: DemoRegion) => void;
  onExample: (number: string) => void;
  disabled: boolean;
}>) {
  const [category, setCategory] = useState("apk");
  const [name, setName] = useState("");
  const [inn, setInn] = useState("");
  const [district, setDistrict] = useState<string>(region.district);
  const [settlement, setSettlement] = useState<string>(region.settlement);
  const [kind, setKind] = useState("rural");
  const [land, setLand] = useState("izhs");
  const [checked, setChecked] = useState(false);
  const employer =
    category !== "other" &&
    (category === "svo" ||
      (name.trim().length > 1 && /^\d{10}(\d{2})?$/.test(inn.trim())));
  const territory =
    region.id !== "moscow" &&
    district.trim() &&
    settlement.trim() &&
    kind !== "city";
  const eligible = employer && territory && land === "izhs";
  return (
    <section
      className="rural-eligibility-box"
      aria-labelledby="eligibility-title"
    >
      <p className="eyebrow">Предварительная самопроверка · деморежим</p>
      <h3 id="eligibility-title">Проверьте соответствие условиям</h3>
      <p className="hint">
        Проверяем только введённые сведения. Работодатель, действительность ИНН
        и официальный перечень территорий не проверяются. Анкета не сохраняется
        и не отправляется в банк.
      </p>
      <fieldset disabled={disabled} className="rural-eligibility-grid">
        <legend>Работодатель и территория</legend>
        <div className="rural-eligibility-group">
          <div className="field">
            <label htmlFor="employer-category">
              Сфера деятельности / категория заёмщика
            </label>
            <select
              id="employer-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setChecked(false);
              }}
            >
              <option value="apk">Агропромышленный комплекс (АПК)</option>
              <option value="social">Социальная сфера на селе</option>
              <option value="vet">Ветеринарная служба</option>
              <option value="ip">ИП в АПК</option>
              <option value="svo">Участник СВО или супруг(а)</option>
              <option value="other">Иная сфера деятельности</option>
            </select>
          </div>
          <Field
            id="employer-name"
            label="Наименование организации"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setChecked(false);
            }}
          />
          <Field
            id="employer-inn"
            label="ИНН работодателя"
            maxLength={12}
            hint="10 или 12 цифр — проверка формата, без проверки организации"
            value={inn}
            onChange={(e) => {
              setInn(e.target.value);
              setChecked(false);
            }}
          />
        </div>
        <div className="rural-eligibility-group">
          <div className="field">
            <label htmlFor="territory-region">Регион</label>
            <select
              id="territory-region"
              value={region.id}
              onChange={(e) => {
                const next = regions.find((r) => r.id === e.target.value)!;
                onRegion(next);
                setDistrict(next.district);
                setSettlement(next.settlement);
                setChecked(false);
              }}
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <Field
            id="territory-district"
            label="Район"
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setChecked(false);
            }}
          />
          <Field
            id="territory-settlement"
            label="Населённый пункт"
            value={settlement}
            onChange={(e) => {
              setSettlement(e.target.value);
              setChecked(false);
            }}
          />
          <div className="field">
            <label htmlFor="settlement-type">Статус населённого пункта</label>
            <select
              id="settlement-type"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setChecked(false);
              }}
            >
              <option value="rural">
                Сельское поселение / рабочий посёлок
              </option>
              <option value="anchor">Опорный населённый пункт</option>
              <option value="city">Город вне демонстрационных условий</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="land-use">Категория земель и ВРИ</label>
            <select
              id="land-use"
              value={land}
              onChange={(e) => {
                setLand(e.target.value);
                setChecked(false);
              }}
            >
              <option value="izhs">Земли населённых пунктов · ИЖС / ЛПХ</option>
              <option value="other">Иная категория</option>
            </select>
          </div>
        </div>
      </fieldset>
      <div className="form-actions">
        <button
          type="button"
          className="button secondary"
          disabled={disabled}
          onClick={() => setChecked(true)}
        >
          Проверить соответствие условиям
        </button>
        {region.cadastre && (
          <button
            type="button"
            className="button secondary"
            disabled={disabled}
            onClick={() => onExample(region.cadastre)}
          >
            Подставить демономер {region.cadastre} в заявку
          </button>
        )}
      </div>
      {!region.cadastre && (
        <Notice>
          Для выбранной территории нет отдельного демопримера участка и ставки.
          Можно проверить свой номер; неизвестный номер не означает отказ банка.
        </Notice>
      )}
      {checked && (
        <output className="plot-result rural-self-result">
          <strong>
            {eligible
              ? "По введённым сведениям ограничений не обнаружено"
              : "Обнаружены ограничения по введённым сведениям"}
          </strong>
          <span>
            <span>
              Работодатель:{" "}
              {employer
                ? "формат сведений заполнен"
                : "уточните категорию, наименование и формат ИНН"}
            </span>
            <span>
              Территория:{" "}
              {territory
                ? "введена сельская территория, официальный перечень не проверялся"
                : "уточните территорию и тип населённого пункта"}
            </span>
            <span>
              Земля:{" "}
              {land === "izhs"
                ? "указано ИЖС / ЛПХ"
                : "назначение не соответствует демосценарию"}
            </span>
          </span>
          <span>
            Это не результат проверки участка. Сохраните номер в заявке и
            выберите «Проверить участок».
          </span>
        </output>
      )}
    </section>
  );
}
