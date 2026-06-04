export default function MetaPanel({ meta }) {
  if (!meta) return null

  const errors = meta.errors?.length ?? 0

  return (
    <div className="meta-bar">
      <span className="meta-bar__item">
        <strong>term</strong> {meta.term}
      </span>
      <span className="meta-bar__sep">|</span>
      <span className="meta-bar__item">
        <strong>layers</strong> {meta.layers_completed}/{meta.max_layers}
      </span>
      <span className="meta-bar__sep">|</span>
      <span className="meta-bar__item">
        <strong>nodes</strong> {meta.counts?.nodes ?? 0}
      </span>
      <span className="meta-bar__sep">|</span>
      <span className="meta-bar__item">
        <strong>time</strong>{' '}
        {meta.timings_s?.total != null
          ? `${meta.timings_s.total.toFixed(2)}s`
          : '—'}
      </span>
      {errors > 0 && (
        <>
          <span className="meta-bar__sep">|</span>
          <span className="meta-bar__item meta-bar__item--error">
            <strong>errors</strong> {errors}
          </span>
        </>
      )}
    </div>
  )
}
