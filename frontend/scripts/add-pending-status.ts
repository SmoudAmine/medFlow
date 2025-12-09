// Script to add PENDING status to AppointmentStatus enum
import { prisma } from '../src/lib/prisma';

async function addPendingStatus() {
  try {
    console.log('Adding PENDING to AppointmentStatus enum...');
    
    // Execute raw SQL to add PENDING to the enum
    await prisma.$executeRawUnsafe(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumlabel = 'PENDING' 
          AND enumtypid = (
            SELECT oid FROM pg_type WHERE typname = 'AppointmentStatus'
          )
        ) THEN
          ALTER TYPE "AppointmentStatus" ADD VALUE 'PENDING';
        END IF;
      END $$;
    `);
    
    console.log('✅ PENDING status added successfully!');
  } catch (error) {
    console.error('❌ Error adding PENDING status:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addPendingStatus();

