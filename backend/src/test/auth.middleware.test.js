import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { auth } from '../middleware/auth.js';
import User from '../models/User.js';

// Mock the User model
vi.mock('../models/User.js');

describe('Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
      user: null
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn()
    };
    next = vi.fn();
    
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should authenticate with valid token', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const token = jwt.sign(
      { sub: userId, role: 'admin' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
    
    const mockUser = {
      _id: { toString: () => userId },
      role: 'admin',
      email: 'admin@test.com',
      active: true
    };

    req.headers.authorization = `Bearer ${token}`;
    // Mock the chained call User.findById().lean()
    const mockQuery = {
      lean: vi.fn().mockResolvedValue(mockUser)
    };
    User.findById.mockReturnValue(mockQuery);

    // Act
    await auth(req, res, next);

    // Assert
    expect(User.findById).toHaveBeenCalledWith(userId);
    expect(req.user).toEqual({
      id: userId,
      role: 'admin',
      email: 'admin@test.com'
    });
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject request with missing authorization header', async () => {
    // Arrange
    req.headers = {};

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Missing token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject request with invalid bearer token format', async () => {
    // Arrange
    req.headers.authorization = 'InvalidFormat token123';

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Missing token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject expired token', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const expiredToken = jwt.sign(
      { sub: userId, role: 'admin' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '-1h' } // expired 1 hour ago
    );

    req.headers.authorization = `Bearer ${expiredToken}`;

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid/expired token' });
    expect(next).not.toHaveBeenCalled();
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('should reject token for inactive user', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const token = jwt.sign(
      { sub: userId, role: 'admin' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    const inactiveUser = {
      _id: { toString: () => userId },
      role: 'admin',
      email: 'admin@test.com',
      active: false
    };

    req.headers.authorization = `Bearer ${token}`;
    // Mock the chained call User.findById().lean()
    const mockQuery = {
      lean: vi.fn().mockResolvedValue(inactiveUser)
    };
    User.findById.mockReturnValue(mockQuery);

    // Act
    await auth(req, res, next);

    // Assert
    expect(User.findById).toHaveBeenCalledWith(userId);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid user' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject token for non-existent user', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const token = jwt.sign(
      { sub: userId, role: 'admin' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    req.headers.authorization = `Bearer ${token}`;
    // Mock the chained call User.findById().lean()
    const mockQuery = {
      lean: vi.fn().mockResolvedValue(null)
    };
    User.findById.mockReturnValue(mockQuery);

    // Act
    await auth(req, res, next);

    // Assert
    expect(User.findById).toHaveBeenCalledWith(userId);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid user' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject malformed JWT token', async () => {
    // Arrange
    req.headers.authorization = 'Bearer invalidtoken123';

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid/expired token' });
    expect(next).not.toHaveBeenCalled();
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('should reject token with wrong JWT secret', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const tokenWithWrongSecret = jwt.sign(
      { sub: userId, role: 'admin' },
      'wrong-secret', // Different secret
      { expiresIn: '1h' }
    );

    req.headers.authorization = `Bearer ${tokenWithWrongSecret}`;

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid/expired token' });
    expect(next).not.toHaveBeenCalled();
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('should handle database errors gracefully', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const token = jwt.sign(
      { sub: userId, role: 'admin' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    req.headers.authorization = `Bearer ${token}`;
    User.findById.mockRejectedValue(new Error('Database error'));

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid/expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should handle token without Bearer prefix', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439011';
    const token = jwt.sign(
      { sub: userId, role: 'admin' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    req.headers.authorization = token; // Missing "Bearer " prefix

    // Act
    await auth(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Missing token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should extract user info correctly from valid token', async () => {
    // Arrange
    const userId = '507f1f77bcf86cd799439012';
    const token = jwt.sign(
      { sub: userId, role: 'accounts' }, 
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
    
    const mockUser = {
      _id: { toString: () => userId },
      role: 'accounts',
      email: 'accounts@test.com',
      active: true
    };

    req.headers.authorization = `Bearer ${token}`;
    // Mock the chained call User.findById().lean()
    const mockQuery = {
      lean: vi.fn().mockResolvedValue(mockUser)
    };
    User.findById.mockReturnValue(mockQuery);

    // Act
    await auth(req, res, next);

    // Assert
    expect(req.user).toEqual({
      id: userId,
      role: 'accounts',
      email: 'accounts@test.com'
    });
    expect(next).toHaveBeenCalled();
  });
});