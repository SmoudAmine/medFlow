// API route for invoice creation by receptionist
// Cette route permet aux réceptionnistes de créer des factures après consultation

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole, InvoiceStatus } from '@/types';
import { z } from 'zod';
import { createId } from '@paralleldrive/cuid2';

const invoiceSchema = z.object({
  appointmentId: z.string().optional(),
  consultationId: z.string().optional(),
  patientId: z.string().min(1, 'Patient ID is required'),
  clinicId: z.string().min(1, 'Clinic ID is required'),
  lineItems: z.array(z.object({
    description: z.string(),
    quantity: z.number().positive(),
    unitPrice: z.number().positive(),
    total: z.number().positive(),
  })),
  subtotal: z.number().positive(),
  tax: z.number().min(0).default(0),
  total: z.number().positive(),
  depositPaid: z.number().min(0).optional(), // Dépôt déjà payé
});

// POST - Créer une facture
export async function POST(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.RECEPTIONIST] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = invoiceSchema.parse(body);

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

    // Vérifier l'appointment si fourni
    if (validatedData.appointmentId) {
      const appointment = await prisma.appointment.findUnique({
        where: { id: validatedData.appointmentId },
      });

      if (!appointment) {
        return NextResponse.json(
          { success: false, error: 'Appointment not found' },
          { status: 404 }
        );
      }

      // Vérifier qu'il n'y a pas déjà une facture pour cet appointment
      const existingInvoice = await prisma.invoice.findUnique({
        where: { appointmentId: validatedData.appointmentId },
      });

      if (existingInvoice) {
        return NextResponse.json(
          { success: false, error: 'Invoice already exists for this appointment' },
          { status: 400 }
        );
      }
    }

    // Générer un numéro de facture unique
    const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    // Calculer la date d'échéance (30 jours)
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);

    // Créer la facture
    const invoice = await prisma.invoice.create({
      data: {
        appointmentId: validatedData.appointmentId || null,
        consultationId: validatedData.consultationId || null,
        patientId: validatedData.patientId,
        clinicId: validatedData.clinicId,
        invoiceNumber,
        issueDate: new Date(),
        dueDate,
        subtotal: validatedData.subtotal,
        tax: validatedData.tax,
        total: validatedData.total - (validatedData.depositPaid || 0), // Soustraire le dépôt si payé
        status: InvoiceStatus.SENT,
        lineItems: validatedData.lineItems as any,
      },
      include: {
        appointment: {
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
          },
        },
        patient: {
          select: {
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

    // Si un dépôt a été payé, créer un paiement partiel
    if (validatedData.depositPaid && validatedData.depositPaid > 0) {
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          patientId: validatedData.patientId,
          amount: validatedData.depositPaid,
          status: 'COMPLETED',
          paymentMethod: 'deposit',
          paidAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: invoice,
      message: 'Invoice created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

