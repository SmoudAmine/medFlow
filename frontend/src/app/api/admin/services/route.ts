// API route for service management (admin only)
// Cette route permet aux admins de gérer les services offerts par les cliniques

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';
import { z } from 'zod';

const serviceSchema = z.object({
  clinicId: z.string().min(1, 'Clinic ID is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  price: z.number().positive('Price must be positive'),
  duration: z.number().int().positive('Duration must be a positive integer').default(30),
  isActive: z.boolean().default(true),
});

// GET - Récupérer tous les services
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const clinicId = searchParams.get('clinicId');

    const where = clinicId ? { clinicId } : {};

    const services = await prisma.service.findMany({
      where,
      include: {
        clinic: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: services,
    });
  } catch (error) {
    console.error('Error fetching services:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Créer un nouveau service
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = serviceSchema.parse(body);

    // Vérifier que la clinique existe
    const clinic = await prisma.clinic.findUnique({
      where: { id: validatedData.clinicId },
    });

    if (!clinic) {
      return NextResponse.json(
        { success: false, error: 'Clinic not found' },
        { status: 404 }
      );
    }

    const service = await prisma.service.create({
      data: validatedData,
      include: {
        clinic: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: service,
      message: 'Service created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating service:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

