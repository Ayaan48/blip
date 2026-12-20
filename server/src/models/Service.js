import mongoose from 'mongoose'

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [60, 'Service name is too long'],
      unique: true,
    },
    owner: {
      type: String,
      required: [true, 'Owner is required'],
      trim: true,
      maxlength: [60, 'Owner name is too long'],
    },
  },
  { timestamps: true, collation: { locale: 'en', strength: 2 } }
)

export default mongoose.model('Service', serviceSchema)
