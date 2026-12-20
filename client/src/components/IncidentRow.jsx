import { Link } from 'react-router'
import Status from './Status.jsx'
import { capitalize, formatDate, formatDuration, incidentLength } from '../format.js'

export default function IncidentRow({ incident }) {
  const { _id, title, severity, status, service, startedAt } = incident

  return (
    <li>
      <Link to={`/incidents/${_id}`} className="incident-row">
        <div>
          <h3>{title}</h3>
          <p className="muted">
            {service?.name} · <span className={severity}>{capitalize(severity)}</span> · {formatDate(startedAt)}
          </p>
        </div>
        <Status value={status} />
        <span className="duration">{formatDuration(incidentLength(incident))}</span>
      </Link>
    </li>
  )
}
