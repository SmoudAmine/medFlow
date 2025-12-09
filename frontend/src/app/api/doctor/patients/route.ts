// API route to get doctor's patients
// Cette route permet aux médecins de récupérer leurs patients

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les patients du médecin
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

    // Récupérer les patients qui ont eu des rendez-vous avec ce médecin
    const appointments = await prisma.appointment.findMany({
      where: {
        doctorId: user.doctor.id,
      },
      select: {
        patientId: true,
      },
      distinct: ['patientId'],
    });

    const patientIds = appointments.map(apt => apt.patientId);

    if (patientIds.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        message: 'No patients found',
      });
    }

    // Récupérer les informations des patients
    const patients = await prisma.patient.findMany({
      where: {
        id: { in: patientIds },
      },
      include: {
        clinic: {
          select: {
            name: true,
            address: true,
          },
        },
      },
      orderBy: {
        lastName: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: patients,
      message: 'Patients fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching doctor patients:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

