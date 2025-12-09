// API route to get patient medical history
// Cette route permet de récupérer l'historique médical du patient (consultations, prescriptions)

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

// GET - Récupérer l'historique médical du patient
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
    const token = authHeader.substring(7); // Enlever "Bearer "
    let payload;
    try {
      payload = verifyToken(token);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Vérifier que c'est un patient
    if (payload.role !== 'PATIENT') {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // Trouver le patient par email
    const patient = await prisma.patient.findFirst({
      where: { email: payload.email },
    });

    if (!patient) {
      // Si le patient n'existe pas, retourner une liste vide
      return NextResponse.json({
        success: true,
        data: {
          consultations: [],
          prescriptions: [],
          patientInfo: null,
        },
      });
    }

    // Récupérer les consultations avec toutes les relations
    const consultations = await prisma.consultation.findMany({
      where: {
        patientId: patient.id,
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
                    email: true,
                  },
                },
              },
            },
            clinic: {
              select: {
                name: true,
                address: true,
                phone: true,
              },
            },
          },
        },
        doctor: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        prescriptions: {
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
      orderBy: {
        createdAt: 'desc', // Plus récents en premier
      },
    });

    // Récupérer aussi les prescriptions séparément (au cas où)
    const prescriptions = await prisma.prescription.findMany({
      where: {
        patientId: patient.id,
      },
      include: {
        consultation: {
          include: {
            appointment: {
              select: {
                scheduledDate: true,
                scheduledTime: true,
              },
            },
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
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Récupérer les infos du patient (medicalHistory, allergies)
    const patientInfo = {
      medicalHistory: patient.medicalHistory,
      allergies: patient.allergies,
    };

    return NextResponse.json({
      success: true,
      data: {
        consultations,
        prescriptions,
        patientInfo,
      },
    });
  } catch (error) {
    console.error('Error fetching patient history:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

