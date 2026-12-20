import { Router } from 'express'
import Incident from '../models/Incident.js'

const router = Router()
const DAY = 24 * 60 * 60 * 1000

router.get('/', async (req, res) => {
  const since = new Date(Date.now() - 30 * DAY)

  const [open, recent, services] = await Promise.all([
    Incident.countDocuments({ status: { $ne: 'resolved' } }),
    Incident.countDocuments({ startedAt: { $gte: since } }),
    Incident.aggregate([
      { $match: { startedAt: { $gte: since } } },
      {
        $group: {
          _id: '$service',
          incidents: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          downtimeMs: {
            $sum: { $cond: ['$resolvedAt', { $subtract: ['$resolvedAt', '$startedAt'] }, 0] },
          },
        },
      },
      { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
      { $unwind: '$service' },
      { $sort: { incidents: -1, 'service.name': 1 } },
      { $project: { _id: 1, name: '$service.name', incidents: 1, resolved: 1, downtimeMs: 1 } },
    ]),
  ])

  const resolved = services.reduce((sum, s) => sum + s.resolved, 0)
  const downtime = services.reduce((sum, s) => sum + s.downtimeMs, 0)

  res.json({
    open,
    last30Days: recent,
    avgResolveMs: resolved ? Math.round(downtime / resolved) : null,
    services: services.map(({ downtimeMs, ...s }) => ({
      ...s,
      avgResolveMs: s.resolved ? Math.round(downtimeMs / s.resolved) : null,
    })),
  })
})

export default router
