/**
 * Database Configuration Example
 * 
 * Copy this file to database.ts and update with your database credentials.
 * Or set the DATABASE_URL environment variable.
 */

export const databaseConfig = {
  // PostgreSQL connection string
  // Format: postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE?schema=SCHEMA
  url: 'postgresql://postgres:postgres@localhost:5432/medflow?schema=public',
  
  // Alternative: Configure individual parts
  host: 'localhost',
  port: 5432,
  database: 'medflow',
  user: 'postgres',
  password: 'postgres',
  schema: 'public',
};

/**
 * Build connection string from individual parts
 */
export function buildConnectionString(): string {
  const { user, password, host, port, database, schema } = databaseConfig;
  return `postgresql://${user}:${password}@${host}:${port}/${database}?schema=${schema}`;
}

/**
 * Get the database URL for Prisma
 */
export function getDatabaseUrl(): string {
  return buildConnectionString();
}
