import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';
dotenv.config();

const uri = process.env.MONGODB_URI;

mongoose.set('strictQuery', true);

mongoose.connect(uri, { autoIndex: false })
  .then(() => logger.info('MongoDB connected'))
  .catch(err => {
    logger.error('Mongo connection error', err);
    process.exit(1);
  });

export default mongoose;
