import 'dotenv/config'
import mongoose from 'mongoose'
import Incident from './models/Incident.js'
import Service from './models/Service.js'

const { MONGO_URI = 'mongodb://127.0.0.1:27017/blip' } = process.env
const HOUR = 60 * 60 * 1000
const ago = (hours) => new Date(Date.now() - hours * HOUR)

await mongoose.connect(MONGO_URI)

if ((await Service.countDocuments()) > 0 && !process.argv.includes('--force')) {
  console.log('Database already has data. Run "npm run seed -- --force" to wipe it and start again.')
  await mongoose.disconnect()
  process.exit(0)
}

await Promise.all([Service.deleteMany(), Incident.deleteMany()])
await Service.init()

const [payments, auth, search] = await Service.create([
  { name: 'Payments API', owner: 'Nikhil' },
  { name: 'Auth', owner: 'Sana' },
  { name: 'Search', owner: 'Dev' },
  { name: 'Notifications', owner: 'Sana' },
], { ordered: true })

await Incident.create([
  {
    title: 'Card payments timing out at checkout',
    service: payments,
    severity: 'critical',
    status: 'identified',
    startedAt: ago(1.6),
    updates: [
      { status: 'investigating', message: 'About 1 in 5 card payments are timing out. UPI looks fine.', author: 'Nikhil', at: ago(1.5) },
      { status: 'identified', message: 'Connection pool to the gateway is exhausted after the 4pm deploy. Rolling back.', author: 'Nikhil', at: ago(0.9) },
    ],
  },
  {
    title: 'Search results missing new products',
    service: search,
    severity: 'minor',
    status: 'monitoring',
    startedAt: ago(20),
    updates: [
      { status: 'investigating', message: 'Products added since yesterday are not showing up.', author: 'Dev', at: ago(19) },
      { status: 'monitoring', message: 'Indexer was stuck on a bad record. Skipped it, backlog is clearing.', author: 'Dev', at: ago(16) },
    ],
  },
  {
    title: 'Login emails delayed by 10+ minutes',
    service: auth,
    severity: 'major',
    status: 'resolved',
    startedAt: ago(75),
    resolvedAt: ago(72.5),
    rootCause: 'Mail provider rate limited us after a bulk campaign went out from the same account. Moved login emails to their own account.',
    updates: [
      { status: 'investigating', message: 'Users are reporting that OTP emails arrive late.', author: 'Sana', at: ago(74.8) },
      { status: 'identified', message: 'We are being rate limited by the mail provider.', author: 'Sana', at: ago(74) },
      { status: 'resolved', message: 'Login emails now go through a separate account. Delivery is back under 5 seconds.', author: 'Sana', at: ago(72.5) },
    ],
  },
  {
    title: 'Refund webhook returning 500',
    service: payments,
    severity: 'major',
    status: 'resolved',
    startedAt: ago(220),
    resolvedAt: ago(219.2),
    rootCause: 'Gateway started sending a null "notes" field that we did not handle.',
    updates: [
      { status: 'investigating', message: 'Refunds are stuck in pending, webhook handler is throwing.', author: 'Nikhil', at: ago(219.9) },
      { status: 'resolved', message: 'Handler fixed and the failed webhooks were replayed.', author: 'Nikhil', at: ago(219.2) },
    ],
  },
])

console.log('Seeded 4 services and 4 incidents')
await mongoose.disconnect()
