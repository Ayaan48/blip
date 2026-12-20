import { useSearchParams } from 'react-router'
import IncidentRow from '../components/IncidentRow.jsx'
import { capitalize, formatDuration, SEVERITIES, STATUSES } from '../format.js'
import { useFetch } from '../useFetch.js'

export default function Incidents() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const incidents = useFetch(`/incidents${query && `?${query}`}`)
  const stats = useFetch('/stats')
  const services = useFetch('/services')

  function setFilter(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const list = incidents.data?.incidents
  const filtered = [...params.keys()].some((key) => key !== 'page')

  const filter = (name) => ({
    value: params.get(name) || '',
    onChange: (e) => setFilter(name, e.target.value),
  })

  return (
    <>
      {stats.data && <Summary stats={stats.data} />}

      <div className="filters">
        <input type="search" placeholder="Search titles" aria-label="Search titles" {...filter('q')} />
        <select aria-label="Status" {...filter('status')}>
          <option value="">Any status</option>
          <option value="open">All open</option>
          {STATUSES.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
        </select>
        <select aria-label="Severity" {...filter('severity')}>
          <option value="">Any severity</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
        </select>
        <select aria-label="Service" {...filter('service')}>
          <option value="">Any service</option>
          {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
      </div>

      {incidents.error && <p className="alert">{incidents.error}</p>}
      {!incidents.data && !incidents.error && <p className="muted">Loading…</p>}
      {incidents.data?.total === 0 && (
        <p className="empty">
          {filtered ? 'No incidents match these filters.' : 'Nothing has been reported yet.'}
        </p>
      )}
      {list?.length === 0 && incidents.data.total > 0 && (
        <p className="empty">
          This page is empty. <button type="button" className="link" onClick={() => setFilter('page', '')}>Go to the first page</button>
        </p>
      )}
      <ul className="incident-list">
        {list?.map((incident) => <IncidentRow key={incident._id} incident={incident} />)}
      </ul>
      {incidents.data?.pages > 1 && (
        <Pager {...incidents.data} onChange={(page) => setFilter('page', page > 1 ? String(page) : '')} />
      )}
    </>
  )
}

function Summary({ stats }) {
  return (
    <section className="summary">
      <h1>
        {stats.open === 0
          ? 'Everything is running'
          : `${stats.open} open ${stats.open === 1 ? 'incident' : 'incidents'}`}
      </h1>
      <p>
        {stats.last30Days} in the last 30 days
        {stats.avgResolveMs !== null && `, fixed in ${formatDuration(stats.avgResolveMs)} on average`}
      </p>
    </section>
  )
}

function Pager({ page, pages, total, onChange }) {
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="button secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Newer
      </button>
      <span className="muted">
        Page {page} of {pages}, {total} incidents
      </span>
      <button type="button" className="button secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Older
      </button>
    </nav>
  )
}
