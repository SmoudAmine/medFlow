import { PrismaClient, UserRole, Gender } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create or get a clinic (email is not a unique field in the schema,
  // so use findFirst then create instead of upsert)
  let clinic = await prisma.clinic.findFirst({
    where: { email: 'contact@medflow-clinic.com' },
  });

  if (!clinic) {
    clinic = await prisma.clinic.create({
      data: {
        name: 'MedFlow Demo Clinic',
        address: '123 Medical Street, City, Country',
        phone: '+1234567890',
        email: 'contact@medflow-clinic.com',
      },
    });
  }

  console.log('✅ Clinic created:', clinic.name);

  // Hash password
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@medflow.com' },
    update: {},
    create: {
      email: 'admin@medflow.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
      clinicId: clinic.id,
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create doctor user
  const doctorUser = await prisma.user.upsert({
    where: { email: 'doctor@medflow.com' },
    update: {},
    create: {
      email: 'doctor@medflow.com',
      password: hashedPassword,
      firstName: 'John',
      lastName: 'Doe',
      role: UserRole.DOCTOR,
      clinicId: clinic.id,
    },
  });

  await prisma.doctor.upsert({
    where: { userId: doctorUser.id },
    update: {},
    create: {
      userId: doctorUser.id,
      clinicId: clinic.id,
      specialization: 'General Medicine',
      licenseNumber: 'MD-12345',
    },
  });

  console.log('✅ Doctor created:', doctorUser.email);

  // Create receptionist user
  const receptionist = await prisma.user.upsert({
    where: { email: 'receptionist@medflow.com' },
    update: {},
    create: {
      email: 'receptionist@medflow.com',
      password: hashedPassword,
      firstName: 'Jane',
      lastName: 'Smith',
      role: UserRole.RECEPTIONIST,
      clinicId: clinic.id,
    },
  });

  console.log('✅ Receptionist created:', receptionist.email);

  // Create a sample patient
  const patient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice@example.com',
      phone: '+1234567891',
      dateOfBirth: new Date('1990-01-15'),
      gender: Gender.FEMALE,
      address: '456 Patient Street, City, Country',
      emergencyContactName: 'Bob Johnson',
      emergencyContactPhone: '+1234567892',
      emergencyContactRelationship: 'Spouse',
    },
  });

  console.log('✅ Patient created:', patient.email);

  // Create sample services
  const services = await Promise.all([
    prisma.service.create({
      data: {
        clinicId: clinic.id,
        name: 'General Consultation',
        description: 'Regular medical consultation',
        price: 100.0,
        duration: 30,
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        clinicId: clinic.id,
        name: 'Follow-up Consultation',
        description: 'Follow-up medical consultation',
        price: 75.0,
        duration: 20,
        isActive: true,
      },
    }),
  ]);

  console.log(`✅ Created ${services.length} services`);

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
