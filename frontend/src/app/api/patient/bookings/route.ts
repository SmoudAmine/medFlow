// API route for patient appointment bookings
// Cette route permet aux patients de créer des réservations (bookings)
// Les réservations commencent avec le statut PENDING

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole, AppointmentStatus } from '@/types';
import { z } from 'zod';

// Schema de validation pour créer une réservation
const bookingSchema = z.object({
  doctorId: z.string().optional(), // Optionnel - sera assigné par le réceptionniste
  clinicId: z.string().optional(), // Optionnel - sera utilisé depuis le patient
  scheduledDate: z.string(), // ISO date string
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  duration: z.number().int().positive().default(30).optional(),
  reason: z.string().min(1, 'Reason is required'),
  depositAmount: z.number().min(0).optional(), // Montant du dépôt optionnel
});

// POST - Créer une nouvelle réservation
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.PATIENT] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    const body = await request.json();
    const validatedData = bookingSchema.parse(body);

    // Récupérer l'utilisateur
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Trouver le patient par email
    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (!patient) {
      return NextResponse.json(
        { success: false, error: 'Patient profile not found. Please complete your patient registration first.' },
        { status: 404 }
      );
    }

    // Vérifier que la clinique existe
    const clinic = await prisma.clinic.findUnique({
      where: { id: patient.clinicId },
    });

    if (!clinic) {
      return NextResponse.json(
        { success: false, error: 'Clinic not found' },
        { status: 404 }
      );
    }

    // Si un doctorId est fourni, vérifier qu'il existe et appartient à la même clinique
    let doctor = null;
    if (validatedData.doctorId) {
      doctor = await prisma.doctor.findUnique({
        where: { id: validatedData.doctorId },
      });

      if (!doctor) {
        return NextResponse.json(
          { success: false, error: 'Doctor not found' },
          { status: 404 }
        );
      }

      if (doctor.clinicId !== patient.clinicId) {
        return NextResponse.json(
          { success: false, error: 'Doctor and patient must belong to the same clinic' },
          { status: 403 }
        );
      }
    } else {
      // Si pas de docteur spécifié, on prend le premier docteur de la clinique comme placeholder
      // Le réceptionniste pourra changer ça plus tard
      const firstDoctor = await prisma.doctor.findFirst({
        where: { clinicId: patient.clinicId },
      });

      if (firstDoctor) {
        doctor = firstDoctor;
      } else {
        return NextResponse.json(
          { success: false, error: 'No doctors available in this clinic. Please contact the clinic.' },
          { status: 404 }
        );
      }
    }

    // Créer la réservation avec le statut SCHEDULED (sera approuvée par le réceptionniste/docteur)
    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId: doctor.id, // Utiliser le docteur trouvé (fourni ou premier disponible)
        clinicId: patient.clinicId, // Utiliser le clinicId du patient
        scheduledDate: new Date(validatedData.scheduledDate),
        scheduledTime: validatedData.scheduledTime,
        duration: validatedData.duration || 30,
        reason: validatedData.reason,
        status: 'SCHEDULED', // Statut initial - sera confirmé par le réceptionniste/docteur
        notes: validatedData.depositAmount ? `Deposit paid: ${validatedData.depositAmount}€` : null,
      },
      include: {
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

    // Si un dépôt a été payé, créer un paiement partiel
    if (validatedData.depositAmount && validatedData.depositAmount > 0) {
      // On créera l'invoice et le payment plus tard quand la consultation sera terminée
      // Pour l'instant, on stocke juste l'info dans les notes
    }

    return NextResponse.json({
      success: true,
      data: appointment,
      message: 'Appointment booking created successfully. Waiting for doctor approval.',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating booking:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

