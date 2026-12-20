/**
 * Vercel Serverless entry point.
 * Wraps the Express app (server.js) so every /api/* request
 * is handled by the same code that runs locally via `node server.js`.
 */
const app = require('../server');

module.exports = app;
