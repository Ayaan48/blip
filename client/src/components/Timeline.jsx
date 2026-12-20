import Status from './Status.jsx'
import { formatDate } from '../format.js'

export default function Timeline({ updates }) {
  return (
    <ol className="timeline">
      {updates.toReversed().map((update) => (
        <li key={update._id} className={update.status}>
          <p className="timeline-head">
            <Status value={update.status} />
            <span className="muted">{formatDate(update.at)} by {update.author}</span>
          </p>
          <p>{update.message}</p>
        </li>
      ))}
    </ol>
  )
}
