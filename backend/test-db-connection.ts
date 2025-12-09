import { PrismaClient } from '@prisma/client';

/**
 * Database Connection Test Script
 * This script verifies that your DATABASE_URL is correctly configured
 * and that the database connection is working.
 */

async function testConnection() {
  console.log('🔍 Testing Database Connection...\n');

  // Check if DATABASE_URL is set
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('❌ ERROR: DATABASE_URL environment variable is not set!\n');
    console.log('💡 Solution: Set DATABASE_URL in your environment or create a .env file');
    console.log('   Example: DATABASE_URL="postgresql://user:password@localhost:5432/medflow?schema=public"\n');
    process.exit(1);
  }

  // Display connection info (hide password)
  const maskedUrl = databaseUrl.replace(/:[^:@]+@/, ':****@');
  console.log('📋 DATABASE_URL found:', maskedUrl);

  // Validate connection string format
  console.log('\n🔎 Validating connection string format...');
  try {
    const url = new URL(databaseUrl.replace(/^postgresql:/, 'http:'));
    console.log('✅ Connection string format is valid');
    console.log('   - Host:', url.hostname);
    console.log('   - Port:', url.port || '5432 (default)');
    console.log('   - Database:', url.pathname.replace('/', '') || 'not specified');
    console.log('   - Schema:', url.searchParams.get('schema') || 'public (default)');
  } catch (error) {
    console.error('❌ ERROR: Invalid connection string format');
    console.error('   Expected format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=SCHEMA');
    process.exit(1);
  }

  // Test actual database connection
  console.log('\n🔌 Testing database connection...');
  const prisma = new PrismaClient({
    log: ['error'],
  });

  try {
    // Test connection by running a simple query
    await prisma.$connect();
    console.log('✅ Successfully connected to the database!');

    // Get database info
    console.log('\n📊 Database Information:');
    
    // Count tables (models)
    const clinicCount = await prisma.clinic.count().catch(() => 0);
    const userCount = await prisma.user.count().catch(() => 0);
    const patientCount = await prisma.patient.count().catch(() => 0);
    
    console.log(`   - Clinics: ${clinicCount}`);
    console.log(`   - Users: ${userCount}`);
    console.log(`   - Patients: ${patientCount}`);

    // Test a simple query
    console.log('\n🧪 Running test query...');
    const result = await prisma.$queryRaw`SELECT version()` as Array<{ version: string }>;
    if (result && result[0]) {
      console.log('✅ Database query successful!');
      console.log('   PostgreSQL version:', result[0].version.split(',')[0]);
    }

    console.log('\n✅ All connection tests passed!');
    console.log('🎉 Your database is ready to use.\n');
    
  } catch (error: any) {
    console.error('\n❌ ERROR: Failed to connect to database\n');
    
    if (error.code === 'P1001') {
      console.error('🔴 Cannot reach database server.');
      console.error('   Possible causes:');
      console.error('   - Database server is not running');
      console.error('   - Wrong host or port in DATABASE_URL');
      console.error('   - Firewall blocking the connection');
    } else if (error.code === 'P1000') {
      console.error('🔴 Authentication failed.');
      console.error('   Possible causes:');
      console.error('   - Wrong username or password in DATABASE_URL');
      console.error('   - User does not have permission to access the database');
    } else if (error.code === 'P1003') {
      console.error('🔴 Database does not exist.');
      console.error('   Possible causes:');
      console.error('   - Database name in DATABASE_URL is incorrect');
      console.error('   - Database needs to be created');
      console.error('\n   💡 Create the database:');
      console.error('      CREATE DATABASE medflow;');
    } else {
      console.error('   Error code:', error.code || 'Unknown');
      console.error('   Error message:', error.message);
    }
    
    console.error('\n💡 Troubleshooting tips:');
    console.error('   1. Verify PostgreSQL is running: pg_isready');
    console.error('   2. Check your DATABASE_URL format');
    console.error('   3. Ensure the database exists');
    console.error('   4. Verify credentials are correct\n');
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testConnection().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});


