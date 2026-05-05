require('dotenv').config();

// Fallback upload dir for tests — real value comes from .env
process.env.UPLOAD_DIR =
  process.env.UPLOAD_DIR || require('os').tmpdir() + '/cv-test-uploads';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  testTimeout: 15000,
};
