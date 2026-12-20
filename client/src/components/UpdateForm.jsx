import { useState } from 'react'
import { api } from '../api.js'
import { capitalize, STATUSES } from '../format.js'
import Field from './Field.jsx'

export default function UpdateForm({ incident, onSaved }) {
  const isResolved = incident.status === 'resolved'
  const [status, setStatus] = useState(isResolved ? 'investigating' : incident.status)
  const [message, setMessage] = useState('')
  const [author, setAuthor] = useState(localStorage.getItem('author') || '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await api.post(`/incidents/${incident._id}/updates`, { status, message, author })
      localStorage.setItem('author', author)
      setMessage('')
      setError(null)
      onSaved(updated)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  const fields = error?.fields || {}

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset className="panel" disabled={saving}>
        <h2>{isResolved ? 'Reopen incident' : 'Post an update'}</h2>
        {!isResolved && (
          <Field label="Status" error={fields.status}>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
            </select>
          </Field>
        )}
        <Field label={isResolved ? 'Why is it being reopened?' : 'What changed?'} error={fields.message}>
          <textarea rows="3" value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <Field label="Your name" error={fields.author}>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} />
        </Field>
        {error && !Object.keys(fields).length && <p className="alert">{error.message}</p>}
        <button className="button">
          {isResolved ? 'Reopen' : 'Post update'}
        </button>
      </fieldset>
    </form>
  )
}
