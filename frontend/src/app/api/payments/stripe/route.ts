// API route to create Stripe payment intent
// Cette route crée une intention de paiement Stripe pour le mode test

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// POST - Créer une intention de paiement Stripe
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
    const { invoiceId } = body;

    if (!invoiceId) {
      return NextResponse.json(
        { success: false, error: 'Invoice ID is required' },
        { status: 400 }
      );
    }

    // Récupérer la facture
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
    });

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Vérifier que la facture appartient au patient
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

    if (!patient || invoice.patientId !== patient.id) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Vérifier si Stripe est configuré
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      // Mode simulation si Stripe n'est pas configuré
      return NextResponse.json({
        success: true,
        data: {
          clientSecret: 'simulated_client_secret',
          paymentIntentId: 'simulated_pi_' + Date.now(),
          amount: invoice.total,
          currency: 'eur',
          mode: 'test',
        },
        message: 'Stripe not configured, using simulation mode',
      });
    }

    // Si Stripe est configuré, créer une intention de paiement
    // Note: Il faut installer @stripe/stripe-js côté client et stripe côté serveur
    // Pour l'instant, on retourne une simulation
    try {
      // const stripe = require('stripe')(stripeSecretKey);
      // const paymentIntent = await stripe.paymentIntents.create({
      //   amount: Math.round(invoice.total * 100), // Convertir en centimes
      //   currency: 'eur',
      //   metadata: {
      //     invoiceId: invoice.id,
      //     patientId: patient.id,
      //   },
      // });

      // Pour l'instant, on simule
      return NextResponse.json({
        success: true,
        data: {
          clientSecret: 'simulated_client_secret_' + Date.now(),
          paymentIntentId: 'simulated_pi_' + Date.now(),
          amount: invoice.total,
          currency: 'eur',
          mode: 'test',
        },
        message: 'Payment intent created (simulation mode)',
      });
    } catch (error) {
      console.error('Stripe error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to create payment intent' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error creating Stripe payment intent:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

