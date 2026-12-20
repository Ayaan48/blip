import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

const { PORT = 5000, MONGO_URI = 'mongodb://127.0.0.1:27017/blip' } = process.env

try {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`)
  process.exit(1)
}

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))
