import { StatusCodes } from 'http-status-codes';

export const notFound = (req, res, next) => {
  res.status(StatusCodes.NOT_FOUND).json({ message: 'Route not found' });
};

export const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  const message = err.message || 'Something went wrong';
  res.status(status).json({ message, details: err.details || undefined });
};
