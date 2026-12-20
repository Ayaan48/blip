import path from 'node:path'
import { existsSync } from 'node:fs'
import express from 'express'
import incidents from './routes/incidents.js'
import services from './routes/services.js'
import stats from './routes/stats.js'
import { errorHandler, HttpError, notFound } from './middleware/errors.js'

const app = express()
const clientDir = path.resolve(import.meta.dirname, '../../client/dist')

app.use(express.json({ limit: '50kb' }))

app.use('/api', (req, res, next) => {
  const needsBody = req.method === 'POST' || req.method === 'PATCH'
  if (needsBody && (!req.body || typeof req.body !== 'object')) {
    throw new HttpError(400, 'Expected a JSON body')
  }
  next()
})

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/services', services)
app.use('/api/incidents', incidents)
app.use('/api/stats', stats)
app.use('/api', notFound)

if (existsSync(clientDir)) {
  app.use(express.static(clientDir))
  app.get('/{*path}', (req, res) => res.sendFile(path.join(clientDir, 'index.html')))
}

app.use(errorHandler)

export default app
