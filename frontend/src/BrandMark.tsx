/** Фирменный знак и текстовое обозначение портала «Своё Село» от Россельхозбанка. */
export function BrandMark() {
  return (
    <a
      className="svoe-selo-brand"
      href="https://svoe-selo.ru/"
      target="_blank"
      rel="noopener noreferrer"
      title="Своё | Село - Сервисы от Россельхозбанка"
      aria-label="Своё Село от Россельхозбанка — внешний сайт"
    >
      <img src="/brand/svoe-selo.svg" alt="" width={38} height={38} />
      <span>
        <span className="svoe-selo-wordmark">
          <strong>Своё</strong>
          <span>Село</span>
        </span>
        <small>от Россельхозбанка</small>
      </span>
    </a>
  );
}
