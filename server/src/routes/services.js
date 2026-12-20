import { Router } from 'express'
import Service from '../models/Service.js'
import Incident from '../models/Incident.js'
import { HttpError } from '../middleware/errors.js'

const router = Router()

router.get('/', async (req, res) => {
  const services = await Service.find().sort('name').lean()
  const open = await Incident.aggregate([
    { $match: { status: { $ne: 'resolved' } } },
    { $group: { _id: '$service', count: { $sum: 1 } } },
  ])
  const openByService = Object.fromEntries(open.map((row) => [row._id, row.count]))

  res.json(services.map((s) => ({ ...s, openIncidents: openByService[s._id] || 0 })))
})

router.post('/', async (req, res) => {
  const { name, owner } = req.body
  const service = await Service.create({ name, owner })
  res.status(201).json(service)
})

router.patch('/:id', async (req, res) => {
  const service = await Service.findById(req.params.id)
  if (!service) throw new HttpError(404, 'Service not found')

  for (const field of ['name', 'owner']) {
    if (req.body[field] !== undefined) service[field] = req.body[field]
  }

  await service.save()
  res.json(service)
})

router.delete('/:id', async (req, res) => {
  const service = await Service.findById(req.params.id)
  if (!service) throw new HttpError(404, 'Service not found')

  const used = await Incident.exists({ service: service._id })
  if (used) throw new HttpError(409, 'This service has incidents logged against it, so it can’t be deleted')

  await service.deleteOne()
  res.status(204).end()
})

export default router
