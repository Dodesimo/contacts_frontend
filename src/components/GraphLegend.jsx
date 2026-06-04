export default function GraphLegend() {
  return (
    <div className="graph-legend">
      <div className="graph-legend__item">
        <span className="graph-legend__line graph-legend__line--continued" />
        <span>Continued expansion</span>
      </div>
      <div className="graph-legend__item">
        <span className="graph-legend__line graph-legend__line--pruned" />
        <span>Pruned neighbor</span>
      </div>
      <div className="graph-legend__item graph-legend__item--hint">
        Drag canvas to pan · Click node to select
      </div>
    </div>
  )
}
