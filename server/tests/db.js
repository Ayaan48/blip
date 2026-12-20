import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach } from 'vitest'

export function useTestDb() {
  let mongo

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create()
    await mongoose.connect(mongo.getUri())
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
  })

  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany()))
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await mongo?.stop()
  })
}
