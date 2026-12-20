import { useState } from 'react'
import { api } from '../api.js'

export default function RootCause({ incident, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(incident.rootCause)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      onSaved(await api.patch(`/incidents/${incident._id}`, { rootCause: text }))
      setEditing(false)
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }

  function cancel() {
    setText(incident.rootCause)
    setError(null)
    setEditing(false)
  }

  return (
    <section className="root-cause">
      <h2 id="root-cause">Root cause</h2>
      {editing ? (
        <form onSubmit={handleSubmit}>
          <textarea
            rows="4"
            aria-labelledby="root-cause"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          {error && <p className="alert">{error}</p>}
          <div className="actions">
            <button className="button">Save</button>
            <button type="button" className="link" onClick={cancel}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p className={incident.rootCause ? '' : 'muted'}>
            {incident.rootCause || 'Not written up yet.'}
          </p>
          <button type="button" className="link" onClick={() => setEditing(true)}>
            {incident.rootCause ? 'Edit' : 'Add root cause'}
          </button>
        </>
      )}
    </section>
  )
}
