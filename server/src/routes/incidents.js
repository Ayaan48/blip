import { Router } from 'express'
import Incident, { SEVERITIES, STATUSES } from '../models/Incident.js'
import Service from '../models/Service.js'
import { HttpError } from '../middleware/errors.js'
import { buildReport, reportFilename } from '../report.js'

const router = Router()

async function findIncident(id) {
  const incident = await Incident.findById(id).populate('service', 'name owner')
  if (!incident) throw new HttpError(404, 'Incident not found')
  return incident
}

function buildFilter({ status, severity, service, q }) {
  const filter = {}

  if (status === 'open') filter.status = { $ne: 'resolved' }
  else if (STATUSES.includes(status)) filter.status = status
  else if (status) throw new HttpError(400, 'Unknown status filter')

  if (SEVERITIES.includes(severity)) filter.severity = severity
  else if (severity) throw new HttpError(400, 'Unknown severity filter')

  if (service) filter.service = service

  if (q) {
    const escaped = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.title = { $regex: escaped, $options: 'i' }
  }

  return filter
}

function positiveInt(value, fallback, name) {
  if (value === undefined || value === '') return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1) throw new HttpError(400, `${name} must be a whole number above 0`)
  return number
}

router.get('/', async (req, res) => {
  const filter = buildFilter(req.query)
  const page = positiveInt(req.query.page, 1, 'Page')
  const limit = Math.min(positiveInt(req.query.limit, 20, 'Limit'), 100)

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .select('-updates -rootCause')
      .sort('-startedAt -_id')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('service', 'name owner'),
    Incident.countDocuments(filter),
  ])

  res.json({ incidents, total, page, pages: Math.max(1, Math.ceil(total / limit)) })
})

router.post('/', async (req, res) => {
  const { title, service, severity, startedAt, message, author } = req.body

  const incident = new Incident({ title, service, severity, startedAt })
  incident.addUpdate({ status: 'investigating', message, author })
  await incident.validate()

  if (!(await Service.exists({ _id: service }))) throw new HttpError(400, 'That service does not exist')

  await incident.save()
  await incident.populate('service', 'name owner')
  res.status(201).json(incident)
})

router.get('/:id', async (req, res) => {
  res.json(await findIncident(req.params.id))
})

router.get('/:id/report', async (req, res) => {
  const incident = await findIncident(req.params.id)
  res
    .type('text/markdown; charset=utf-8')
    .attachment(reportFilename(incident))
    .send(buildReport(incident))
})

router.patch('/:id', async (req, res) => {
  const incident = await findIncident(req.params.id)

  for (const field of ['title', 'severity', 'rootCause']) {
    if (req.body[field] !== undefined) incident[field] = req.body[field]
  }

  await incident.save()
  res.json(incident)
})

router.post('/:id/updates', async (req, res) => {
  const { status, message, author } = req.body
  const incident = await findIncident(req.params.id)

  if (incident.status === 'resolved' && status !== 'investigating') {
    throw new HttpError(409, 'This incident is resolved. Reopen it to add more updates')
  }

  incident.addUpdate({ status, message, author })
  await incident.save()
  res.status(201).json(incident)
})

router.delete('/:id', async (req, res) => {
  const incident = await findIncident(req.params.id)
  await incident.deleteOne()
  res.status(204).end()
})

export default router
