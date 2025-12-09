// API route to get appointments for the current user
// Cette route permet de récupérer les rendez-vous de l'utilisateur connecté

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

// GET - Récupérer les rendez-vous de l'utilisateur connecté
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

    // Récupérer les paramètres de la query string
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // Filtrer par statut si fourni

    // Si c'est un patient, récupérer ses rendez-vous
    if (payload.role === 'PATIENT') {
      // Dans notre schema, les patients ont un email mais ne sont pas des Users
      // On cherche le patient par email
      const patient = await prisma.patient.findFirst({
        where: { email: payload.email },
      });

      if (!patient) {
        // Si le patient n'existe pas, retourner une liste vide
        // (L'utilisateur vient de s'inscrire, il n'a peut-être pas encore de profil patient)
        return NextResponse.json({
          success: true,
          data: [],
        });
      }

      // Construire la query pour les rendez-vous
      const where: any = {
        patientId: patient.id,
      };

      if (status) {
        where.status = status;
      }

      // Récupérer les rendez-vous avec les relations
      const appointments = await prisma.appointment.findMany({
        where,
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
        orderBy: {
          scheduledDate: 'desc', // Plus récents en premier
        },
      });

      return NextResponse.json({
        success: true,
        data: appointments,
      });
    }

    // Pour les autres rôles, on peut ajouter la logique plus tard
    return NextResponse.json(
      { success: false, error: 'Not implemented for this role' },
      { status: 501 }
    );
  } catch (error) {
    console.error('Error fetching appointments:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

