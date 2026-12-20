import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api.js'
import Field from '../components/Field.jsx'
import { capitalize, SEVERITIES, toLocalInput } from '../format.js'
import { useFetch } from '../useFetch.js'

export default function NewIncident() {
  const navigate = useNavigate()
  const services = useFetch('/services')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(() => ({
    title: '',
    service: '',
    severity: 'major',
    startedAt: toLocalInput(new Date()),
    message: '',
    author: localStorage.getItem('author') || '',
  }))

  const bind = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  })

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const incident = await api.post('/incidents', {
        ...form,
        service: form.service || undefined,
        startedAt: form.startedAt ? new Date(form.startedAt) : undefined,
      })
      localStorage.setItem('author', form.author)
      navigate(`/incidents/${incident._id}`)
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  if (services.error) return <p className="alert">{services.error}</p>
  if (services.data?.length === 0) {
    return (
      <p className="empty">
        Incidents are logged against a service. <Link to="/services">Add your first service</Link>
      </p>
    )
  }

  const fields = error?.fields || {}

  return (
    <form onSubmit={handleSubmit} className="narrow" noValidate>
      <h1>Report an incident</h1>
      <Field label="What’s broken?" error={fields.title}>
        <input placeholder="Checkout is timing out" {...bind('title')} />
      </Field>
      <div className="columns">
        <Field label="Service" error={fields.service}>
          <select {...bind('service')}>
            <option value="">Choose one</option>
            {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Severity" error={fields.severity}>
          <select {...bind('severity')}>
            {SEVERITIES.map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        </Field>
      </div>
      <Field label="What do you know so far?" error={fields.message}>
        <textarea rows="4" {...bind('message')} />
      </Field>
      <div className="columns">
        <Field label="Started at" error={fields.startedAt}>
          <input type="datetime-local" {...bind('startedAt')} />
        </Field>
        <Field label="Your name" error={fields.author}>
          <input {...bind('author')} />
        </Field>
      </div>
      {error && !Object.keys(fields).length && <p className="alert">{error.message}</p>}
      <button className="button" disabled={saving}>Report incident</button>
    </form>
  )
}
