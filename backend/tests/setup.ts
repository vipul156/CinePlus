/**
 * Test setup file
 * Sets up environment variables for testing
 */

// Set required environment variables for tests
process.env.NODE_ENV = process.env.NODE_ENV || "development";
process.env.PORT = process.env.PORT || "3000";
process.env.APP_URL = process.env.APP_URL || "http://localhost:3000";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "mongodb://localhost:27017/cineplus_test?minPoolSize=10&maxPoolSize=100";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-for-testing-purposes-only";
process.env.REDIS_HOST = process.env.REDIS_HOST || "localhost";
process.env.REDIS_PORT = process.env.REDIS_PORT || "6379";
process.env.REDIS_DB = process.env.REDIS_DB || "1"; // Use DB 1 for tests

console.log("✅ Test environment configured");
