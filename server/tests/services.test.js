import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import Incident from '../src/models/Incident.js'
import Service from '../src/models/Service.js'
import { useTestDb } from './db.js'

useTestDb()

const addService = (body) => request(app).post('/api/services').send(body)

const addIncident = (service, status = 'investigating') =>
  Incident.create({
    title: 'Something broke',
    service: service._id,
    severity: 'major',
    status,
    resolvedAt: status === 'resolved' ? new Date() : null,
  })

describe('adding a service', () => {
  it('saves it', async () => {
    const res = await addService({ name: ' Payments API ', owner: 'Nikhil' })
    expect(res.status).toBe(201)
    expect(res.body.name).toBe('Payments API')
    expect(await Service.countDocuments()).toBe(1)
  })

  it('returns an error for each missing field', async () => {
    const res = await addService({})
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(['name', 'owner'])
  })

  it('rejects a name that is already taken, ignoring case', async () => {
    await addService({ name: 'Payments API', owner: 'Nikhil' })
    const res = await addService({ name: 'payments api', owner: 'Asha' })
    expect(res.status).toBe(409)
    expect(res.body.fields.name).toMatch(/taken/)
  })
})

describe('listing services', () => {
  it('sorts by name and counts only open incidents', async () => {
    const search = await Service.create({ name: 'Search', owner: 'Asha' })
    const auth = await Service.create({ name: 'Auth', owner: 'Ravi' })
    await addIncident(search)
    await addIncident(search)
    await addIncident(search, 'resolved')

    const res = await request(app).get('/api/services')

    expect(res.body.map((s) => s.name)).toEqual(['Auth', 'Search'])
    expect(res.body.find((s) => s._id === search.id).openIncidents).toBe(2)
    expect(res.body.find((s) => s._id === auth.id).openIncidents).toBe(0)
  })
})

describe('editing a service', () => {
  const edit = (id, body) => request(app).patch(`/api/services/${id}`).send(body)

  it('changes the name and owner', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    const res = await edit(service.id, { name: 'Payments API', owner: 'Asha' })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Payments API', owner: 'Asha' })
  })

  it('leaves out fields that are not sent', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    const res = await edit(service.id, { owner: 'Asha' })
    expect(res.body).toMatchObject({ name: 'Payments', owner: 'Asha' })
  })

  it('validates the new values', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    const res = await edit(service.id, { name: ' ', owner: 'x'.repeat(61) })

    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(['name', 'owner'])
    expect((await Service.findById(service.id)).name).toBe('Payments')
  })

  it('rejects a name another service already has', async () => {
    await Service.create({ name: 'Search', owner: 'Asha' })
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    expect((await edit(service.id, { name: 'SEARCH' })).status).toBe(409)
  })

  it('keeps incidents linked after a rename', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    const incident = await addIncident(service)
    await edit(service.id, { name: 'Payments API' })

    const res = await request(app).get(`/api/incidents/${incident.id}`)
    expect(res.body.service.name).toBe('Payments API')
  })

  it('handles missing and malformed ids', async () => {
    expect((await edit('64b000000000000000000000', { owner: 'Asha' })).status).toBe(404)
    expect((await edit('nope', { owner: 'Asha' })).status).toBe(400)
  })
})

describe('deleting a service', () => {
  it('deletes one with no incidents', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    expect((await request(app).delete(`/api/services/${service.id}`)).status).toBe(204)
    expect(await Service.countDocuments()).toBe(0)
  })

  it('refuses while incidents point at it, even resolved ones', async () => {
    const service = await Service.create({ name: 'Payments', owner: 'Nikhil' })
    await addIncident(service, 'resolved')

    const res = await request(app).delete(`/api/services/${service.id}`)
    expect(res.status).toBe(409)
    expect(await Service.countDocuments()).toBe(1)
  })

  it('returns 404 for a service that does not exist', async () => {
    expect((await request(app).delete('/api/services/64b000000000000000000000')).status).toBe(404)
  })
})
