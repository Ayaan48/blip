import mongoose from 'mongoose'

export const SEVERITIES = ['critical', 'major', 'minor']
export const STATUSES = ['investigating', 'identified', 'monitoring', 'resolved']

const updateSchema = new mongoose.Schema({
  status: { type: String, enum: { values: STATUSES, message: 'Unknown status' }, required: true },
  message: {
    type: String,
    required: [true, 'Write a short message for the update'],
    trim: true,
    maxlength: [1000, 'Update is too long'],
  },
  author: {
    type: String,
    required: [true, 'Enter your name'],
    trim: true,
    maxlength: [60, 'Author name is too long'],
  },
  at: { type: Date, default: Date.now },
})

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title should be at least 5 characters'],
      maxlength: [120, 'Title is too long'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Pick a service'],
    },
    severity: {
      type: String,
      enum: { values: SEVERITIES, message: 'Unknown severity' },
      required: [true, 'Severity is required'],
    },
    status: { type: String, enum: { values: STATUSES, message: 'Unknown status' }, default: 'investigating' },
    startedAt: {
      type: Date,
      default: Date.now,
      validate: {
        validator: (value) => value <= new Date(),
        message: 'Start time cannot be in the future',
      },
    },
    resolvedAt: { type: Date, default: null },
    rootCause: { type: String, trim: true, default: '', maxlength: [2000, 'Root cause is too long'] },
    updates: [updateSchema],
  },
  { timestamps: true }
)

incidentSchema.index({ status: 1, startedAt: -1 })
incidentSchema.index({ service: 1 })

incidentSchema.methods.addUpdate = function ({ status, message, author }) {
  const next = status || this.status
  this.updates.push({ status: next, message, author })

  if (next === 'resolved') this.resolvedAt = new Date()
  else this.resolvedAt = null

  this.status = next
}

export default mongoose.model('Incident', incidentSchema)
