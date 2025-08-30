import { vi } from 'vitest';
import dotenv from 'dotenv';

// Load environment variables for testing
dotenv.config();

// Ensure JWT_SECRET is available for tests
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-jwt-secret-key';
}

// Mock console methods to reduce noise during testing
global.console = {
  ...console,
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
};

// Global test timeout
vi.setConfig({
  testTimeout: 10000
});