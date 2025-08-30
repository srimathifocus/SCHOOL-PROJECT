import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { errors } from 'celebrate';
import { createServer } from 'http';
import { Server } from 'socket.io';
import './config/db.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { logger } from './utils/logger.js';

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Security
app.use(helmet());

// Flexible CORS: allow localhost in development, respect whitelist in production
const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
const isProd = process.env.NODE_ENV === 'production';
const defaultDevOrigins = [
  'http://localhost:3000', 'http://127.0.0.1:3000',
  'http://localhost:5173', 'http://127.0.0.1:5173',
  'http://localhost:4200', 'http://127.0.0.1:4200',
  'http://localhost:5000', 'http://127.0.0.1:5000',
  'http://localhost:8080', 'http://127.0.0.1:8080'
];
app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // non-browser or same-origin
    const normalized = origin.replace(/\/$/, '');
    const list = new Set([
      ...allowedOrigins.map(o => o.replace(/\/$/, '')),
      ...(!isProd ? defaultDevOrigins : [])
    ]);
    if (!isProd || allowedOrigins.includes('*') || list.has(normalized) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));
app.use(mongoSanitize());
app.use(xss());

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

// Static for generated files (pdf/excel)
const downloadsDir = process.env.DOWNLOAD_DIR || path.join(__dirname, '../downloads');
app.use('/downloads', express.static(downloadsDir));

// Swagger
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api', routes);

// Celebrate/Joi validation errors
app.use(errors());

// Not found / error
app.use(notFound);
app.use(errorHandler);

// Create HTTP server and Socket.IO
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      const list = new Set([
        ...allowedOrigins.map(o => o.replace(/\/$/, '')),
        ...(!isProd ? defaultDevOrigins : [])
      ]);
      if (!isProd || allowedOrigins.includes('*') || list.has(normalized) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);
  
  socket.on('join', (data) => {
    logger.info(`Client ${socket.id} joined room: ${data.room}`);
    socket.join(data.room);
  });
  
  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Make io available to routes
app.set('io', io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => logger.info(`Server running on port ${PORT} with Socket.IO enabled`));
