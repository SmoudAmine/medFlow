// API route for clinic management (admin only)
// Cette route permet aux admins de créer, lire, mettre à jour et supprimer des cliniques

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';
import { z } from 'zod';

// Schema de validation pour créer/mettre à jour une clinique
const clinicSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  phone: z.string().min(1, 'Phone is required'),
  email: z.string().email('Invalid email address'),
});

// GET - Récupérer toutes les cliniques
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const clinics = await prisma.clinic.findMany({
      include: {
        _count: {
          select: {
            patients: true,
            doctors: true,
            services: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: clinics,
    });
  } catch (error) {
    console.error('Error fetching clinics:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle clinique
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = clinicSchema.parse(body);

    // Vérifier si une clinique avec le même email existe déjà
    const existingClinic = await prisma.clinic.findFirst({
      where: { email: validatedData.email },
    });

    if (existingClinic) {
      return NextResponse.json(
        { success: false, error: 'A clinic with this email already exists' },
        { status: 400 }
      );
    }

    const clinic = await prisma.clinic.create({
      data: validatedData,
    });

    return NextResponse.json({
      success: true,
      data: clinic,
      message: 'Clinic created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating clinic:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

