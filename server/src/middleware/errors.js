export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function notFound(req, res) {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` })
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  if (err.name === 'ValidationError') {
    const fields = {}
    for (const [path, detail] of Object.entries(err.errors)) {
      fields[path.split('.').pop()] = detail.name === 'CastError' ? `Invalid ${path}` : detail.message
    }
    return res.status(400).json({ error: Object.values(fields)[0], fields })
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}` })
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0]
    const message = `That ${field} is already taken`
    return res.status(409).json({ error: message, fields: { [field]: message } })
  }

  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message })
}
