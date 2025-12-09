// API route for receptionist appointment management
// Cette route permet aux réceptionnistes de gérer les rendez-vous

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole, AppointmentStatus } from '@/types';
import { z } from 'zod';

const appointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  clinicId: z.string().min(1),
  scheduledDate: z.string(),
  scheduledTime: z.string(),
  duration: z.number().int().positive().default(30),
  reason: z.string().optional(),
  status: z.nativeEnum(AppointmentStatus).default(AppointmentStatus.SCHEDULED),
});

// GET - Récupérer les rendez-vous
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.RECEPTIONIST] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const date = searchParams.get('date');
    const clinicId = searchParams.get('clinicId');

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

    // Construire la clause where
    const where: any = {};

    if (status && Object.values(AppointmentStatus).includes(status as AppointmentStatus)) {
      where.status = status;
    }

    if (date) {
      const dateObj = new Date(date);
      const nextDay = new Date(dateObj);
      nextDay.setDate(nextDay.getDate() + 1);
      where.scheduledDate = {
        gte: dateObj,
        lt: nextDay,
      };
    }

    // Si le réceptionniste a un clinicId, filtrer par celui-ci
    // Sinon, utiliser le clinicId du paramètre
    if (user.clinicId) {
      where.clinicId = user.clinicId;
    } else if (clinicId) {
      where.clinicId = clinicId;
    }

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
        doctor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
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
    console.error('Error fetching appointments:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Créer un nouveau rendez-vous
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.RECEPTIONIST] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = appointmentSchema.parse(body);

    // Vérifier que le patient existe
    const patient = await prisma.patient.findUnique({
      where: { id: validatedData.patientId },
    });

    if (!patient) {
      return NextResponse.json(
        { success: false, error: 'Patient not found' },
        { status: 404 }
      );
    }

    // Vérifier que le médecin existe
    const doctor = await prisma.doctor.findUnique({
      where: { id: validatedData.doctorId },
    });

    if (!doctor) {
      return NextResponse.json(
        { success: false, error: 'Doctor not found' },
        { status: 404 }
      );
    }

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

    // Créer le rendez-vous
    const appointment = await prisma.appointment.create({
      data: {
        patientId: validatedData.patientId,
        doctorId: validatedData.doctorId,
        clinicId: validatedData.clinicId,
        scheduledDate: new Date(validatedData.scheduledDate),
        scheduledTime: validatedData.scheduledTime,
        duration: validatedData.duration,
        reason: validatedData.reason,
        status: validatedData.status,
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        doctor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        clinic: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: appointment,
      message: 'Appointment created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating appointment:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

