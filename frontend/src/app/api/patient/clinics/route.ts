// API route to get available clinics
// Cette route permet aux patients de voir les cliniques disponibles

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';

// GET - Récupérer les cliniques disponibles
export async function GET(request: NextRequest) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.PATIENT] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    // Récupérer toutes les cliniques actives
    const clinics = await prisma.clinic.findMany({
      orderBy: {
        name: 'asc',
      },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        email: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: clinics,
      message: 'Clinics fetched successfully',
    });
  } catch (error) {
    console.error('Error fetching clinics:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

