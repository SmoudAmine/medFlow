// Register API route
// Cette route permet aux utilisateurs de s'inscrire

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findUserByEmail, createUser } from '@/lib/db';
import { hashPassword, generateToken } from '@/lib/auth';
import { UserRole } from '@/types';

// Schema de validation pour l'inscription
// Zod vérifie que toutes les données sont correctes
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'), // Au moins 8 caractères
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.nativeEnum(UserRole).optional(), // Le rôle est optionnel, par défaut PATIENT
  clinicId: z.string().optional(), // L'ID de la clinique est optionnel
});

export async function POST(request: NextRequest) {
  try {
    // Récupérer les données du body
    const body = await request.json();
    
    // Valider avec Zod
    const validatedData = registerSchema.parse(body);

    // Vérifier si un utilisateur avec cet email existe déjà
    // Important pour éviter les doublons
    const existingUser = await findUserByEmail(validatedData.email);

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Hasher le mot de passe avant de le stocker dans la DB
    // On ne stocke JAMAIS les mots de passe en clair!
    const hashedPassword = await hashPassword(validatedData.password);

    // Créer l'utilisateur dans la base de données
    // select permet de choisir quels champs retourner (on exclut le password)
    const user = await createUser({
      email: validatedData.email,
      password: hashedPassword,
      firstName: validatedData.firstName,
      lastName: validatedData.lastName,
      role: validatedData.role ? String(validatedData.role) : 'PATIENT',
      clinicId: validatedData.clinicId || null,
    });

    // Créer un token JWT pour l'utilisateur
    // Le token permet au user de rester connecté
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
    });

    // Retourner une réponse de succès
    return NextResponse.json(
      {
        success: true,
        data: {
          user,
          token, // Le client va stocker ce token
        },
        message: 'User registered successfully',
      },
      { status: 201 } // 201 = Created
    );
  } catch (error) {
    // Gestion des erreurs de validation
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    // Autres erreurs
    console.error('Registration error:', error); // TODO: améliorer ça
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
