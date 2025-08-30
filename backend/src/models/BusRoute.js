import mongoose from 'mongoose';

const busRouteSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, unique: true },
  description: { type: String, trim: true },
  busFee: { type: Number, default: 2000, min: 0 }, // Bus fee amount for this route
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Index is already created by unique: true in schema definition

export default mongoose.model('BusRoute', busRouteSchema);