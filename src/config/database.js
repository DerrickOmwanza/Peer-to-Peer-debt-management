const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'mpesa_debt',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  // Fail fast on an unreachable database instead of waiting forever.
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  // Neon PostgreSQL requires SSL for all connections
  // Localhost connections skip SSL, Neon connections use sslmode=require
  ssl: process.env.DB_HOST && process.env.DB_HOST.includes('neon') 
    ? { rejectUnauthorized: false } 
    : false,
});

pool.on('connect', () => {
  console.log('✓ Database connected');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

module.exports = pool;
