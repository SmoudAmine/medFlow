// API route to get admin dashboard statistics
// Cette route retourne les statistiques pour le tableau de bord admin

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

export async function GET(request: NextRequest) {
  // Vérifier l'authentification et que l'utilisateur est admin
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  const { payload } = auth;

  try {
    // Récupérer les statistiques globales
    const [
      totalClinics,
      totalUsers,
      totalPatients,
      totalDoctors,
      totalReceptionists,
      totalAppointments,
      totalConsultations,
      totalInvoices,
      pendingInvoices,
      totalRevenue,
    ] = await Promise.all([
      // Nombre de cliniques
      prisma.clinic.count(),
      
      // Nombre total d'utilisateurs
      prisma.user.count(),
      
      // Nombre de patients
      prisma.patient.count(),
      
      // Nombre de médecins
      prisma.user.count({ where: { role: UserRole.DOCTOR } }),
      
      // Nombre de réceptionnistes
      prisma.user.count({ where: { role: UserRole.RECEPTIONIST } }),
      
      // Nombre total de rendez-vous
      prisma.appointment.count(),
      
      // Nombre de consultations
      prisma.consultation.count(),
      
      // Nombre total de factures
      prisma.invoice.count(),
      
      // Factures en attente
      prisma.invoice.count({ where: { status: { not: 'PAID' } } }),
      
      // Revenus totaux (somme des factures payées)
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
    ]);

    // Statistiques récentes (derniers 30 jours)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      recentAppointments,
      recentConsultations,
      recentInvoices,
      recentRevenue,
    ] = await Promise.all([
      prisma.appointment.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.consultation.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.invoice.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      prisma.payment.aggregate({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: thirtyDaysAgo },
        },
        _sum: { amount: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        overview: {
          totalClinics,
          totalUsers,
          totalPatients,
          totalDoctors,
          totalReceptionists,
          totalAppointments,
          totalConsultations,
          totalInvoices,
          pendingInvoices,
          totalRevenue: totalRevenue._sum.amount || 0,
        },
        recent: {
          appointments: recentAppointments,
          consultations: recentConsultations,
          invoices: recentInvoices,
          revenue: recentRevenue._sum.amount || 0,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

