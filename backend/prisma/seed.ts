// Seed script - pour remplir la base de données avec des données de test
// J'ai appris qu'on peut faire ça avec Prisma

import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

// Créer une instance de Prisma Client
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...'); // Emoji pour que ce soit plus joli 😄

  // Créer une clinique de démo
  // J'utilise findFirst au lieu de upsert parce que email n'est pas unique dans le schema
  // (je me suis trompé dans le schema, mais ça marche comme ça pour l'instant)
  let clinic = await prisma.clinic.findFirst({
    where: { email: 'contact@medflow-clinic.com' },
  });

  // Si la clinique n'existe pas, la créer
  if (!clinic) {
    clinic = await prisma.clinic.create({
      data: {
        name: 'MedFlow Demo Clinic',
        address: 'Rue Martyrs, Kelibia, Tunisia', // J'ai mis une adresse de test
        phone: '+1234567890',
        email: 'contact@medflow-clinic.com',
      },
    });
  }

  console.log('✅ Clinic created:', clinic.name);

  // Hasher le mot de passe pour tous les users de test
  // Tous les comptes de test auront le même password: "password123"
  // bcrypt.hash prend le password et le nombre de "rounds" (10 c'est bien je crois)
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Créer un utilisateur admin
  // upsert = update ou insert (je l'ai appris récemment)
  // Si l'user existe, on le met à jour, sinon on le crée
  const admin = await prisma.user.upsert({
    where: { email: 'admin@medflow.com' }, // On cherche par email (qui est unique)
    update: {}, // Si trouvé, on ne change rien
    create: {
      email: 'admin@medflow.com',
      password: hashedPassword, // On stocke le hash, pas le password en clair!
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN, // UserRole vient de Prisma
      clinicId: clinic.id, // Lier à la clinique qu'on vient de créer
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Créer un utilisateur docteur
  // Un docteur est d'abord un User, puis on crée un Doctor avec plus d'infos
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

  // Après avoir créé le User, créer le Doctor
  // Doctor a une relation avec User (un user peut être un doctor)
  const doctor = await prisma.doctor.upsert({
    where: { userId: doctorUser.id }, // userId est unique dans Doctor
    update: {},
    create: {
      userId: doctorUser.id, // Lier au user qu'on vient de créer
      clinicId: clinic.id,
      specialization: 'General Medicine', // Spécialité du docteur
      licenseNumber: 'MD-12345', // Numéro de licence (fake bien sûr)
    },
  });

  console.log('✅ Doctor created:', doctorUser.email);

  // Créer un réceptionniste
  // Les réceptionnistes n'ont pas de table séparée, juste un User avec le rôle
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

  // Créer un patient de test
  // Patients ne sont PAS des Users, c'est une table séparée
  // (Je ne suis pas sûr si c'est la meilleure façon de faire, mais c'est comme ça que j'ai pensé)
  const patient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      firstName: 'Alice',
      lastName: 'Johnson',
      email: 'alice@example.com',
      phone: '+1234567891',
      dateOfBirth: new Date('1990-01-15'), // Date de naissance
      gender: 'FEMALE', // Enum: MALE, FEMALE, OTHER
      address: '456 Patient Street, City, Country',
      emergencyContactName: 'Bob Johnson',
      emergencyContactPhone: '+1234567892',
      emergencyContactRelationship: 'Spouse',
    },
  });

  console.log('✅ Patient created:', patient.email);

  // Créer des services de test (consultations, etc.)
  // Promise.all permet de créer plusieurs choses en parallèle
  // J'ai appris ça récemment, c'est plus rapide
  const services = await Promise.all([
    prisma.service.create({
      data: {
        clinicId: clinic.id,
        name: 'General Consultation',
        description: 'Regular medical consultation',
        price: 100.0,
        duration: 30, // en minutes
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

// Lancer la fonction main
main()
  .catch((e) => {
    // Si il y a une erreur, l'afficher et quitter
    console.error('❌ Error seeding database:', e);
    process.exit(1); // Code 1 = erreur
  })
  .finally(async () => {
    // Toujours déconnecter Prisma à la fin (même en cas d'erreur)
    // C'est important pour fermer la connexion à la DB
    await prisma.$disconnect();
  });
