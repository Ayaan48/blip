import request from 'supertest'
import { expect, it } from 'vitest'
import app from '../src/app.js'
import Incident from '../src/models/Incident.js'
import Service from '../src/models/Service.js'
import { useTestDb } from './db.js'

useTestDb()

const HOUR = 60 * 60 * 1000
const ago = (hours) => new Date(Date.now() - hours * HOUR)

it('returns empty stats when nothing is logged', async () => {
  const res = await request(app).get('/api/stats')
  expect(res.body).toEqual({ open: 0, last30Days: 0, avgResolveMs: null, services: [] })
})

it('averages resolve time over the last 30 days only', async () => {
  const [api, auth] = await Service.create([
    { name: 'API', owner: 'Dev' },
    { name: 'Auth', owner: 'Sana' },
  ])
  const base = { title: 'Some outage', severity: 'major' }

  await Incident.create([
    { ...base, service: api, status: 'resolved', startedAt: ago(10), resolvedAt: ago(9) },
    { ...base, service: api, status: 'resolved', startedAt: ago(10), resolvedAt: ago(7) },
    { ...base, service: auth, startedAt: ago(2) },
    { ...base, service: auth, status: 'resolved', startedAt: ago(24 * 40), resolvedAt: ago(24 * 39) },
  ])

  const { body } = await request(app).get('/api/stats')

  expect(body.open).toBe(1)
  expect(body.last30Days).toBe(3)
  expect(Math.round(body.avgResolveMs / HOUR)).toBe(2)
  expect(body.services.map((s) => [s.name, s.incidents, s.resolved])).toEqual([
    ['API', 2, 2],
    ['Auth', 1, 0],
  ])
  expect(body.services[1].avgResolveMs).toBeNull()
})
