// API route to get doctor appointments
// Cette route permet aux médecins de récupérer leurs rendez-vous

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole, AppointmentStatus } from '@/types';

// GET - Récupérer les rendez-vous du médecin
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

    // Récupérer les paramètres de la query string
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const date = searchParams.get('date');

    // Construire la clause where
    const where: any = {
      doctorId: user.doctor.id,
    };

    // Gérer le filtre de statut (peut être une liste séparée par des virgules)
    if (statusParam) {
      const statuses = statusParam.split(',').map(s => s.trim());
      const validStatuses = statuses.filter(s => 
        Object.values(AppointmentStatus).includes(s as AppointmentStatus)
      );
      if (validStatuses.length > 0) {
        if (validStatuses.length === 1) {
          where.status = validStatuses[0];
        } else {
          where.status = { in: validStatuses };
        }
      }
    }

    if (date && date.trim() !== '') {
      const dateObj = new Date(date);
      const nextDay = new Date(dateObj);
      nextDay.setDate(nextDay.getDate() + 1);
      where.scheduledDate = {
        gte: dateObj,
        lt: nextDay,
      };
    }

    // Récupérer les rendez-vous
    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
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
        scheduledDate: 'asc',
      },
    });

    return NextResponse.json({
      success: true,
      data: appointments,
      message: 'Appointments fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching doctor appointments:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

