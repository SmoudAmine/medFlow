// API route to create payments and get payment history
// Cette route permet de créer des paiements et de récupérer l'historique

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { z } from 'zod';

// GET - Récupérer l'historique des paiements du patient
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 401 }
      );
    }

    if (payload.role !== 'PATIENT') {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (!patient) {
      return NextResponse.json({
        success: true,
        data: [],
        message: 'No payments found',
      });
    }

    // Récupérer les paiements du patient
    const payments = await prisma.payment.findMany({
      where: {
        patientId: patient.id,
      },
      include: {
        invoice: {
          include: {
            clinic: {
              select: {
                name: true,
              },
            },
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
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: payments,
      message: 'Payments fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Créer un nouveau paiement
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 401 }
      );
    }

    if (payload.role !== 'PATIENT') {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Schema de validation
    const paymentSchema = z.object({
      invoiceId: z.string(),
      amount: z.number().positive(),
      paymentMethod: z.string(),
      transactionId: z.string().optional(),
    });

    const validatedData = paymentSchema.parse(body);

    // Vérifier que la facture existe et appartient au patient
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (!patient) {
      return NextResponse.json(
        { success: false, error: 'Patient not found' },
        { status: 404 }
      );
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: validatedData.invoiceId },
    });

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      );
    }

    if (invoice.patientId !== patient.id) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Créer le paiement
    const payment = await prisma.payment.create({
      data: {
        invoiceId: validatedData.invoiceId,
        patientId: patient.id,
        userId: user.id,
        amount: validatedData.amount,
        paymentMethod: validatedData.paymentMethod,
        transactionId: validatedData.transactionId || null,
        status: 'PENDING', // Sera mis à jour après confirmation Stripe
      },
    });

    // Si le paiement est complet, mettre à jour le statut de la facture
    // (Ce sera fait après confirmation Stripe dans le webhook)

    return NextResponse.json({
      success: true,
      data: payment,
      message: 'Payment created successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating payment:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

