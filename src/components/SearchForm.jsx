import { useState } from 'react'

const DEFAULTS = {
  term: '',
  max_initial_works: 25,
  max_neighbors_per_seed: 25,
  max_total_works: 500,
  expansion_top_k: 20,
}

export default function SearchForm({ onSubmit, loading }) {
  const [term, setTerm] = useState(DEFAULTS.term)
  const [maxInitialWorks, setMaxInitialWorks] = useState(DEFAULTS.max_initial_works)
  const [maxNeighborsPerSeed, setMaxNeighborsPerSeed] = useState(
    DEFAULTS.max_neighbors_per_seed,
  )
  const [maxTotalWorks, setMaxTotalWorks] = useState(DEFAULTS.max_total_works)
  const [expansionTopK, setExpansionTopK] = useState(DEFAULTS.expansion_top_k)

  function handleSubmit(e) {
    e.preventDefault()
    if (!term.trim()) return
    onSubmit({
      term: term.trim(),
      max_initial_works: maxInitialWorks,
      max_neighbors_per_seed: maxNeighborsPerSeed,
      max_total_works: maxTotalWorks,
      expansion_top_k: expansionTopK,
    })
  }

  return (
    <form className="search-form" onSubmit={handleSubmit}>
      <div className="search-form__main">
        <input
          className="search-form__input"
          type="text"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search research works…"
          maxLength={512}
          required
        />
        <button className="search-form__submit" type="submit" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </div>

      <details className="search-form__advanced">
        <summary>Advanced parameters</summary>
        <div className="search-form__grid">
          <label className="search-form__field">
            <span>max_initial_works</span>
            <input
              type="number"
              value={maxInitialWorks}
              onChange={(e) => setMaxInitialWorks(Number(e.target.value))}
              min={1}
              max={200}
            />
          </label>
          <label className="search-form__field">
            <span>max_neighbors_per_seed</span>
            <input
              type="number"
              value={maxNeighborsPerSeed}
              onChange={(e) => setMaxNeighborsPerSeed(Number(e.target.value))}
              min={1}
              max={100}
            />
          </label>
          <label className="search-form__field">
            <span>max_total_works</span>
            <input
              type="number"
              value={maxTotalWorks}
              onChange={(e) => setMaxTotalWorks(Number(e.target.value))}
              min={1}
              max={5000}
            />
          </label>
          <label className="search-form__field">
            <span>expansion_top_k</span>
            <input
              type="number"
              value={expansionTopK}
              onChange={(e) => setExpansionTopK(Number(e.target.value))}
              min={1}
              max={200}
            />
          </label>
        </div>
      </details>
    </form>
  )
}
