// API route for individual clinic operations (update, delete)
// Cette route permet de mettre à jour ou supprimer une clinique spécifique

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';
import { z } from 'zod';

const clinicSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

// PUT - Mettre à jour une clinique
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const validatedData = clinicSchema.parse(body);

    // Vérifier que la clinique existe
    const existingClinic = await prisma.clinic.findUnique({
      where: { id: params.id },
    });

    if (!existingClinic) {
      return NextResponse.json(
        { success: false, error: 'Clinic not found' },
        { status: 404 }
      );
    }

    // Si l'email est modifié, vérifier qu'il n'existe pas déjà
    if (validatedData.email && validatedData.email !== existingClinic.email) {
      const emailExists = await prisma.clinic.findFirst({
        where: { email: validatedData.email },
      });

      if (emailExists) {
        return NextResponse.json(
          { success: false, error: 'A clinic with this email already exists' },
          { status: 400 }
        );
      }
    }

    const clinic = await prisma.clinic.update({
      where: { id: params.id },
      data: validatedData,
    });

    return NextResponse.json({
      success: true,
      data: clinic,
      message: 'Clinic updated successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error updating clinic:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer une clinique
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    // Vérifier que la clinique existe
    const existingClinic = await prisma.clinic.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            patients: true,
            doctors: true,
            users: true,
          },
        },
      },
    });

    if (!existingClinic) {
      return NextResponse.json(
        { success: false, error: 'Clinic not found' },
        { status: 404 }
      );
    }

    // Vérifier s'il y a des données associées
    if (
      existingClinic._count.patients > 0 ||
      existingClinic._count.doctors > 0 ||
      existingClinic._count.users > 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete clinic with associated patients, doctors, or users',
        },
        { status: 400 }
      );
    }

    await prisma.clinic.delete({
      where: { id: params.id },
    });

    return NextResponse.json({
      success: true,
      message: 'Clinic deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting clinic:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

