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
    setParams(next, { replace: true })
  }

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
      {incidents.data?.length === 0 && (
        <p className="empty">
          {query ? 'No incidents match these filters.' : 'Nothing has been reported yet.'}
        </p>
      )}
      <ul className="incident-list">
        {incidents.data?.map((incident) => <IncidentRow key={incident._id} incident={incident} />)}
      </ul>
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
