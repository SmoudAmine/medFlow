import { Pool } from 'pg';
import { createId } from '@paralleldrive/cuid2';
import { databaseConfig } from '../../config/database';

// Create a shared pool for the app
// Use individual connection parameters instead of connection string to avoid URL parsing issues
const poolConfig = {
  host: databaseConfig.host,
  port: databaseConfig.port,
  database: databaseConfig.database,
  user: databaseConfig.user,
  password: databaseConfig.password,
  // Add connection pool settings
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Debug: log connection config (without password)
// eslint-disable-next-line no-console
console.debug('PG connection config:', {
  host: poolConfig.host,
  port: poolConfig.port,
  database: poolConfig.database,
  user: poolConfig.user,
  password: '****',
});

// Create the pool with individual parameters
export const pool = new Pool(poolConfig);

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export async function query(text: string, params?: unknown[]) {
  // Validate pool is initialized
  if (!pool) {
    throw new Error('Database pool is not initialized');
  }
  
  let client;
  try {
    client = await pool.connect();
    const res = await client.query(text, params);
    return res;
  } catch (error: any) {
    // Log the error for debugging with more details
    console.error('Database query error:', {
      message: error?.message,
      code: error?.code,
      detail: error?.detail,
      query: text.substring(0, 100),
    });
    throw error;
  } finally {
    if (client) {
      client.release();
    }
  }
}

// Helper to find a user by email
export async function findUserByEmail(email: string) {
  const res = await query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email]);
  return res.rows[0] ?? null;
}

// Helper to create a user and return selected fields (excluding password in result may not be possible here)
export async function createUser(data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: string;
  clinicId?: string | null;
}) {
  // Generate a unique ID (similar to Prisma's cuid())
  const id = createId();
  const now = new Date();
  
  const res = await query(
    `INSERT INTO users (id, email, password, "firstName", "lastName", role, "clinicId", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, email, "firstName", "lastName", role, "clinicId", "createdAt", "updatedAt"`,
    [
      id,
      data.email,
      data.password,
      data.firstName,
      data.lastName,
      data.role ?? 'PATIENT',
      data.clinicId ?? null,
      now,
      now,
    ]
  );
  return res.rows[0];
}
