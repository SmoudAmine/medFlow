// API route for user/staff management (admin only)
// Cette route permet aux admins de gérer les utilisateurs (doctors, receptionists)

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';
import { z } from 'zod';
import { hashPassword } from '@/lib/auth';

const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum([UserRole.DOCTOR, UserRole.RECEPTIONIST]),
  clinicId: z.string().optional().nullable(),
});

// GET - Récupérer tous les utilisateurs (sauf patients)
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const clinicId = searchParams.get('clinicId');

    const where: any = {
      role: {
        not: UserRole.PATIENT, // Exclure les patients
      },
    };

    if (role && (role === UserRole.DOCTOR || role === UserRole.RECEPTIONIST)) {
      where.role = role;
    }

    if (clinicId) {
      where.clinicId = clinicId;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        clinicId: true,
        createdAt: true,
        updatedAt: true,
        clinic: {
          select: {
            name: true,
          },
        },
        doctor: {
          select: {
            specialization: true,
            licenseNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Créer un nouvel utilisateur (doctor ou receptionist)
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = createUserSchema.parse(body);

    // Vérifier si l'email existe déjà
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Vérifier la clinique si fournie
    if (validatedData.clinicId) {
      const clinic = await prisma.clinic.findUnique({
        where: { id: validatedData.clinicId },
      });

      if (!clinic) {
        return NextResponse.json(
          { success: false, error: 'Clinic not found' },
          { status: 404 }
        );
      }
    }

    // Hasher le mot de passe
    const hashedPassword = await hashPassword(validatedData.password);

    // Créer l'utilisateur
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        password: hashedPassword,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: validatedData.role,
        clinicId: validatedData.clinicId || null,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        clinicId: true,
        createdAt: true,
        clinic: {
          select: {
            name: true,
          },
        },
      },
    });

    // Si c'est un docteur, créer aussi l'enregistrement Doctor
    if (validatedData.role === UserRole.DOCTOR) {
      // Note: On pourrait ajouter des champs supplémentaires ici (specialization, licenseNumber)
      // Pour l'instant, on crée juste l'enregistrement de base
      await prisma.doctor.create({
        data: {
          userId: user.id,
          clinicId: validatedData.clinicId || '',
          specialization: 'General',
          licenseNumber: `LIC-${Date.now()}`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: user,
      message: 'User created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating user:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

