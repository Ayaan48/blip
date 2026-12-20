import { useState } from 'react'
import { api } from '../api.js'
import Field from '../components/Field.jsx'
import { formatDuration } from '../format.js'
import { useFetch } from '../useFetch.js'

const EMPTY = { name: '', owner: '' }

export default function Services() {
  const services = useFetch('/services')
  const stats = useFetch('/stats')
  const [form, setForm] = useState(EMPTY)
  const [formError, setFormError] = useState(null)
  const [listError, setListError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.post('/services', form)
      setForm(EMPTY)
      setFormError(null)
      services.reload()
    } catch (err) {
      setFormError(err)
    }
  }

  async function handleDelete(service) {
    if (!confirm(`Delete ${service.name}?`)) return
    try {
      await api.remove(`/services/${service._id}`)
      setListError(null)
      services.reload()
    } catch (err) {
      setListError(err.message)
    }
  }

  const statsFor = (id) => stats.data?.services.find((s) => s._id === id)
  const fields = formError?.fields || {}
  const error = listError || services.error || stats.error

  return (
    <>
      <h1>Services</h1>
      {error && <p className="alert">{error}</p>}
      <div className="detail">
        <div className="table-wrap">
          {services.data?.length === 0 && <p className="empty">No services yet. Add the first one here.</p>}
          {services.data?.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Owner</th>
                  <th className="num">Open</th>
                  <th className="num">Last 30 days</th>
                  <th className="num">Avg. fix</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {services.data.map((service) => {
                  const recent = statsFor(service._id)
                  return (
                    <tr key={service._id}>
                      <td><strong>{service.name}</strong></td>
                      <td>{service.owner}</td>
                      <td className="num">{service.openIncidents}</td>
                      <td className="num">{recent?.incidents || 0}</td>
                      <td className="num">{formatDuration(recent?.avgResolveMs)}</td>
                      <td className="num">
                        <button
                          type="button"
                          className="link danger"
                          aria-label={`Delete ${service.name}`}
                          onClick={() => handleDelete(service)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
        <form onSubmit={handleSubmit} className="panel" noValidate>
          <h2>Add a service</h2>
          <Field label="Name" error={fields.name}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Owner" error={fields.owner}>
            <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
          </Field>
          {formError && !Object.keys(fields).length && <p className="alert">{formError.message}</p>}
          <button className="button">Add service</button>
        </form>
      </div>
    </>
  )
}
