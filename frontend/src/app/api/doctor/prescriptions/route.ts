// API route to get doctor prescriptions
// Cette route permet aux médecins de récupérer leurs ordonnances

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les ordonnances du médecin
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.DOCTOR] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    // Récupérer le médecin
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
      include: {
        doctor: true,
      },
    });

    if (!user || !user.doctor) {
      return NextResponse.json(
        { success: false, error: 'Doctor profile not found' },
        { status: 404 }
      );
    }

    // Récupérer les ordonnances
    const prescriptions = await prisma.prescription.findMany({
      where: {
        doctorId: user.doctor.id,
      },
      include: {
        consultation: {
          include: {
            appointment: {
              include: {
                patient: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: prescriptions,
      message: 'Prescriptions fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching doctor prescriptions:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

