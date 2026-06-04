import { useState } from 'react'
import { searchGraph } from './api/searchGraph'
import { transformGraphResponse } from './utils/graphTransform'
import SearchForm from './components/SearchForm'
import GraphView from './components/GraphView'
import WorkDetailPanel from './components/WorkDetailPanel'
import MetaPanel from './components/MetaPanel'
import SearchStackTrace from './components/SearchStackTrace'
import GraphLegend from './components/GraphLegend'
import './App.css'

function App() {
  const [graphData, setGraphData] = useState(null)
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedNode, setSelectedNode] = useState(null)
  const [hoveredNode, setHoveredNode] = useState(null)
  const [centerNodeId, setCenterNodeId] = useState(null)
  const [centerToken, setCenterToken] = useState(0)

  async function handleSearch(params) {
    setLoading(true)
    setError(null)
    setSelectedNode(null)
    setHoveredNode(null)
    setCenterNodeId(null)

    try {
      const response = await searchGraph(params)
      setGraphData(transformGraphResponse(response))
      setMeta(response.meta)
    } catch (err) {
      setGraphData(null)
      setMeta(null)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  function handleSelectNode(nodeId) {
    const node = graphData?.nodes?.find((n) => n.id === nodeId)
    if (node) setSelectedNode(node)
  }

  function handleStackTraceSelect(nodeId) {
    handleSelectNode(nodeId)
    setCenterNodeId(nodeId)
    setCenterToken((token) => token + 1)
  }

  return (
    <div className="app">
      <header className="app-header">
        <p className="app-header__title">Knowledge Graph</p>
        <SearchForm onSubmit={handleSearch} loading={loading} />
      </header>

      {error && (
        <p className="app-error" role="alert">
          Error: {error}
        </p>
      )}

      <div className="app-main">
        <SearchStackTrace
          graphData={graphData}
          meta={meta}
          selectedNodeId={selectedNode?.id}
          onSelectNode={handleStackTraceSelect}
        />

        <div className="app-graph-area">
          <div className="app-graph">
            {graphData ? (
              <>
                <GraphView
                  graphData={graphData}
                  selectedNode={selectedNode}
                  hoveredNode={hoveredNode}
                  centerNodeId={centerNodeId}
                  centerToken={centerToken}
                  onNodeClick={setSelectedNode}
                  onNodeHover={setHoveredNode}
                  onBackgroundClick={() => setSelectedNode(null)}
                />
                <GraphLegend />
              </>
            ) : (
              <div className="graph-placeholder">
                <p>Search for a term to build the knowledge graph</p>
              </div>
            )}
          </div>
        </div>

        <aside
          className={`app-drawer${selectedNode ? '' : ' app-drawer--closed'}`}
        >
          <WorkDetailPanel
            node={selectedNode}
            graphData={graphData}
            onSelectNode={handleSelectNode}
            onClose={() => setSelectedNode(null)}
          />
        </aside>
      </div>

      <footer className="app-footer">
        <MetaPanel meta={meta} />
      </footer>
    </div>
  )
}

export default App
