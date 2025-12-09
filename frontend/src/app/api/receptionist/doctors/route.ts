// API route to get available doctors for receptionist
// Cette route permet aux réceptionnistes de voir les docteurs disponibles pour assigner des rendez-vous

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les docteurs disponibles
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.RECEPTIONIST] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    // Récupérer l'utilisateur pour obtenir son clinicId
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Récupérer les docteurs de la clinique du réceptionniste
    const where: any = {};
    if (user.clinicId) {
      where.clinicId = user.clinicId;
    }

    const doctors = await prisma.doctor.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        clinic: {
          select: {
            name: true,
            address: true,
          },
        },
      },
      orderBy: {
        specialization: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: doctors,
      message: 'Doctors fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching doctors:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

