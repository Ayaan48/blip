import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import Incident from '../src/models/Incident.js'
import Service from '../src/models/Service.js'
import { useTestDb } from './db.js'

useTestDb()

let service

beforeEach(async () => {
  service = await Service.create({ name: 'Payments API', owner: 'Nikhil' })
})

const report = (overrides = {}) =>
  request(app)
    .post('/api/incidents')
    .send({
      title: 'Checkout is down',
      service: service.id,
      severity: 'critical',
      message: 'Looking into it',
      author: 'Nikhil',
      ...overrides,
    })

const postUpdate = (id, body) =>
  request(app)
    .post(`/api/incidents/${id}/updates`)
    .send({ message: 'Some progress', author: 'Nikhil', ...body })

describe('reporting an incident', () => {
  it('saves it with the first update', async () => {
    const res = await report()

    expect(res.status).toBe(201)
    expect(res.body.status).toBe('investigating')
    expect(res.body.service.name).toBe('Payments API')
    expect(res.body.updates).toHaveLength(1)
    expect(await Incident.countDocuments()).toBe(1)
  })

  it('returns an error for each bad field', async () => {
    const res = await report({ title: 'hm', severity: 'huge', message: ' ' })

    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields).sort()).toEqual(['message', 'severity', 'title'])
    expect(await Incident.countDocuments()).toBe(0)
  })

  it('rejects a start time in the future', async () => {
    const res = await report({ startedAt: new Date(Date.now() + 60000) })
    expect(res.status).toBe(400)
    expect(res.body.fields.startedAt).toMatch(/future/)
  })

  it('rejects a service that does not exist', async () => {
    const res = await report({ service: '64b000000000000000000000' })
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/does not exist/)
  })
})

describe('updates', () => {
  it('moves the incident through to resolved', async () => {
    const { body } = await report()

    const identified = await postUpdate(body._id, { status: 'identified' })
    expect(identified.body.status).toBe('identified')
    expect(identified.body.resolvedAt).toBeNull()

    const resolved = await postUpdate(body._id, { status: 'resolved' })
    expect(resolved.body.resolvedAt).not.toBeNull()
    expect(resolved.body.updates).toHaveLength(3)
  })

  it('keeps the current status when none is sent', async () => {
    const { body } = await report()
    await postUpdate(body._id, { status: 'monitoring' })
    const res = await postUpdate(body._id, {})
    expect(res.body.status).toBe('monitoring')
  })

  it('rejects a status it does not know', async () => {
    const { body } = await report()
    const res = await postUpdate(body._id, { status: 'exploded' })

    expect(res.status).toBe(400)
    expect(res.body.fields.status).toBe('Unknown status')
    expect((await Incident.findById(body._id)).updates).toHaveLength(1)
  })

  it('only lets a resolved incident be reopened', async () => {
    const { body } = await report()
    await postUpdate(body._id, { status: 'resolved' })

    const blocked = await postUpdate(body._id, { status: 'monitoring' })
    expect(blocked.status).toBe(409)

    const reopened = await postUpdate(body._id, { status: 'investigating' })
    expect(reopened.status).toBe(201)
    expect(reopened.body.resolvedAt).toBeNull()
  })
})

describe('listing', () => {
  beforeEach(async () => {
    await report({ title: 'Card payments failing' })
    await report({ title: 'Refunds are slow (EU)', severity: 'minor' })
    const { body } = await report({ title: 'Old outage', severity: 'major' })
    await postUpdate(body._id, { status: 'resolved' })
  })

  const titles = async (query) => {
    const res = await request(app).get('/api/incidents').query(query)
    return res.body.incidents.map((i) => i.title).sort()
  }

  it('filters by status, severity and title', async () => {
    expect(await titles({})).toHaveLength(3)
    expect(await titles({ status: 'resolved' })).toEqual(['Old outage'])
    expect(await titles({ status: 'open' })).toHaveLength(2)
    expect(await titles({ severity: 'critical' })).toEqual(['Card payments failing'])
    expect(await titles({ q: 'PAYMENTS' })).toEqual(['Card payments failing'])
  })

  it('treats special characters in the search as plain text', async () => {
    expect(await titles({ q: '(eu)' })).toEqual(['Refunds are slow (EU)'])
    expect(await titles({ q: '.*' })).toEqual([])
  })

  it('rejects filters it does not know', async () => {
    const res = await request(app).get('/api/incidents').query({ status: 'broken' })
    expect(res.status).toBe(400)
  })
})

