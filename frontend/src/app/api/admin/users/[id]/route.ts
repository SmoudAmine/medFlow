// API route for individual user operations (update, delete)
// Cette route permet de mettre à jour ou supprimer un utilisateur spécifique

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/middleware';
import { UserRole } from '@/types';
import { z } from 'zod';
import { hashPassword } from '@/lib/auth';

const updateUserSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  clinicId: z.string().nullable().optional(),
});

// PUT - Mettre à jour un utilisateur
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
    const validatedData = updateUserSchema.parse(body);

    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Vérifier l'email si modifié
    if (validatedData.email && validatedData.email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: validatedData.email },
      });

      if (emailExists) {
        return NextResponse.json(
          { success: false, error: 'User with this email already exists' },
          { status: 400 }
        );
      }
    }

    // Vérifier la clinique si fournie
    if (validatedData.clinicId !== undefined && validatedData.clinicId !== null) {
      const clinic = await prisma.clinic.findUnique({
        where: { id: validatedData.clinicId },
      });

      if (!clinic) {
        return NextResponse.json(
          { success: false, error: 'Clinic not found' },
          { status: 404 }
        );
      }
    }

    // Préparer les données de mise à jour
    const updateData: any = {};
    if (validatedData.firstName) updateData.firstName = validatedData.firstName;
    if (validatedData.lastName) updateData.lastName = validatedData.lastName;
    if (validatedData.email) updateData.email = validatedData.email;
    if (validatedData.password) {
      updateData.password = await hashPassword(validatedData.password);
    }
    if (validatedData.clinicId !== undefined) {
      updateData.clinicId = validatedData.clinicId;
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        clinicId: true,
        createdAt: true,
        clinic: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: user,
      message: 'User updated successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error updating user:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un utilisateur
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = requireAuth(request, { requiredRoles: [UserRole.ADMIN] });
  
  if ('response' in auth) {
    return auth.response;
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            appointments: true,
            consultations: true,
          },
        },
      },
    });

    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Ne pas permettre la suppression d'un admin
    if (existingUser.role === UserRole.ADMIN) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete admin users' },
        { status: 400 }
      );
    }

    // Vérifier s'il y a des données associées
    if (
      existingUser._count.appointments > 0 ||
      existingUser._count.consultations > 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cannot delete user with associated appointments or consultations',
        },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id: params.id },
    });

    return NextResponse.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

