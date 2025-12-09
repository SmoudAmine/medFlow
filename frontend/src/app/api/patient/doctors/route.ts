// API route to get available doctors for booking
// Cette route permet aux patients de voir les docteurs disponibles

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les docteurs disponibles
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.PATIENT] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    // Récupérer le patient pour connaître sa clinique
    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (!patient) {
      return NextResponse.json({
        success: true,
        data: [],
        message: 'Patient profile not found',
      });
    }

    // Récupérer les docteurs de la même clinique
    const doctors = await prisma.doctor.findMany({
      where: {
        clinicId: patient.clinicId,
      },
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