describe('pagination', () => {
  beforeEach(async () => {
    const hour = 60 * 60 * 1000
    for (let i = 1; i <= 5; i++) {
      await report({ title: `Outage number ${i}`, startedAt: new Date(Date.now() - (6 - i) * hour) })
    }
  })

  const list = (query) => request(app).get('/api/incidents').query(query)

  it('returns one page with the totals, newest first', async () => {
    const res = await list({ limit: 2 })
    expect(res.body.incidents.map((i) => i.title)).toEqual(['Outage number 5', 'Outage number 4'])
    expect(res.body).toMatchObject({ total: 5, page: 1, pages: 3 })
  })

  it('returns the last partial page and an empty page past the end', async () => {
    expect((await list({ limit: 2, page: 3 })).body.incidents.map((i) => i.title)).toEqual(['Outage number 1'])
    expect((await list({ limit: 2, page: 9 })).body.incidents).toEqual([])
  })

  it('counts only incidents that match the filters', async () => {
    const res = await list({ limit: 2, q: 'number 3' })
    expect(res.body).toMatchObject({ total: 1, pages: 1 })
  })

  it('caps the page size and rejects bad numbers', async () => {
    expect((await list({ limit: 1000 })).body.incidents).toHaveLength(5)
    expect((await list({ page: 0 })).status).toBe(400)
    expect((await list({ page: 'two' })).status).toBe(400)
    expect((await list({ limit: 1.5 })).status).toBe(400)
  })
})

describe('report export', () => {
  it('downloads a Markdown report with the timeline and root cause', async () => {
    const { body } = await report({ title: 'Checkout is down!' })
    await postUpdate(body._id, { status: 'resolved', message: 'Rolled back' })
    await request(app).patch(`/api/incidents/${body._id}`).send({ rootCause: 'Bad deploy' })

    const res = await request(app).get(`/api/incidents/${body._id}/report`)

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/markdown/)
    expect(res.headers['content-disposition']).toMatch(/incident-checkout-is-down\.md/)
    expect(res.text).toMatch(/^# Checkout is down!/)
    expect(res.text).toContain('**Service:** Payments API (owner: Nikhil)')
    expect(res.text).toContain('**Resolved:**')
    expect(res.text).toContain('Bad deploy')
    expect(res.text).toContain('**resolved**, Nikhil: Rolled back')
  })

  it('says when the root cause is missing and the incident is still open', async () => {
    const { body } = await report()
    const res = await request(app).get(`/api/incidents/${body._id}/report`)
    expect(res.text).toContain('_Not written up yet._')
    expect(res.text).toContain('**Open for:**')
  })

  it('returns 404 for an incident that does not exist', async () => {
    expect((await request(app).get('/api/incidents/64b000000000000000000000/report')).status).toBe(404)
  })
})

describe('single incident', () => {
  it('edits the root cause but not the status', async () => {
    const { body } = await report()
    const res = await request(app)
      .patch(`/api/incidents/${body._id}`)
      .send({ rootCause: 'Bad deploy', status: 'resolved' })

    expect(res.body.rootCause).toBe('Bad deploy')
    expect(res.body.status).toBe('investigating')
  })

  it('handles missing and malformed ids', async () => {
    expect((await request(app).get('/api/incidents/64b000000000000000000000')).status).toBe(404)
    expect((await request(app).get('/api/incidents/nope')).status).toBe(400)
  })

  it('deletes', async () => {
    const { body } = await report()
    expect((await request(app).delete(`/api/incidents/${body._id}`)).status).toBe(204)
    expect(await Incident.countDocuments()).toBe(0)
  })
})

describe('bad requests', () => {
  it('handles broken and missing JSON', async () => {
    const broken = await request(app)
      .post('/api/incidents')
      .set('Content-Type', 'application/json')
      .send('{"title":')
    expect(broken.status).toBe(400)

    const empty = await request(app).post('/api/incidents')
    expect(empty.status).toBe(400)
  })
})
