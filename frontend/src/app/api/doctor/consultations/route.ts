// API route to get doctor consultations
// Cette route permet aux médecins de récupérer leurs consultations

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les consultations du médecin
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

    // Récupérer les consultations
    const consultations = await prisma.consultation.findMany({
      where: {
        doctorId: user.doctor.id,
      },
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: consultations,
      message: 'Consultations fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching doctor consultations:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

