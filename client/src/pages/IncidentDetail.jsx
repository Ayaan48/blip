import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import RootCause from '../components/RootCause.jsx'
import Status from '../components/Status.jsx'
import Timeline from '../components/Timeline.jsx'
import UpdateForm from '../components/UpdateForm.jsx'
import { capitalize, formatDate, formatDuration, incidentLength } from '../format.js'
import { useFetch } from '../useFetch.js'

export default function IncidentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: incident, error, setData } = useFetch(`/incidents/${id}`)
  const [deleteError, setDeleteError] = useState(null)

  async function handleDelete() {
    if (!confirm('Delete this incident and its timeline? This can’t be undone.')) return
    try {
      await api.remove(`/incidents/${id}`)
      navigate('/')
    } catch (err) {
      setDeleteError(err.message)
    }
  }

  if (error) return <p className="alert">{error} <Link to="/">Back to incidents</Link></p>
  if (!incident) return <p className="muted">Loading…</p>

  return (
    <article>
      <header className="incident-header">
        <h1>{incident.title}</h1>
        <p>
          <Status value={incident.status} />
          <span className={incident.severity}>{capitalize(incident.severity)}</span> on{' '}
          {incident.service?.name}, owned by {incident.service?.owner}
        </p>
        <p className="muted">
          Started {formatDate(incident.startedAt)}.{' '}
          {incident.resolvedAt ? 'Fixed in' : 'Open for'} {formatDuration(incidentLength(incident))}.
        </p>
      </header>

      <div className="detail">
        <div>
          <RootCause incident={incident} onSaved={setData} />
          <h2>Timeline</h2>
          <Timeline updates={incident.updates} />
        </div>
        <aside>
          <UpdateForm key={incident.status} incident={incident} onSaved={setData} />
          <a className="button secondary" href={`/api/incidents/${id}/report`} download>
            Download report
          </a>
          {deleteError && <p className="alert">{deleteError}</p>}
          <button type="button" className="link danger" onClick={handleDelete}>Delete incident</button>
        </aside>
      </div>
    </article>
  )
}
