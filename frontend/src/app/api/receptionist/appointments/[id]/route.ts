// API route to update appointment status (receptionist only)
// Cette route permet aux réceptionnistes de mettre à jour le statut des rendez-vous

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole, AppointmentStatus } from '@/types';
import { z } from 'zod';

const updateStatusSchema = z.object({
  status: z.nativeEnum(AppointmentStatus).optional(),
  notes: z.string().optional(),
  doctorId: z.string().optional(), // Pour transférer à un autre docteur
});

// PUT - Mettre à jour le statut d'un rendez-vous
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.RECEPTIONIST] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    const body = await request.json();
    const validatedData = updateStatusSchema.parse(body);
    
    // Handle async params for Next.js 16
    const resolvedParams = await Promise.resolve(params);
    const appointmentId = resolvedParams.id;

    // Vérifier que le rendez-vous existe
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        clinic: true,
      },
    });

    if (!appointment) {
      return NextResponse.json(
        { success: false, error: 'Appointment not found' },
        { status: 404 }
      );
    }

    // Vérifier que le réceptionniste a accès à cette clinique
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Si le réceptionniste a un clinicId, vérifier qu'il correspond
    if (user.clinicId && user.clinicId !== appointment.clinicId) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Si on change le docteur, vérifier qu'il existe et appartient à la même clinique
    if (validatedData.doctorId) {
      const newDoctor = await prisma.doctor.findUnique({
        where: { id: validatedData.doctorId },
      });

      if (!newDoctor) {
        return NextResponse.json(
          { success: false, error: 'Doctor not found' },
          { status: 404 }
        );
      }

      if (newDoctor.clinicId !== appointment.clinicId) {
        return NextResponse.json(
          { success: false, error: 'Doctor must belong to the same clinic' },
          { status: 403 }
        );
      }
    }

    // Mettre à jour le rendez-vous
    const updatedAppointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        ...(validatedData.status && { status: validatedData.status }),
        ...(validatedData.notes && { notes: validatedData.notes }),
        ...(validatedData.doctorId && { doctorId: validatedData.doctorId }),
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
            address: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: updatedAppointment,
      message: 'Appointment status updated successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error updating appointment status:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

