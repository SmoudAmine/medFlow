// API route to get and update patient profile
// Cette route permet de récupérer et mettre à jour le profil du patient

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { z } from 'zod';

// GET - Récupérer le profil du patient
export async function GET(request: NextRequest) {
  try {
    // Récupérer le token depuis les headers
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Extraire et vérifier le token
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

    // Récupérer l'utilisateur
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Récupérer le profil patient (si existe)
    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
      include: {
        clinic: {
          select: {
            name: true,
            address: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        user,
        patient,
      },
    });
  } catch (error) {
    console.error('Error fetching patient profile:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour le profil du patient
export async function PUT(request: NextRequest) {
  try {
    // Vérifier l'authentification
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

    // Schema de validation (seulement les champs qu'on peut mettre à jour)
    const updateSchema = z.object({
      firstName: z.string().min(1).optional(),
      lastName: z.string().min(1).optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      clinicId: z.string().optional(), // Pour création
      dateOfBirth: z.string().optional(), // Pour création
      gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(), // Pour création
      medicalHistory: z.string().optional(),
      allergies: z.string().optional(),
      emergencyContactName: z.string().optional(),
      emergencyContactPhone: z.string().optional(),
      emergencyContactRelationship: z.string().optional(),
    });

    const validatedData = updateSchema.parse(body);

    // Mettre à jour l'utilisateur
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Mettre à jour les champs user
    if (validatedData.firstName || validatedData.lastName) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(validatedData.firstName && { firstName: validatedData.firstName }),
          ...(validatedData.lastName && { lastName: validatedData.lastName }),
        },
      });
    }

    // Mettre à jour ou créer le profil patient
    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (patient) {
      // Mettre à jour le patient existant
      const updatedPatient = await prisma.patient.update({
        where: { id: patient.id },
        data: {
          ...(validatedData.phone && { phone: validatedData.phone }),
          ...(validatedData.address && { address: validatedData.address }),
          ...(validatedData.medicalHistory !== undefined && { medicalHistory: validatedData.medicalHistory }),
          ...(validatedData.allergies !== undefined && { allergies: validatedData.allergies }),
          ...(validatedData.emergencyContactName && { emergencyContactName: validatedData.emergencyContactName }),
          ...(validatedData.emergencyContactPhone && { emergencyContactPhone: validatedData.emergencyContactPhone }),
          ...(validatedData.emergencyContactRelationship && { emergencyContactRelationship: validatedData.emergencyContactRelationship }),
        },
      });

      return NextResponse.json({
        success: true,
        data: updatedPatient,
        message: 'Profile updated successfully',
      });
    } else {
      // Si le patient n'existe pas, on peut le créer si toutes les données nécessaires sont fournies
      // Schema pour créer un nouveau patient
      const createPatientSchema = z.object({
        clinicId: z.string().min(1, 'Clinic ID is required'),
        phone: z.string().min(1, 'Phone is required'),
        dateOfBirth: z.string(), // ISO date string
        gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
        address: z.string().min(1, 'Address is required'),
        medicalHistory: z.string().optional(),
        allergies: z.string().optional(),
        emergencyContactName: z.string().optional(),
        emergencyContactPhone: z.string().optional(),
        emergencyContactRelationship: z.string().optional(),
      });

      // Pour créer un patient, on a besoin de plus d'infos que pour update
      const createData = {
        clinicId: body.clinicId,
        phone: validatedData.phone,
        dateOfBirth: body.dateOfBirth,
        gender: body.gender,
        address: validatedData.address,
      };

      // Vérifier que toutes les données requises sont présentes
      if (!createData.clinicId || !createData.phone || !createData.dateOfBirth || !createData.gender || !createData.address) {
        return NextResponse.json(
          { success: false, error: 'Missing required fields: clinicId, phone, dateOfBirth, gender, and address are required to create patient profile.' },
          { status: 400 }
        );
      }

      // Vérifier que la clinique existe
      const clinic = await prisma.clinic.findUnique({
        where: { id: createData.clinicId },
      });

      if (!clinic) {
        return NextResponse.json(
          { success: false, error: 'Clinic not found' },
          { status: 404 }
        );
      }

      // Créer le patient
      const newPatient = await prisma.patient.create({
        data: {
          clinicId: createData.clinicId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: createData.phone,
          dateOfBirth: new Date(createData.dateOfBirth),
          gender: createData.gender,
          address: createData.address,
          medicalHistory: validatedData.medicalHistory || null,
          allergies: validatedData.allergies || null,
          emergencyContactName: validatedData.emergencyContactName || null,
          emergencyContactPhone: validatedData.emergencyContactPhone || null,
          emergencyContactRelationship: validatedData.emergencyContactRelationship || null,
        },
      });

      return NextResponse.json({
        success: true,
        data: newPatient,
        message: 'Patient profile created successfully',
      });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error updating patient profile:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

