import BusRoute from '../models/BusRoute.js';
import Student from '../models/Student.js';

export const createRoute = async (req, res) => {
  const r = await BusRoute.create(req.body);
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('busRoute:created', r);
  }
  
  res.json(r);
};

export const listRoutes = async (req, res) => {
  const list = await BusRoute.find({ active: true }).sort({ name: 1 });
  res.json(list);
};

export const updateRoute = async (req, res) => {
  const { id } = req.params;
  const up = await BusRoute.findByIdAndUpdate(id, req.body, { new: true });
  if (!up) return res.status(404).json({ message: 'Route not found' });
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('busRoute:updated', up);
  }
  
  res.json(up);
};

export const deleteRoute = async (req, res) => {
  const { id } = req.params;
  const del = await BusRoute.findByIdAndDelete(id);
  if (!del) return res.status(404).json({ message: 'Route not found' });
  
  // Emit real-time update
  const io = req.app.get('io');
  if (io) {
    io.emit('busRoute:deleted', { id });
  }
  
  res.json({ message: 'Deleted' });
};

export const studentsByRoute = async (req, res) => {
  const { routeId, busNo } = req.query;
  const q = {};
  if (routeId) q.busRoute = routeId;
  if (busNo) q.busNo = busNo;
  q.active = true;
  const list = await Student.find(q).populate('standard','name').populate('section','name');
  res.json(list);
};